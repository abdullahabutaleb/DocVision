"""Select and compare a provisional DocLayNet sample from a local candidate catalog."""
import argparse
from collections import Counter, defaultdict, deque
import json
from pathlib import Path
from random import Random
from tempfile import NamedTemporaryFile

from audit import DOC_CLASSES

TARGETS = {"train": (280, 5), "val": (60, 3), "test": (60, 3)}
MIN_DOCUMENTS = 2
MAX_PAGES_PER_DOCUMENT = 3
SEED = 73


def coverage(pages):
    boxes = Counter()
    page_counts = Counter()
    docs = defaultdict(set)
    for page in pages:
        class_ids = [class_id for class_id, _ in page["annotations"]]
        boxes.update(class_ids)
        for class_id in set(class_ids):
            page_counts[class_id] += 1
            docs[class_id].add(tuple(page["document"]))
    return {
        class_id: (boxes[class_id], page_counts[class_id], len(docs[class_id]))
        for class_id in DOC_CLASSES
    }


def select_split(pages, target, min_pages):
    ordered = sorted(pages, key=lambda page: page["page_hash"])
    Random(SEED).shuffle(ordered)
    entries = [
        (page, tuple(page["document"]), {class_id for class_id, _ in page["annotations"]})
        for page in ordered
    ]
    pool_coverage = coverage(pages)
    class_order = sorted(DOC_CLASSES, key=lambda class_id: (pool_coverage[class_id][2], class_id))
    selected = {}
    document_pages = Counter()
    pages_by_class = Counter()
    docs_by_class = defaultdict(set)

    def available(entry):
        page, document, _ = entry
        return page["page_hash"] not in selected and document_pages[document] < MAX_PAGES_PER_DOCUMENT

    def add(entry):
        page, document, classes = entry
        selected[page["page_hash"]] = page
        document_pages[document] += 1
        for class_id in classes:
            pages_by_class[class_id] += 1
            docs_by_class[class_id].add(document)

    for class_id in class_order:
        while pages_by_class[class_id] < min_pages or len(docs_by_class[class_id]) < MIN_DOCUMENTS:
            if len(selected) >= target:
                raise ValueError(f"Ran out of sample slots while covering {DOC_CLASSES[class_id]}")
            needs_document = len(docs_by_class[class_id]) < MIN_DOCUMENTS
            choices = (
                entry for entry in entries
                if class_id in entry[2] and available(entry)
                and (not needs_document or entry[1] not in docs_by_class[class_id])
            )

            def deficits_filled(entry):
                _, document, classes = entry
                return sum(
                    pages_by_class[label] < min_pages
                    or (len(docs_by_class[label]) < MIN_DOCUMENTS and document not in docs_by_class[label])
                    for label in classes
                )

            best = max(choices, key=deficits_filled, default=None)
            if best is None:
                raise ValueError(f"Insufficient eligible pages or documents for {DOC_CLASSES[class_id]}")
            add(best)

    by_category = defaultdict(deque)
    for entry in entries:
        by_category[entry[0]["doc_category"]].append(entry)
    categories = sorted(by_category)
    while len(selected) < target:
        previous_size = len(selected)
        for category in categories:
            queue = by_category[category]
            while queue:
                entry = queue.popleft()
                if available(entry):
                    add(entry)
                    break
            if len(selected) == target:
                break
        if len(selected) == previous_size:
            raise ValueError(f"Only {len(selected)} eligible pages for a target of {target}")

    return list(selected.values())


def select_pages(pages):
    by_split = defaultdict(list)
    document_splits = defaultdict(set)
    page_splits = defaultdict(set)
    for page in pages:
        split = page["split"]
        if split not in TARGETS:
            raise ValueError(f"Unknown split: {split}")
        by_split[split].append(page)
        document_splits[tuple(page["document"])].add(split)
        page_splits[page["page_hash"]].add(split)

    selections = {}
    for split, (target, min_pages) in TARGETS.items():
        eligible = [
            page for page in by_split[split]
            if len(document_splits[tuple(page["document"])]) == 1
            and len(page_splits[page["page_hash"]]) == 1
        ]
        try:
            selections[split] = select_split(eligible, target, min_pages)
        except ValueError as error:
            raise ValueError(f"{split}: {error}") from error
        print(f"{split}: {len(by_split[split])} candidates, {len(eligible)} after leakage filter, "
              f"{len(selections[split])} selected")
        print(f"{split} selected document categories: "
              f"{dict(sorted(Counter(page['doc_category'] for page in selections[split]).items()))}")
    return by_split, selections


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("catalog", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if args.catalog.resolve() == args.output.resolve():
        parser.error("The candidate catalog and provisional output must be different files")
    catalog = json.loads(args.catalog.read_text(encoding="utf-8"))
    candidates, selections = select_pages(catalog["pages"])

    before = {split: coverage(pages) for split, pages in candidates.items()}
    after = {split: coverage(pages) for split, pages in selections.items()}
    print("Counts are boxes / pages / documents, before → after.")
    print("| Class | Train | Validation | Test |")
    print("|---|---:|---:|---:|")
    for class_id, name in DOC_CLASSES.items():
        cells = []
        for split in TARGETS:
            old = " / ".join(f"{count:,}" for count in before[split][class_id])
            new = " / ".join(f"{count:,}" for count in after[split][class_id])
            cells.append(f"{old} → {new}")
        print(f"| {name} | {' | '.join(cells)} |")

    result = {
        "dataset": catalog["dataset"], "revision": catalog["revision"],
        "status": "provisional", "seed": SEED,
        "pages": [page for split in TARGETS for page in selections[split]],
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile("w", encoding="utf-8", dir=args.output.parent, delete=False) as handle:
        temporary = Path(handle.name)
        try:
            json.dump(result, handle, indent=2)
            handle.close()
            temporary.replace(args.output)
        finally:
            temporary.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
