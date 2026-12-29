# Pipecat realtime voice session worker

This is a real Pipecat SmallWebRTC session service. It uses local Whisper STT and Kokoro ONNX TTS (use `hf_alpha` for Hindi; `af_heart` is US English) with the OpenRouter-compatible LLM endpoint selected by the Supabase Edge Function. The OpenRouter key is passed only when a session is created, held in worker memory, and never returned to the client.

## API

- `POST /sessions` (service bearer token): creates an owner-scoped ephemeral session and returns a separate short-lived client session token plus WebRTC signaling URLs.
- `POST /sessions/{id}/offer` (session bearer token): accepts a WebRTC SDP offer and returns an SDP answer.
- `POST /sessions/{id}/ice` (session bearer token): applies ICE candidate updates.
- `DELETE /sessions/{id}` (session bearer token): closes the session and peer connection.
- `GET /health` (service bearer token): reports service health.

Sessions expire after 20 minutes by default and are held in memory; restart closes all sessions. A public HTTPS URL is required for the signaling service. For users behind restrictive NATs, deploy a TURN server and configure ICE server URLs before exposing production voice sessions.

## Configuration

Set `PIPECAT_SESSION_TOKEN`, `PIPECAT_PUBLIC_URL`, `PIPECAT_MODEL`, `PIPECAT_VOICE`, and the Whisper model/device settings. The service is designed for the existing Supabase provider-key selection; no AI key is embedded in the image or APK.
