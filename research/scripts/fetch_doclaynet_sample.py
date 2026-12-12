"""Fetch the image bytes for a local DocLayNet page list from pinned Parquet."""
import argparse
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import struct
from time import sleep
from urllib.error import URLError
from urllib.request import Request, urlopen
from zipfile import BadZipFile, ZIP_DEFLATED, ZIP_STORED, ZipFile
import zlib

import aiohttp
import fsspec
import pyarrow as pa
import pyarrow.parquet as pq
from PIL import Image

from index_doclaynet_candidates import DATASET, REVISION, SPLITS, parquet_shards

CORE_ZIP = (
    "https://codait-cos-dax.s3.us.cloud-object-storage.appdomain.cloud/"
    "dax-doclaynet/1.0.0/DocLayNet_core.zip"
)


def verify_pixels(page, payload):
    expected = page.get("pixel_sha256")
    if expected is None:
        return
    with Image.open(BytesIO(payload)) as source:
        image = source.convert("RGB")
    if image.size != (page["width"], page["height"]):
        raise ValueError(f"Image dimensions do not match the manifest: {page['page_hash']}")
    actual = sha256(f"{image.size}".encode() + image.tobytes()).hexdigest()
    if actual != expected:
        raise ValueError(f"RGB pixel digest does not match the manifest: {page['page_hash']}")


def read_core_range(offset, length):
    end = offset + length - 1
    request = Request(CORE_ZIP, headers={"Range": f"bytes={offset}-{end}"})
    with urlopen(request, timeout=45) as response:
        if response.status != 206 or not response.headers.get("Content-Range", "").startswith(f"bytes {offset}-{end}/"):
            raise ValueError("IBM archive returned an unexpected byte range")
        data = response.read(length + 1)
    if len(data) != length:
        raise ValueError("Truncated IBM archive byte range")
    return data


def read_core_image(entry, archive_size):
    # Read the local ZIP header and member together. Include room for header extras.
    offset = entry.header_offset
    length = min(archive_size - offset, 30 + len(entry.filename) + 256 + entry.compress_size)
    data = read_core_range(offset, length)
    signature, *_, name_size, extra_size = struct.unpack_from("<4s5H3I2H", data)
    if signature != b"PK\x03\x04" or entry.flag_bits & 1:
        raise ValueError(f"Unsupported local ZIP header: {entry.filename}")
    begin = 30 + name_size + extra_size
    end = begin + entry.compress_size
    compressed = data[begin:end] if end <= len(data) else read_core_range(offset + begin, entry.compress_size)
    if entry.compress_type == ZIP_DEFLATED:
        image = zlib.decompress(compressed, -zlib.MAX_WBITS)
    elif entry.compress_type == ZIP_STORED:
        image = compressed
    else:
        raise ValueError(f"Unsupported ZIP compression: {entry.compress_type}")
    if len(image) != entry.file_size or zlib.crc32(image) != entry.CRC:
        raise ValueError(f"Corrupt ZIP member: {entry.filename}")
    return image


def fetch_from_core_archive(pages, image_dir):
    fs = fsspec.filesystem("http", client_kwargs={"timeout": aiohttp.ClientTimeout(total=120)})
    with fs.open(CORE_ZIP, "rb", block_size=65536, cache_type="none") as remote, ZipFile(remote) as archive:
        archive_size = remote.size
        members = {Path(entry.filename).name: entry for entry in archive.infolist() if entry.filename.endswith(".png")}

    def fetch_page(page):
        name = f"{page['page_hash']}.png"
        target = image_dir / page["split"] / name
        if target.is_file() or name not in members:
            return False
        try:
            payload = read_core_image(members[name], archive_size)
            verify_pixels(page, payload)
        except (OSError, ValueError, zlib.error):
            return False  # The pinned Parquet loader handles any unmatched member.
        pending = target.with_suffix(".archive-part")
        pending.write_bytes(payload)
        pending.replace(target)
        return True

    with ThreadPoolExecutor(max_workers=8) as workers:
        saved = 0
        for index, added in enumerate(workers.map(fetch_page, pages), 1):
            saved += added
            if index % 50 == 0:
                print(f"IBM archive: {index}/{len(pages)} checked, {saved} images matched", flush=True)
    return saved


