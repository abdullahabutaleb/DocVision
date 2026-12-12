# DocVision — Experiment summary and notebook handoff

Historical selection record: the 40-page test below predates the final Test-200 evaluation of the same frozen E05 checkpoint. For final results, use `DocVision_Final_Report.pdf` and `DocVision_Report_Verification.md`.

## Model comparison on Val-60

All five checkpoints are YOLOv8n. Each row is a fresh evaluation of the saved best checkpoint on the same Val-60 pages at 640. It is independent of the best-epoch rows in the training logs.

| Run | Train pages | Epochs | Train size | Precision | Recall | mAP@0.5 | mAP@0.5:0.95 | Micro Recall 0.25 | Macro Recall 0.25 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Baseline 25 | 280 | 25 | 640 | 71.77% | 50.89% | 55.41% | 35.55% | 62.44% | 52.16% |
| Reference 50 | 280 | 50 | 640 | 74.41% | 53.36% | 60.88% | 40.08% | 67.73% | 55.15% |
| No Mosaic | 280 | 50 | 640 | 57.96% | 58.06% | 59.81% | 39.12% | 70.20% | 56.96% |
| High Resolution | 280 | 50 | 960 | 76.83% | 55.53% | 62.35% | 42.09% | 69.46% | 55.82% |
| E05 | 1000 | 50 | 960 | 79.95% | 68.82% | 80.06% | 55.85% | 81.90% | 75.70% |

## Interpretation and selection

- No Mosaic increased fixed Micro Recall relative to the 640 reference, while both AP means fell. Its outputs are archived.
- Re-evaluation at 960 on Val-60 was a separate resolution check. Reference 50 trained at 640 had 49.18% mAP@0.5 and 29.34% mAP@0.5:0.95. High Resolution trained at 960 had 58.89% mAP@0.5 and 39.33% mAP@0.5:0.95.
- E05 passed all Val-60 gates. Footnote and Formula reached mean fixed Recall 61.64%, so the YOLOv8s experiment was skipped. The Val-150 confirmation compared E05 and High Resolution on the same 150 pages at 640. All nine checks passed and E05 was frozen. [Val-150 decision](docvision-e05-val150-final-test.md)
- The 40-page Final Test was run once with the frozen E05. The old baseline Test numbers refer to an earlier model and a 60-page test set. A direct baseline comparison uses the shared Val-60 table above. [Final Test report](docvision-final-test.md)
- The E05 regime adds training pages and therefore more updates per epoch. The results support the expanded-data training regime. Data diversity and training exposure changed together.

## Notebook handoff

Use the official Baseline 25 and frozen E05 runs as the two primary experiments. Add a short summary of the other checkpoints to the shared validation section. Use the independent Final Test only for the final E05 evaluation. The archived loss plots, configuration files and checkpoint hashes are paired by run.

| Notebook material | File in the handoff ZIP |
|---|---|
| Baseline and E05 training curves and configuration | `baseline_25/` and `improved_e05/` |
| Shared model comparison and confirmation | `validation/val60_experiments.csv` and `validation/val150_summary.csv` |
| Final scores, confusion matrices and box-level audit | `final_test/` |
| Figure, case identifiers and reports | `final_test/audit/` and `docs/` |

The next notebook work is wiring the existing inputs and preprocessing to these two runs, loading the frozen result artifacts, and adding the final evaluation, error analysis and demo cells. A clean Colab run with the chosen artifact path remains to be verified. The training and test datasets remain in their dedicated ZIPs.
