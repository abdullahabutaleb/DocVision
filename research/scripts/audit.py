"""Audit a cached DocLayNet sample or complete Roboflow COCO detection ZIP exports."""
import argparse
from collections import Counter, defaultdict
from collections.abc import Callable
from dataclasses import dataclass, field
from hashlib import sha256
from io import BytesIO
from itertools import combinations
import json
from math import isfinite
from pathlib import Path, PurePosixPath
import random
import re
from statistics import median
from zipfile import ZipFile

from PIL import Image, ImageDraw, ImageOps

DOC_CLASSES = dict(enumerate(
    ("Caption", "Footnote", "Formula", "List-item", "Page-footer", "Page-header",
     "Picture", "Section-header", "Table", "Text", "Title"), 1
))
PALETTE = ("#d42e4d", "#006eb8", "#7b2dbc", "#027d61", "#b45900")


@dataclass
class Page:
    name: str
    split: str
    load: Callable[[], bytes]
    labels: list
    known_classes: set
    document: tuple = ()
    source_page: str = ""
    source_name: str = ""
    category: str = ""
    expected_size: tuple = ()
    digest: str = ""
    fingerprint: int = 0
    size: tuple = ()
    image_mode: str = ""
    brightness: float = 0
    boxes: list = field(default_factory=list)
    issues: Counter = field(default_factory=Counter)


def document_sample(cache):
    pages = []
    for batch in sorted(cache.glob("*-*.json")):
        split = batch.name.split("-")[0]
        if split not in {"train", "val", "test"}:
            continue
        for item in json.loads(batch.read_text())["rows"]:
            row = item["row"]
            m = row["metadata"]
            name = f"{split}-{item['row_idx']:05d}.png"
            labels = list(zip(row["category_id"], row["bboxes"], strict=True))
            pages.append(Page(
                name, split, (cache / "images" / name).read_bytes, labels, set(DOC_CLASSES),
                (m["collection"], m["original_filename"]), m["page_hash"], category=m["doc_category"],
                expected_size=(m["coco_width"], m["coco_height"]),
            ))
    if not pages:
        raise ValueError("No DocLayNet viewer rows in cache")
    return pages, DOC_CLASSES


def coco_pages(archive):
    pages, classes = [], {}
    names = set(archive.namelist())
    metadata = {}
    coco_files = sorted(n for n in names if PurePosixPath(n).name == "_annotations.coco.json")
    if not coco_files:
        raise ValueError("Expected a Roboflow COCO ZIP with _annotations.coco.json")
    for name in coco_files:
        folder = PurePosixPath(name).parent
        split_names = {"train": "train", "valid": "val", "val": "val", "test": "test"}
        split = split_names.get(folder.name, "unknown")
        coco = json.loads(archive.read(name))
        local_classes = {c["id"]: c["name"] for c in coco["categories"]}
        metadata[split] = {
            "categories": coco["categories"],
            "licenses": coco.get("licenses", []),
            "image_license_ids": dict(Counter(str(i.get("license")) for i in coco["images"])),
        }
        labels = defaultdict(list)
        image_ids = {image["id"] for image in coco["images"]}
        if len(image_ids) != len(coco["images"]):
            raise ValueError(f"Duplicate COCO image IDs in {name}")
        for a in coco["annotations"]:
            if a["image_id"] not in image_ids:
                raise ValueError(f"Orphan COCO annotation in {name}")
            label = local_classes.get(a["category_id"])
            if label is not None:
                classes[label] = label
            labels[a["image_id"]].append((label, a["bbox"]))
        for image in coco["images"]:
            path = str(folder / PurePosixPath(image["file_name"]))
            source = re.sub(r"\.rf\.[^.]+\.[^.]+$", "", PurePosixPath(path).name)
            pages.append(Page(
                path, split, lambda path=path: archive.read(path),
                labels[image["id"]], set(local_classes.values()), source_name=source,
                expected_size=(image["width"], image["height"]),
            ))
    classes.update({c: c for page in pages for c in page.known_classes})
    listed = {page.name for page in pages}
    image_ext = {".png", ".jpg", ".jpeg", ".webp", ".bmp"}
    unlisted = sorted(n for n in names - listed if PurePosixPath(n).suffix.lower() in image_ext)
    notices = sorted(n for n in names if PurePosixPath(n).name.upper().startswith(
        ("README", "LICENSE", "LICENCE", "NOTICE", "COPYING")
    ) and not n.endswith("/"))
    return pages, classes, {
        "split_metadata": metadata,
        "unlisted_image_files": unlisted, "export_notices": notices,
    }


