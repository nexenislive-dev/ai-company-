# AI Company LTX GPU worker

This is a separate GPU inference service. Supabase stores jobs and private MP4 artifacts; it does not run the video model.

## Model

The worker uses the open-weight LTX-Video 2B distilled pipeline from the official Lightricks repository and the `ltxv-2b-0.9.8-distilled.yaml` pipeline configuration. The worker refuses to run inference without a CUDA GPU. It does not call Grok, Synexa, Replicate, or another paid video-generation API.

## Required deployment configuration

Set these values on a GPU host with NVIDIA Container Toolkit:

- `LTX_WORKER_TOKEN`: long random bearer token shared with the Supabase Edge Function secret.
- `SUPABASE_URL`: the AI Company Supabase project URL.
- `SUPABASE_PUBLISHABLE_KEY`: the project's publishable key (not a service-role key).
- Optional: `LTX_MAX_SECONDS=10`, `LTX_DATA_DIR=/data`.

Build and run:

```bash
docker build -f ltx-worker/Dockerfile -t ai-company-ltx-worker .
docker run -d --name ai-company-ltx-worker --restart unless-stopped --gpus all \
  -p 8080:8080 -v ltx-jobs:/data \
  -e LTX_WORKER_TOKEN='REPLACE_WITH_RANDOM_SECRET' \
  -e SUPABASE_URL='https://YOUR_PROJECT.supabase.co' \
  -e SUPABASE_PUBLISHABLE_KEY='YOUR_PUBLISHABLE_KEY' \
  ai-company-ltx-worker
```

Configure Supabase Edge Function secrets:

- `LTX_WORKER_URL=https://YOUR_GPU_HOST`
- `LTX_WORKER_TOKEN=the_same_random_secret`

Expose the worker only over HTTPS and restrict access at the host/firewall. Never use a Supabase service-role key in this container. Persist `/data` so job state survives container restarts.

## API

- `GET /health`: worker status.
- `POST /generate`: enqueue a job. The caller provides a one-time Supabase signed upload token and an owner-scoped storage path.
- `GET /status/{job_id}?owner_id=...`: read a job status.

A job is only marked completed after the worker has produced an MP4 larger than 1KB and uploaded it to the requested private Supabase Storage path.

## Limits

The included 2B pipeline is a practical low-memory starting point, not a free unlimited GPU. Generation speed depends on the host GPU and available VRAM. The 720p preset is more demanding; start with 480p on smaller GPUs. LTX model weights are subject to their own license terms.
