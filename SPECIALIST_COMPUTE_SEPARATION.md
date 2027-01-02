# Specialist repository compute separation

This file defines the compute boundary for the AI Company specialist repository set.
It is a routing/deployment classification, not a claim that every external service is deployed or live-tested.

## GPU-required / isolated HPC plane

Keep these repositories and their inference services out of the default CPU stack:

| Upstream repository | Runtime / reason |
|---|---|
| `comfyanonymous/ComfyUI` | ComfyUI image inference worker; NVIDIA GPU and model weights required by the configured deployment. |
| `lllyasviel/ControlNet` | ControlNet workflow runs through ComfyUI; compatible checkpoint/preprocessor and GPU model volume required. |
| `lllyasviel/FramePack` | Dedicated CUDA image-to-video worker; supported NVIDIA GPU and 30GB+ first-run model download. |
| `Lightricks/LTX-Video` | Dedicated CUDA video worker; GPU host and LTX worker URL/token required. |
| `SWivid/F5-TTS` | Optional CUDA voice engine; GPU profile and authorized reference audio. |
| `coqui-ai/TTS` | XTTS engine is in the optional GPU profile for practical throughput; review model license before commercial use. |
| `myshell-ai/OpenVoice` | CUDA voice engine with persistent model volume; authorized reference audio. |
| `resemble-ai/chatterbox` | CUDA voice engine; GPU profile and first-run model download. |

Deployment boundary: `deploy/hpc/compose.yaml` is the separate optional GPU plane. These services must not be started as part of the default CPU/core stack. The existing `gpu` Compose profile and `gpu-overlay.yaml` remain the only intended connection from core workers to the private HPC network.

## No-GPU core / standard-host execution

These repositories have CPU-capable, browser, API, build, or ordinary worker paths and must remain available without an NVIDIA GPU:

### Core workers, voice and browser
- `microsoft/playwright`
- `rany2/edge-tts`
- `openai/whisper` (faster-whisper CPU runtime)
- `hexgrad/kokoro` (CPU-capable default voice engine)
- `pipecat-ai/pipecat` (configured CPU Whisper + Kokoro path)
- `context-dot-dev/blood-browser`
- `antoniaci/blackbird` (consent-based username audit)
- `gr33n37/gr33n37-ip-changer` (Tor privacy circuit worker)

### Coding and defensive analysis
- `anthropics/claude-code`
- `openai/codex`
- `All-Hands-AI/OpenHands`
- `Aider-AI/aider`
- `semgrep/semgrep`
- `mem0ai/mem0`

### API and data integrations
- `jdepoix/youtube-transcript-api`
- `yt-dlp/yt-dlp` (metadata lookup path only)
- `googleapis/google-api-python-client`
- `googlemaps/google-maps-services-python`
- `praw-dev/praw`
- `python-telegram-bot/python-telegram-bot`
- `supabase/supabase`

### CPU build and media project paths
- `blender/blender` (CPU render path; GPU acceleration is optional, not a requirement of the configured worker)
- `FFmpeg/FFmpeg`
- `remotion-dev/remotion`
- `heygen-com/hyperframes`
- `greensock/GSAP`
- `mrdoob/three.js` (browser WebGL; not a server GPU inference worker)
- `expo/expo`
- `vercel/next.js`
- `withastro/astro`
- `tailwindlabs/tailwindcss`
- `shadcn-ui/ui`
- `magicuidesign/magicui`
- `nativewind/nativewind`
- `callstack/react-native-paper`

## Non-executable guidance, policy and isolated installer entries

Do not label these as live workers merely because they are in the registry:
- Skill/guidance repositories are used by task-generation workflows; they are not standalone services.
- Guarded policy/catalog entries are not exposed as executable workers.
- `vxcontrol/pentagi` remains a separate installer-only deployment and is not part of the default CPU stack.
- `BitterSecurity/Decepticon` remains reference-only; its autonomous offensive runtime is not exposed.

## Truthful status rules

- “No-GPU” means the configured execution path does not require an NVIDIA GPU; it does not mean the service is already deployed or connected.
- API integrations still require their relevant credentials and external access.
- Coding, browser, voice and other workers still need their own deployment and secrets.
- CI/source validation is not a substitute for live authenticated execution tests.
- GPU generation is not verified until a real supported NVIDIA host completes a small inference job.
