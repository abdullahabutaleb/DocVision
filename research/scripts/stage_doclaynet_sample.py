"""Stage the pinned official DocLayNet pages as the original YOLO train/val sample."""
import argparse
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path

from PIL import Image


def stage(manifest_path, source_dir, destination):
    manifest = json.loads(manifest_path.read_text())
    assert manifest["dataset"] == "docling-project/DocLayNet-v1.1"
    assert manifest["revision"] == "5e89392376049f4d589ea339ed64468310ed5c3f"
    assert manifest["split_sizes"] == {"train": 280, "val": 60, "test": 60}
    root = destination / "data/doclaynet-yolo"
    counts = {"train": 0, "val": 0, "test": 0}
    for page in manifest["pages"]:
        split, key = page["split"], page["page_hash"]
        assert split in counts
        payload = (source_dir / split / f"{key}.png").read_bytes()
        with Image.open(BytesIO(payload)) as original:
            image = original.convert("RGB")
            assert image.size == (page["width"], page["height"])
            assert sha256(f"{image.size}".encode() + image.tobytes()).hexdigest() == page["pixel_sha256"], key
        if split != "test":
            images = root / "images" / split
            labels = root / "labels" / split
            images.mkdir(parents=True, exist_ok=True)
            labels.mkdir(parents=True, exist_ok=True)
            (images / f"{key}.png").write_bytes(payload)
            rows = []
            for class_id, (x, y, width, height) in page["annotations"]:
                values = ((x + width / 2) / page["width"], (y + height / 2) / page["height"],
                          width / page["width"], height / page["height"])
                rows.append(f"{class_id - 1} " + " ".join(f"{value:.8f}" for value in values))
            (labels / f"{key}.txt").write_text("\n".join(rows) + "\n")
        counts[split] += 1
    assert counts == manifest["split_sizes"]
    target = destination / "manifests/doclaynet-v1.1.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(manifest_path.read_bytes())
    print("Verified official RGB pixels, YOLO labels and frozen splits:", counts)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("source_dir", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    stage(args.manifest, args.source_dir, args.destination)
