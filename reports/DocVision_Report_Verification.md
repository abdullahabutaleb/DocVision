# DocVision final report verification

- **Deliverables:** `DocVision_Final_Report.pdf` (6 A4 pages) and editable `DocVision_Final_Report.docx`.
- **Primary academic source:** `CV_0135326_Project_Requirements.pdf`, pages 1–3. Phase 3 requires a 4–6 page PDF, unseen evaluation, error analysis and a 3–5 minute demo.
- **Evidence archive:** `data/docvision-final-notebook-artifacts-v2.zip` (SHA-256 `b2285e867263b2db5d60982d5ae040bfa65a73349d74bde89d36e69169584fa0`). The archived E05 `best.pt` and Test-200 manifest hashes match `final_evaluation_lock.json`.

| Requirement | Report section | Evidence checked |
|---|---|---|
| Problem, Track B, 11 classes | 1–2 | `notebooks/docvision_final_simple.ipynb`; DocLayNet v1.1 source card |
| Source, licence, >=200 labelled images and splits | 2 | `data/docvision-dataset-v1.zip` manifest; `data/docvision-train-1000-v1.zip` manifest; `reports/docvision-train1500-test200-audit.md` |
| Leakage checks and class coverage | 2 | Train-1500/Test-200 audit; frozen manifests; original YOLO label counts |
| Classical preprocessing and label conversion | 3 | Notebook cells 03.1–03.3; source COCO and saved YOLO label example |
| Pre-trained model, training settings and loss curves | 4 | `baseline_25/args.yaml`, `improved_e05/args.yaml`, both `results.csv` and `results.png` in evidence archive |
| E01–E07, Validation selection | 5 | `validation/val60_experiments.csv`, `validation/val150_summary.csv`, `comparison/Val-60/gates.json`, `final_evaluation_lock.json` |
| Unseen precision, recall, mAP@0.5, per-class and errors | 6–7 | `Test-200/metrics.json`, `per_class.csv`, `bootstrap_ci95.json`, `error_breakdown.csv`, archived confusion matrix |
| Demo on new input, limitations and references | 1, 7 | Notebook section 08 and bundled fictional `demo.jpg`; dataset and Ultralytics sources |

**Numerical checks.** Original labels: 280/60/60 images and 3,642/812/779 boxes. E05 Train-1000: 1,000 images, 910 documents, 13,571 boxes. Test-200: 200 pages, 109 documents, 3,467 ground-truth boxes. Fixed-threshold test totals recalculated from per-class records: 2,851 TP, 1,416 FP and 616 FN. E07 Val-60 precision decrease versus E05: 2.0464 percentage points, exceeding the frozen 2.0000-point limit by 0.0464 points.

**Presentation checks.** DOCX rendered to PDF with the bundled LibreOffice runtime. All six pages were visually inspected, including table wrapping, captions, plot labels, page numbers and margins. No cut-off text, overlaps or extra pages were observed. Test-200 and Validation figures are labelled separately. The report embeds model-generated plots and a confusion matrix, with no third-party document-page image. Public distribution of the underlying dataset pages or weights should still receive a separate licence review before publication.

**Scope.** This verification is of the report and archived evidence. No retraining, new evaluation, Colab rerun, site change, notebook edit or publication was performed.
