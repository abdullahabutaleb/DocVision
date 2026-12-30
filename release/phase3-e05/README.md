# Phase 3 E05 release

This release uses the frozen YOLO11s E05 checkpoint, SHA-256:
7dcd29b2685797bc2f4eac962d481f5ba4a41f13a118ea77aceff32de8758664

This is distinct from the historical v2.0.0 weights. The complete reviewed Phase 3 artifact and corresponding-source package is the docvision-phase3-e05-artifacts.zip release asset, accompanied by SHA256SUMS.txt. It includes training/resume/preparation source, the unmodified Ultralytics 8.4.215 source archive, data/model/font license notices and source inventory. See SOURCE_RECOVERY_AND_SCOPE.md inside that archive for the documented missing historical standalone evaluation/correction wrappers. No claim of complete historical or bitwise training reproducibility is made.

The tagged public notebook displays saved Test-300 results and performs inference only on three preselected frozen original demo pages. Training and Test-300 inference must not be executed. This notebook has not yet been verified in a fresh Colab runtime; the academic executed notebook is a separate verification deliverable. Academic personal identifiers are omitted from this public copy.
