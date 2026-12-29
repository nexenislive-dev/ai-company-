import base64
import os
import tempfile
import zipfile
from functools import lru_cache
from pathlib import Path

import requests
import soundfile as sf
import torch
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from melo.api import TTS
from openvoice import se_extractor
from openvoice.api import ToneColorConverter

TOKEN = os.getenv("OPENVOICE_WORKER_TOKEN", "")
DEVICE = os.getenv("OPENVOICE_DEVICE", "cuda:0" if torch.cuda.is_available() else "cpu")
MODEL_DIR = Path(os.getenv("OPENVOICE_MODEL_DIR", "/models"))
CHECKPOINT_DIR = MODEL_DIR / "checkpoints_v2"
CHECKPOINT_URL = "https://myshell-public-repo-host.s3.amazonaws.com/openvoice/checkpoints_v2_0417.zip"
app = FastAPI(title="AI Company OpenVoice V2", version="1.0.0")
converter = None
models = {}

class SynthesisRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    language: str = Field(default="en", min_length=2, max_length=5)
    reference_audio_base64: str = Field(min_length=100, max_length=25_000_000)

def authorize(value: str | None):
    if not TOKEN or value != "Bearer " + TOKEN:
        raise HTTPException(401, "Unauthorized")

def ensure_checkpoints():
    required = CHECKPOINT_DIR / "converter" / "config.json"
    if required.exists():
        return
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    archive = MODEL_DIR / "openvoice-v2.zip"
    if not archive.exists():
        with requests.get(CHECKPOINT_URL, stream=True, timeout=(20, 600)) as response:
            response.raise_for_status()
            with archive.open("wb") as output:
                total = 0
                for chunk in response.iter_content(1024 * 1024):
                    if chunk:
                        total += len(chunk)
                        if total > 2_000_000_000:
                            raise RuntimeError("OpenVoice checkpoint archive exceeds 2GB")
                        output.write(chunk)
    with zipfile.ZipFile(archive) as bundle:
        for member in bundle.infolist():
            target = (MODEL_DIR / member.filename).resolve()
            if MODEL_DIR.resolve() not in target.parents and target != MODEL_DIR.resolve():
                raise RuntimeError("Unsafe path in OpenVoice checkpoint archive")
        bundle.extractall(MODEL_DIR)
    archive.unlink(missing_ok=True)
    if not required.exists():
        raise RuntimeError("OpenVoice V2 converter checkpoint was not found after extraction")

def get_converter():
    global converter
    if converter is None:
        ensure_checkpoints()
        converter = ToneColorConverter(str(CHECKPOINT_DIR / "converter" / "config.json"), device=DEVICE)
        converter.load_ckpt(str(CHECKPOINT_DIR / "converter" / "checkpoint.pth"))
    return converter

LANGUAGES = {"en": "EN", "es": "ES", "fr": "FR", "zh": "ZH", "ja": "JP", "ko": "KR"}

@lru_cache(maxsize=6)
def get_base_model(language: str):
    ensure_checkpoints()
    model = TTS(language=language, device=DEVICE)
    speakers = model.hps.data.spk2id
    if not speakers:
        raise RuntimeError("MeloTTS did not expose any base speakers")
    speaker_key = next(iter(speakers)).lower().replace("_", "-")
    embedding = CHECKPOINT_DIR / "base_speakers" / "ses" / (speaker_key + ".pth")
    if not embedding.exists():
        raise RuntimeError("OpenVoice source speaker embedding is missing: " + embedding.name)
    source_se = torch.load(embedding, map_location=DEVICE, weights_only=True)
    return model, next(iter(speakers.values())), source_se

@app.get("/health")
def health(authorization: str | None = Header(default=None)):
    authorize(authorization)
    return {"ok": True, "service": "openvoice-v2", "device": DEVICE, "models_downloaded": (CHECKPOINT_DIR / "converter" / "config.json").exists(), "languages": sorted(LANGUAGES)}

@app.post("/synthesize")
def synthesize(body: SynthesisRequest, authorization: str | None = Header(default=None)):
    authorize(authorization)
    language = LANGUAGES.get(body.language.lower())
    if not language:
        raise HTTPException(400, "OpenVoice V2 supports en, es, fr, zh, ja and ko")
    try:
        reference = base64.b64decode(body.reference_audio_base64, validate=True)
    except Exception:
        raise HTTPException(400, "reference_audio_base64 is invalid")
    if not reference or len(reference) > 18_000_000:
        raise HTTPException(413, "Reference audio must be between 1 byte and 18MB")
    try:
        with tempfile.TemporaryDirectory(prefix="ai-company-openvoice-") as folder:
            ref_path = Path(folder) / "reference-audio"
            source_path = Path(folder) / "source.wav"
            output_path = Path(folder) / "speech.wav"
            ref_path.write_bytes(reference)
            tone_converter = get_converter()
            target_se, _ = se_extractor.get_se(str(ref_path), tone_converter, target_dir=str(Path(folder) / "processed"), vad=True)
            base_model, speaker_id, source_se = get_base_model(language)
            base_model.tts_to_file(body.text, speaker_id, str(source_path), speed=1.0)
            tone_converter.convert(str(source_path), source_se, target_se, output_path=str(output_path), message="AI Company")
            data = output_path.read_bytes()
            if not data or len(data) > 15_000_000:
                raise HTTPException(502, "OpenVoice output is empty or exceeds 15MB")
            return {"ok": True, "engine": "openvoice", "mime_type": "audio/wav", "audio_base64": base64.b64encode(data).decode("ascii"), "size_bytes": len(data), "language": body.language}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(502, "OpenVoice inference failed: " + str(exc)[:300])
