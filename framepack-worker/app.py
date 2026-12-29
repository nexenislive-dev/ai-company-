import base64
import json
import os
import re
import shutil
import subprocess
import sys
import threading
import time
from pathlib import Path
from typing import Any

import requests
from fastapi import BackgroundTasks, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

APP = FastAPI(title="AI Company FramePack Worker", version="1.0.0")
TOKEN = os.getenv("FRAMEPACK_WORKER_TOKEN", "")
SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.getenv("SUPABASE_PUBLISHABLE_KEY", "")
DATA = Path(os.getenv("FRAMEPACK_DATA_DIR", "/data"))
JOBS = DATA / "jobs"
INPUTS = DATA / "inputs"
OUTPUTS = DATA / "outputs"
UPSTREAM = Path(os.getenv("FRAMEPACK_REPO", "/opt/FramePack"))
GRADIO_URL = os.getenv("FRAMEPACK_GRADIO_URL", "http://127.0.0.1:7860")
MAX_SECONDS = max(1, min(int(os.getenv("FRAMEPACK_MAX_SECONDS", "10")), 120))
LOCK = threading.Lock()
GPU_LOCK = threading.Lock()
PROCESS: subprocess.Popen | None = None

for folder in (JOBS, INPUTS, OUTPUTS):
    folder.mkdir(parents=True, exist_ok=True)


def auth(value: str | None):
    if not TOKEN or value != "Bearer " + TOKEN:
        raise HTTPException(401, "Unauthorized")


def job_path(job_id: str) -> Path:
    if not re.fullmatch(r"[0-9a-f-]{36}", job_id):
        raise HTTPException(400, "Invalid job ID")
    return JOBS / (job_id + ".json")


def read_job(job_id: str) -> dict[str, Any] | None:
    path = job_path(job_id)
    try:
        value = json.loads(path.read_text())
        return value if isinstance(value, dict) else None
    except FileNotFoundError:
        return None


def save_job(job_id: str, data: dict[str, Any]):
    path = job_path(job_id)
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(data))
    temp.replace(path)


def start_upstream():
    global PROCESS
    if not (UPSTREAM / "demo_gradio.py").is_file():
        raise RuntimeError("Pinned FramePack upstream source is missing.")
    if PROCESS and PROCESS.poll() is None:
        return
    PROCESS = subprocess.Popen(
        [sys.executable, "demo_gradio.py", "--server", "127.0.0.1", "--port", "7860"],
        cwd=str(UPSTREAM), stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT,
        env=os.environ.copy(),
    )
    deadline = time.time() + 60 * 30
    while time.time() < deadline:
        if PROCESS.poll() is not None:
            raise RuntimeError("FramePack upstream process exited during model startup.")
        try:
            response = requests.get(GRADIO_URL, timeout=5)
            if response.ok:
                return
        except requests.RequestException:
            pass
        time.sleep(5)
    raise RuntimeError("FramePack model startup timed out after 30 minutes.")


class GenerateRequest(BaseModel):
    job_id: str = Field(min_length=36, max_length=36)
    owner_id: str = Field(min_length=36, max_length=36)
    prompt: str = Field(min_length=1, max_length=2000)
    image_base64: str = Field(min_length=32, max_length=20_000_000)
    image_mime_type: str = Field(default="image/jpeg", pattern="^(image/jpeg|image/png|image/webp)$")
    duration: float = Field(default=5, ge=1, le=120)
    output_path: str = Field(min_length=10, max_length=512)
    upload_token: str = Field(min_length=8, max_length=4096)


def extract_video_path(value: Any) -> Path:
    candidate = value
    if isinstance(candidate, dict):
        candidate = candidate.get("path") or candidate.get("name") or candidate.get("video")
    if isinstance(candidate, (list, tuple)) and candidate:
        candidate = candidate[0]
    if isinstance(candidate, dict):
        candidate = candidate.get("path") or candidate.get("name")
    if not isinstance(candidate, str) or not candidate:
        raise RuntimeError("FramePack returned no video file.")
    path = Path(candidate)
    if not path.is_absolute():
        path = UPSTREAM / path
    if not path.is_file() or path.stat().st_size < 1024:
        raise RuntimeError("FramePack output file is missing or empty.")
    return path


