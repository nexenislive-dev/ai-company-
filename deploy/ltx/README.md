# LTX GPU worker deployment

This is a separate GPU service. It is not part of the low-memory specialist-worker stack.

1. Use a Linux host with an NVIDIA GPU, a compatible NVIDIA driver, Docker Engine and NVIDIA Container Toolkit.
2. Copy `.env.example` to `.env`; set the LTX bearer token and the project's Supabase URL and publishable key. Never use a service-role key here.
3. From this directory run `docker compose up -d --build`.
4. Configure `LTX_WORKER_URL` and `LTX_WORKER_TOKEN` in Supabase Edge Function secrets. Expose the worker only through authenticated HTTPS/private networking; the Compose port binds to loopback.
5. Check `GET /health` using the worker token and then inspect job status through the app's existing LTX flow.

The image clones LTX-Video and installs its CUDA inference dependencies. The first image build is large and downloads model/runtime dependencies; actual inference requires sufficient GPU VRAM and persistent storage. This deployment file does not run a build or claim the service is live.
