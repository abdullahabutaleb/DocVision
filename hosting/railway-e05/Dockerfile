FROM python:3.12-slim-bookworm
WORKDIR /app
ENV USER=docvision LOGNAME=docvision PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 PIP_NO_CACHE_DIR=1 HOME=/tmp YOLO_CONFIG_DIR=/tmp/ultralytics YOLO_OFFLINE=true YOLO_AUTOINSTALL=false MPLBACKEND=Agg OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 OPENBLAS_NUM_THREADS=2 DOCVISION_WEIGHT=/app/model.pt
RUN apt-get update && apt-get install -y --no-install-recommends libglib2.0-0 libgl1 && rm -rf /var/lib/apt/lists/*
COPY requirements.txt requirements.lock ./
RUN python -m pip install --only-binary=:all: --index-url https://download.pytorch.org/whl/cpu torch==2.11.0+cpu torchvision==0.26.0+cpu && python -m pip install --only-binary=:all: -r requirements.lock && python -m pip check
COPY app.py serve.py model.pt source.tar.gz ./
USER 10001:10001
EXPOSE 8080
CMD ["sh","-c","exec python -m uvicorn serve:app --host 0.0.0.0 --port ${PORT:-8080} --workers 1 --no-access-log"]
