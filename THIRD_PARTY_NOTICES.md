# Third-party notices

## Phase 3 website and E05 service

The E05 service uses Ultralytics 8.4.215 under AGPL-3.0. Its [corresponding source and notices](hosting/railway-e05/) are included in the repository and offered by the running service at `/source`. See [Ultralytics licensing](https://www.ultralytics.com/license).

DocLayNet is provided by IBM / DS4SD under CDLA-Permissive-1.0. The website's [data notices](showcase/site-v4/assets/notices/DATA_NOTICES.md) identify the source and changes to the displayed figures. IBM Plex font notices are included in [the font directory](showcase/site-v4/fonts/).

## Historical site notices

## Ultralytics YOLO

DocVision uses Ultralytics YOLO 8.4.215 and fine-tuned YOLOv8n E05 weights. Ultralytics code, models, and fine-tuned weights are subject to AGPL-3.0. See [Ultralytics licensing](https://www.ultralytics.com/license) and the [upstream source](https://github.com/ultralytics/ultralytics). The project source, notebook, training and evaluation configuration, and inference code must accompany any public E05 weight distribution under AGPL-3.0. Preserve upstream notices and provide the complete corresponding source, including modifications, if any.

## DocLayNet v1.1

Source: [DocLayNet v1.1](https://huggingface.co/datasets/docling-project/DocLayNet-v1.1), revision `5e89392376049f4d589ea339ed64468310ed5c3f`. Data provider: IBM / DocLayNet contributors. License: [CDLA-Permissive-1.0](https://spdx.org/licenses/CDLA-Permissive-1.0.html). Dataset selections, PNGs, and YOLO labels derived from COCO annotations are modified data; identify them as converted selections and retain source attribution and metadata. CDLA Section 3 requires a copy of or link to the license, change notices for enhanced data, and preserved attribution. Sections 4 and 7 do not remove the publisher's responsibility to comply with privacy and other applicable law.

The public Git repository and v1.0.0 Release do not rehost the dataset archive. The notebook fetches selected pages from the pinned official source and retains the recorded conversion and attribution. Do not silently change frozen splits or scientific results. `research/scripts/fetch_doclaynet_sample.py` verifies source revision and RGB fingerprints; `research/scripts/stage_doclaynet_sample.py` creates the original Train/Val YOLO labels and checks the manifest. `research/scripts/verify_release_dataset.py` checks the optional locally held archive against the official images, labels, and split membership.

## Fonts

The site bundles Inter and JetBrains Mono under SIL Open Font License 1.1. Preserve [Inter's notice](showcase/site-v3/assets/fonts/Inter-OFL.txt) and [JetBrains Mono's notice](showcase/site-v3/assets/fonts/JetBrainsMono-OFL.txt) with the font files.
