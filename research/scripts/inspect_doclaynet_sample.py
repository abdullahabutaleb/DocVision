"""Audit original DocLayNet images and create previews for the sample review."""
import argparse
from collections import Counter, defaultdict
from io import BytesIO
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

from audit import DOC_CLASSES, Page, contact_sheet, group_pages, inspect_page
from select_doclaynet_sample import TARGETS, coverage


def inspect_images(rows, directory):
    pages = []
    formats = Counter()
    byte_count = 0
    for row in rows:
        name = row["page_hash"]
        path = directory / row["split"] / f"{name}.png"
        page = Page(name, row["split"], path.read_bytes, row["annotations"], DOC_CLASSES.keys(),
                    tuple(row["document"]), name, category=row["doc_category"],
                    expected_size=(row["width"], row["height"]))
        inspect_page(page)
        if page.digest:
            byte_count += path.stat().st_size
            with Image.open(path) as image:
                formats[image.format] += 1
                if image.format != "PNG":
                    page.issues["unexpected_image_format"] += 1
                if page.fingerprint in (0, 2**128 - 1):
                    if all(low == high for low, high in image.convert("RGB").getextrema()):
                        page.issues["uniform_image"] += 1
        if not page.boxes:
            page.issues["no_valid_boxes"] += 1
        pages.append(page)
    return pages, formats, byte_count


def render_examples(pages, directory):
    width, height = 480, 525
    try:
        font = ImageFont.truetype("DejaVuSans.ttf", 18)
    except OSError:
        font = ImageFont.load_default()
    sheet = Image.new("RGB", (width * 3, height), "white")
    draw = ImageDraw.Draw(sheet)
    examples = []
    for i, (class_id, split) in enumerate(((3, "train"), (11, "val"), (2, "test"))):
        choices = [page for page in pages if page.split == split
                   and any(label == class_id for label, _ in page.boxes)]
        if not choices:
            continue

        def box_prominence(page):
            return max(min(w / page.size[0], h / page.size[1]) for label, (_, _, w, h) in page.boxes
                       if label == class_id)

        page = max(choices, key=box_prominence)
        with Image.open(BytesIO(page.load())) as source:
            image = ImageOps.contain(source.convert("RGB"), (width - 16, height - 54))
        x, y = width * i + 8, 36
        sheet.paste(image, (x, y))
        draw.text((x, 8), f"{DOC_CLASSES[class_id]} · {split}", fill="#16263c", font=font)
        draw.text((x, y + image.height + 5), page.document[1][:40], fill="#364a62", font=font)
        sx, sy = image.width / page.size[0], image.height / page.size[1]
        for label, (left, top, w, h) in page.boxes:
            if label == class_id:
                draw.rectangle((x + left * sx, y + top * sy, x + (left + w) * sx, y + (top + h) * sy),
                               outline="#ba2037", width=3)
        examples.append({"class": DOC_CLASSES[class_id], "split": split, "page_hash": page.name,
                         "document": page.document})
    sheet.save(directory / "class-examples.png")
    return examples


