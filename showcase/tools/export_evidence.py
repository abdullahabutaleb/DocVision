"""Export DocVision's archived evidence for the local research showcase."""

import argparse
from base64 import b64decode
from collections import Counter, defaultdict
import csv
from hashlib import file_digest, sha256
from io import BytesIO, StringIO
import json
from pathlib import Path
from zipfile import ZipFile

from PIL import Image

PROJECT = Path(__file__).resolve().parents[2]
SITE = PROJECT / "showcase/site"
TEST_PAGES = (
    ("UK statutory instrument", "074b42c5093f46ea948711f38b3469a7fef5b0f1913baf954c0167f6265e9389"),
    ("Government tender", "0c2d01f16f7e8fabb59a55e9e77a1f473c3f1ad26c93af66d36573fac3045738"),
    ("Scientific article", "206d97741c6ccb32764f6a8799e637c8fcf83f0bef446ef57bf2ddc448d7c1c5"),
)
PREPROCESSING_PAGE = "b7e80c27d031fa731ec7f83abf5a748748faf9cbd5ef6ee57277a2c69c9623bf"


def require_hash(path, expected):
    with path.open("rb") as stream:
        if file_digest(stream, "sha256").hexdigest() != expected:
            raise ValueError(f"Unexpected SHA-256: {path.name}")


def read_table(archive, name):
    return list(csv.DictReader(StringIO(archive.read(name).decode("utf-8-sig"))))


def notebook_png(notebook, title):
    cell = next(cell for cell in notebook["cells"] if "".join(cell["source"]).startswith(title))
    png = next(output["data"]["image/png"] for output in cell["outputs"]
               if "image/png" in output.get("data", {}))
    return Image.open(BytesIO(b64decode("".join(png))))


def coverage(manifest, split):
    pages = [page for page in manifest["pages"] if page["split"] == split]
    boxes = Counter()
    page_counts = Counter()
    documents = defaultdict(set)
    for page in pages:
        classes_in_page = [str(annotation[0]) for annotation in page["annotations"]]
        boxes.update(classes_in_page)
        page_counts.update(set(classes_in_page))
        for class_id in set(classes_in_page):
            documents[class_id].add(tuple(page["document"]))
    return {
        "pages": len(pages),
        "boxes": sum(boxes.values()),
        "documents": len({tuple(page["document"]) for page in pages}),
        "classes": [{"name": name, "boxes": boxes[k], "pages": page_counts[k], "documents": len(documents[k])}
                    for k, name in manifest["classes"].items()],
    }


def read_boxes(archive, name, predictions=False):
    boxes = []
    for line in archive.read(name).decode().splitlines():
        if not line.strip():
            continue
        class_id, x, y, w, h, *confidence = map(float, line.split())
        box = {"classId": int(class_id), "xywh": [x, y, w, h]}
        if predictions:
            box["confidence"] = confidence[0]
        boxes.append(box)
    return boxes


