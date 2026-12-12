# DocVision dataset expansion audit

- The image and annotation audit passed. Packages are ready for review before training or final evaluation.
- PNGs came from IBM Core and were checked against the pinned source metadata and available pixel evidence. [DocLayNet v1.1 pinned revision](https://huggingface.co/datasets/docling-project/DocLayNet-v1.1/tree/5e89392376049f4d589ea339ed64468310ed5c3f) · [IBM Core ZIP](https://github.com/DS4SD/DocLayNet#download)
- The packages contain original PNGs and YOLO annotations converted from COCO under the source license. [CDLA-Permissive-1.0](https://cdla.dev/permissive-1-0/)
- The selection used seed 73. Both packages include `manifest.json`, `audit.json`, `data.yaml` and the attribution notice. Each manifest lists source page/document IDs, COCO annotations and PNG/RGB/YOLO label SHA-256 hashes.

## Packages

| Archive | Bytes | Archive SHA-256 | Manifest SHA-256 |
|---|---:|---|---|
| `data/docvision-train-1500-v1.zip` | 503,946,796 | `b3ee4a59553b4a19d0e9d271de0f692a2da28ef9a4f07a5befb08e44e4194f75` | `c0df50e0afc6149c299153b10cc8355b2bec8fae5946c1f4b9cd4495c15edc8c` |
| `data/docvision-test-200-v1.zip` | 68,590,943 | `68eafd531ec09c1ebb21bbc14fb019d6163fe33af8cbf66e7578bba2b44cf82c` | `356ec4fe64b41ea3d8674178edb044975658c022d028f5be737233335adac76a` |

## Quality and separation

- All train, validation, and test pages examined were decodable RGB PNGs (1025 × 1025). Verified image–label pairing, YOLO class order, label counts, normalized bounds, member hashes and ZIP CRC. Train-1000 and Val-60 members were copied byte for byte. Val-150 remains in its existing standalone ZIP.
- Verified IBM primary COCO entries for 500 training additions and 200 test pages against pinned document identities, dimensions, class labels and box coordinates.
- Decoded RGB matched pinned Parquet for 200/200 Test pages and 14 new Train pages. Training spot-check counts were 3 government tenders, 2 laws and regulations, 3 manuals, 3 patents, 3 scientific articles.
- Visual inspection checked annotated examples across all Train and Test document types. The number of new source boxes requiring clipping before conversion was 0.
- Page IDs and normalized PDF basenames did not overlap across Train-1500, Val-60, Val-150 and Test-200. Compared 1,195,250 pairs involving additions, including historical Test-60, Final Test-40 and all 48 feasibility pages. Found 0 identical RGB pairs, 385 dHash candidates at distance ≤12/128, and 17 at normalized blurred-ink overlap ≥0.82. 17 remaining flagged pairs visually classified as distinct.
- Excluded 87 historical documents (3,545 rows) from the official Test pool, followed by 33 remaining rows for invalid or missing labels. At the image stage, 11 training candidates and 2 test candidates were replaced due to near-identical templates (includes one rejected training replacement). Each archive logs its exclusions and replacement IDs.
- Recorded transfer payload was 3,395,934,351 bytes for PNG, COCO and verification ranges. The budget set aside 5 MB for range probes and transport metadata outside the payload tally. The approved ceiling was 3,500,000,000 bytes.

## Split and class distribution

| Split | Pages | Documents | Bounding boxes |
|---|---:|---:|---:|
| Train-1500 | 1,500 | 1,360 | 21,435 |
| Val-60 | 60 | 38 | 812 |
| Val-150 | 150 | 52 | 2,412 |
| Test-200 | 200 | 109 | 3,467 |

Cells below are boxes / pages / distinct documents.

| Class | Train-1500 | Val-60 | Val-150 | Test-200 |
|---|---:|---:|---:|---:|
| Caption | 432 / 289 / 264 | 13 / 8 / 7 | 47 / 31 / 24 | 64 / 36 / 27 |
| Footnote | 518 / 230 / 227 | 7 / 4 / 4 | 15 / 12 / 7 | 104 / 43 / 29 |
| Formula | 532 / 155 / 155 | 27 / 11 / 10 | 55 / 20 / 11 | 193 / 32 / 24 |
| List-item | 3,538 / 474 / 434 | 118 / 17 / 13 | 336 / 40 / 32 | 769 / 66 / 49 |
| Page-footer | 1,107 / 928 / 813 | 46 / 41 / 24 | 95 / 86 / 29 | 112 / 100 / 62 |
| Page-header | 1,241 / 732 / 677 | 61 / 31 / 22 | 164 / 74 / 42 | 151 / 135 / 88 |
| Picture | 1,159 / 536 / 499 | 21 / 11 / 10 | 106 / 47 / 29 | 119 / 65 / 48 |
| Section-header | 2,431 / 922 / 855 | 113 / 37 / 25 | 326 / 92 / 49 | 321 / 125 / 82 |
| Table | 552 / 378 / 370 | 19 / 14 / 12 | 78 / 44 / 29 | 66 / 47 / 38 |
| Text | 9,517 / 1,301 / 1,188 | 376 / 53 / 35 | 1,112 / 134 / 52 | 1,487 / 178 / 106 |
| Title | 408 / 207 / 207 | 11 / 6 / 6 | 78 / 30 / 30 | 81 / 51 / 51 |

## Document categories and interpretation

| Type | Train-1500 pages / docs | Val-60 pages / docs | Val-150 pages / docs | Test-200 pages / docs |
|---|---:|---:|---:|---:|
| Financial Reports | 277 / 272 | 13 / 7 | 30 / 8 | 31 / 16 |
| Government Tenders | 204 / 191 | 0 / 0 | 0 / 0 | 30 / 16 |
| Laws And Regulations | 266 / 248 | 14 / 7 | 15 / 10 | 67 / 39 |
| Manuals | 200 / 115 | 6 / 2 | 0 / 0 | 0 / 0 |
| Patents | 276 / 262 | 13 / 11 | 55 / 21 | 2 / 2 |
| Scientific Articles | 277 / 272 | 14 / 11 | 50 / 13 | 70 / 36 |

- Test-200 gives all 109 eligible documents one page and 91 of them a seeded second page. The test estimates performance for this document-first mix. Manuals have no eligible pages, patents provide two pages, and scientific and legal documents dominate the sample.
- Resample by document for uncertainty. Keep historical tests separate, and freeze the selected checkpoint and evaluation settings before opening Test-200 in an evaluation runtime.
- dHash and aligned ink comparisons are a screening test for visually repeated pages. They cannot establish independence from every possible heavily transformed or outside-corpus copy.
