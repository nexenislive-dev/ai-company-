# AI Company specialist workers

This Compose stack builds and runs the private specialist, voice, realtime, browser and coding-agent services implemented in this repository:

- `specialist-worker`: YouTube transcript/metadata/upload, ComfyUI queue/status bridge, Mem0, Reddit, Maps, Telegram, Blood Browser bridge, upstream Blackbird self-audit proxy, Tor privacy-rotation proxy and passive HTTP security-header audit.
- `blackbird-worker`: pinned upstream Blackbird CLI for a single owner-consented username search with JSON output; email, bulk lists, permutations, AI profiling, proxying and HTML dumps are disabled.
- `tor-worker`: isolated Tor SOCKS5 egress and authenticated circuit-rotation API. The SOCKS and control services are internal Compose-network only; no host ports are published. Rotation requires owner confirmation and has a 10-minute cooldown.
- `comfyui` (optional `gpu` profile): pinned upstream ComfyUI backend on the private Docker network with persistent model, custom-node and output volumes.
- `framepack-worker` (optional `gpu` profile): pinned official FramePack inference behind an authenticated API, persistent Hugging Face model cache, owner-scoped queue/status and private Supabase MP4 upload. First startup downloads 30GB+ of model weights; upstream documents RTX 30/40/50-series GPUs and at least 6GB VRAM.
- `ltx-worker` (separate `deploy/ltx` stack): pinned LTX-Video 2B distilled inference, private job API, persistent model cache and owner-scoped Supabase output upload. It is built and published by the same image workflow; deploy it separately on a CUDA GPU host.
- `blood-browser`: private upstream Blood Browser HTTP service; reachable only on the internal Compose network.
- `voice-worker`: Edge TTS and faster-whisper transcription.
- `kokoro-engine`: real Kokoro-82M inference service on the private Compose network; first use downloads the Apache-licensed weights.
- `f5-tts-engine` (optional `gpu` profile): isolated CUDA inference with user-authorized reference audio. Common pretrained weights are non-commercial licensed.
- `coqui-engine` (optional `gpu` profile): Coqui XTTS multilingual synthesis with user-authorized reference audio.
- `chatterbox-engine` (optional `gpu` profile): Chatterbox multilingual synthesis with optional authorized reference audio.
- `openvoice-engine` (optional `gpu` profile): OpenVoice V2 tone-colour conversion with a persistent model volume and authorized reference audio.
- `pipecat-worker`: authenticated realtime WebRTC voice sessions using local Whisper STT, Kokoro ONNX TTS and the existing OpenRouter key.
- `coding-agent-worker`: Claude Code, Codex, OpenHands and Aider in an isolated worker container, plus read-only Semgrep repository scans. GitHub writes are limited to the exact `AI_AGENT_ALLOWED_REPOS` allowlist and pushed to new branches.

## Start

1. Copy `.env.example` to `.env` and fill the required tokens, including `BLACKBIRD_WORKER_TOKEN`, `IP_ROTATION_TOKEN` and `TOR_CONTROL_PASSWORD`.
2. Set `GITHUB_TOKEN` to a fine-grained token with access only to the repositories the coding agents may edit. Do not use a broad personal token.
3. Set `AI_AGENT_ALLOWED_REPOS` to exact `owner/repo` values.
4. Start the CPU-capable stack with `docker compose up -d --build`. To start the optional ComfyUI, F5-TTS, Coqui XTTS, Chatterbox and OpenVoice GPU services on an NVIDIA host, use `docker compose --profile gpu up -d --build`.
5. Put the private worker URLs and matching bearer tokens into Supabase Edge Function secrets:
   - `SPECIALIST_WORKER_URL`, `SPECIALIST_WORKER_TOKEN`
   - `VOICE_WORKER_URL`, `VOICE_WORKER_TOKEN`
   - `CODING_AGENT_WORKER_URL`, `CODING_AGENT_WORKER_TOKEN`
   - `PIPECAT_SESSION_URL`, `PIPECAT_SESSION_TOKEN`
   - `FRAMEPACK_WORKER_URL`, `FRAMEPACK_WORKER_TOKEN`
   - `LTX_WORKER_URL`, `LTX_WORKER_TOKEN`

