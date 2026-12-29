import base64
import os
import tempfile
from pathlib import Path

import soundfile as sf
import torch
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

TOKEN = os.getenv("CHATTERBOX_WORKER_TOKEN", "")
DEVICE = os.getenv("CHATTERBOX_DEVICE", "cuda" if torch.cuda.is_available() else "cpu")
MODEL_VERSION = os.getenv("CHATTERBOX_MODEL_VERSION", "v3")
app = FastAPI(title="AI Company Chatterbox Multilingual TTS", version="1.0.0")
engine = None

class SynthesisRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    language: str = Field(default="en", min_length=2, max_length=5)
    reference_audio_base64: str | None = Field(default=None, max_length=25_000_000)

def authorize(value: str | None):
    if not TOKEN or value != "Bearer " + TOKEN:
        raise HTTPException(401, "Unauthorized")

def get_engine():
    global engine
    if engine is None:
        engine = ChatterboxMultilingualTTS.from_pretrained(device=torch.device(DEVICE), t3_model=MODEL_VERSION)
    return engine

@app.get("/health")
def health(authorization: str | None = Header(default=None)):
    authorize(authorization)
    return {"ok": True, "service": "chatterbox-multilingual", "model": MODEL_VERSION, "device": DEVICE}

@app.post("/synthesize")
def synthesize(body: SynthesisRequest, authorization: str | None = Header(default=None)):
    authorize(authorization)
    reference = None
    if body.reference_audio_base64:
        try:
            reference = base64.b64decode(body.reference_audio_base64, validate=True)
        except Exception:
            raise HTTPException(400, "reference_audio_base64 is invalid")
        if not reference or len(reference) > 18_000_000:
            raise HTTPException(413, "Reference audio must be between 1 byte and 18MB")
    try:
        with tempfile.TemporaryDirectory(prefix="ai-company-chatterbox-") as folder:
            reference_path = None
            if reference:
                reference_path = str(Path(folder) / "reference-audio")
                Path(reference_path).write_bytes(reference)
            audio = get_engine().generate(
                text=body.text,
                language_id=body.language.lower(),
                audio_prompt_path=reference_path,
            )
            samples = audio.squeeze(0).detach().cpu().numpy()
            output = Path(folder) / "speech.wav"
            sf.write(str(output), samples, get_engine().sr, format="WAV", subtype="PCM_16")
            data = output.read_bytes()
            if not data or len(data) > 15_000_000:
                raise HTTPException(502, "Chatterbox output is empty or exceeds 15MB")
            return {"ok": True, "engine": "chatterbox", "mime_type": "audio/wav", "audio_base64": base64.b64encode(data).decode("ascii"), "size_bytes": len(data), "sample_rate": get_engine().sr}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(502, "Chatterbox inference failed: " + str(exc)[:300])
