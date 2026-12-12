"""Index DocLayNet annotations from one middle Parquet row group per shard."""
import argparse
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

import aiohttp
import fsspec
import pyarrow.parquet as pq

from audit import DOC_CLASSES, valid_box
from fetch_public import DATASET

REVISION = "5e89392376049f4d589ea339ed64468310ed5c3f"
SPLITS = ("train", "val", "test")
COLUMNS = ("metadata", "category_id", "bboxes")


def parquet_shards():
    url = f"https://huggingface.co/api/datasets/{DATASET}/revision/{REVISION}?blobs=true"
    with urlopen(url, timeout=30) as response:
        info = json.load(response)
    if info["sha"] != REVISION:
        raise ValueError("Unexpected DocLayNet revision")

    shards = []
    for split in SPLITS:
        files = sorted(
            (item["rfilename"], item["size"])
            for item in info["siblings"]
            if item["rfilename"].startswith(f"data/{split}-")
            and item["rfilename"].endswith(".parquet")
        )
        if not files:
            raise ValueError(f"No Parquet shards for {split}")
        shards.extend((split, path, size) for path, size in files)
    return shards


def read_middle_group(shard):
    split, path, size = shard
    url = f"https://huggingface.co/datasets/{DATASET}/resolve/{REVISION}/{path}"
    filesystem = fsspec.filesystem(
        "http", client_kwargs={"timeout": aiohttp.ClientTimeout(total=45)}
    )
    with filesystem.open(url, "rb", size=size, cache_type="none") as remote:
        parquet = pq.ParquetFile(remote, pre_buffer=False)
        missing = set(COLUMNS) - set(parquet.schema_arrow.names)
        if missing or not parquet.num_row_groups:
            raise ValueError(f"Unexpected Parquet schema or empty file: {path}: {missing}")
        group = parquet.num_row_groups // 2
        table = parquet.read_row_group(group, columns=COLUMNS, use_threads=False)
        return split, path, group, parquet.num_row_groups, table.to_pylist()


def validated_annotations(row):
    """Keep one copy of repeated labels and reject ambiguous or invalid pages."""
    metadata = row["metadata"]
    class_ids, boxes = row["category_id"], row["bboxes"]
    if not metadata or not class_ids or boxes is None or len(class_ids) != len(boxes):
        return None
    width, height = metadata["coco_width"], metadata["coco_height"]
    if not width or not height or width <= 0 or height <= 0:
        return None
    if not all(metadata[key] for key in ("collection", "original_filename", "page_hash")):
        return None

    seen = {}
    annotations = []
    for class_id, box in zip(class_ids, boxes, strict=True):
        if class_id not in DOC_CLASSES or box is None or not valid_box(box, width, height):
            return None
        geometry = tuple(round(value, 4) for value in box)
        if geometry in seen:
            if seen[geometry] != class_id:
                return None
            continue
        seen[geometry] = class_id
        annotations.append((class_id, box))
    return annotations


def write_catalog(path, candidates):
    path.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, delete=False) as handle:
        temporary = Path(handle.name)
        try:
            json.dump({"dataset": DATASET, "revision": REVISION, "pages": candidates}, handle)
            handle.close()
            temporary.replace(path)
        finally:
            temporary.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--catalog", type=Path, help="Optional path to save the candidate JSON")
    args = parser.parse_args()
    shards = parquet_shards()
    scanned = Counter()
    rejected = Counter()
    duplicate_pages = Counter()
    page_hashes = defaultdict(set)
    documents = defaultdict(set)
    candidates = []

    with ThreadPoolExecutor(max_workers=4) as workers:
        for split, path, group, group_count, rows in workers.map(read_middle_group, shards):
            print(f"{path}: row group {group}/{group_count - 1}, {len(rows)} records", flush=True)
            scanned[split] += len(rows)
            for row_index, row in enumerate(rows):
                annotations = validated_annotations(row)
                if not annotations:
                    rejected[split] += 1
                    continue
                metadata = row["metadata"]
                page_hash = metadata["page_hash"]
                document = (metadata["collection"], metadata["original_filename"])
                documents[document].add(split)
                if split in page_hashes[page_hash]:
                    duplicate_pages[split] += 1
                    continue
                page_hashes[page_hash].add(split)
                candidates.append({
                    "split": split, "shard": path, "row_group": group, "row_index": row_index,
                    "document": document, "page_hash": page_hash, "doc_category": metadata["doc_category"],
                    "width": metadata["coco_width"], "height": metadata["coco_height"],
                    "annotations": annotations,
                })

    counts = Counter((page["split"], class_id) for page in candidates for class_id, _ in page["annotations"])
    class_pages = Counter()
    class_documents = defaultdict(set)
    for page in candidates:
        for class_id in {class_id for class_id, _ in page["annotations"]}:
            key = (page["split"], class_id)
            class_pages[key] += 1
            class_documents[key].add(page["document"])

    for split in SPLITS:
        eligible = [page for page in candidates if page["split"] == split]
        assert scanned[split] == rejected[split] + duplicate_pages[split] + len(eligible)
        print(f"{split}: scanned={scanned[split]}, rejected={rejected[split]}, "
              f"duplicate_rows={duplicate_pages[split]}, candidates={len(eligible)}")
        print(f"{split} document categories: {dict(Counter(page['doc_category'] for page in eligible))}")
    print(f"Cross-split page hashes: {sum(len(splits) > 1 for splits in page_hashes.values())}")
    print(f"Cross-split document keys: {sum(len(splits) > 1 for splits in documents.values())}")

    print("| Class | Train | Validation | Test |")
    print("|---|---:|---:|---:|")
    for class_id, name in DOC_CLASSES.items():
        cells = []
        for split in SPLITS:
            key = (split, class_id)
            docs, pages, boxes = len(class_documents[key]), class_pages[key], counts[key]
            assert docs <= pages <= boxes
            cells.append(f"{boxes} / {pages} / {docs}")
        print(f"| {name} | {' | '.join(cells)} |")

    if args.catalog:
        write_catalog(args.catalog, candidates)


if __name__ == "__main__":
    main()
