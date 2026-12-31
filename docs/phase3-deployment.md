# Phase 3 deployment

## Website

GitHub Pages publishes `showcase/site-v4/` through `.github/workflows/pages.yml` on changes to the site or workflow on `master`. The public URL is https://abdullahabutaleb.github.io/DocVision/. Only this directory is deployed. The previous site remains in Git history and is not served as an alternative.

## E05 API

The service lives in `hosting/railway-e05/`. Run `./prepare-model.sh .` from that directory to download and verify the frozen checkpoint from the public Phase 3 release. The checkpoint is excluded from Git. Build with the included Dockerfile and set `DOCVISION_ALLOWED_ORIGINS=https://abdullahabutaleb.github.io` on the service. Configure the website's `config.js` with the service's HTTPS URL if the endpoint changes.

The service exposes `GET /health`, `POST /predict` with raw JPEG or PNG bytes, and `GET /source` for corresponding source. It accepts one inference at a time, with an 8 MiB and 16-megapixel limit. Check `/health` for E05, its SHA-256 and class order before a presentation. Start the service only when needed and stop it after use to conserve trial credits. Hosting availability and trial credits depend on the account.

## Offline behavior

When the API is unavailable, original demo documents can display saved, explicitly labeled E05 predictions. Custom uploads require a running API. No training or Test-300 inference is performed by the website or service.

## Source and attribution

The service includes AGPL notices and a corresponding-source archive. See `DATA_NOTICES.md` in the backend and the website's `assets/notices/` for DocLayNet attribution, modifications and font licenses. The standalone historical evaluation and matching-correction wrappers were not recovered.
