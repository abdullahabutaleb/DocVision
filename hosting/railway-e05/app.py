"""Single-worker, CPU-only DocVision Phase 3 E05 demo. Accept one raw JPEG or PNG."""
import asyncio
import hashlib
import io
import os
from contextlib import asynccontextmanager
from pathlib import Path

os.environ.update(YOLO_OFFLINE="true", YOLO_AUTOINSTALL="false")
import cv2
import numpy as np
import torch
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
# Bind Pillow's decoder before Ultralytics replaces Image.open with a HEIF fallback.
from PIL.Image import DecompressionBombError, open as open_image
from starlette.concurrency import run_in_threadpool
from ultralytics import YOLO

SHA256 = "7dcd29b2685797bc2f4eac962d481f5ba4a41f13a118ea77aceff32de8758664"
CLASSES = ("Caption", "Footnote", "Formula", "List-item", "Page-footer", "Page-header",
           "Picture", "Section-header", "Table", "Text", "Title")
FORMATS = {"image/jpeg": "JPEG", "image/png": "PNG"}
MAX_BYTES = 8 * 1024**2
MAX_PIXELS = 16_000_000


def limit_threads(_predictor):
    # Ultralytics can reset the thread count when it initializes the CPU device.
    if torch.get_num_threads() != 2:
        torch.set_num_threads(2)


@asynccontextmanager
async def lifespan(app):
    path = Path(os.environ.get("DOCVISION_WEIGHT", "model.pt"))
    with path.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != SHA256:
            raise RuntimeError("Unexpected DocVision weight SHA-256")
    cv2.setNumThreads(1)
    torch.set_num_threads(2)
    torch.set_num_interop_threads(1)
    model = YOLO(str(path))
    if model.names != dict(enumerate(CLASSES)):
        raise RuntimeError("Unexpected DocVision class order")
    model.add_callback("on_predict_start", limit_threads)
    app.state.model = model
    app.state.busy = asyncio.Lock()
    yield


app = FastAPI(title="DocVision", version="3.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=[x.strip() for x in os.environ.get(
    "DOCVISION_ALLOWED_ORIGINS", "http://127.0.0.1:8769,http://localhost:8769").split(",") if x.strip()],
    allow_methods=["GET", "POST"], allow_headers=["Content-Type"])


@app.get("/health")
async def health():
    return {"status": "ready", "model": "E05", "sha256": SHA256, "classes": CLASSES}


def infer(model, data, media_type):
    try:
        with open_image(io.BytesIO(data), formats=["PNG", "JPEG"]) as header:
            if header.format != FORMATS[media_type]:
                raise HTTPException(415, "Image type does not match Content-Type")
            if header.width * header.height > MAX_PIXELS:
                raise HTTPException(413, "Image exceeds 16 megapixels")
            if getattr(header, "is_animated", False):
                raise HTTPException(415, "Only single images are supported")
            header.verify()
        if media_type == "image/jpeg" and not data.rstrip().endswith(b"\xff\xd9"):
            raise ValueError("Incomplete JPEG")
        image = cv2.imdecode(np.frombuffer(data, dtype=np.uint8), cv2.IMREAD_COLOR)
        if image is None:
            raise ValueError("Decode failed")
    except DecompressionBombError:
        raise HTTPException(413, "Image exceeds 16 megapixels") from None
    except (OSError, ValueError, SyntaxError, cv2.error):
        raise HTTPException(400, "Invalid image") from None

    result = model.predict(image, device="cpu", imgsz=960, conf=0.25, iou=0.70,
                           max_det=300, verbose=False)[0]
    predictions = [
        {"class_id": int(cls), "label": CLASSES[int(cls)], "confidence": score,
         "xyxy": [x1, y1, x2, y2]}
        for x1, y1, x2, y2, score, cls in result.boxes.data.tolist()
    ]
    return {"width": image.shape[1], "height": image.shape[0], "model": "E05", "sha256": SHA256, "predictions": predictions}


@app.post("/predict")
async def predict(request: Request):
    media_type = request.headers.get("content-type", "").split(";")[0].strip().lower()
    if media_type not in FORMATS:
        raise HTTPException(415, "Send raw image/jpeg or image/png")
    if app.state.busy.locked():
        raise HTTPException(503, "Model is busy", headers={"Retry-After": "1"})
    async with app.state.busy:
        data = bytearray()
        async for chunk in request.stream():
            if len(data) + len(chunk) > MAX_BYTES:
                raise HTTPException(413, "Image exceeds 8 MiB")
            data.extend(chunk)
        return await run_in_threadpool(infer, app.state.model, data, media_type)
