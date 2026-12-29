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
}

def synthesize_remote(engine: str, payload: dict):
    env = ENGINE_ENV.get(engine)
    if not env:
        raise ValueError("Unsupported TTS engine")
    endpoint = os.getenv(env, "").rstrip("/")
    parsed = urlparse(endpoint)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        raise RuntimeError(env + " must be a private HTTPS endpoint")
    token = os.getenv(env.replace("_URL", "_TOKEN"), "")
    if not token:
        raise RuntimeError(env.replace("_URL", "_TOKEN") + " is not configured")
    response = requests.post(endpoint + "/synthesize", json=payload,
        headers={"Authorization": "Bearer " + token}, timeout=(10, 240),
        allow_redirects=False)
    response.raise_for_status()
    result = response.json()
    if not isinstance(result, dict) or not result.get("audio_base64"):
        raise RuntimeError("TTS engine returned no audio")
    return result