def valid_box(box, width, height):
    if len(box) != 4 or not all(type(v) in (float, int) and isfinite(v) for v in box):
        return False
    x, y, w, h = box
    epsilon = 0.01
    return min(x, y) >= -epsilon and min(w, h) > 0 and x+w <= width+epsilon and y+h <= height+epsilon


def inspect_page(page):
    try:
        with Image.open(BytesIO(page.load())) as source:
            page.image_mode = source.mode
            image = source.convert("RGB")
    except (OSError, KeyError):
        page.issues["missing_or_unreadable_image"] += 1
        return
    page.size = image.size
    if page.size != page.expected_size:
        page.issues["dimension_mismatch"] += 1
    page.digest = sha256(f"{image.size}".encode() + image.tobytes()).hexdigest()
    grey = image.convert("L")
    small = grey.resize((9, 9), Image.Resampling.LANCZOS)
    px = small.load()
    bits = [px[x, y] > px[x+1, y] for y in range(8) for x in range(8)]
    bits += [px[x, y] > px[x, y+1] for y in range(8) for x in range(8)]
    page.fingerprint = sum(int(bit) << i for i, bit in enumerate(bits))
    hist = grey.resize((64, 64)).histogram()
    page.brightness = sum(i*n for i, n in enumerate(hist)) / sum(hist)
    seen = set()
    for label, box in page.labels:
        if label not in page.known_classes:
            page.issues["unknown_class_rows"] += 1
        elif not valid_box(box, *page.size):
            page.issues["invalid_box_rows"] += 1
        else:
            key = tuple(round(v, 4) for v in box)
            if (label, key) in seen:
                page.issues["repeated_box_rows"] += 1
                continue
            if any((other, key) in seen for other in page.known_classes - {label}):
                page.issues["same_geometry_different_class_rows"] += 1
            seen.add((label, key))
            page.boxes.append((label, tuple(box)))


def group_pages(pages, keys, near_distance=None):
    parent = list(range(len(pages)))

    def find(index):
        while parent[index] != index:
            parent[index] = parent[parent[index]]
            index = parent[index]
        return index

    lookup = {}
    for i, page in enumerate(pages):
        for attr in keys:
            value = getattr(page, attr)
            if value:
                key = attr, value
                parent[find(i)] = find(lookup.setdefault(key, i))
    near_pairs = []
    if near_distance is not None:
        for (i, a), (j, b) in combinations(enumerate(pages), 2):
            distance = (a.fingerprint ^ b.fingerprint).bit_count()
            if a.digest != b.digest and distance <= near_distance:
                parent[find(i)] = find(j)
                near_pairs.append((a.name, b.name, distance))
    groups = defaultdict(list)
    for i, page in enumerate(pages):
        groups[find(i)].append(page)
    return list(groups.values()), near_pairs


def distribution(pages, classes):
    boxes = Counter(classes.values())
    images = boxes.copy()
    for label in boxes:
        boxes[label] = images[label] = 0
    for page in pages:
        labels = [classes[label] for label, _ in page.boxes if label in classes]
        boxes.update(labels)
        images.update(set(labels))
    return {"images": len(pages), "boxes": sum(boxes.values()),
            "per_class": {label: {"boxes": boxes[label], "images": images[label]} for label in boxes}}


def split_distribution(pages, classes):
    return {split: distribution([p for p in pages if p.split == split], classes)
            for split in sorted({p.split for p in pages})}


def cross_split(groups):
    return [[p.name for p in group] for group in groups
            if len({p.split for p in group if p.split != "unknown"}) > 1]


