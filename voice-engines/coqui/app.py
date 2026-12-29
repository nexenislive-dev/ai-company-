import base64
import os
import tempfile
from pathlib import Path

import torch
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from TTS.api import TTS

TOKEN = os.getenv("COQUI_WORKER_TOKEN", "")
MODEL_NAME = os.getenv("COQUI_MODEL", "tts_models/multilingual/multi-dataset/xtts_v2")
DEVICE = os.getenv("COQUI_DEVICE", "cuda" if torch.cuda.is_available() else "cpu")
app = FastAPI(title="AI Company Coqui TTS", version="1.0.0")
engine = None

class SynthesisRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    language: str = Field(default="en", min_length=2, max_length=12)
    reference_audio_base64: str = Field(min_length=100, max_length=25000000)

def authorize(value: str | None):
    if not TOKEN or value != "Bearer " + TOKEN:
        raise HTTPException(401, "Unauthorized")

def get_engine():
    global engine
    if engine is None:
        engine = TTS(model_name=MODEL_NAME, progress_bar=False, gpu=DEVICE == "cuda")
    return engine

@app.get("/health")
def health(authorization: str | None = Header(default=None)):
    authorize(authorization)
    return {"ok": True, "service": "coqui-tts", "model": MODEL_NAME, "device": DEVICE, "reference_audio_required": True}

@app.post("/synthesize")
def synthesize(body: SynthesisRequest, authorization: str | None = Header(default=None)):
    authorize(authorization)
    try:
        reference = base64.b64decode(body.reference_audio_base64, validate=True)
    except Exception:
        raise HTTPException(400, "reference_audio_base64 is invalid")
    if not reference or len(reference) > 18_000_000:
        raise HTTPException(413, "Reference audio must be between 1 byte and 18MB")
    try:
        with tempfile.TemporaryDirectory(prefix="ai-company-coqui-") as folder:
            ref_path = Path(folder) / "reference-audio"
            out_path = Path(folder) / "speech.wav"
            ref_path.write_bytes(reference)
            get_engine().tts_to_file(text=body.text, speaker_wav=str(ref_path), language=body.language, file_path=str(out_path))
            data = out_path.read_bytes()
            if not data or len(data) > 15_000_000:
                raise HTTPException(502, "Coqui output is empty or exceeds 15MB")
            return {"ok": True, "engine": "coqui", "mime_type": "audio/wav", "audio_base64": base64.b64encode(data).decode("ascii"), "size_bytes": len(data)}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(502, "Coqui TTS inference failed: " + str(exc)[:300])
