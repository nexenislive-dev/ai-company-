import json
import os
import re
import shutil
import subprocess
import sys
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

import requests
from fastapi import BackgroundTasks, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

APP = FastAPI(title="AI Company LTX GPU Worker", version="1.0.0")
DATA_DIR = Path(os.getenv("LTX_DATA_DIR", "/data"))
JOBS_DIR = DATA_DIR / "jobs"
OUTPUT_DIR = DATA_DIR / "outputs"
JOBS_DIR.mkdir(parents=True, exist_ok=True)
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
WORKER_TOKEN = os.environ["LTX_WORKER_TOKEN"]
SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SUPABASE_PUBLISHABLE_KEY = os.environ["SUPABASE_PUBLISHABLE_KEY"]
LTX_REPO = Path(os.getenv("LTX_REPO", "/opt/LTX-Video"))
PIPELINE_CONFIG = os.getenv("LTX_PIPELINE_CONFIG", "configs/ltxv-2b-0.9.8-distilled.yaml")
MAX_SECONDS = int(os.getenv("LTX_MAX_SECONDS", "10"))
if not 2 <= MAX_SECONDS <= 10:
    raise RuntimeError("LTX_MAX_SECONDS must be between 2 and 10.")
GPU_LOCK = threading.Lock()


class GenerateRequest(BaseModel):
    job_id: str = Field(pattern=r"^[0-9a-f-]{36}$")
    owner_id: str = Field(pattern=r"^[0-9a-f-]{36}$")
    prompt: str = Field(min_length=4, max_length=4000)
    duration: int = Field(default=5, ge=2, le=10)
    aspect_ratio: Literal["9:16", "16:9", "1:1", "4:3", "3:4"] = "9:16"
    resolution: Literal["480p", "720p"] = "480p"
    output_path: str = Field(min_length=10, max_length=240)
    upload_token: str = Field(min_length=12, max_length=2000)


def now():
    return datetime.now(timezone.utc).isoformat()


def job_path(job_id: str) -> Path:
    return JOBS_DIR / (job_id + ".json")


def save_job(job_id: str, data: dict):
    target = job_path(job_id)
    temp = target.with_suffix(".tmp")
    temp.write_text(json.dumps(data, ensure_ascii=False))
    temp.replace(target)


def read_job(job_id: str):
    try:
        return json.loads(job_path(job_id).read_text())
    except FileNotFoundError:
        return None


@APP.on_event("startup")
def recover_interrupted_jobs():
    # BackgroundTasks are in-process; jobs that were active before a restart
    # cannot resume safely and must not remain "running" forever.
    for path in JOBS_DIR.glob("*.json"):
        try:
            data = json.loads(path.read_text())
            if data.get("status") in {"queued", "running", "uploading"}:
                job_id = str(data.get("job_id", path.stem))
                data.update({"status": "failed", "updated_at": now(), "error": "LTX worker restarted before this job completed; submit it again."})
                save_job(job_id, data)
        except (OSError, ValueError, TypeError):
            continue


def authorize(value: str | None):
    if value != "Bearer " + WORKER_TOKEN:
        raise HTTPException(status_code=401, detail="Invalid worker token")


def dimensions(aspect: str, resolution: str):
    presets = {
        "480p": {"9:16": (448, 768), "16:9": (768, 448), "1:1": (640, 640), "4:3": (640, 480), "3:4": (480, 640)},
        "720p": {"9:16": (704, 1280), "16:9": (1280, 704), "1:1": (896, 896), "4:3": (896, 672), "3:4": (672, 896)},
    }
    width, height = presets[resolution][aspect]
    return width, height


