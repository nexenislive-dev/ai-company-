"""Private endpoint router for optional open TTS engines.
The app never downloads model weights or executes arbitrary repository code.
Each engine must be deployed separately and exposed over a private HTTPS endpoint.
"""
import os
from urllib.parse import urlparse
import requests

ENGINE_ENV = {
    "kokoro": "KOKORO_ENGINE_URL",
    "f5-tts": "F5_TTS_ENGINE_URL",
    "coqui": "COQUI_TTS_ENGINE_URL",
    "openvoice": "OPENVOICE_ENGINE_URL",
    "chatterbox": "CHATTERBOX_ENGINE_URL",
    "coqui": "COQUI_TTS_ENGINE_URL",
    "openvoice": "OPENVOICE_ENGINE_URL",
    "chatterbox": "CHATTERBOX_ENGINE_URL",
}

def synthesize_remote(engine: str, payload: dict):
    env = ENGINE_ENV.get(engine)
    if not env:
        raise ValueError("Unsupported TTS engine")
    endpoint = os.getenv(env, "").rstrip("/")
    parsed = urlparse(endpoint)
    internal_service = (engine == "kokoro" and parsed.scheme == "http" and parsed.hostname == "kokoro-engine" and parsed.port == 8092) or (engine == "f5-tts" and parsed.scheme == "http" and parsed.hostname == "f5-tts-engine" and parsed.port == 8093) or (engine == "coqui" and parsed.scheme == "http" and parsed.hostname == "coqui-engine" and parsed.port == 8094) or (engine == "chatterbox" and parsed.scheme == "http" and parsed.hostname == "chatterbox-engine" and parsed.port == 8096) or (engine == "openvoice" and parsed.scheme == "http" and parsed.hostname == "openvoice-engine" and parsed.port == 8097)
    if (parsed.scheme != "https" and not internal_service) or not parsed.hostname or parsed.username or parsed.password:
        raise RuntimeError(env + " must be HTTPS (only private Compose TTS engine services may use internal HTTP)")
    token = os.getenv(env.replace("_URL", "_TOKEN"), "")
    if not token:
        raise RuntimeError(env.replace("_URL", "_TOKEN") + " is not configured")
    request_payload = dict(payload)
    if engine == "kokoro" and request_payload.get("voice", "").startswith("en-US-"):
        request_payload["voice"] = os.getenv("KOKORO_DEFAULT_VOICE", "af_heart")
    if engine == "f5-tts" and (not request_payload.get("reference_audio_base64") or not request_payload.get("reference_text")):
        raise RuntimeError("F5-TTS requires user-authorized reference audio and its transcript")
    if engine == "coqui" and not request_payload.get("reference_audio_base64"):
        raise RuntimeError("Coqui XTTS requires user-authorized reference audio")
    if engine == "openvoice" and not request_payload.get("reference_audio_base64"):
        raise RuntimeError("OpenVoice requires user-authorized reference audio")
    response = requests.post(endpoint + "/synthesize", json=request_payload,
        headers={"Authorization": "Bearer " + token}, timeout=(10, 240),
        allow_redirects=False)
    response.raise_for_status()
    result = response.json()
    if not isinstance(result, dict) or not result.get("audio_base64"):
        raise RuntimeError("TTS engine returned no audio")
    return result
