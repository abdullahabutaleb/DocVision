<p align="center">
  <img src="docs/readme-assets/hero.svg" alt="DocVision: document layout detection, with a schematic page of cyan regions" width="100%">
</p>

<p align="center">
  <a href="https://abdullahabutaleb.github.io/DocVision/"><strong>Visit the website</strong></a>
  &nbsp;·&nbsp;
  <a href="https://colab.research.google.com/github/abdullahabutaleb/DocVision/blob/v3.0.0-phase3-e05/notebooks/docvision_phase3_public.ipynb"><strong>Open notebook in Colab</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/abdullahabutaleb/DocVision/releases/tag/v3.0.0-phase3-e05"><strong>Final E05 release</strong></a>
</p>

<p align="center">
  <img src="docs/readme-assets/stack.svg" alt="YOLO11s, PyTorch, FastAPI, GitHub Pages" width="450">
</p>

## Overview

DocVision detects layout regions in a document page image. Given a JPEG or PNG, the frozen E05 model returns bounding boxes, layout classes and confidence scores. The project explores how a single detector can identify structures such as titles, text, tables and pictures on varied document pages.

The website connects the research record to a Live Studio. It presents the saved experiments and evaluation results, and can send new images to the E05 API when the service is available.

## Website

### Home

[![DocVision Home showing the document anatomy introduction](docs/readme-assets/home.webp)](https://abdullahabutaleb.github.io/DocVision/#home)

### Research

[![DocVision Research showing the dataset and section navigation](docs/readme-assets/research.webp)](https://abdullahabutaleb.github.io/DocVision/#research)

### Live Studio

[![DocVision Live Studio showing an original document and its precomputed E05 detections](docs/readme-assets/studio.webp)](https://abdullahabutaleb.github.io/DocVision/#studio)

The Studio screenshot shows a **precomputed** E05 result on an original demo document. When the API is available, **Analyze layout** runs genuine inference. If it is unavailable, the six original demos can display their saved predictions; custom uploads cannot use the fallback.

## System architecture

![Diagram of the document input, browser Studio, FastAPI E05 service, detection response and separate saved-demo fallback](docs/readme-assets/architecture.svg)

GitHub Pages serves the static interface. Live requests go to the FastAPI service running the frozen PyTorch model on Railway. The browser renders the returned regions and scores. The service is configured for Serverless operation and may take time to wake after inactivity; the Studio shows its startup state and uses bounded retries.

### Saved detection examples

![Two original demo documents with boxes and confidence labels drawn from saved E05 predictions](docs/readme-assets/detections.webp)

Financial Report and Scientific Paper are original demo documents, not Test-300 pages. The overlays above are drawn from their saved E05 predictions; they are not new evaluation results.

## Final results

E05 was selected on **Validation-300** before the independent project **Test-300** evaluation. The following are the saved results, rounded to two decimal places.

| Split | Precision | Recall | mAP50 | mAP50–95 |
| --- | ---: | ---: | ---: | ---: |
| Validation-300 | 82.56% | 79.60% | 85.06% | 72.44% |
| Test-300 | **88.52%** | **84.99%** | **90.00%** | **76.17%** |

mAP summarizes average precision across classes; it is not classification accuracy. mAP50 uses an IoU threshold of 0.50, while mAP50–95 averages over thresholds from 0.50 to 0.95.

## Dataset and classes

The project uses IBM's [DocLayNet](https://github.com/DS4SD/DocLayNet) core archive **1.0.0**, under [CDLA-Permissive-1.0](https://cdla.dev/permissive-1-0/). The project splits were grouped by document:

| Project split | Pages | Documents | Annotated regions |
| --- | ---: | ---: | ---: |
| Training | 5,712 | 2,967 | 113,216 |
| Validation-300 | 300 | 117 | 4,108 |
| Test-300 | 300 | 121 | 3,663 |

Test-300 is a **project holdout from the original DocLayNet training partition**, not the upstream official test partition. The documented audit found no shared document identities or exact duplicate pages between Training and Test-300, and no near duplicates under the project's audit criteria.

The model's class order is: `Caption`, `Footnote`, `Formula`, `List-item`, `Page-footer`, `Page-header`, `Picture`, `Section-header`, `Table`, `Text`, `Title`.

## Experiment history

All rows use the same Validation-300 split. E05 achieved the highest recorded validation mAP50 and was frozen for the final test.

| Run | Model | Epochs | Training pages | Recorded change | Validation mAP50 |
| --- | --- | ---: | ---: | --- | ---: |
| B01 | YOLOv8n | 25 | 1,400 | Submitted baseline | 72.13% |
| E02 | YOLOv8n | 50 | 1,400 | Longer training schedule | 75.72% |
| E03 | YOLO11s | 50 | 1,400 | Move to YOLO11s | 78.73% |
| E04 | YOLO11s | 50 | 1,700 | Rare-class data expansion | 78.99% |
| E05 | YOLO11s | 50 | 5,712 | Expanded data; resumed from epoch 19 | **85.06%** |

The runs changed in model, schedule and training data. These comparisons do not isolate the effect of any one change.

## Repository guide

| Location | Contents |
| --- | --- |
| [`showcase/site-v4/`](showcase/site-v4/) | Published static website, original demos and saved predictions |
| [`hosting/railway-e05/`](hosting/railway-e05/) | FastAPI service, pinned dependencies, Dockerfile and source notices |
| [`notebooks/`](notebooks/) | Historical notebooks; the public Phase 3 notebook is linked above at its release tag |
| [`research/scripts/`](research/scripts/) | Dataset preparation and verification utilities |
| [`manifests/`](manifests/) | Dataset and evaluation records |
| [`reports/`](reports/) | Project reports and experiment records |
| [`docs/phase3-deployment.md`](docs/phase3-deployment.md) | Deployment and service notes |

## Run locally

For the static site, use Python's built-in HTTP server from the repository root:

```bash
python3 -m http.server 8770 --directory showcase/site-v4
```

Open `http://localhost:8770`. Saved demo predictions work without a live API. Live requests from a local origin require an API endpoint configured to allow that origin; the published site is configured for the GitHub Pages origin.

To build the separate API with Docker, run:

```bash
cd hosting/railway-e05
./prepare-model.sh .
docker build -t docvision-e05 .
docker run --rm -p 8080:8080 -e DOCVISION_ALLOWED_ORIGINS=http://localhost:8770 docvision-e05
```

The preparation script downloads the frozen release artifact and checks its SHA-256. The API exposes `GET /health`, `POST /predict` (raw JPEG/PNG bytes) and `GET /source`. It handles one inference at a time and limits uploads to 8 MiB and 16 megapixels. See the [backend README](hosting/railway-e05/README.md) for details. Local live use also requires pointing a frontend at that API.

## Reproducibility and limitations

- The [Phase 3 release](https://github.com/abdullahabutaleb/DocVision/releases/tag/v3.0.0-phase3-e05) contains the frozen checkpoint and saved artifacts. The E05 `best.pt` SHA-256 is `7dcd29b2685797bc2f4eac962d481f5ba4a41f13a118ea77aceff32de8758664`.
- The public notebook displays saved test results; it does not repeat Test-300 inference. The release also includes a [Colab-ready notebook revision](https://github.com/abdullahabutaleb/DocVision/releases/download/v3.0.0-phase3-e05/docvision_phase3_public_colab.ipynb), which can be opened in Colab after downloading.
- E05 resumed from epoch 19. A fresh uninterrupted training run is not claimed to reproduce it bit for bit. The original standalone evaluation and matching-correction wrappers were not recovered; saved results, settings and corrected evidence are preserved. See the [source recovery note](showcase/site-v4/assets/notices/SOURCE_RECOVERY_AND_SCOPE.md).
- Test-300 is a small, curated project holdout. Rare classes have limited support (for example, eight Footnote regions), and results may not transfer to other document collections. Live Studio availability depends on the hosted service.

## License and references

Project code is distributed under [AGPL-3.0](LICENSE). The E05 service uses Ultralytics under AGPL-3.0 and provides corresponding source at `/source`. DocLayNet and its derived figures retain their separate attribution and license; see [third-party notices](THIRD_PARTY_NOTICES.md) and [data notices](showcase/site-v4/assets/notices/DATA_NOTICES.md). Font notices are included in the [website font directory](showcase/site-v4/fonts/).

- Pfitzmann et al., [DocLayNet: A Large Human-Annotated Dataset for Document-Layout Segmentation](https://arxiv.org/abs/2206.01062), KDD 2022.
- Ultralytics, [YOLO11 documentation](https://docs.ultralytics.com/models/yolo11/) and [licensing](https://www.ultralytics.com/license).
- [Phase 3 deployment notes](docs/phase3-deployment.md) and [public E05 artifacts](https://github.com/abdullahabutaleb/DocVision/releases/tag/v3.0.0-phase3-e05).
