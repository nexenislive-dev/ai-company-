import base64
import os
import tempfile
from pathlib import Path

import soundfile as sf
import torch
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from f5_tts.api import F5TTS

TOKEN = os.getenv("F5_TTS_WORKER_TOKEN", "")
MODEL_NAME = os.getenv("F5_TTS_MODEL", "F5TTS_v1_Base")
DEVICE = os.getenv("F5_TTS_DEVICE", "cuda" if torch.cuda.is_available() else "cpu")
app = FastAPI(title="AI Company F5-TTS", version="1.0.0")
engine = None

class SynthesisRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    reference_audio_base64: str = Field(min_length=100, max_length=25000000)
    reference_text: str = Field(min_length=1, max_length=1000)
    rate: str = Field(default="+0%", pattern=r"^[+-]\\d{1,3}%$")

def authorize(value: str | None):
    if not TOKEN or value != "Bearer " + TOKEN:
        raise HTTPException(401, "Unauthorized")

def get_engine():
    global engine
    if engine is None:
        engine = F5TTS(model=MODEL_NAME, device=DEVICE)
    return engine

@app.get("/health")
def health(authorization: str | None = Header(default=None)):
    authorize(authorization)
    return {"ok": True, "service": "f5-tts", "model": MODEL_NAME, "device": DEVICE, "reference_audio_required": True}

@app.post("/synthesize")
def synthesize(body: SynthesisRequest, authorization: str | None = Header(default=None)):
    authorize(authorization)
    try:
        reference = base64.b64decode(body.reference_audio_base64, validate=True)
    except Exception:
        raise HTTPException(400, "reference_audio_base64 is invalid")
    if not reference or len(reference) > 18_000_000:
        raise HTTPException(413, "Reference audio must be between 1 byte and 18MB")
    speed = max(0.5, min(2.0, 1.0 + int(body.rate[:-1]) / 100.0))
    try:
        with tempfile.TemporaryDirectory(prefix="ai-company-f5-") as folder:
            ref_path = Path(folder) / "reference.wav"
            out_path = Path(folder) / "speech.wav"
            ref_path.write_bytes(reference)
            wav, sample_rate, _ = get_engine().infer(
                ref_file=str(ref_path),
                ref_text=body.reference_text,
                gen_text=body.text,
                speed=speed,
                file_wave=str(out_path),
            )
            data = out_path.read_bytes() if out_path.exists() else b""
            if not data:
                import io
                buffer = io.BytesIO()
                sf.write(buffer, wav, sample_rate, format="WAV", subtype="PCM_16")
                data = buffer.getvalue()
            if not data or len(data) > 15_000_000:
                raise HTTPException(502, "F5-TTS output is empty or exceeds 15MB")
            return {"ok": True, "engine": "f5-tts", "mime_type": "audio/wav", "audio_base64": base64.b64encode(data).decode("ascii"), "size_bytes": len(data), "sample_rate": int(sample_rate)}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(502, "F5-TTS inference failed: " + str(exc)[:300])
