# DocVision v1.0.0

Frozen YOLOv8n E05 and its final Test-200 evidence. E05 was selected on validation and kept after the E06 YOLO26n and E07 comparisons. Test-40 is historical; no model training or evaluation was rerun for this release.

Code and the fine-tuned E05 weight are offered under [AGPL-3.0](https://github.com/abdullahabutaleb/DocVision/blob/v1.0.0/LICENSE), with [corresponding source and reproduction instructions](https://github.com/abdullahabutaleb/DocVision/blob/v1.0.0/README.md). The dataset is fetched from the publisher under [CDLA-Permissive-1.0](https://github.com/abdullahabutaleb/DocVision/blob/v1.0.0/THIRD_PARTY_NOTICES.md); the Release does not rehost its pages. Keep these notices accessible from the published Release page.

Assets to attach to a **draft** GitHub Release, after the source commit and `v1.0.0` tag are prepared:

- `docvision-final-notebook-artifacts-v2.zip` — frozen E05 checkpoint, configs, validation and Test-200 evidence, and synthetic demo.
- `SHA256SUMS.txt` — SHA-256 value for the artifact.

The dataset archive remains local and is not a Release asset. By default, the notebook fetches the 400 selected pages from the pinned official DocLayNet source, verifies RGB hashes, stages the original Train/Val splits, and converts the recorded COCO boxes to YOLO labels. Manual upload of the locally verified dataset archive remains available. Attach only the two named assets above. Keep the Release draft until the public source, notebook links, license notices, Pages, and anonymous Colab smoke test have passed. The public report has no Student ID; the academic PDF is local only.
