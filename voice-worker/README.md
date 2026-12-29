# AI Company Voice Worker

A separately deployable CPU service using the requested Edge TTS and Whisper projects. It is not an AI-provider voice API. TTS uses Microsoft's online Edge speech endpoint through edge-tts; transcription runs local faster-whisper inference after the model is downloaded.

## Deploy
Build from repository root:
```bash
docker build -f voice-worker/Dockerfile -t ai-company-voice-worker .
docker run -d --name ai-company-voice-worker --restart unless-stopped -p 8090:8090 -e VOICE_WORKER_TOKEN='REPLACE_WITH_LONG_RANDOM_SECRET' -e WHISPER_MODEL=base ai-company-voice-worker
```
Expose only behind HTTPS and a firewall. Set Supabase Edge Function secrets `VOICE_WORKER_URL` and `VOICE_WORKER_TOKEN` to the public base URL and same token. Health endpoint requires bearer authentication.

## API
- `GET /health`: reports worker capabilities.
- `POST /synthesize`: JSON `{ "text": "...", "voice": "en-US-AriaNeural", "rate": "+0%", "volume": "+0%" }`; returns base64 MP3.
- `POST /transcribe`: JSON `{ "audio_base64": "...", "language": "en" }`; returns transcript and detected language.

Requests and responses are size-limited. The worker does not persist user audio. Whisper model weights are cached by the runtime. Edge TTS requires network access to its upstream service; it is not an offline TTS engine.
