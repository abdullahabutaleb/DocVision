# DocVision — E05 confirmation and Final Test

## Val-150 confirmation

Both checkpoints were evaluated on 150 pages at 640 with Ultralytics 8.4.215 and a Tesla T4. All nine acceptance checks passed.

| Metric | Reference | E05 |
|---|---:|---:|
| mAP@0.5 | 52.61% | 76.55% |
| mAP@0.5:0.95 | 32.50% | 53.53% |
| Precision | 73.52% | 75.94% |
| Recall | 44.89% | 71.48% |
| Micro Recall at confidence 0.25 | 60.86% | 81.34% |
| Macro Recall at confidence 0.25 | 47.38% | 75.05% |
| Mean AP@0.5 for Caption, Footnote, Formula and Title | 30.10% | 64.18% |
| Inference time | 6.181 ms | 6.168 ms |
| Single-page p95 | 11.75 ms | 11.74 ms |

- Recomputed class-aware matches at confidence ≥ 0.25 and IoU ≥ 0.50 from 300 prediction files. E05 matched 1,962/2,412 boxes versus 1,468/2,412 for the reference. Footnote improved from 0/15 to 6/15 and Formula from 30/55 to 40/55.
- The paired document bootstrap reproduced a +20.48 percentage-point Micro Recall difference (95% interval +16.46 to +24.46). The inference-time ratio was 0.99780×. Standard Precision and Recall and raw timings come from the Kaggle summary. The AP means and nine gates were checked locally.
- **Decision.** Adopt E05 and skip YOLOv8s. The SHA-256 of the selected weight is `7281251e884e0fa8fa302c7bfb90d537d855e7357a25373d7963ae7afae40739`. The [evaluation lock](../manifests/docvision-final-eval-lock-v1.json) records the selection and evaluation settings before Final Test selection.
- **Evidence.** `docvision_val150_2u5e8elw.zip`, SHA-256 `1ffba09763647e75e5100747383198f893d13eb3508178cb779ffffc1b0452ca`.

## Final Test provenance

- The held-out set contains 40 pages from 40 documents and 674 boxes across 11 classes. Pages came from the official DocLayNet v1.1 test split. All 40 RGB fingerprints match the pinned Parquet revision. The set is curated for class coverage and spans four document categories.
- The earlier 60-page test set already produced baseline metrics in `docvision-demo.zip`. The feasibility study separately inspected 48 source-test pages. The new selection excludes the known page and document identities from both sets.
- No shared page identities, document keys or case-insensitive PDF basenames with Train-1000, Val-60 or Val-150. Exact RGB and near-duplicate checks also passed against those splits and the historical 60-page Test.
- **Package.** `docvision-final-test-v1.zip`, SHA-256 `0a9cf34c1e6db394ed704aa94af24005adad5869f4b5997399917de8abedb017`. The final inference run is pending.