def render_and_upload(req: GenerateRequest):
    with GPU_LOCK:
        image_path = INPUTS / (req.job_id + (".png" if req.image_mime_type == "image/png" else ".webp" if req.image_mime_type == "image/webp" else ".jpg"))
        output_path = OUTPUTS / (req.job_id + ".mp4")
        try:
            save_job(req.job_id, {"job_id": req.job_id, "owner_id": req.owner_id, "status": "running", "updated_at": int(time.time()), "detail": "Running FramePack image-conditioned video inference."})
            raw = base64.b64decode(req.image_base64, validate=True)
            if not raw or len(raw) > 15_000_000:
                raise ValueError("Input image must be 1–15MB.")
            image_path.write_bytes(raw)
            import torch
            if not torch.cuda.is_available():
                raise RuntimeError("FramePack requires an NVIDIA CUDA GPU; no GPU is visible to this worker.")
            start_upstream()
            from gradio_client import Client
            client = Client(GRADIO_URL, verbose=False)
            job = client.submit(
                str(image_path), req.prompt, "", 31337, req.duration, 9, 25,
                1.0, 10.0, 0.0, 6.0, True, 16, fn_index=1
            )
            result = job.result()
            source = extract_video_path(result)
            shutil.copy2(source, output_path)
            if not output_path.is_file() or output_path.stat().st_size < 1024:
                raise RuntimeError("FramePack produced an invalid MP4.")
            if output_path.stat().st_size > 45_000_000:
                raise RuntimeError("FramePack MP4 exceeds the configured 45MB private-storage limit.")
            if not req.output_path.startswith(req.owner_id + "/generated-videos/") or ".." in req.output_path.split("/"):
                raise ValueError("Output path is outside the owner's private video folder.")
            save_job(req.job_id, {"job_id": req.job_id, "owner_id": req.owner_id, "status": "uploading", "updated_at": int(time.time()), "size_bytes": output_path.stat().st_size})
            signed_url = f"{SUPABASE_URL}/storage/v1/object/upload/sign/company-files/{req.output_path}?token={req.upload_token}"
            with output_path.open("rb") as stream:
                uploaded = requests.put(signed_url, headers={"apikey": SUPABASE_KEY, "Authorization": "Bearer " + SUPABASE_KEY, "Content-Type": "video/mp4"}, data=stream, timeout=600)
            if not uploaded.ok:
                raise RuntimeError("Supabase Storage upload failed: HTTP " + str(uploaded.status_code))
            save_job(req.job_id, {"job_id": req.job_id, "owner_id": req.owner_id, "status": "completed", "updated_at": int(time.time()), "size_bytes": output_path.stat().st_size, "output_path": req.output_path, "duration_seconds": req.duration, "provider": "lllyasviel/FramePack"})
        except Exception as exc:
            save_job(req.job_id, {"job_id": req.job_id, "owner_id": req.owner_id, "status": "failed", "updated_at": int(time.time()), "error": str(exc)[:3000]})
        finally:
            image_path.unlink(missing_ok=True)
            output_path.unlink(missing_ok=True)


@APP.on_event("startup")
def startup():
    for path in JOBS.glob("*.json"):
        try:
            record = json.loads(path.read_text())
            if record.get("status") in {"queued", "running", "uploading"}:
                record.update({"status": "failed", "error": "FramePack worker restarted; in-process generation cannot resume.", "updated_at": int(time.time())})
                path.write_text(json.dumps(record))
        except Exception:
            continue


@APP.on_event("shutdown")
def shutdown():
    if PROCESS and PROCESS.poll() is None:
        PROCESS.terminate()


@APP.get("/health")
def health(authorization: str | None = Header(default=None)):
    auth(authorization)
    try:
        import torch
        gpu = bool(torch.cuda.is_available())
        if not gpu:
            raise HTTPException(503, "No NVIDIA CUDA GPU is visible to the FramePack worker.")
        return {"ok": True, "worker": "framepack", "gpu_required": True, "gpu_available": True, "gpu_name": torch.cuda.get_device_name(0), "upstream_source": "lllyasviel/FramePack"}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(503, "FramePack GPU runtime is not ready: " + str(exc)[:250])


@APP.post("/generate")
def generate(req: GenerateRequest, background: BackgroundTasks, authorization: str | None = Header(default=None)):
    auth(authorization)
    if req.duration > MAX_SECONDS:
        raise HTTPException(400, f"FramePack worker maximum duration is {MAX_SECONDS} seconds.")
    if not re.fullmatch(r"[0-9a-f-]{36}", req.job_id) or not re.fullmatch(r"[0-9a-f-]{36}", req.owner_id):
        raise HTTPException(400, "Invalid job or owner ID.")
    if not req.output_path.startswith(req.owner_id + "/generated-videos/") or ".." in req.output_path.split("/"):
        raise HTTPException(400, "Invalid owner-scoped output path.")
    with LOCK:
        existing = read_job(req.job_id)
        if existing:
            if existing.get("owner_id") != req.owner_id:
                raise HTTPException(409, "Job ID already belongs to another owner.")
            return {"ok": True, **existing}
        save_job(req.job_id, {"job_id": req.job_id, "owner_id": req.owner_id, "status": "queued", "created_at": int(time.time()), "updated_at": int(time.time())})
    background.add_task(render_and_upload, req)
    return {"ok": True, "job_id": req.job_id, "status": "queued", "provider": "lllyasviel/FramePack"}


@APP.get("/status/{job_id}")
def status(job_id: str, owner_id: str, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not re.fullmatch(r"[0-9a-f-]{36}", owner_id):
        raise HTTPException(400, "Invalid owner ID.")
    data = read_job(job_id)
    if not data or data.get("owner_id") != owner_id:
        raise HTTPException(404, "FramePack job not found.")
    return {"ok": True, **data}
