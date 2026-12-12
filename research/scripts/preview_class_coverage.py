"""Count DocLayNet class support in one small train batch."""
from collections import Counter, defaultdict
import json
from urllib.parse import urlencode
from urllib.request import urlopen

from audit import DOC_CLASSES, valid_box
from fetch_public import DATASET, VIEWER


def main():
    offset, length = 2418, 8
    params = urlencode(dict(dataset=DATASET, config="default", split="train", offset=offset, length=length))
    with urlopen(f"{VIEWER}rows?{params}", timeout=30) as response:
        records = json.load(response)["rows"]
    if [record["row_idx"] for record in records] != list(range(offset, offset + length)):
        raise ValueError("Unexpected train rows")

    box_counts = Counter()
    pages_by_class = defaultdict(set)
    documents_by_class = defaultdict(set)
    for record in records:
        row = record["row"]
        metadata = row["metadata"]
        document = (metadata["collection"], metadata["original_filename"])
        for class_id, box in zip(row["category_id"], row["bboxes"], strict=True):
            if class_id not in DOC_CLASSES:
                raise ValueError(f"Unknown class ID: {class_id}")
            if valid_box(box, metadata["coco_width"], metadata["coco_height"]):
                box_counts[class_id] += 1
                pages_by_class[class_id].add(metadata["page_hash"])
                documents_by_class[class_id].add(document)

    print(f"train rows {offset}–{offset + length - 1} ({len(records)} rows)")
    print(f"{'Class':<16} {'Valid boxes':>12} {'Pages':>6} {'Documents':>10}")
    for class_id, name in DOC_CLASSES.items():
        pages = len(pages_by_class[class_id])
        documents = len(documents_by_class[class_id])
        assert documents <= pages <= box_counts[class_id]
        print(f"{name:<16} {box_counts[class_id]:>12} {pages:>6} {documents:>10}")


if __name__ == "__main__":
    main()