def fetch_group(group, size, pages, image_dir, estimate):
    shard, group_index = group
    url = f"https://huggingface.co/datasets/{DATASET}/resolve/{REVISION}/{shard}"
    fs = fsspec.filesystem("http", client_kwargs={"timeout": aiohttp.ClientTimeout(total=180)})
    for attempt in range(3):
        try:
            with fs.open(url, "rb", size=size, cache_type="none") as remote:
                parquet = pq.ParquetFile(remote, pre_buffer=False)
                row_group = parquet.metadata.row_group(group_index)
                columns = [row_group.column(i) for i in range(row_group.num_columns)]
                image_bytes = sum(column.total_compressed_size for column in columns
                                  if column.path_in_schema == "image.bytes")
                if not image_bytes:
                    raise ValueError(f"Image columns not found in {shard}")
                if estimate:
                    return image_bytes

                positions = pa.array([page["row_index"] for page in pages], type=pa.int64())
                keys = parquet.read_row_group(group_index, columns=["metadata.page_hash"], use_threads=False)
                hashes = [row["metadata"]["page_hash"] for row in keys.take(positions).to_pylist()]
                if hashes != [page["page_hash"] for page in pages]:
                    raise ValueError(f"Source page keys do not match the requested rows in {shard}")

                rows = parquet.read_row_group(group_index, columns=["image.bytes"], use_threads=False)
                images = rows.take(positions).column("image").combine_chunks().field("bytes")
            for page, image in zip(pages, images, strict=True):
                payload = image.as_py()
                if not payload:
                    raise ValueError(f"Empty image in {shard}, row {page['row_index']}")
                verify_pixels(page, payload)
                target = image_dir / page["split"] / f"{page['page_hash']}.png"
                pending = target.with_suffix(".part")
                pending.write_bytes(payload)
                pending.replace(target)
            return image_bytes
        except (aiohttp.ClientError, TimeoutError):
            if attempt == 2:
                raise
            sleep(2 ** attempt)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sample", type=Path)
    parser.add_argument("image_dir", type=Path)
    parser.add_argument("--estimate-only", action="store_true")
    parser.add_argument("--archive-first", action="store_true", help="Try verified members of the publisher's archive")
    parser.add_argument("--workers", type=int, choices=(1, 2), default=1,
                        help="Number of image row groups to load concurrently")
    previews_group = parser.add_mutually_exclusive_group()
    previews_group.add_argument("--one-per-split", action="store_true", help="Verify one preview page per split")
    previews_group.add_argument("--preview-split", choices=SPLITS, help="Verify only one preview page")
    args = parser.parse_args()
    sample = json.loads(args.sample.read_text(encoding="utf-8"))
    if sample["dataset"] != DATASET or sample["revision"] != REVISION:
        raise ValueError("Page list does not match the pinned DocLayNet source")

    selected = sample["pages"]
    if args.one_per_split or args.preview_split:
        previews = sample.get("preview_pages", {})
        preview_splits = (args.preview_split,) if args.preview_split else SPLITS
        selected = [next(page for page in selected if page["split"] == split
                         and page["page_hash"] == previews.get(split, page["page_hash"]))
                    for split in preview_splits]

    groups = defaultdict(list)
    cached = 0
    for page in selected:
        if page["split"] not in SPLITS or not re.fullmatch(r"[a-f0-9]{64}", page["page_hash"]):
            raise ValueError("Invalid split or source page hash")
        target = args.image_dir / page["split"] / f"{page['page_hash']}.png"
        if target.is_file() and target.stat().st_size:
            if "pixel_sha256" in page:
                verify_pixels(page, target.read_bytes())
            cached += 1
        else:
            groups[page["shard"], page["row_group"]].append(page)

    if not groups:
        print(f"All {cached} pages are already cached")
        if all("pixel_sha256" in page for page in selected):
            print(f"Verified RGB pixel digests for all {cached} cached pages")
        return
    if args.estimate_only:
        shards = {path: size for _, path, size in parquet_shards()}
        ordered = sorted(groups)
        with ThreadPoolExecutor(max_workers=4) as workers:
            estimates = workers.map(
                lambda group: fetch_group(group, shards[group[0]], groups[group], args.image_dir, True), ordered
            )
            estimate_bytes = sum(estimates)
        print(f"{len(groups)} row groups, {cached} cached pages. "
              f"Image column transfer estimate: {estimate_bytes:,} bytes ({estimate_bytes / 2**30:.2f} GiB).")
        return

    for split in SPLITS:
        (args.image_dir / split).mkdir(parents=True, exist_ok=True)
    if args.archive_first and all("pixel_sha256" in page for page in selected):
        try:
            downloaded = fetch_from_core_archive([page for pages in groups.values() for page in pages], args.image_dir)
            print(f"IBM archive supplied {downloaded} images matching the manifest", flush=True)
        except (BadZipFile, URLError, aiohttp.ClientError, TimeoutError, ValueError) as error:
            print(f"IBM archive unavailable, using pinned Parquet: {error}", flush=True)
        remaining = defaultdict(list)
        for group, pages in groups.items():
            for page in pages:
                path = args.image_dir / page["split"] / f"{page['page_hash']}.png"
                if path.is_file() and path.stat().st_size:
                    verify_pixels(page, path.read_bytes())
                else:
                    remaining[group].append(page)
        groups = remaining
    shards = {path: size for _, path, size in parquet_shards()} if groups else {}
    ordered = sorted(groups)
    def download(group):
        pages = groups[group]
        size = fetch_group(group, shards[group[0]], pages, args.image_dir, False)
        print(f"Saved {len(pages)} pages from {group[0]}", flush=True)
        return size

    if args.workers == 1:
        transferred = sum(map(download, ordered))
    else:
        with ThreadPoolExecutor(max_workers=args.workers) as workers:
            transferred = sum(workers.map(download, ordered))
    if all("pixel_sha256" in page for page in selected):
        print(f"Verified RGB pixel digests for all {len(selected)} requested pages")
    print(f"{len(selected) - cached} newly cached pages; "
          f"{transferred:,} compressed image-column bytes across downloaded groups.")


if __name__ == "__main__":
    main()
