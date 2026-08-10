from __future__ import annotations

import asyncio
import os
import tempfile
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import __version__
from .adk_extractor import GoogleAdkExtractor, MODEL
from .cli import run_source_monitor
from .demo import seed_demo_workspace
from .mock_extractor import DeterministicMockExtractor
from .storage import read_json
from .workflow import WorkflowService


class RunRequest(BaseModel):
    run_monitor: bool = True
    item_id: str | None = None


app = FastAPI(
    title="Is The Road Open? Evidence Agent",
    version=__version__,
    description="Google ADK candidate extraction with a mandatory human publication gate.",
)
workspace = Path(os.getenv("ROAD_AGENT_WORKSPACE", Path.cwd())).resolve()
mode = os.getenv("ROAD_AGENT_MODE", "mock").lower()
latest_demo: dict[str, object] | None = None
run_lock = asyncio.Lock()


def _is_enabled(name: str) -> bool:
    return os.getenv(name, "").lower() in {"1", "true", "yes"}


def _gemini_runtime_configured() -> bool:
    developer_api = bool(os.getenv("GOOGLE_API_KEY"))
    vertex_ai = (
        (_is_enabled("GOOGLE_GENAI_USE_ENTERPRISE") or _is_enabled("GOOGLE_GENAI_USE_VERTEXAI"))
        and bool(os.getenv("GOOGLE_CLOUD_PROJECT"))
        and bool(os.getenv("GOOGLE_CLOUD_LOCATION"))
    )
    return developer_api or vertex_ai


@app.get("/healthz")
@app.get("/api/healthz")
def health() -> dict[str, object]:
    gemini_configured = _gemini_runtime_configured()
    return {
        "status": "ok",
        "service": "is-the-road-open-evidence-agent",
        "version": __version__,
        "framework": "Google ADK",
        "model": MODEL,
        "mode": mode,
        "geminiCredentialConfigured": gemini_configured,
        "liveDemoAvailable": mode == "gemini" and gemini_configured,
        "autoPublishEnabled": False,
        "humanReviewRequired": True,
    }


@app.get("/api/review-queue")
def review_queue() -> dict[str, object]:
    return read_json(workspace / "data" / "review-queue.json", {"schemaVersion": 1, "items": []})


@app.get("/api/agent/latest")
def latest_run() -> dict[str, object]:
    if latest_demo:
        return latest_demo
    latest_path = workspace / "data" / "agent-runs" / "latest.json"
    if latest_path.exists():
        return read_json(latest_path)
    demo_path = workspace / "public" / "data" / "agent-demo-run.json"
    if demo_path.exists():
        return read_json(demo_path)
    return {"status": "not-run", "message": "No agent run has been recorded."}


@app.post("/api/agent/demo")
async def run_demo() -> dict[str, object]:
    global latest_demo
    async with run_lock:
        with tempfile.TemporaryDirectory(prefix="road-agent-demo-") as temporary:
            demo_workspace = Path(temporary)
            item_id = seed_demo_workspace(demo_workspace)
            run = await WorkflowService(demo_workspace).execute(DeterministicMockExtractor(), "mock", item_id)
            latest_demo = run.model_dump(mode="json", by_alias=True)
            return latest_demo


@app.post("/api/agent/live-demo")
async def run_live_demo() -> dict[str, object]:
    """Run one live Gemini extraction against explicit synthetic evidence only."""
    global latest_demo
    if mode != "gemini":
        raise HTTPException(status_code=409, detail="Live Gemini demo is disabled in mock mode.")
    if not _gemini_runtime_configured():
        raise HTTPException(status_code=503, detail="Configure a supported Gemini runtime securely before live testing.")
    async with run_lock:
        with tempfile.TemporaryDirectory(prefix="road-agent-live-demo-") as temporary:
            demo_workspace = Path(temporary)
            item_id = seed_demo_workspace(demo_workspace)
            run = await WorkflowService(demo_workspace).execute(GoogleAdkExtractor(), "gemini-adk", item_id)
            if not run.publication_guard.get("unchanged", False):
                raise HTTPException(status_code=500, detail="Publication guard failed closed.")
            latest_demo = run.model_dump(mode="json", by_alias=True)
            return latest_demo


@app.post("/api/agent/run")
async def run_live(request: RunRequest) -> dict[str, object]:
    if mode != "gemini":
        raise HTTPException(status_code=409, detail="Live source processing is disabled in mock mode. Use /api/agent/demo.")
    if not _gemini_runtime_configured():
        raise HTTPException(status_code=503, detail="Configure a supported Gemini runtime securely before live testing.")
    async with run_lock:
        if request.run_monitor:
            await asyncio.to_thread(run_source_monitor, workspace)
        run = await WorkflowService(workspace).execute(GoogleAdkExtractor(), "gemini-adk", request.item_id)
        if not run.publication_guard.get("unchanged", False):
            raise HTTPException(status_code=500, detail="Publication guard failed closed.")
        return run.model_dump(mode="json", by_alias=True)


dist = workspace / "dist"
assets = dist / "assets"
if assets.exists():
    app.mount("/assets", StaticFiles(directory=assets), name="assets")


@app.get("/{path:path}")
def frontend(path: str):
    if not dist.exists():
        return health()
    candidate = (dist / path).resolve()
    if candidate != dist and dist not in candidate.parents:
        raise HTTPException(status_code=404)
    if candidate.is_file():
        return FileResponse(candidate)
    return FileResponse(dist / "index.html")