def render_and_upload(req: GenerateRequest):
    GPU_LOCK.acquire()
    render_dir = OUTPUT_DIR / req.job_id
    output = OUTPUT_DIR / (req.job_id + ".mp4")
    try:
        render_dir.mkdir(parents=True, exist_ok=True)
        save_job(req.job_id, {"job_id": req.job_id, "owner_id": req.owner_id, "status": "running", "updated_at": now(), "detail": "Loading LTX open-weight model on GPU."})
        import torch
        if not torch.cuda.is_available():
            raise RuntimeError("No CUDA GPU is available on this LTX worker.")
        if not LTX_REPO.joinpath("inference.py").exists():
            raise RuntimeError("LTX-Video repository is missing from the worker image.")
        width, height = dimensions(req.aspect_ratio, req.resolution)
        frames = (((req.duration * 24 - 1 + 7) // 8) * 8) + 1
        if frames < 9 or frames > 241:
            raise ValueError("Requested frame count is outside the configured safe range.")
        runner = render_dir / "ai_company_run_inference.py"
        runner.write_text(
            """from pathlib import Path
import shutil
import sys
from ltx_video.inference import infer, InferenceConfig

cfg = InferenceConfig(
    pipeline_config=sys.argv[1],
    prompt=sys.argv[2],
    height=int(sys.argv[3]),
    width=int(sys.argv[4]),
    num_frames=int(sys.argv[5]),
    frame_rate=24,
    output_path=sys.argv[6],
)
infer(cfg)
videos = sorted(Path(sys.argv[6]).glob("video_output_*.mp4"), key=lambda p: p.stat().st_mtime)
if not videos:
    raise RuntimeError("LTX inference did not produce an MP4")
shutil.copy2(videos[-1], sys.argv[7])
output = Path(sys.argv[7])
if not output.is_file() or output.stat().st_size < 1024:
    raise RuntimeError("LTX inference did not produce a valid MP4")
"""
        )
        config = str((LTX_REPO / PIPELINE_CONFIG).resolve())
        if not Path(config).is_file():
            raise RuntimeError("LTX pipeline config not found: " + PIPELINE_CONFIG)
        command = [sys.executable, str(runner), config, req.prompt, str(height), str(width), str(frames), str(render_dir), str(output)]
        result = subprocess.run(command, cwd=str(LTX_REPO), capture_output=True, text=True, timeout=2700)
        if result.returncode != 0:
            detail = (result.stderr or result.stdout or "LTX inference failed")[-5000:]
            raise RuntimeError(detail)
        if not output.is_file() or output.stat().st_size < 1024:
            raise RuntimeError("LTX inference completed without a valid MP4 output.")
        compressed = OUTPUT_DIR / (req.job_id + "-compressed.mp4")
        compression = subprocess.run(["ffmpeg", "-y", "-i", str(output), "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "27", "-maxrate", "2500k", "-bufsize", "5000k", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(compressed)], capture_output=True, text=True, timeout=300)
        if compression.returncode != 0 or not compressed.is_file() or compressed.stat().st_size < 1024:
            raise RuntimeError("LTX MP4 compression failed: " + (compression.stderr or compression.stdout or "unknown ffmpeg error")[-1000:])
        output.unlink(missing_ok=True)
        compressed.replace(output)
        size = output.stat().st_size
        if size > 45_000_000:
            raise RuntimeError("Generated MP4 exceeds the 45MB Supabase Free per-file limit. Reduce duration or resolution.")
        save_job(req.job_id, {"job_id": req.job_id, "owner_id": req.owner_id, "status": "uploading", "updated_at": now(), "size_bytes": size, "detail": "Uploading finished MP4 to private Supabase Storage."})
        if not req.output_path.startswith(req.owner_id + "/generated-videos/") or ".." in req.output_path.split("/"):
            raise RuntimeError("Output path is outside the owner's private video folder.")
        upload_url = f"{SUPABASE_URL}/storage/v1/object/upload/sign/company-files/{req.output_path}?token={req.upload_token}"
        with output.open("rb") as video:
            uploaded = requests.put(upload_url, headers={"apikey": SUPABASE_PUBLISHABLE_KEY, "Authorization": "Bearer " + SUPABASE_PUBLISHABLE_KEY, "Content-Type": "video/mp4"}, data=video, timeout=600)
        if not uploaded.ok:
            raise RuntimeError("Supabase Storage upload failed: HTTP " + str(uploaded.status_code) + " " + uploaded.text[:1000])
        save_job(req.job_id, {"job_id": req.job_id, "owner_id": req.owner_id, "status": "completed", "updated_at": now(), "size_bytes": size, "output_path": req.output_path, "duration_seconds": req.duration, "width": width, "height": height, "frames": frames, "provider": "LTX-Video 2B open weights"})
    except Exception as exc:
        save_job(req.job_id, {"job_id": req.job_id, "owner_id": req.owner_id, "status": "failed", "updated_at": now(), "error": str(exc)[:5000]})
    finally:
        output.unlink(missing_ok=True)
        (OUTPUT_DIR / (req.job_id + "-compressed.mp4")).unlink(missing_ok=True)
        shutil.rmtree(render_dir, ignore_errors=True)
        GPU_LOCK.release()


@APP.get("/health")
def health(authorization: str | None = Header(default=None)):
    authorize(authorization)
    try:
        import torch
        gpu_available = bool(torch.cuda.is_available())
        gpu_name = torch.cuda.get_device_name(0) if gpu_available else None
        return {"ok": gpu_available, "worker": "ltx-video-2b", "gpu_required": True, "gpu_available": gpu_available, "gpu_name": gpu_name, "model_config": PIPELINE_CONFIG}
    except Exception as exc:
        return {"ok": False, "worker": "ltx-video-2b", "gpu_required": True, "gpu_available": False, "error": str(exc)[:300]}


@APP.post("/generate")
def generate(req: GenerateRequest, background: BackgroundTasks, authorization: str | None = Header(default=None)):
    authorize(authorization)
    if req.duration > MAX_SECONDS:
        raise HTTPException(status_code=400, detail=f"LTX worker maximum duration is {MAX_SECONDS} seconds.")
    if req.job_id in {p.stem for p in JOBS_DIR.glob("*.json")}:
        existing = read_job(req.job_id)
        if existing and existing.get("owner_id") == req.owner_id:
            return {"ok": True, **existing}
        raise HTTPException(status_code=409, detail="Job ID already exists.")
    if not req.output_path.startswith(req.owner_id + "/generated-videos/") or ".." in req.output_path.split("/"):
        raise HTTPException(status_code=400, detail="Invalid owner-scoped output path.")
    save_job(req.job_id, {"job_id": req.job_id, "owner_id": req.owner_id, "status": "queued", "created_at": now(), "updated_at": now()})
    background.add_task(render_and_upload, req)
    return {"ok": True, "job_id": req.job_id, "status": "queued", "provider": "LTX-Video 2B open weights"}


@APP.get("/status/{job_id}")
def status(job_id: str, owner_id: str, authorization: str | None = Header(default=None)):
    authorize(authorization)
    if not re.fullmatch(r"[0-9a-f-]{36}", job_id) or not re.fullmatch(r"[0-9a-f-]{36}", owner_id):
        raise HTTPException(status_code=400, detail="Invalid job or owner ID.")
    data = read_job(job_id)
    if not data or data.get("owner_id") != owner_id:
        raise HTTPException(status_code=404, detail="Video job not found.")
    return {"ok": True, **data}
