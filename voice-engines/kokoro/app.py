import base64
import io
import os
from functools import lru_cache

import numpy as np
import soundfile as sf
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from kokoro import KPipeline

TOKEN = os.getenv("KOKORO_WORKER_TOKEN", "")
DEFAULT_VOICE = os.getenv("KOKORO_DEFAULT_VOICE", "af_heart")
app = FastAPI(title="AI Company Kokoro TTS", version="1.0.0")

class SynthesisRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5000)
    voice: str = Field(default=DEFAULT_VOICE, min_length=2, max_length=80)
    rate: str = Field(default="+0%", pattern=r"^[+-]\\d{1,3}%$")

def authorize(value: str | None):
    if not TOKEN or value != "Bearer " + TOKEN:
        raise HTTPException(401, "Unauthorized")

def language_for_voice(voice: str) -> str:
    prefix = voice[:1].lower()
    return prefix if prefix in {"a", "b", "e", "f", "h", "i", "j", "p", "z"} else "a"

@lru_cache(maxsize=8)
def pipeline(language: str):
    return KPipeline(lang_code=language)

@app.get("/health")
def health(authorization: str | None = Header(default=None)):
    authorize(authorization)
    return {"ok": True, "service": "kokoro-tts", "model": "Kokoro-82M", "languages": ["a", "b", "e", "f", "h", "i", "j", "p", "z"]}

@app.post("/synthesize")
def synthesize(body: SynthesisRequest, authorization: str | None = Header(default=None)):
    authorize(authorization)
    try:
        percentage = int(body.rate[:-1])
        speed = max(0.5, min(2.0, 1.0 + percentage / 100.0))
        generator = pipeline(language_for_voice(body.voice))(body.text, voice=body.voice, speed=speed, split_pattern=r"\\n+")
        chunks = []
        for _, _, audio in generator:
            if hasattr(audio, "detach"):
                audio = audio.detach().cpu().numpy()
            chunk = np.asarray(audio, dtype=np.float32).reshape(-1)
            if chunk.size:
                chunks.append(chunk)
        chunks = [chunk for chunk in chunks if chunk.size]
        if not chunks:
            raise HTTPException(502, "Kokoro produced no audio")
        audio = np.concatenate(chunks)
        output = io.BytesIO()
        sf.write(output, audio, 24000, format="WAV", subtype="PCM_16")
        data = output.getvalue()
        if not data or len(data) > 15_000_000:
            raise HTTPException(502, "Kokoro output is empty or exceeds 15MB")
        return {"ok": True, "engine": "kokoro", "mime_type": "audio/wav", "audio_base64": base64.b64encode(data).decode("ascii"), "size_bytes": len(data), "voice": body.voice, "sample_rate": 24000}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(502, "Kokoro inference failed: " + str(exc)[:300])
