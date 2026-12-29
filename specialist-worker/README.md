# Specialist Worker

Private, token-authenticated worker for deterministic specialist APIs.

## Capabilities
- YouTube transcript retrieval and public metadata lookup (metadata only; no media downloading).
- ComfyUI workflow queueing through an explicitly configured ComfyUI server.
- Mem0 add/search through Mem0 Cloud API.
- Reddit search via PRAW OAuth.
- Google Maps geocoding.
- Telegram bot sendMessage.

## Deploy
Build and run this directory as a private service. Set SPECIALIST_WORKER_TOKEN and only the provider secrets for capabilities you enable. Configure SPECIALIST_WORKER_URL and SPECIALIST_WORKER_TOKEN as Supabase Edge Function secrets. ComfyUI requires a separate GPU/model server; this worker is only the authenticated API bridge.

## Security
All endpoints require bearer authentication and owner_id. Keep this service on a private network or HTTPS gateway. Never expose provider keys to the APK.
