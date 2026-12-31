# DocVision E05 API
The original FastAPI inference code is in app.py. The wrapper serves the corresponding source at /source. No model training or Test-300 evaluation is performed.

Frozen checkpoint SHA-256: 7dcd29b2685797bc2f4eac962d481f5ba4a41f13a118ea77aceff32de8758664

Runtime: Python 3.12, CPU PyTorch 2.11.0, Ultralytics 8.4.215. From this directory, run `./prepare-model.sh .` to download and verify the frozen checkpoint, then build with the included Dockerfile. The checkpoint is excluded from Git. Set PORT for the hosting platform and DOCVISION_ALLOWED_ORIGINS for the intended frontend origin. POST raw image/jpeg or image/png to /predict; GET /health for readiness.

License: AGPL-3.0 for covered code; see included license and notices. The corresponding source archive includes the exact Ultralytics source in third_party. Upstream: https://github.com/ultralytics/ultralytics/tree/v8.4.215 . DocLayNet attribution is in DATA_NOTICES.md. Historical training reproducibility limitations remain as documented in the project.
