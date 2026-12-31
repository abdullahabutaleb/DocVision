# DocVision

DocVision detects document layout regions in a page image. The final Phase 3 model is the frozen E05 YOLO11s checkpoint. The [official website](https://abdullahabutaleb.github.io/DocVision/) presents Home, Research and Live Studio.

## Final results

The independent project holdout, Test-300, contains 300 pages. The saved E05 results are Precision 88.52%, Recall 84.99%, mAP50 90.00% and mAP50–95 76.17%. E05 was selected using validation results (mAP50 85.06%). Test-300 was held out from the original DocLayNet training partition. The site displays saved evaluation results and does not rerun the test.

## Project structure

- `showcase/site-v4/` is the published static website, including the six original demo documents and clearly labeled saved predictions.
- `hosting/railway-e05/` contains the FastAPI inference service, pinned dependencies, Dockerfile, licenses and corresponding source.
- `.github/workflows/pages.yml` deploys the site to GitHub Pages.
- `docs/phase3-deployment.md` describes deployment, health checks and offline behavior.
- Earlier notebooks, reports, site source and releases remain available as historical project records.

## Live Studio

The Studio accepts JPEG and PNG pages. Live inference requires the E05 API to be running. When it is unavailable, the six original demos can show saved E05 predictions labeled as precomputed. Custom uploads are never given simulated predictions.

## Artifacts and licensing

The frozen checkpoint and public Phase 3 artifacts are in the [Phase 3 E05 release](https://github.com/abdullahabutaleb/DocVision/releases/tag/v3.0.0-phase3-e05). The backend checks the checkpoint SHA-256 and exact class order on startup. See [deployment instructions](docs/phase3-deployment.md), [third-party notices](THIRD_PARTY_NOTICES.md), [AGPL-3.0](LICENSE), and the [source recovery limitation](showcase/site-v4/assets/notices/SOURCE_RECOVERY_AND_SCOPE.md). The original standalone evaluation and correction wrappers were not recovered. No claim of bit-for-bit historical training reproducibility is made.
