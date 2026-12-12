"""Check the release dataset against the pinned DocLayNet source manifest."""
import argparse
from collections import Counter
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
from zipfile import ZipFile

from PIL import Image


def verify(archive_path, manifest_path, source_dir=None):
    manifest_bytes = manifest_path.read_bytes()
    manifest = json.loads(manifest_bytes)
    assert manifest["dataset"] == "docling-project/DocLayNet-v1.1"
    assert manifest["revision"] == "5e89392376049f4d589ea339ed64468310ed5c3f"
    counts = Counter()
    expected_members = {"DATA_SOURCE_AND_LICENSE.txt", "manifests/doclaynet-v1.1.json"}
    with ZipFile(archive_path) as archive:
        assert archive.testzip() is None
        assert archive.read("manifests/doclaynet-v1.1.json") == manifest_bytes
        for page in manifest["pages"]:
            split, key = page["split"], page["page_hash"]
            assert split in ("train", "val", "test")
            image_name = f"data/doclaynet-yolo/images/{split}/{key}.png"
            label_name = f"data/doclaynet-yolo/labels/{split}/{key}.txt"
            expected_members.update((image_name, label_name))
            image_bytes = archive.read(image_name)
            if source_dir is not None:
                assert image_bytes == (source_dir / split / f"{key}.png").read_bytes(), key
            with Image.open(BytesIO(image_bytes)) as source:
                image = source.convert("RGB")
                assert image.size == (page["width"], page["height"])
                pixel_hash = sha256(f"{image.size}".encode() + image.tobytes()).hexdigest()
                assert pixel_hash == page["pixel_sha256"], key
            lines = archive.read(label_name).decode().splitlines()
            assert len(lines) == len(page["annotations"]), key
            for line, (class_id, (x, y, width, height)) in zip(lines, page["annotations"], strict=True):
                values = line.split()
                assert int(values[0]) == class_id - 1, key
                expected = ((x + width / 2) / page["width"],
                            (y + height / 2) / page["height"],
                            width / page["width"], height / page["height"])
                assert all(abs(float(actual) - target) <= 1e-8
                           for actual, target in zip(values[1:], expected, strict=True)), key
                counts[(split, "boxes")] += 1
            counts[(split, "pages")] += 1
        assert set(archive.namelist()) == expected_members
    assert all(counts[(split, "pages")] == count for split, count in manifest["split_sizes"].items())
    print("Verified pinned source revision, member set, splits, RGB pixels, classes and YOLO boxes:", dict(counts))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("--source-dir", type=Path, help="Compare PNG bytes with files fetched from the pinned publisher source")
    args = parser.parse_args()
    verify(args.archive, args.manifest, args.source_dir)
