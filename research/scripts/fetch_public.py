"""Cache bounded, public dataset evidence for audit.py. Python 3.10+."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen

DATASET = "docling-project/DocLayNet-v1.1"
VIEWER = "https://datasets-server.huggingface.co/"
RF_GROUP = "bdata-497-advanced-topics-in-data-visualization"
RF_A = "package-detection-5ozpr-s8bpr"
RF_B = "final-project-zseyl"


def get(url, destination):
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers={"User-Agent": "CV-feasibility/1.0"}), timeout=25) as response:
                if response.headers.get("Content-Type", "").startswith("text/html") and destination.suffix in {".png", ".json"}:
                    raise ValueError(f"Unexpected HTML from {urlsplit(url).netloc}")
                destination.write_bytes(response.read(12 * 1024 * 1024 + 1))
                if destination.stat().st_size > 12 * 1024 * 1024:
                    destination.unlink()
                    raise ValueError("Unexpected response larger than 12 MiB")
                return response.status
        except HTTPError as error:
            if error.code < 500 and error.code != 429:
                raise
            if attempt == 2:
                raise
        except (URLError, TimeoutError):
            if attempt == 2:
                raise
        time.sleep(2 ** attempt)


def probe_roboflow():
    routes = {
        "A Universe": f"https://universe.roboflow.com/{RF_GROUP}/{RF_A}",
        "B Universe": f"https://universe.roboflow.com/{RF_GROUP}/{RF_B}/dataset/2",
        "A app": f"https://app.roboflow.com/{RF_GROUP}/{RF_A}",
        "B app": f"https://app.roboflow.com/{RF_GROUP}/{RF_B}/2",
        "A API project": f"https://api.roboflow.com/{RF_GROUP}/{RF_A}",
        "B API version": f"https://api.roboflow.com/{RF_GROUP}/{RF_B}/2",
        "B API COCO export": f"https://api.roboflow.com/{RF_GROUP}/{RF_B}/2/coco",
    }
    for name, url in routes.items():
        try:
            with urlopen(Request(url, headers={"User-Agent": "CV-feasibility/1.0"}), timeout=12) as response:
                page = response.read(96_000).decode(errors="replace").lower()
                print(name, response.status, "sign-in page" if "sign in to roboflow" in page else "response received")
        except HTTPError as error:
            page = error.read(4_096).decode(errors="replace").lower()
            detail = "API key required" if "requires your api key" in page else (
                "access challenge" if "just a moment" in page else error.reason
            )
            print(name, error.code, detail)
        except (URLError, TimeoutError) as error:
            print(name, "NOT VERIFIED", error)


def probe_late_parquet(hub_path):
    hub = json.loads(hub_path.read_text())
    files = sorted(f["rfilename"] for f in hub["siblings"] if f["rfilename"].startswith("data/train-"))
    for path in (files[len(files) // 2], files[-1]):
        url = f"https://huggingface.co/datasets/{DATASET}/resolve/{hub['sha']}/{path}"
        with urlopen(Request(url, headers={"Range": "bytes=0-3"}), timeout=25) as response:
            if response.status != 206 or not response.headers.get("Content-Range", "").startswith("bytes 0-3/"):
                raise ValueError(f"Range unsupported for {path}: HTTP {response.status}")
            assert response.read(5) == b"PAR1", f"Unexpected Parquet signature in {path}"
            print(path, response.status, response.headers["Content-Range"])


def sample_doclaynet(output):
    windows = {"train": (10_572, 24), "val": (6_489, 6), "test": (4_999, 6)}
    length = 8
    assert sum(count * length for _, count in windows.values()) == 288
    output.mkdir(parents=True, exist_ok=True)
    (output / "images").mkdir(exist_ok=True)
    get("https://huggingface.co/api/datasets/" + DATASET, output / "hub.json")
    get(VIEWER + "size?" + urlencode({"dataset": DATASET}), output / "viewer-size.json")

    def fetch_window(task):
        split, offset = task
        params = urlencode(dict(dataset=DATASET, config="default", split=split, offset=offset, length=length))
        destination = output / f"{split}-{offset:05d}.json"
        get(VIEWER + "rows?" + params, destination)
        rows = json.loads(destination.read_text())["rows"]
        if [item["row_idx"] for item in rows] != list(range(offset, offset + length)):
            raise ValueError(f"Unexpected rows in {split} at {offset}")
        return [(split, item) for item in rows]

    tasks = [(split, (2*i + 1) * available // (2*count) - length // 2)
             for split, (available, count) in windows.items() for i in range(count)]
    with ThreadPoolExecutor(max_workers=6) as workers:
        rows = [row for batch in workers.map(fetch_window, tasks) for row in batch]

        def fetch_image(sample):
            split, item = sample
            image_url = item["row"]["image"]["src"]
            parsed = urlsplit(image_url)
            if parsed.scheme != "https" or parsed.hostname != "datasets-server.huggingface.co":
                raise ValueError("Unexpected image host")
            destination = output / "images" / f"{split}-{item['row_idx']:05d}.png"
            if destination.exists():
                return None
            try:
                get(image_url, destination)
            except (HTTPError, URLError, TimeoutError, ValueError) as error:
                return f"{destination.name} {type(error).__name__} {getattr(error, 'code', '')}".strip()
            return None

        failures = [message for message in workers.map(fetch_image, rows) if message]
    print(f"DocLayNet viewer rows {len(rows)}. Image fetch failures {len(failures)}.")
    for message in failures:
        print(message)
    if failures:
        raise SystemExit(1)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--doclaynet", type=Path, help="Temporary cache directory for 288 sampled rows")
    parser.add_argument("--roboflow", action="store_true", help="Probe public access without credentials")
    parser.add_argument("--range-probe", type=Path, help="Check Parquet byte ranges using cached hub.json")
    args = parser.parse_args()
    if not (args.doclaynet or args.roboflow or args.range_probe):
        parser.error("choose --doclaynet, --roboflow or --range-probe")
    if args.roboflow:
        probe_roboflow()
    if args.doclaynet:
        sample_doclaynet(args.doclaynet)
    if args.range_probe:
        probe_late_parquet(args.range_probe)
