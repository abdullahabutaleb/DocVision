# DocVision E05 — Val-60 decision

Evaluated on 60 frozen validation pages at 640 pixels on a Tesla T4 with Ultralytics 8.4.215. E05 used YOLOv8n trained on Train-1000 for 50 epochs at 960 pixels.

| Acceptance check | E05 | Required |
|---|---:|---:|
| mAP@0.5 | 0.80058 | ≥ 0.63354 |
| mAP@0.5:0.95 | 0.55848 | ≥ 0.42090 |
| Precision | 0.79951 | ≥ 0.74827 |
| Recall | 0.68821 | ≥ 0.53527 |
| Micro Recall at confidence 0.25 | 0.81897 | ≥ 0.68458 |
| Macro Recall at confidence 0.25 | 0.75698 | ≥ 0.54817 |
| Mean AP@0.5 for Caption, Footnote, Formula and Title | 0.71416 | ≥ 0.35525 |
| Inference time ratio to reference | 0.99305× | ≤ 1.30× |
| Single-page p95 | 11.54 ms | ≤ 250 ms |

- **Decision.** Skip the YOLOv8s experiment. All nine gates passed and the mean fixed-threshold Recall for Footnote and Formula was 0.61640, above the 0.40 trigger. Footnote matched 5/7 boxes and Formula matched 14/27.
- **Verification.** The results ZIP passed CRC. The 60 prediction files reproduced all per-class fixed-threshold counts, including 665/812 total matches. The reported AP means, latency ratio and all nine gate decisions were cross-checked. Ultralytics Precision and Recall and the latency percentiles are recorded Kaggle measurements.
- **Next.** Compare the frozen E05 and reference checkpoints on Val-150 at 640 using the original margins against the reference results on Val-150. Val-150 contains 150 pages, 52 documents and 2,412 boxes. Hashes and near-duplicate screening were rechecked against Train-1000 and Val-60. Final Test remains reserved.
- **Source archive.** `docvision_e05_2tm27cxq.zip`, SHA-256 `19b3b2cb1d602acad376cc64466bd370235f87fe4e7613d2e102e089d888f963`.
