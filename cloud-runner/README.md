# Cloud Module Runner

Private cloud service used only by the Supabase Edge Function. It stores per-owner NPM module workspaces on a persistent Docker volume.

## Security
- Requires a bearer token; never expose the service publicly.
- Binds to localhost by default; put it behind a private network/reverse proxy for Edge Function connectivity.
- NPM scripts are disabled and package names are restricted to a fixed allowlist.
- Runs as an unprivileged Node user, read-only root filesystem, no Linux capabilities and resource limits.
- It manages dependencies only; it does not execute arbitrary project code.

## Deploy
Copy .env.example to .env, set a long random CLOUD_RUNNER_TOKEN, then run docker compose up -d --build. Configure CLOUD_RUNNER_URL and CLOUD_RUNNER_TOKEN as Supabase Edge Function secrets. Ensure the Supabase function can reach the runner over a private authenticated route.
