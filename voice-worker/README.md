# AI Company Voice Worker

The main CPU voice gateway using the Edge TTS and Whisper projects, with private routing to the Kokoro, F5-TTS, Coqui, OpenVoice and Chatterbox inference containers. It is not an AI-provider voice API. TTS uses Microsoft's online Edge speech endpoint through edge-tts; transcription runs local faster-whisper inference after the model is downloaded.

## Deploy
Build from repository root:
```bash
docker build -f voice-worker/Dockerfile -t ai-company-voice-worker .
docker run -d --name ai-company-voice-worker --restart unless-stopped -p 8090:8090 -e VOICE_WORKER_TOKEN='REPLACE_WITH_LONG_RANDOM_SECRET' -e WHISPER_MODEL=base ai-company-voice-worker
```
Expose only behind HTTPS and a firewall. Set Supabase Edge Function secrets `VOICE_WORKER_URL` and `VOICE_WORKER_TOKEN` to the public base URL and same token. Health endpoint requires bearer authentication.

## API
- `GET /health`: reports worker capabilities.
- `POST /synthesize`: accepts `engine=auto|edge|kokoro|f5-tts|coqui|openvoice|chatterbox`. Auto uses authorized reference-audio engines only when matching reference data is supplied, prefers Chatterbox for Indian languages and Kokoro for general speech, then falls back to Edge TTS if neural workers are unavailable; returns base64 MP3 or WAV. F5-TTS requires both `reference_audio_base64` and `reference_text`; Coqui and OpenVoice require authorized reference audio; Chatterbox accepts optional reference audio. Multilingual engines accept `language`.
- `POST /transcribe`: JSON `{ "audio_base64": "...", "language": "en" }`; returns transcript and detected language.

Requests and responses are size-limited. The worker does not persist user audio. Whisper model weights are cached by the runtime. Edge TTS requires network access to its upstream service; it is not an offline TTS engine. The five neural engines are deployed through `deploy/specialists/compose.yaml`; F5-TTS, Coqui, OpenVoice and Chatterbox require the optional NVIDIA GPU profile.