The FramePack and LTX worker images are also published to GHCR as `ghcr.io/nexenislive-dev/ai-company-framepack-worker:latest` and `ghcr.io/nexenislive-dev/ai-company-ltx-worker:latest`. Set `GHCR_OWNER` and the matching image tag variables in the respective `.env` files, authenticate to GHCR on the deployment host, then run `docker compose pull` before `docker compose up -d` to deploy the published images instead of building them locally. The Compose files retain their build definitions for local builds.

The Blackbird and Tor images are published separately as `ghcr.io/nexenislive-dev/ai-company-blackbird-worker:latest` and `ghcr.io/nexenislive-dev/ai-company-tor-worker:latest`. The same GHCR authentication requirement applies if the packages are private: log in on the deployment host, run `docker compose pull blackbird-worker tor-worker`, then `docker compose up -d --build`. The specialist proxy now waits for both workers to pass their authenticated health checks before starting, so an unavailable Tor bootstrap or Blackbird service does not silently appear ready.

The ports bind to loopback by default. For Pipecat, set `PIPECAT_PUBLIC_URL` to the HTTPS reverse-proxy URL and configure `PIPECAT_ICE_SERVERS_JSON` with TURN credentials for restrictive NATs. If Supabase Edge Functions run on a separate host, expose them only through a private network/VPN or an authenticated HTTPS reverse proxy; do not publish these worker ports directly to the public internet.

## Blackbird and privacy egress operations

After deployment, the authenticated `specialist.call` operation names are `blackbird.self_audit`, `ip.rotation.public_ip` and `ip.rotation.rotate`. Blackbird requires `username` and `owner_authorized: true`; it searches one username at a time through the pinned upstream CLI. Tor rotation requires `owner_confirmed: true`; the Tor SOCKS endpoint is available to trusted containers as `socks5h://tor-worker:9050`. Do not use Tor rotation to evade service bans, rate limits or access controls.

## Capability-specific credentials

Optional integrations fail closed until their credentials are set. Configure the relevant values from `.env.example` only when that capability is needed. The five AI provider keys used by the main application are not duplicated here; the Edge Function selects those from the existing Supabase provider configuration and passes the selected key only to the coding-agent worker or an authenticated Pipecat session for the duration of that operation. Kokoro uses `KOKORO_ENGINE_TOKEN` only for worker-to-worker authentication. ComfyUI is private-only and starts with an empty model volume; install `sd_xl_base_1.0.safetensors` under the persistent `models/checkpoints` volume (or pass another checkpoint name to `media.generate`) and install any required custom nodes before submitting workflows.

## Important boundaries

- This stack includes a CPU-capable Kokoro-82M inference container and optional ComfyUI, F5-TTS, Coqui XTTS, Chatterbox and OpenVoice GPU profiles. It does not deploy PentAGI. Those are separate runtimes with distinct hardware/security requirements.
- PentAGI remains a separate, owner-controlled deployment; see `deploy/pentagi/README.md`.
- No tests or deployment are run by this file addition. A successful image build/start is still required before the services can be called working in production.


## Isolated HPC/GPU compute plane

GPU-heavy services (ComfyUI/ControlNet, FramePack, LTX-Video and CUDA voice engines) now live in `deploy/hpc/compose.yaml`, not in this low-memory core stack. Before starting this stack, create the shared network once with `docker network create ai-company-hpc` (if it already exists, leave it unchanged). Then deploy the HPC plane separately from `deploy/hpc/` using `docker compose --profile gpu up -d`; only after that start this core stack. `specialist-worker` and `voice-worker` join both the core default network and the shared HPC network. See `deploy/hpc/README.md` for GPU prerequisites and honest test limits.
