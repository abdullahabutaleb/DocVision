import asyncio
from contextlib import asynccontextmanager
from urllib.request import Request, urlopen
from pathlib import Path
from fastapi.responses import FileResponse, HTMLResponse
from app import app

@app.get("/", response_class=HTMLResponse, include_in_schema=False)
def index():
    return '<p>DocVision E05 API · <a href="/docs">API</a> · <a href="/source">Corresponding source and notices</a></p>'

@app.get("/source", include_in_schema=False)
def source():
    return FileResponse(Path(__file__).with_name("source.tar.gz"), media_type="application/gzip", filename="docvision-source.tar.gz")


_original_lifespan = app.router.lifespan_context

def check_outbound():
    try:
        with urlopen(Request("https://pypi.org/pypi/ultralytics/8.4.215/json", method="HEAD"), timeout=5) as response:
            print("DOCVISION_OUTBOUND_CHECK", response.status, flush=True)
    except Exception as error:
        print("DOCVISION_OUTBOUND_CHECK failed", type(error).__name__, flush=True)

@asynccontextmanager
async def checked_lifespan(application):
    async with _original_lifespan(application):
        task = asyncio.create_task(asyncio.to_thread(check_outbound))
        yield
        await task

app.router.lifespan_context = checked_lifespan
