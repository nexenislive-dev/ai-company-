import asyncio
import base64
import os
import tempfile
from pathlib import Path

import edge_tts
from fastapi import FastAPI, Header, HTTPException
from faster_whisper import WhisperModel
from pydantic import BaseModel, Field
from engine_router import synthesize_remote

app = FastAPI(title="AI Company Voice Worker", version="1.0.0")
TOKEN = os.environ.get("VOICE_WORKER_TOKEN", "")
MODEL_SIZE = os.environ.get("WHISPER_MODEL", "base")
whisper_model = None

class SynthesisRequest(BaseModel):
    engine: str = Field(default="auto", pattern=r"^(auto|edge|kokoro|f5-tts|coqui|openvoice|chatterbox)$")
    text: str = Field(min_length=1, max_length=5000)
    voice: str = Field(default="en-US-AriaNeural", max_length=100)
    rate: str = Field(default="+0%", pattern=r"^[+-]\d{1,3}%$")
    volume: str = Field(default="+0%", pattern=r"^[+-]\d{1,3}%$")
    language: str = Field(default="en", min_length=2, max_length=12)
    reference_audio_base64: str | None = Field(default=None, max_length=25_000_000)
    reference_text: str | None = Field(default=None, max_length=1000)

class TranscriptionRequest(BaseModel):
    audio_base64: str = Field(min_length=16, max_length=25_000_000)
    language: str | None = Field(default=None, max_length=12)

def authorize(authorization: str | None):
    if not TOKEN:
        raise HTTPException(503, "VOICE_WORKER_TOKEN is not configured")
    if authorization != "Bearer " + TOKEN:
        raise HTTPException(401, "Unauthorized")

@app.get("/health")
def health(authorization: str | None = Header(default=None)):
    authorize(authorization)
    return {"ok": True, "service": "voice-worker", "tts": "edge-tts", "stt": "faster-whisper", "whisper_model": MODEL_SIZE}

@app.post("/synthesize")
async def synthesize(body: SynthesisRequest, authorization: str | None = Header(default=None)):
    authorize(authorization)
    if body.engine == "f5-tts" and (not body.reference_audio_base64 or not body.reference_text):
        raise HTTPException(400, "F5-TTS requires user-authorized reference_audio_base64 and reference_text")
    request_payload = body.model_dump(exclude={"engine"})
    if body.engine == "auto":
        candidates = []
        if body.reference_audio_base64 and body.reference_text:
            candidates.append("f5-tts")
        if body.reference_audio_base64:
            candidates.extend(["openvoice", "coqui"])
        if body.language.lower().startswith(("hi", "bn", "ta", "te", "mr")):
            candidates.extend(["chatterbox", "kokoro"])
        else:
            candidates.extend(["kokoro", "chatterbox"])
        failures = []
        for candidate in candidates:
            try:
                result = synthesize_remote(candidate, request_payload)
                return {"ok": True, "engine": candidate, **result}
            except Exception as exc:
                failures.append(candidate + ": " + str(exc)[:160])
        # Edge TTS is the network fallback when no configured neural engine is reachable.
        fallback_reason = "; ".join(failures[-3:])
    elif body.engine != "edge":
        try:
            result = synthesize_remote(body.engine, request_payload)
            return {"ok": True, "engine": body.engine, **result}
        except Exception as exc:
            raise HTTPException(502, "Configured TTS engine failed: " + str(exc)[:240])
    else:
        fallback_reason = ""
    with tempfile.TemporaryDirectory() as folder:
        target = Path(folder) / "speech.mp3"
        communicate = edge_tts.Communicate(body.text, body.voice, rate=body.rate, volume=body.volume)
        await communicate.save(str(target))
        data = target.read_bytes()
        if not data or len(data) > 15_000_000:
            raise HTTPException(502, "TTS output is empty or exceeds 15MB")
        return {"ok": True, "engine": "edge", "fallback_reason": fallback_reason, "mime_type": "audio/mpeg", "audio_base64": base64.b64encode(data).decode(), "size_bytes": len(data), "voice": body.voice}

@app.post("/transcribe")
def transcribe(body: TranscriptionRequest, authorization: str | None = Header(default=None)):
    global whisper_model
    authorize(authorization)
    try:
        raw = base64.b64decode(body.audio_base64, validate=True)
    except Exception:
        raise HTTPException(400, "audio_base64 is invalid")
    if not raw or len(raw) > 18_000_000:
        raise HTTPException(413, "Audio must be between 1 byte and 18MB")
    if whisper_model is None:
        whisper_model = WhisperModel(MODEL_SIZE, device=os.environ.get("WHISPER_DEVICE", "cpu"), compute_type=os.environ.get("WHISPER_COMPUTE_TYPE", "int8"))
    with tempfile.TemporaryDirectory() as folder:
        source = Path(folder) / "input-audio"
        source.write_bytes(raw)
        segments, info = whisper_model.transcribe(str(source), language=body.language, vad_filter=True)
        text = " ".join(segment.text.strip() for segment in segments).strip()
        return {"ok": True, "text": text, "language": info.language, "language_probability": info.language_probability, "model": MODEL_SIZE}