def contact_sheet(pages, classes, output, highlighted=()):
    rng = random.Random(73)
    shuffled = sorted(pages, key=lambda p: p.name)
    rng.shuffle(shuffled)
    chosen = list(highlighted)
    seen = {p.document or p.name for p in chosen}
    for category in sorted({p.category for p in pages}):
        for p in [page for page in shuffled if page.category == category]:
            key = p.document or p.name
            if key in seen or sum(q.category == category for q in chosen) >= (4 if category else 24):
                continue
            seen.add(key)
            chosen.append(p)
    chosen = chosen[:24]
    if not chosen:
        return []
    w, h = 300, 323
    sheet = Image.new("RGB", (w*4, h*((len(chosen)+3)//4)), "white")
    draw = ImageDraw.Draw(sheet)
    for i, p in enumerate(chosen):
        with Image.open(BytesIO(p.load())) as source:
            image = ImageOps.contain(source.convert("RGB"), (w-8, h-26))
        x, y = (i%4)*w+4, (i//4)*h
        sheet.paste(image, (x, y+20))
        caption = p.name.rsplit("/", 1)[-1][:25]
        draw.text((x, y+3), f"{p.split} {caption} {p.category[:19]}", fill="black")
        sx, sy = image.width/p.size[0], image.height/p.size[1]
        for label, (bx, by, bw, bh) in p.boxes:
            color = PALETTE[list(classes).index(label)%len(PALETTE)]
            left, top = x+bx*sx, y+20+by*sy
            draw.rectangle((left, top, left+bw*sx, top+bh*sy), outline=color, width=1)
            draw.text((left+1, top), classes[label], fill=color, stroke_width=1, stroke_fill="white")
    sheet.save(output)
    return [page.name for page in chosen]


def audit(pages, classes, near_distance, sheet=None, focus=()):
    for page in pages:
        inspect_page(page)
    decoded = [p for p in pages if p.digest]
    exact, _ = group_pages(decoded, ("digest",))
    source_keys = ("digest", "source_page")
    originals, _ = group_pages(decoded, source_keys)
    potential, pairs = group_pages(decoded, (*source_keys, "source_name"), near_distance)
    rf_stems, _ = group_pages(decoded, ("source_name",))
    document_groups = defaultdict(list)
    for p in decoded:
        if p.document:
            document_groups[p.document].append(p)
    multi_split_groups = [group for group in potential if len({p.split for p in group}) > 1]
    crossed = {p.name for group in multi_split_groups for p in group}
    usable = {"dimension_mismatch", "unknown_class_rows", "invalid_box_rows", "same_geometry_different_class_rows"}
    keep = []
    for group in potential:
        eligible = [p for p in group if p.boxes and not p.issues.keys() & usable and p.name not in crossed]
        if eligible:
            keep.append(min(eligible, key=lambda p: (sum(p.issues.values()), p.name)))
    focus_ids = {label for label, name in classes.items() if name in focus}
    selected = [p for p in keep if any(label in focus_ids for label, _ in p.boxes)]
    visual_review_pages = []
    if sheet:
        decoded_by_name = {p.name: p for p in decoded}
        near_names = dict.fromkeys(name for a, b, _ in pairs for name in (a, b))
        flagged = [decoded_by_name[n] for n in list(near_names)[:6]]
        if decoded and any(p.source_name for p in decoded):
            flagged.extend(p for p in decoded if re.search(
                r"istock|shutterstock|adobestock|gettyimages|dreamstime|alamy", p.source_name, re.I
            ) and p not in flagged)
            flagged = flagged[:12]
        if decoded and all(p.document for p in decoded):
            darkest = min(decoded, key=lambda p: p.brightness)
            if darkest not in flagged:
                flagged.append(darkest)
        visual_review_pages = contact_sheet(decoded, classes, sheet, flagged)
    issues = Counter()
    for p in pages:
        issues.update(p.issues)
    return {
        "rows_or_export_records": len(pages), "decoded_images": len(decoded),
        "raw_annotation_rows": sum(len(p.labels) for p in pages),
        "images_without_valid_boxes": sum(not p.boxes for p in decoded),
        "exact_unique_labelled_images": sum(any(p.boxes for p in group) for group in exact),
        "raw": distribution(decoded, classes),
        "raw_by_split": split_distribution(decoded, classes),
        "images_by_split": dict(Counter(p.split for p in decoded)),
        "dimensions": dict(Counter(f"{p.size[0]}x{p.size[1]}" for p in decoded)),
        "image_modes": dict(Counter(p.image_mode for p in decoded)),
        "darkest_page": min(decoded, key=lambda p: p.brightness).name if decoded else None,
        "visual_review_pages": visual_review_pages,
        "mean_grayscale_per_image_min_median_max": (
            [round(f(p.brightness for p in decoded), 2) for f in (min, median, max)] if decoded else []
        ),
        "source_categories": dict(Counter(p.category for p in decoded if p.category)),
        "source_categories_by_split": {s: dict(Counter(p.category for p in decoded
                                                         if p.split == s and p.category))
                                       for s in sorted({p.split for p in decoded})},
        "source_documents": len(document_groups),
        "source_documents_by_split": {s: len({p.document for p in decoded if p.split == s and p.document})
                                      for s in sorted({p.split for p in decoded})},
        "issues": dict(issues), "issue_examples": {p.name: dict(p.issues) for p in pages if p.issues},
        "unique_exact_pixels": len(exact), "exact_cross_split": cross_split(exact),
        "unique_pixels_or_source_page": len(originals), "source_page_cross_split": cross_split(originals),
        "source_document_cross_split": cross_split(document_groups.values()),
        "roboflow_filename_candidate_groups": [[p.name for p in g] for g in rf_stems if len(g) > 1],
        "roboflow_filename_cross_split": cross_split(rf_stems),
        "near_distance": near_distance, "near_pair_count": len(pairs), "near_pairs": pairs,
        "near_and_exact_cross_split": cross_split(potential),
        "conservative_usable": distribution(keep, classes), "conservative_by_split": split_distribution(keep, classes),
        "proposed_classes_usable": distribution(selected, {key: classes[key] for key in focus_ids}) if focus else {},
        "proposed_classes_usable_by_split": (
            split_distribution(selected, {key: classes[key] for key in focus_ids}) if focus else {}
        ),
        "proposed_classes_manifest": [p.name for p in selected],
        "conservative_manifest": [{"page": p.name, "split": p.split, "document": p.document,
                                   "source_page": p.source_page, "category": p.category} for p in keep],
    }


def box_iou(box_a, box_b):
    ax, ay, aw, ah = box_a
    bx, by, bw, bh = box_b
    w = max(0, min(ax + aw, bx + bw) - max(ax, bx))
    h = max(0, min(ay + ah, by + bh) - max(ay, by))
    return w * h / (aw * ah + bw * bh - w * h)


def condition(label):
    return {"damaged": "damaged", "normal": "normal", "no damaged": "normal",
            "nodamaged": "normal"}.get(label.casefold())


def compare(a, b, distance, sheet=None, classes=None):
    a = [p for p in a if p.digest]
    b = [p for p in b if p.digest]
    fingerprints = defaultdict(list)
    stems = defaultdict(list)
    for p in b:
        fingerprints[p.digest].append(p)
        if p.source_name:
            stems[p.source_name].append(p)
    identical = [(p, q) for p in a for q in fingerprints[p.digest]]
    same_name = [(p, q) for p in a if p.source_name for q in stems[p.source_name]]
    exact = [(p.name, q.name) for p, q in identical]
    conflicting = [(p, q) for p, q in identical if any(
        condition(al) and condition(bl) and condition(al) != condition(bl) and box_iou(ab, bb) >= 0.8
        for al, ab in p.boxes for bl, bb in q.boxes
    )]
    if sheet and conflicting:
        pairs = sorted(conflicting, key=lambda pair: (pair[0].split == pair[1].split,
                                                      pair[0].name, pair[1].name))[:8]
        specimens = [p for pair in pairs for p in pair]
        contact_sheet(specimens, classes, sheet, specimens)
    # shortcut: perceptual hashes do not catch large crops, verify filename and acquisition groups before pooling.
    near = [(p, q, d) for p in a for q in b if p.digest != q.digest
            if (d := (p.fingerprint ^ q.fingerprint).bit_count()) <= distance]
    return {
        "exact_pairs": exact, "exact_shared_distinct_pixels": len({p.digest for p, _ in identical}),
        "exact_cross_split_pairs": sum(p.split != q.split for p, q in identical),
        "exact_conflicting_condition_pairs": [(p.name, q.name) for p, q in conflicting],
        "same_source_filename_pairs": len(same_name),
        "shared_source_filenames": len({p.source_name for p, _ in same_name}),
        "near_cross_split_pairs": sum(p.split != q.split for p, q, _ in near),
        "near_pairs_for_review": [(p.name, q.name, d) for p, q, d in near],
    }


def self_test():
    image = BytesIO()
    Image.new("RGB", (16, 16), "white").save(image, format="PNG")
    archive_bytes = BytesIO()
    with ZipFile(archive_bytes, "w") as archive:
        for split, counts in (("train", 2), ("valid", 1)):
            filename = f"box.rf.{split}.png"
            archive.writestr(f"{split}/{filename}", image.getvalue())
            archive.writestr(f"{split}/_annotations.coco.json", json.dumps({
                "images": [{"id": 1, "file_name": filename, "width": 16, "height": 16}],
                "categories": [{"id": 0, "name": "Damaged"}],
                "annotations": [
                    {"image_id": 1, "category_id": 0, "bbox": [1, 1, 5, 5]} for _ in range(counts)
                ],
            }))
    with ZipFile(archive_bytes) as archive:
        pages, classes, export = coco_pages(archive)
        result = audit(pages, classes, 4)
        assert result["raw"]["per_class"]["Damaged"] == {"boxes": 2, "images": 2}
        assert result["issues"] == {"repeated_box_rows": 1}
        assert result["unique_exact_pixels"] == 1 and len(result["exact_cross_split"]) == 1
        assert len(result["roboflow_filename_cross_split"]) == 1
        assert result["conservative_usable"]["images"] == 0
        assert not export["unlisted_image_files"]
        assert len(compare(pages, pages, 4)["exact_pairs"]) == 4
        opposite = Page("test/box.png", "test", image.getvalue,
                        [("Normal", [1, 1, 5, 5])], {"Normal"}, expected_size=(16, 16))
        inspect_page(opposite)
        comparison = compare(pages, [opposite], 4)
        assert len(comparison["exact_conflicting_condition_pairs"]) == 2
        assert comparison["exact_cross_split_pairs"] == 2
    print("Synthetic COCO ZIP and cross-split leakage self-check passed.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("format", choices=["doclaynet", "roboflow", "self-test"])
    parser.add_argument("input", type=Path, nargs="?")
    parser.add_argument("--compare", type=Path, help="Second complete Roboflow COCO ZIP")
    parser.add_argument("--sheet", type=Path, help="Write annotated inspection contact sheet")
    parser.add_argument("--compare-sheet", type=Path, help="Write pairs of identical images with conflicting labels")
    parser.add_argument("--near", type=int, default=4, help="Maximum Hamming distance on 128-bit dHash")
    args = parser.parse_args()
    assert valid_box((0, 0, 10, 15), 10, 15) and not valid_box((0, 0, 11, 15), 10, 15)
    assert not valid_box((float("nan"), 0, 1, 1), 10, 15)
    if args.format == "self-test":
        self_test()
        return
    if args.input is None:
        parser.error("input is required for dataset audits")
    if args.compare_sheet and not args.compare:
        parser.error("--compare-sheet requires --compare")
    if not 0 <= args.near <= 128:
        parser.error("--near must be between 0 and 128")
    if args.format == "doclaynet":
        if args.compare:
            parser.error("--compare requires Roboflow ZIPs")
        pages, classes = document_sample(args.input)
        result = audit(pages, classes, args.near, args.sheet, ("Text", "Table"))
        hub = json.loads((args.input / "hub.json").read_text())
        viewer = json.loads((args.input / "viewer-size.json").read_text())
        result["source_metadata"] = {
            "sample_image_bytes": sum(p.stat().st_size for p in (args.input / "images").glob("*.png")),
            "hub_revision": hub["sha"],
            "card_split_sum": sum(s["num_examples"] for s in hub["cardData"]["dataset_info"]["splits"]),
            "card_splits": {s["name"]: s["num_examples"]
                                                       for s in hub["cardData"]["dataset_info"]["splits"]},
            "viewer_partial": viewer["partial"],
            "viewer_splits": {s["split"]: {"rows": s["num_rows"], "estimated": s["estimated_num_rows"]}
                              for s in viewer["size"]["splits"]},
        }
    else:
        with ZipFile(args.input) as archive:
            pages, classes, export = coco_pages(archive)
            export["archive_bytes"] = args.input.stat().st_size
            result = {"export": export, "audit": audit(pages, classes, args.near, args.sheet)}
            if args.compare:
                with ZipFile(args.compare) as other:
                    others, other_classes, other_export = coco_pages(other)
                    other_export["archive_bytes"] = args.compare.stat().st_size
                    result["second_export"] = other_export
                    result["second_audit"] = audit(others, other_classes, args.near)
                    result["between_exports"] = compare(
                        pages, others, args.near, args.compare_sheet, classes | other_classes
                    )
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