def render_near_pairs(pairs, page_by_name, directory):
    row_height = 260
    for start in range(0, len(pairs), 6):
        batch = pairs[start:start + 6]
        sheet = Image.new("RGB", (500, row_height * len(batch)), "white")
        draw = ImageDraw.Draw(sheet)
        for i, (left, right, distance) in enumerate(batch):
            top = i * row_height
            draw.text((5, top + 2), f"{start + i + 1}. dHash difference: {distance} / 128", fill="black")
            for col, name in enumerate((left, right)):
                page = page_by_name[name]
                x = 250 * col + 5
                draw.text((x, top + 17), f"{page.split} {page.document[1][:28]}", fill="black")
                with Image.open(BytesIO(page.load())) as source:
                    image = ImageOps.contain(source.convert("RGB"), (240, row_height - 35))
                sheet.paste(image, (x, top + 30))
        sheet.save(directory / f"near-pairs-{start // 6 + 1:02d}.png")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sample", type=Path)
    parser.add_argument("image_dir", type=Path)
    parser.add_argument("visual_dir", type=Path)
    parser.add_argument("report", type=Path)
    parser.add_argument("--reject-page", action="append", default=[])
    args = parser.parse_args()
    sample = json.loads(args.sample.read_text(encoding="utf-8"))
    rows = sample["pages"]
    pages, formats, byte_count = inspect_images(rows, args.image_dir)
    page_by_name = {page.name: page for page in pages}
    if len(page_by_name) != len(pages) or not set(args.reject_page) <= page_by_name.keys():
        raise ValueError("Unexpected source page hashes")

    excluded = defaultdict(list)
    for page in pages:
        excluded[page.name].extend(page.issues)
    for name in args.reject_page:
        excluded[name].append("visual_review")
    decoded = [page for page in pages if page.digest]
    exact_groups, _ = group_pages(decoded, ("digest",))
    duplicates = [group for group in exact_groups if len(group) > 1]
    for group in duplicates:
        if len({page.split for page in group}) > 1:
            for page in group:
                excluded[page.name].append("exact_pixels_across_splits")
        else:
            eligible = [page for page in group if not excluded[page.name]]
            for page in eligible[1:]:
                excluded[page.name].append("exact_pixels_within_split")

    _, near_pairs = group_pages(decoded, (), near_distance=12)
    flagged = [(left, right, distance) for left, right, distance in near_pairs
               if distance <= 4 or page_by_name[left].split != page_by_name[right].split]
    retained = [page for page in pages if not excluded[page.name]]
    args.visual_dir.mkdir(parents=True, exist_ok=True)
    examples = render_examples(retained, args.visual_dir)
    darkest = sorted(retained, key=lambda page: page.brightness)[:3]
    contact_sheet(retained, DOC_CLASSES, args.visual_dir / "quality-overview.png", highlighted=darkest)
    render_near_pairs(flagged, page_by_name, args.visual_dir)

    retained_names = {page.name for page in retained}
    by_split = {split: [row for row in rows if row["split"] == split] for split in TARGETS}
    before = {split: coverage(split_rows) for split, split_rows in by_split.items()}
    after = {split: coverage([row for row in split_rows if row["page_hash"] in retained_names])
             for split, split_rows in by_split.items()}
    report = {
        "revision": sample["revision"], "image_bytes": byte_count, "formats": dict(formats),
        "dimensions": dict(Counter(f"{page.size[0]}x{page.size[1]}" for page in decoded)),
        "image_modes": dict(Counter(page.image_mode for page in decoded)),
        "boxes_checked": sum(len(row["annotations"]) for row in rows),
        "excluded": {name: issues for name, issues in excluded.items() if issues},
        "exact_duplicate_groups": [[page.name for page in group] for group in duplicates],
        "near_review_pairs": flagged, "examples": examples,
        "split_sizes": dict(Counter(page.split for page in retained)),
        "coverage_before": before, "coverage_after": after,
        "pixel_sha256": {page.name: page.digest for page in retained},
    }
    args.report.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    summary = {key: report[key] for key in ("image_bytes", "formats", "dimensions", "image_modes", "boxes_checked",
                                           "excluded", "split_sizes", "examples")}
    summary["exact_duplicate_groups"] = len(duplicates)
    summary["cross_split_near_pairs"] = sum(page_by_name[left].split != page_by_name[right].split
                                            for left, right, _ in flagged)
    summary["within_split_near_pairs"] = len(flagged) - summary["cross_split_near_pairs"]
    print(json.dumps(summary, indent=2))
    print("Class | Train | Validation | Test (boxes / pages / documents)")
    for class_id, name in DOC_CLASSES.items():
        cells = [" / ".join(str(value) for value in after[split][class_id]) for split in TARGETS]
        print(f"{name} | {' | '.join(cells)}")


if __name__ == "__main__":
    main()
