# DocVision — Final Test and error analysis

Historical 40-page evaluation. The later Test-200 evaluation of the same frozen E05 checkpoint is the project's final reported test; see `DocVision_Final_Report.pdf` and `DocVision_Report_Verification.md`. The measurements below are preserved unchanged.

## Verified results

E05 was evaluated once on 40 held-out DocLayNet v1.1 pages from 40 documents with 674 objects and 11 classes. The locked YOLOv8n checkpoint was trained at 960 and evaluated at 640. Ultralytics 8.4.215 ran on a Tesla T4.

| Metric | Final Test |
|---|---:|
| mAP@0.5 | 73.69% |
| mAP@0.5:0.95 | 53.65% |
| Ultralytics Precision | 73.47% |
| Ultralytics Recall | 70.65% |
| Micro Recall at confidence 0.25 | 82.05% |
| Macro Recall at confidence 0.25 | 75.00% |
| Micro Precision at confidence 0.25 | 66.15% |
| Micro F1 at confidence 0.25 | 73.25% |

- ZIP integrity, the checkpoint, the evaluation lock, the frozen manifest, and all 40 image and label hashes passed. Replaying the pinned AP procedure on the exported detections reproduced both mAP values and all 22 class AP values. Reconstructed Precision and Recall differed by less than 0.00000005 in absolute score. Inference time, 11.68 ms per image, is recorded from Kaggle. [Pinned Ultralytics metrics](https://github.com/ultralytics/ultralytics/blob/v8.4.215/ultralytics/utils/metrics.py)
- At the fixed operating point, matching used confidence ≥ 0.25, class agreement and one-to-one IoU ≥ 0.50. It reproduced all page and class counts and returned **553 TP, 283 FP and 121 FN**. Ultralytics standard Precision and Recall are macro averages at the confidence that maximizes smoothed mean F1.

## Results by class

TP, FP and FN use the fixed operating point. AP uses the confidence ranking. [Per-class CSV](docvision-final-test-assets/per_class_audit.csv)

| Class | Ground truth | AP@0.5 | AP@0.5:0.95 | TP | FP | FN | Evidence in the fixed-threshold errors |
|---|---:|---:|---:|---:|---:|---:|---|
| Caption | 10 | 70.17% | 57.78% | 6 | 3 | 4 | Two missed captions had overlapping predictions of another class. |
| Footnote | 7 | 34.90% | 30.77% | 3 | 2 | 4 | All four misses overlapped predictions of another class. Three were List-item. |
| Formula | 9 | 63.13% | 29.37% | 6 | 3 | 3 | All three FP had a same-class overlap below 0.50. Two misses had a matching Formula below confidence 0.25. |
| List-item | 105 | 69.76% | 54.80% | 89 | 69 | 16 | Of the 69 FP, 32 overlapped another class at IoU ≥ 0.50 and 20 had lower same-class overlap. |
| Page-footer | 23 | 83.80% | 52.12% | 19 | 4 | 4 | Two misses overlapped predictions of another class. |
| Page-header | 55 | 95.93% | 66.38% | 52 | 4 | 3 | Highest AP@0.5. Two misses had a matching prediction below confidence 0.25. |
| Picture | 47 | 83.92% | 62.39% | 36 | 11 | 11 | Ten misses had a matching low-confidence candidate. Seven FP had partial same-class overlap. |
| Section-header | 41 | 84.06% | 59.11% | 34 | 22 | 7 | Fifteen FP and six FN had cross-class overlap evidence. |
| Table | 12 | 81.56% | 65.25% | 9 | 6 | 3 | Two misses had an overlapping prediction of another class. |
| Text | 352 | 84.27% | 72.50% | 289 | 149 | 63 | Highest AP@0.5:0.95. FP include 41 class confusions, 41 localization errors and 26 duplicates. |
| Title | 13 | 59.06% | 39.73% | 10 | 10 | 3 | Five FP had partial same-class overlap. All misses had overlapping predictions of another class. |

- **FP evidence** · 101 different class at IoU ≥ 0.50, 83 same class at 0.10 ≤ IoU < 0.50, 40 duplicates of a matched ground truth, 14 different class with partial overlap, and 45 predictions with no annotation reaching IoU 0.10.
- **FN evidence** · 62 had a same-class prediction at IoU ≥ 0.50 below confidence 0.25, 51 overlapped a different class at the operating point, four had a same-class partial overlap and four had no qualifying candidate. Labels describe observable patterns. A confusion can contribute to both the FP and FN totals.
- **Confusion Matrix** · All 144 cells were reproduced. Rows are predictions and columns are ground truth. The matrix uses confidence **0.001** and class-agnostic matching for the purpose of exposing cross-class errors. It contains 590 diagonal matches, 76 off-diagonal matches and eight ground-truth objects assigned to background. The largest off-diagonal pairs are actual Text → predicted List-item (27), Section-header → Text (9), List-item → Text (8) and Text → Section-header (5). The 6,014 unmatched predictions in its background column use that low confidence cutoff. The FP total of 283 above uses confidence 0.25. [Matrix PNG](docvision-final-test-assets/confusion_matrix.png) · [Normalized matrix](docvision-final-test-assets/confusion_matrix_normalized.png) · [Rebuilt matrix CSV](docvision-final-test-assets/confusion_matrix_rebuilt.csv)
- **Visual evidence** · A correct Table at IoU 0.978, a Text → List-item error at IoU 0.982, a Formula box at IoU 0.398, a missed Footnote predicted as List-item at IoU 0.902, a duplicate List-item, and a Text prediction without matching annotation. [Figure](docvision-final-test-assets/examples.png) · [Figure case IDs](docvision-final-test-assets/example_details.csv) · [All box-level evidence](docvision-final-test-assets/box_audit.csv)

## Interpretation and limits

- The strongest supported result is reliable Page-header detection on this sample. Text and List-item account for **218/283 FP** at confidence 0.25. The test set also contains 352 Text objects, so counts and class-specific rates answer different questions.
- Final Test is a curated sample with 20 patent pages, 15 scientific articles, three financial reports and two manuals. Classes such as Footnote and Formula have only seven and nine objects. The evidence supports claims for this held-out sample. Source annotation ambiguity and the representativeness of other document types remain unmeasured.
- The localization and classification diagnoses use overlap and exported confidence. An unmatched prediction can cover visible content without an applicable ground-truth box. Causal attribution to annotation errors or training mechanisms remains untested. Any threshold effects are outside the frozen evaluation.
- The archive SHA-256 is `710611cbf8b4c5d4c8a47f388490bb51111760601a308de1ef95e1ed1145bc7a`. Reproduce with [audit_docvision_final.py](../research/scripts/audit_docvision_final.py), the frozen data bundle, the weights bundle and the evaluation lock. [Complete numerical audit](docvision-final-test-assets/audit.json)
