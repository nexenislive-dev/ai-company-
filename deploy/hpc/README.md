# Isolated HPC / GPU compute plane

GPU-heavy inference services are intentionally separated from the low-memory specialist stack. This plane contains ComfyUI/ControlNet, FramePack, LTX-Video, and CUDA voice engines. It is optional and does not start with the core application.

## Host requirements

- Linux x86_64 host with a supported NVIDIA GPU and enough VRAM for the selected model.
- NVIDIA driver, Docker Engine, Docker Compose v2 and NVIDIA Container Toolkit.
- Persistent disk for model weights. FramePack downloads more than 30GB on first startup; LTX and ComfyUI also download large model/runtime assets.
- A private network path from the core worker to the HPC network. Do not expose worker ports publicly.

A free CPU-only cloud instance cannot validate CUDA inference. GitHub-hosted standard runners do not provide an NVIDIA GPU. Do not mark GPU inference as passed unless a real CUDA host returns a successful health check and completes a small generation.

## Configure and start

1. Copy `.env.example` to `.env` and set unique long random bearer tokens.
2. Create the shared Docker network once: `docker network create ai-company-hpc` (ignore only the already-exists error).
3. From this directory run `docker compose --profile gpu config` to validate the resolved Compose model.
4. Build/start only after source/registry tests pass: `docker compose --profile gpu up -d --build`.
5. Configure Supabase Edge Function secrets `FRAMEPACK_WORKER_URL/TOKEN` and `LTX_WORKER_URL/TOKEN` with private authenticated HTTPS endpoints. The local host ports are loopback-only.
6. Start the core specialist stack normally. It remains on its own default network and does not require the HPC network. Only when intentionally enabling GPU-backed ComfyUI or GPU TTS access, apply `gpu-overlay.yaml` with the core Compose file.

## Service separation

- Core stack: API proxies, Blackbird, Tor, browser, Kokoro, Edge TTS, CPU Whisper and non-GPU services. It does not join the HPC network by default.
- HPC stack: ComfyUI, FramePack, LTX and CUDA voice engines. The optional `gpu-overlay.yaml` connects only the specialist and voice workers to this private network.
- HPC services use a separate Compose project and persistent model volumes. They are not started by the mobile app or by core-stack startup.

## Validation limits

The repository CI can compile Python sources, type-check the Edge Function, test adapter routing and validate Compose structure. These checks do not prove CUDA compatibility, model downloads, VRAM capacity, or real generated media. Those require the dedicated GPU host described above.