def gallery_assets(test, output, assets, cases):
    pages = []
    for index, (title, key) in enumerate(TEST_PAGES):
        image_name = f"test-page-{index + 1}.png"
        (assets / image_name).write_bytes(test.read(f"images/test/{key}.png"))
        truth = read_boxes(test, f"labels/test/{key}.txt")
        predictions = read_boxes(output, f"Test-200/ultralytics/labels/{key}.txt", predictions=True)
        example_indexes = {int(row["pred_index"]) for row in cases
                           if row["page_hash"] == key and row["pred_index"]}
        saved = [{**box, "index": i} for i, box in enumerate(predictions)
                 if box["confidence"] >= .25 or i in example_indexes]
        pages.append({"id": key[:12], "title": title, "image": image_name,
                      "truth": truth, "predictions": saved})
    return pages


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("prediction_archive", type=Path, help="Local docvision-e07-complete.zip")
    args = parser.parse_args()

    root = PROJECT / "data"
    require_hash(root / "docvision-final-notebook-artifacts-v2.zip",
                 "b2285e867263b2db5d60982d5ae040bfa65a73349d74bde89d36e69169584fa0")
    require_hash(root / "docvision-dataset-v1.zip",
                 "7976ab75ae5a54d15c6a03a44a0a7c6a50646995541d5875cf9cde8cd47bba69")
    require_hash(root / "docvision-test-200-v1.zip",
                 "68eafd531ec09c1ebb21bbc14fb019d6163fe33af8cbf66e7578bba2b44cf82c")
    require_hash(root / "docvision-train-1000-v1.zip",
                 "6d3b35bbdbe579e06455a6d629c9f10c22df2b7f6a92217b309cec38c662386a")
    require_hash(args.prediction_archive,
                 "c54380a492b7fa94309b9059520d30ec82d9a3ddf3504e41d188fe70b80d92a8")

    assets = SITE / "assets"
    assets.mkdir(exist_ok=True)
    notebook = json.loads((PROJECT / "notebooks/docvision_final_simple.ipynb").read_bytes())
    with (
        ZipFile(root / "docvision-dataset-v1.zip") as baseline,
        ZipFile(root / "docvision-train-1000-v1.zip") as expanded,
        ZipFile(root / "docvision-val-150-v1.zip") as val150,
        ZipFile(root / "docvision-test-200-v1.zip") as test,
        ZipFile(root / "docvision-final-notebook-artifacts-v2.zip") as final,
        ZipFile(args.prediction_archive) as output,
    ):
        original_manifest = json.loads(baseline.read("manifests/doclaynet-v1.1.json"))
        expanded_manifest = json.loads(expanded.read("manifest.json"))
        confirmation_manifest = json.loads(val150.read("manifest.json"))
        test_manifest_bytes = test.read("manifest.json")
        test_manifest = json.loads(test_manifest_bytes)
        lock = json.loads(final.read("final_evaluation_lock.json"))
        scores = json.loads(final.read("Test-200/metrics.json"))
        if not (
            lock["selected"] == "E05"
            and lock["test_manifest_sha256"] == sha256(test_manifest_bytes).hexdigest()
            and lock["weight_sha256"] == scores["weight_sha256"]
            == sha256(final.read("improved_e05/weights/best.pt")).hexdigest()
            and final.read("Test-200/metrics.json") == output.read("Test-200/metrics.json")
        ):
            raise ValueError("The archive does not match the frozen E05 evaluation.")

        exemplar = next(page for page in original_manifest["pages"]
                        if page["page_hash"] == PREPROCESSING_PAGE)
        class_id, box = exemplar["annotations"][0]
        yolo_line = baseline.read(f"data/doclaynet-yolo/labels/train/{PREPROCESSING_PAGE}.txt").decode().splitlines()[0]
        cases = read_table(final, "Test-200/example_details.csv")
        if any(row["page_hash"] not in {page_id for _, page_id in TEST_PAGES} for row in cases):
            raise ValueError("An archived example is missing its gallery page.")

        (assets / "preprocessing-source.png").write_bytes(
            baseline.read(f"data/doclaynet-yolo/images/train/{PREPROCESSING_PAGE}.png")
        )
        # The right subplot of the saved Colab comparison is the actual prepared page.
        notebook_png(notebook, "# 03.2").crop((474, 31, 861, 418)).save(assets / "preprocessing-prepared.png")
        notebook_png(notebook, "# 08.1").crop((10, 30, 626, 800)).save(assets / "demo-predictions.png")
        (assets / "demo.jpg").write_bytes(final.read("demo.jpg"))

        matrix = read_table(final, "Test-200/confusion_matrix.csv")
        matrix_labels = [row["predicted"] for row in matrix]
        test_classes = read_table(final, "Test-200/per_class.csv")
        if len(test_classes) != 11 or sum(int(row["objects"]) for row in test_classes) != 3467:
            raise ValueError("Test-200 class support differs from the frozen evaluation.")

        public_cases = []
        for row in cases:
            public_cases.append({
                "pageId": row["page_hash"][:12], "kind": row["evidence"], "outcome": row["outcome"],
                "predIndex": int(row["pred_index"]) if row["pred_index"] else None,
                "truthIndex": int(row["ground_truth_index"]) if row["ground_truth_index"] else None,
                "predicted": row["predicted"], "actual": row["actual"],
                "confidence": float(row["confidence"]) if row["confidence"] else None,
                "iou": float(row["iou"]) if row["iou"] else None,
            })

        data = {
            "classes": list(original_manifest["classes"].values()),
            "coverage": {
                "Train-280": coverage(original_manifest, "train"),
                "Train-1000": coverage(expanded_manifest, "train"),
                "Val-60": coverage(original_manifest, "val"),
                "Val-150": coverage(confirmation_manifest, "val"),
                "Test-200": coverage(test_manifest, "test"),
            },
            "preprocessing": {"coco": [class_id, *box], "yolo": list(map(float, yolo_line.split()))},
            "training": {
                title: [{key: float(value) for key, value in row.items() if key != "time"}
                        for row in read_table(final, f"{folder}/results.csv")]
                for title, folder in (("Baseline", "baseline_25"), ("E05", "improved_e05"))
            },
            "experiments": read_table(final, "validation/val60_experiments.csv"),
            "confirmation": read_table(final, "validation/val150_summary.csv"),
            "e07Precision": json.loads(final.read("comparison/Val-60/gates.json"))["P"],
            "test": {key: scores[key] for key in ("P", "R", "AP50", "AP95", "Micro", "Macro",
                                                "fixed_TP", "fixed_FP", "fixed_FN")},
            "intervals": json.loads(final.read("Test-200/bootstrap_ci95.json"))["intervals"],
            "perClass": test_classes,
            "matrix": {"labels": matrix_labels, "values": [[int(row[key]) for key in matrix_labels] for row in matrix]},
            "gallery": gallery_assets(test, output, assets, cases),
            "cases": public_cases,
        }
    (SITE / "evidence.js").write_text("window.docvisionEvidence = " + json.dumps(data, ensure_ascii=False,
                                    separators=(",", ":")) + ";\n", encoding="utf-8")
    print("Exported curated source evidence and local previews to showcase/site.")


if __name__ == "__main__":
    main()
