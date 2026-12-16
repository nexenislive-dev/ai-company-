# AI Company Task Worker

Persistent queue worker for tasks created in the app.

## Deploy
1. Copy .env.example to .env and fill the Supabase service-role key and AI provider secrets. Never commit .env.
2. From this directory run `docker compose up -d --build`.
3. Monitor with `docker compose logs -f`.

The worker claims queued tasks, asks the configured AI providers with failover, and writes a result/status back to the owner-scoped task row using the Supabase service role. It does not run arbitrary code, deploy apps, or produce APKs; those are separate workflows.
