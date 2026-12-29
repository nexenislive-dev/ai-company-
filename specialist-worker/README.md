# Specialist Worker

Private, token-authenticated worker for deterministic specialist APIs.

## Capabilities
- YouTube public transcript retrieval and metadata lookup (metadata only).
- YouTube Data API MP4 publishing from signed Supabase Storage URLs.
- ComfyUI workflow queueing, prompt-status polling and bounded output retrieval through the private ComfyUI GPU service.
- Mem0 Cloud memory add/search.
- Reddit public search via PRAW OAuth.
- Google Maps geocoding via the official Python client.
- Telegram bot message sending via python-telegram-bot.

## Deploy
Build and run this directory as a private service. Copy .env.example to your deployment secret store and set SPECIALIST_WORKER_TOKEN. Configure SPECIALIST_WORKER_URL and SPECIALIST_WORKER_TOKEN as Supabase Edge Function secrets. Set only the optional provider credentials for capabilities you intend to use. Do not put provider secrets in the APK.

YouTube publishing requires the channel owner to complete Google OAuth and supply a refresh token with the YouTube upload scope. ComfyUI requires a separate GPU/model server; this worker is only the authenticated API bridge. Mem0, Reddit, Maps and Telegram require their respective provider credentials.

## Security
Every endpoint requires bearer authentication and owner_id. The YouTube upload endpoint only accepts signed objects under this project's Supabase Storage URL. Keep this service behind HTTPS/private networking. Metadata/transcript endpoints do not download video files or bypass access controls.
