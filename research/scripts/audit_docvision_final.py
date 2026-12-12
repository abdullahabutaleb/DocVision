"""Audit the frozen E05 Final Test from archived predictions, without inference."""

import argparse
import csv
import io
import json
from collections import Counter
from hashlib import sha256
from itertools import chain
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps


def digest(payload):
    return sha256(payload).hexdigest()


def table(container, name):
    return list(csv.DictReader(container.read(name).decode().splitlines()))


def save_table(destination, rows):
    with destination.open("x", newline="", encoding="utf-8") as stream:
        writer = csv.DictWriter(stream, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)


def boxes(raw, columns):
    entries = np.loadtxt(io.BytesIO(raw), ndmin=2) if raw.strip() else np.empty((0, columns))
    assert entries.shape[1] == columns and np.isfinite(entries).all()
    assert np.isin(entries[:, 0], range(11)).all()
    return entries


def corners(rows):
    center, half = rows[:, 1:3], rows[:, 3:5] / 2
    return np.column_stack((center - half, center + half))


def overlaps(pred, truth):
    a, b = corners(pred), corners(truth)
    low = np.maximum(a[:, None, :2], b[None, :, :2])
    high = np.minimum(a[:, None, 2:], b[None, :, 2:])
    area = np.maximum(high - low, 0).prod(axis=2)
    union = (a[:, 2:] - a[:, :2]).prod(1)[:, None] + (b[:, 2:] - b[:, :2]).prod(1) - area
    return np.divide(area, union, out=np.zeros_like(area), where=union > 0)


def matches(pred, truth, iou, threshold, confidence, *, same_class=True, strict=False):
    """Return a prediction-to-truth map in descending confidence order."""
    found = np.full(len(pred), -1, dtype=int)
    available = np.ones(len(truth), dtype=bool)
    for i in np.argsort(-pred[:, 5], kind="stable"):
        score = pred[i, 5]
        if score < confidence or (strict and score == confidence):
            break
        valid = available & (iou[i] > threshold if strict else iou[i] >= threshold)
        if same_class:
            valid &= truth[:, 0] == pred[i, 0]
        candidates = np.flatnonzero(valid)
        if candidates.size:
            j = candidates[iou[i, candidates].argmax()]
            found[i] = j
            available[j] = False
    return found


def strongest(iou, options):
    indices = np.flatnonzero(options)
    return int(indices[iou[indices].argmax()]) if len(indices) else None


def diagnose(pred, truth, iou, fixed, conf, threshold):
    """Classify unmatched boxes by visible overlap evidence at this operating point."""
    high = pred[:, 5] >= conf
    target_matched = np.isin(np.arange(len(truth)), fixed[fixed >= 0])
    for i in np.flatnonzero(high):
        if fixed[i] >= 0:
            yield "TP", "correct", int(i), int(fixed[i])
            continue
        same = truth[:, 0] == pred[i, 0]
        good = iou[i] >= threshold
        close = (iou[i] >= 0.10) & ~good
        rules = (("duplicate", same & good & target_matched), ("classification", ~same & good),
                 ("localization", same & close), ("class_and_location", ~same & close))
        for label, options in rules:
            j = strongest(iou[i], options)
            if j is not None:
                yield "FP", label, int(i), j
                break
        else:
            yield "FP", "unmatched_region", int(i), None
    for j in np.flatnonzero(~target_matched):
        same = pred[:, 0] == truth[j, 0]
        good = iou[:, j] >= threshold
        close = (iou[:, j] >= 0.10) & ~good
        rules = (("matching_competition", high & same & good), ("classification", high & ~same & good),
                 ("low_confidence", ~high & same & good), ("localization", high & same & close),
                 ("class_and_location", high & ~same & close))
        for label, options in rules:
            i = strongest(iou[:, j], options)
            if i is not None:
                yield "FN", label, i, int(j)
                break
        else:
            yield "FN", "no_qualifying_prediction", None, int(j)


def calc_ap(detections, num_truth):
    """Rebuild the pinned Ultralytics AP and max-mean-F1 curves from rounded TXT."""
    conf_grid = np.linspace(0, 1, 1000)
    ap_grid = np.linspace(0, 1, 101)
    integrate = np.trapezoid if hasattr(np, "trapezoid") else np.trapz
    precision, recall = [], []
    results = []
    for cls, count in enumerate(num_truth):
        entries = detections[detections[:, 0] == cls]
        entries = entries[np.argsort(-entries[:, 1])]
        hit = entries[:, 2:].cumsum(0)
        missed = (1 - entries[:, 2:]).cumsum(0)
        r = hit / count
        p = hit / (hit + missed + 1e-16)
        precision.append(np.interp(-conf_grid, -entries[:, 1], p[:, 0], left=1) if len(entries) else np.zeros(1000))
        recall.append(np.interp(-conf_grid, -entries[:, 1], r[:, 0], left=0) if len(entries) else np.zeros(1000))
        aps = []
        for x, y in zip(r.T, p.T, strict=True):
            rec = np.r_[0, x, x[-1] if x.size else 1, 1]
            envelope = np.maximum.accumulate(np.r_[1, y, 0, 0][::-1])[::-1]
            aps.append(integrate(np.interp(ap_grid, rec, envelope), ap_grid) if x.size else 0)
        results.append(aps)
    p, r = np.asarray(precision), np.asarray(recall)
    f1 = (2 * p * r / (p + r + 1e-16)).mean(0)
    width = round(len(f1) * 0.1 * 2) // 2 + 1
    edge = np.ones(width // 2)
    smooth = np.convolve(np.r_[edge * f1[0], f1, edge * f1[-1]], np.ones(width) / width, mode="valid")
    point = smooth.argmax()
    ap = np.asarray(results)
    return dict(mAP50=float(ap[:, 0].mean()), mAP95=float(ap.mean()),
                Precision=float(p[:, point].mean()), Recall=float(r[:, point].mean()),
                confidence_at_mean_f1=float(conf_grid[point])), ap


def external_case(page, pred, truth, iou, names, kind, label, i, j):
    return {
        "page_hash": page["page_hash"], "document": page["document"][-1],
        "document_category": page["doc_category"], "outcome": kind, "evidence": label,
        "pred_index": i, "ground_truth_index": j,
        "predicted": names[int(pred[i, 0])] if i is not None else "",
        "actual": names[int(truth[j, 0])] if j is not None else "",
        "confidence": float(pred[i, 5]) if i is not None else "",
        "iou": float(iou[i, j]) if i is not None and j is not None else "",
        "pred_xyxy": json.dumps(corners(pred[i:i+1])[0].tolist()) if i is not None else "",
        "truth_xyxy": json.dumps(corners(truth[j:j+1])[0].tolist()) if j is not None else "",
    }


def analyze(dataset, results, weights, lock_bytes):
    assert all(archive.testzip() is None for archive in (dataset, results, weights))
    assert results.read("evaluation_lock.json") == dataset.read("evaluation_lock.json") == lock_bytes
    manifest_bytes = dataset.read("manifest.json")
    assert results.read("test_manifest.json") == manifest_bytes
    lock, manifest = json.loads(lock_bytes), json.loads(manifest_bytes)
    locked_weight = digest(weights.read(lock["checkpoint_member"]))
    assert locked_weight == lock["weight_sha256"]
    summary, = table(results, "test_summary.csv")
    assert (summary["model"], summary["split"], summary["gpu"], summary["ultralytics"]) == (
        "E05", lock["eval"]["split"], lock["eval"]["gpu"], lock["eval"]["ultralytics"])
    assert int(summary["imgsz"]) == lock["eval"]["imgsz"]
    assert summary["weight_sha256"] == locked_weight
    assert summary["test_manifest_sha256"] == digest(manifest_bytes)
    assert summary["eval_lock_sha256"] == manifest["eval_lock_sha256"] == digest(lock_bytes)
    names = [manifest["classes"][str(i + 1)] for i in range(11)]
    pages = manifest["pages"]
    assert len(pages) == len({tuple(p["document"]) for p in pages}) == 40
    keys = {p["page_hash"] for p in pages}
    exported = {Path(n).stem: n for n in results.namelist() if n.startswith("evaluation_640/labels/") and n.endswith(".txt")}
    assert set(exported) == keys
    per_class = {r["class"]: r for r in table(results, "per_class_metrics.csv")}
    per_page = {r["page_hash"]: r for r in table(results, "per_page_errors.csv")}
    assert set(per_page) == keys and list(per_class) == names
    conf, threshold = lock["fixed_recall"]["confidence_min"], lock["fixed_recall"]["iou_min"]
    matrix, counts, pred_data, events = np.zeros((12, 12), dtype=int), np.zeros((3, 11), dtype=int), [], []
    support, correct, accepted = counts
    for page in sorted(pages, key=lambda p: p["page_hash"]):
        key = page["page_hash"]
        image_raw = dataset.read(f"images/test/{key}.png")
        label_raw = dataset.read(f"labels/test/{key}.txt")
        assert digest(image_raw) == page["image_file_sha256"] and digest(label_raw) == page["label_sha256"]
        with Image.open(io.BytesIO(image_raw)) as im:
            assert im.mode == "RGB" and im.size == (page["width"], page["height"])
            assert digest(f"{im.size}".encode() + im.tobytes()) == page["pixel_sha256"]
        pred, truth = boxes(results.read(exported[key]), 6), boxes(label_raw, 5)
        assert len(truth) == len(page["annotations"])
        assert np.all(pred[:, 5] >= lock["eval"]["conf"] - 1e-9)
        a, b = pred[:, 0].astype(int), truth[:, 0].astype(int)
        iou = overlaps(pred, truth)
        fixed = matches(pred, truth, iou, threshold, conf)
        eligible = pred[:, 5] >= conf
        tp = int((fixed >= 0).sum())
        facts = dict(ground_truth_boxes=len(truth), exported_predictions=len(pred),
                     predictions_at_conf025=int(eligible.sum()), TP=tp, FP=int(eligible.sum()) - tp, FN=len(truth) - tp)
        assert all(int(per_page[key][k]) == n for k, n in facts.items()), key
        support += np.bincount(b, minlength=11)
        correct += np.bincount(a[fixed >= 0], minlength=11)
        accepted += np.bincount(a[eligible], minlength=11)
        events.extend(external_case(page, pred, truth, iou, names, *e) for e in diagnose(pred, truth, iou, fixed, conf, threshold))
        cm = matches(pred, truth, iou, threshold, lock["eval"]["conf"], same_class=False, strict=True)
        for i in np.flatnonzero(pred[:, 5] > lock["eval"]["conf"]):
            matrix[a[i], b[cm[i]] if cm[i] >= 0 else 11] += 1
        np.add.at(matrix[11], b[~np.isin(np.arange(len(truth)), cm[cm >= 0])], 1)
        hits = [matches(pred, truth, iou, t, 0) >= 0 for t in np.linspace(0.5, 0.95, 10)]
        pred_data.append(np.column_stack((pred[:, 0], pred[:, 5], *hits)))
    fp, fn = accepted - correct, support - correct
    assert support.sum() == int(summary["boxes"]) == 674 and int(summary["images"]) == int(summary["documents"]) == 40
    measured = dict(
        tp=int(correct.sum()), fp=int(fp.sum()), fn=int(fn.sum()),
        micro_precision=float(correct.sum()/accepted.sum()), micro_recall=float(correct.sum()/support.sum()),
        macro_recall=float((correct/support).mean()), micro_f1=float(2*correct.sum()/(accepted.sum() + support.sum())),
    )
    assert np.isclose(measured["micro_recall"], float(summary["micro_recall_conf025_iou050"]))
    assert np.isclose(measured["macro_recall"], float(summary["macro_recall_conf025_iou050"]))
    ap_summary, ap = calc_ap(np.concatenate(pred_data), support)
    assert np.isclose(ap_summary["Precision"], float(summary["Precision"]), rtol=0, atol=1e-7)
    assert np.isclose(ap_summary["Recall"], float(summary["Recall"]), rtol=0, atol=1e-7)
    class_table = []
    for i, name in enumerate(names):
        reported = per_class[name]
        assert (int(reported["boxes"]), int(reported["TP"]), int(reported["FP"]), int(reported["FN"])) == (
            support[i], correct[i], fp[i], fn[i])
        assert np.isclose(float(reported["Recall@0.25"]), correct[i] / support[i])
        assert np.isclose(float(reported["AP50"]), ap[i, 0], rtol=0, atol=1e-12)
        assert np.isclose(float(reported["AP50-95"]), ap[i].mean(), rtol=0, atol=1e-12)
        class_table.append(dict(
            name=name, boxes=int(support[i]), AP50=float(reported["AP50"]), AP50_95=float(reported["AP50-95"]),
            AP50_rebuilt=float(ap[i, 0]), AP50_95_rebuilt=float(ap[i].mean()),
            TP=int(correct[i]), FP=int(fp[i]), FN=int(fn[i]),
            precision_fixed=float(correct[i]/accepted[i]) if accepted[i] else 0.0,
            recall_fixed=float(correct[i]/support[i]),
        ))
    assert np.isclose(float(summary["mAP50"]), np.mean([r["AP50"] for r in class_table]))
    assert np.isclose(float(summary["mAP50-95"]), np.mean([r["AP50_95"] for r in class_table]))
    labels = names + ["background"]
    original_matrix = table(results, "confusion_matrix.csv")
    assert [r["predicted"] for r in original_matrix] == labels
    recorded = np.array([[float(row[c]) for c in labels] for row in original_matrix]).astype(int)
    assert np.array_equal(recorded[:, :11].sum(0), support)
    assert np.array_equal(matrix, recorded)
    cross = sorted(
        ((int(recorded[i, j]), names[j], names[i]) for i in range(11) for j in range(11)
         if i != j and recorded[i, j]), reverse=True,
    )
    classes_counts = Counter((e["outcome"], (e["predicted"] if e["outcome"] == "FP" else e["actual"]), e["evidence"])
                             for e in events if e["outcome"] != "TP")
    assert sum(n for (kind, _, _), n in classes_counts.items() if kind == "FP") == measured["fp"]
    assert sum(n for (kind, _, _), n in classes_counts.items() if kind == "FN") == measured["fn"]
    detail = dict(
        source=summary, fixed=measured, rebuilt_from_txt=ap_summary,
        confusion=dict(
            recorded_total=int(recorded.sum()), rebuilt_total=int(matrix.sum()),
            absolute_cell_difference=int(np.abs(recorded-matrix).sum()),
            different_cells=int((recorded!=matrix).sum()), diagonal=int(recorded[:11,:11].trace()),
            mislabeled=int(recorded[:11,:11].sum()-recorded[:11,:11].trace()),
            no_gt_match=int(recorded[:11,11].sum()), unmatched_truth=int(recorded[11,:11].sum()),
            top_off_diagonal=cross[:12],
        ),
        failure_counts={kind: dict(Counter(e["evidence"] for e in events if e["outcome"] == kind)) for kind in ("FP","FN")},
    )
    return detail, class_table, events, classes_counts, labels, matrix


def example_sheet(dataset, events, output):
    def select(kind, evidence, target="", prefer=""):
        pool = [e for e in events if (e["outcome"], e["evidence"]) == (kind, evidence)
                and (not target or target in (e["actual"], e["predicted"]))]
        return max(pool, key=lambda e: (prefer == e["predicted"], float(e["iou"] or 0), float(e["confidence"] or 0)), default=None)

    cases = [
        ("Correct table detection", select("TP", "correct", "Table")),
        ("Wrong class", select("FP", "classification", "Text", "List-item")),
        ("Localization error", select("FP", "localization", "Formula") or select("FP", "localization")),
        ("Footnote missed", select("FN", "low_confidence", "Footnote") or
         next(e for e in events if e["outcome"] == "FN" and e["actual"] == "Footnote")),
        ("Duplicate prediction", select("FP", "duplicate", "List-item") or select("FP", "duplicate")),
        ("Unmatched prediction", select("FP", "unmatched_region", "Text") or select("FP", "unmatched_region")),
    ]
    assert all(event is not None for _, event in cases)
    width, height, gap, head = 660, 420, 18, 110
    sheet = Image.new("RGB", (2*width+3*gap, 3*height+4*gap+head), "#e9eef5")
    draw = ImageDraw.Draw(sheet)
    font_dir = Path("/usr/share/fonts/truetype/dejavu")
    font = ImageFont.truetype(str(font_dir/"DejaVuSans.ttf"), 18)
    title_font = ImageFont.truetype(str(font_dir/"DejaVuSans-Bold.ttf"), 33)
    card_font = ImageFont.truetype(str(font_dir/"DejaVuSans-Bold.ttf"), 22)
    draw.text((gap, 19), "DocVision | Final Test examples", font=title_font, fill="#122542")
    draw.text((gap, 66), "Teal: ground truth    Orange: prediction    Blue: matched prediction in the duplicate example",
              font=font, fill="#263953")
    meta = []
    for j, (title, event) in enumerate(cases):
        left = gap+(j%2)*(width+gap)
        top = head+gap+(j//2)*(height+gap)
        draw.rounded_rectangle((left, top, left+width, top+height), radius=10, fill="white")
        draw.text((left+16, top+12), title, font=card_font, fill="#122542")
        with Image.open(io.BytesIO(dataset.read(f"images/test/{event['page_hash']}.png"))) as source:
            source = source.convert("RGB")
            regions = [(json.loads(event[k]), color) for k, color in
                       (("truth_xyxy","#006d67"), ("pred_xyxy","#c35c00")) if event[k]]
            primary = None
            if event["evidence"] == "duplicate":
                primary = next(e for e in events if e["outcome"] == "TP"
                               and e["page_hash"] == event["page_hash"]
                               and e["ground_truth_index"] == event["ground_truth_index"])
                regions.insert(1, (json.loads(primary["pred_xyxy"]), "#325bcf"))
            x1 = min(b[0] for b, _ in regions)*source.width
            y1 = min(b[1] for b, _ in regions)*source.height
            x2 = max(b[2] for b, _ in regions)*source.width
            y2 = max(b[3] for b, _ in regions)*source.height
            xpad, ypad = max(48,(x2-x1)*.14),max(43,(y2-y1)*.14)
            region=(max(0,int(x1-xpad)),max(0,int(y1-ypad)),min(source.width,int(x2+xpad)+1),min(source.height,int(y2+ypad)+1))
            crop = source.crop(region)
            scaled = ImageOps.contain(crop, (width-32,height-105), Image.Resampling.LANCZOS)
            px, py = left+(width-scaled.width)//2,top+53+(height-105-scaled.height)//2
            sheet.paste(scaled,(px,py))
            sx,sy=scaled.width/crop.width,scaled.height/crop.height
            for box,color in regions:
                x,y,r,b=box
                coords=(px+(x*source.width-region[0])*sx,py+(y*source.height-region[1])*sy,
                        px+(r*source.width-region[0])*sx,py+(b*source.height-region[1])*sy)
                if color == "#006d67":
                    draw.rectangle((coords[0]-2,coords[1]-2,coords[2]+2,coords[3]+2),outline=color,width=2)
                else:
                    draw.rectangle(coords,outline=color,width=2)
        score=f"{event['confidence']:.3f}" if event["confidence"]!="" else "—"
        iou=f"{event['iou']:.3f}" if event["iou"]!="" else "—"
        actual,predicted=event["actual"] or "—",event["predicted"] or "—"
        draw.text((left+16,top+height-46),
                  f"GT {actual}   ·   Pred {predicted}   ·   conf {score}   ·   IoU {iou}",
                  font=font,fill="#263953")
        page_caption = f"Page {event['page_hash'][:12]}"
        if primary:
            page_caption += f"   ·   Matched prediction: conf {primary['confidence']:.3f}, IoU {primary['iou']:.3f}"
        draw.text((left+16,top+height-25),page_caption,font=font,fill="#465a70")
        meta.append(dict(example=title,**event,matched_pred_index=primary["pred_index"] if primary else ""))
    sheet.save(output/"examples.png")
    save_table(output/"example_details.csv",meta)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--test-data", required=True, type=Path)
    parser.add_argument("--results", required=True, type=Path)
    parser.add_argument("--weights", required=True, type=Path)
    parser.add_argument("--lock", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=False)
    with ZipFile(args.test_data) as data, ZipFile(args.results) as results, ZipFile(args.weights) as weights:
        detail, classes, events, breakdown, names, matrix = analyze(data, results, weights, args.lock.read_bytes())
        detail["archive_sha256"] = digest(args.results.read_bytes())
        detail["test_data_sha256"] = digest(args.test_data.read_bytes())
        detail["weight_bundle_sha256"] = digest(args.weights.read_bytes())
        save_table(args.output/"per_class_audit.csv", classes)
        save_table(args.output/"box_audit.csv", events)
        save_table(args.output/"error_breakdown.csv", [
            {"outcome": kind, "class": name, "evidence": reason, "count": count}
            for (kind, name, reason), count in sorted(breakdown.items())
        ])
        save_table(args.output/"confusion_matrix_rebuilt.csv", [
            dict(predicted=name, **dict(zip(names, map(int, row), strict=True)))
            for name,row in zip(names,matrix,strict=True)
        ])
        for name in ("confusion_matrix.png", "confusion_matrix_normalized.png"):
            payload = results.read(f"evaluation_640/{name}")
            with Image.open(io.BytesIO(payload)) as image:
                image.verify()
            (args.output/name).write_bytes(payload)
        example_sheet(data, events, args.output)
        (args.output/"audit.json").write_text(json.dumps(detail, indent=2) + "\n")
    print(json.dumps(detail, indent=2))


if __name__ == "__main__":
    main()
