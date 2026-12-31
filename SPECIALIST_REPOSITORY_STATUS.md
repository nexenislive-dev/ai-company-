# Specialist Repository Integration Status

Last implementation update: 2027-01-01

## What the counts mean

The registry currently contains 51 repository references/contracts/policies, not 49 deployed upstream services. The table below separates code present in this repository from external services that still need infrastructure or credentials.

| Measure | Count |
|---|---:|
| Repository references | 51 |
| Concrete app/worker/build execution paths | 39 |
| Guidance-only skill repositories | 8 |
| Guarded policy/catalog-only repositories | 2 |
| Isolated installer-only repository | 1 (PentAGI) |
| Reference-only restricted repository | 1 (Decepticon) |
| Adapter registry status | 50 integrated, 1 reference-only |
| TTS engines with inference containers in this repository | 5 (Kokoro-82M, F5-TTS, Coqui XTTS, OpenVoice V2, Chatterbox) |
| TTS engines still requiring separate inference containers | 0 |
| Entries requiring separately deployed services or credentials | Multiple; see limitations below |

## Actual implementations in this repository

- Coding agents: Claude Code, Codex, OpenHands and Aider have a worker invocation path. The worker must be deployed and configured with provider credentials, a fine-grained GitHub token and repository allowlist.
- Browser: Playwright's isolated Chromium worker is used by browser-research.yml. Blood Browser is included as an internal-only upstream service in the specialist Compose stack; it is pre-alpha and should remain private.
- Voice: Edge TTS and faster-whisper have local worker implementations. Kokoro-82M has a dedicated inference container in `deploy/specialists/compose.yaml` and runs in the default CPU-capable stack. F5-TTS, Coqui XTTS, OpenVoice V2 and Chatterbox have dedicated inference containers in the separate `deploy/hpc/compose.yaml` GPU profile; they are not part of the default CPU stack. The voice assistant's `speak_text` tool uses automatic engine selection: Kokoro first for general speech, Chatterbox first for Indian-language requests, optional reference-audio engines when authorized audio is supplied, and Edge TTS as the final fallback. This is separate from Gemini Live's realtime conversational voice. F5-TTS, Coqui and OpenVoice require owner-authorized reference audio; Chatterbox supports it optionally. Common F5-TTS pretrained weights are CC-BY-NC; XTTS has separate Coqui Public Model License terms; OpenVoice V2 source is MIT but MeloTTS/checkpoint terms must also be reviewed.
- Realtime voice: Pipecat now has a dedicated FastAPI SmallWebRTC session worker using local Whisper STT, Kokoro ONNX TTS and the existing OpenRouter key. It returns short-lived session tokens and accepts SDP/ICE signaling. Public HTTPS reverse proxy and TURN configuration are still required for production reachability. The mobile voice screen now includes an optional Pipecat WebRTC mode using the Pipecat worker, Whisper STT and Kokoro TTS; Gemini Live remains the default tool-enabled mode for the five-agent shared chat.
- Security: Blackbird now runs its pinned upstream username-search CLI in a dedicated worker with owner consent and one-username limits. IP Changer now has an isolated Tor SOCKS worker with owner-confirmed NEWNYM and a 10-minute cooldown. Decepticon remains reference-only because its upstream Red mode is an autonomous offensive agent capable of exploitation, privilege escalation, lateral movement and C2. AI Company exposes a separate passive HTTP security-header audit, not a fake Decepticon adapter. Its current Blue mode depends on the separate AutoBot runtime and sensor; the upstream documentation does not describe a turnkey Blue-only deployment. PentAGI installer is pinned to an immutable upstream commit and remains isolated; deployment has not been verified.
- PentAGI: the upstream repository is available at https://github.com/vxcontrol/pentagi. A standalone deployment installer is provided at deploy/pentagi/install.sh. PentAGI is not embedded into the main worker or exposed as an autonomous target-execution API; deploy it separately, keep it private, and use it only for owner-controlled or explicitly authorized security assessments. It requires Docker Compose, at least 2 vCPU, 4 GB RAM and 20 GB disk. The install script has not been executed against a cloud host from this repository-editing session.

## Repository coverage

- Static source comparison confirms 51 unique upstream repositories in the repository index, adapter registry, runtime registry and import script, with no missing or extra entries between those lists. This confirms routing/reference parity only; it does not mean all upstream projects have been imported, deployed or executed.
- The import script, routing registry, adapter registry and runtime registry each contain the same 51 unique upstream repositories. This is source-list parity only. GitHub Actions import run `52583130838` completed successfully; the imported submodule set was committed in `f2c134571e2f7f40d50da7dc5693311554bc5e14`. This confirms the import workflow completed, not that every upstream project is built or deployed as a service.

## Scope boundary

- Five-agent shared chat and Self Repair are outside the current specialist-repository integration scope. This document tracks specialist repository execution paths and their deployment/test requirements only.

## Known code-level fixes in this pass

- specialist-worker/Dockerfile copies guarded_security.py. The worker health endpoint is bearer-authenticated, and Mem0 add/search rejects cross-owner user_id overrides.
- The specialist Compose health check now supplies the worker bearer token.
- ComfyUI has a pinned upstream GPU container, private-only Compose networking and persistent model/custom-node/output volumes; Media Studio queues SDXL workflows, polls owner-scoped jobs and copies bounded generated images into owner-private Supabase Storage without calling Gemini image generation. ControlNet now has a separate `media.controlnet.generate` path: it uploads the owner's prepared control image to ComfyUI, queues `ControlNetLoader` + `ControlNetApplyAdvanced`, and uses the existing owner-scoped image status/result flow. The selected checkpoint and ControlNet model must already exist in the persistent ComfyUI model volume; pose/depth/canny preprocessing is not bundled in this path.
- The specialist Compose stack includes the Kokoro inference service and routes voice synthesis to it over the private Docker network.
- The specialist Compose stack includes F5-TTS, Coqui XTTS, OpenVoice V2 and Chatterbox as optional GPU profiles; the main voice worker forwards explicit reference audio (and transcript for F5-TTS) and language settings to the matching inference service.
- Pipecat has a dedicated worker image, authenticated session creation, expiring client tokens, WebRTC SDP negotiation and ICE candidate endpoints. The Edge Function passes the configured OpenRouter key only to session creation.
- The source-validation workflow now includes FramePack worker syntax/deployment-contract checks and verifies the ComfyUI upload route used by ControlNet.
- LTX worker runtime fixes: the inference runner now lives in the writable per-job data directory (not the read-only upstream checkout), subprocesses use the active Python interpreter, the frame count rounds up to the model's `8n+1` requirement, configured `LTX_MAX_SECONDS` is enforced, and interrupted in-process jobs are marked failed after worker restart. The persistent model cache and job/output directories are owned by the non-root worker. `/health` now requires the worker bearer token and the Compose health check supplies it.
- LTX source is pinned to upstream commit `4b2d053057623ddd4d0a1d3e9cd28890e9ef487f`, preserving the compatible 2B distilled pipeline instead of cloning a moving default branch. The upstream LTX-Video default branch has since been marked legacy; this worker is explicitly the legacy 2B path, not the newer LTX-2.5 model.
- GitHub Actions run `53011222225` on commit `f7d2a14571f153fe323e8d36f07ff2a23883455c` completed successfully: all 13 active worker-image publish jobs passed, together with registry/Edge Function and worker-source validation. OpenVoice and Coding Agent image builds were deliberately held out of this matrix pending separate root-cause-safe verification; they were not run in this pass.
- The specialist registry and runtime resolver now use the actual upstream `hexgrad/kokoro` repository name.
- smooth-handler no longer requires SPECIALIST_WORKER_URL/TOKEN for voice.session, because Pipecat uses its own PIPECAT_SESSION_URL/TOKEN endpoint.
- voice.session endpoint URL trimming uses a slash-safe expression.
- The obsolete historical pending list has been removed; it contradicted the current registry state.

## External deployment/configuration still required

- Deploy the specialist Compose stack, including specialist-worker, Blood Browser, voice-worker, Pipecat and coding-agent-worker; configure the externally reachable HTTPS worker URLs and tokens in Supabase Edge Function secrets.
- Kokoro is included in the default specialist Compose stack; its token is worker-internal and its model weights download on first use. F5-TTS, Coqui XTTS, OpenVoice V2 and Chatterbox are included behind the optional `gpu` Compose profile and require an NVIDIA GPU plus their engine tokens.
- Configure Pipecat's public HTTPS reverse proxy and TURN ICE servers for restrictive NATs.
- ComfyUI is included behind the optional `gpu` Compose profile; its persistent model volume starts empty and needs compatible model weights/custom nodes.
- LTX-Video is a separate CUDA worker (`deploy/ltx`) and needs a GPU host plus `LTX_WORKER_URL/TOKEN` Edge Function secrets.
- FramePack now has a dedicated CUDA worker API, official Gradio inference subprocess, image-to-video request path, owner-scoped job status and signed private-storage upload. The worker health endpoint returns unhealthy without a visible CUDA device, and job creation is locked against duplicate request IDs. Deploy `framepack-worker` on a supported NVIDIA GPU host and configure `FRAMEPACK_WORKER_URL/TOKEN`; model weights download on first use (30GB+). The worker source is pinned to upstream commit `97fe5dbe06ac1f337ece08935b1076a35eefeeb9`; model cache persists in its own Docker volume.
- Deploy PentAGI separately using deploy/pentagi/install.sh. The installer needs a supported provider key supplied by the operator at deployment time; it does not extract secrets from Supabase.
- Configure the required third-party OAuth/API credentials for YouTube, Telegram, Reddit, Maps and Mem0 features.

## Verification status

- GitHub Actions run `52594872628` on commit `5040a1193e80d20207b54e60c76929c10a7202ff`: `registry-and-edge` and `worker-source` jobs both completed successfully.
- Edge Function verification in run `53011222225`: Deno type-check, specialist adapter routing/repository coverage, Blackbird/Tor runtime routing, defensive security catalog boundaries and exact repository-list parity all passed.
- Worker verification in run `53011222225`: Python compilation, FramePack/ControlNet/LTX wiring, 8 CPU-safe HPC worker contract tests, deployment YAML and worker image matrix validation all passed.
- Registry parity verification: 51 unique repository entries match across importer, routing, adapter and runtime registries; parity proves source-list consistency, not deployment or live operation.
- Worker image publishing in run `53011222225` is complete for the active matrix: 13 of 13 image jobs passed. This does not include the deliberately held OpenVoice and Coding Agent images.
- The CPU-safe HPC tests use mocked CUDA availability and deliberately do not prove NVIDIA driver compatibility, real model loading, VRAM fit or generated media. Actual GPU inference remains unverified.
- The Android native APK workflow previously passed on commit `6ebd12bafe1ce9eb6bc2ca6e8422f4ec14738984` (run `52985721488`), including bundle verification, APK integrity/checksum and emulator install/launch. The app source had no changes in the eight subsequent commits up to `f7d2a14571f153fe323e8d36f07ff2a23883455c`; a fresh versionCode 3 build is being run separately after the 2027-01-01 version bump.
- Live worker deployment and authenticated specialist route execution have not been proven by source/contract tests. Pipecat public WebRTC reachability, neural TTS end-to-end synthesis, specialist service deployment and external API integrations still require host infrastructure, service credentials and runtime checks. The configured Supabase `smooth-handler` was deployed as version 83 and all seven deployed function files were verified byte-for-byte against commit `f7d2a14571f153fe323e8d36f07ff2a23883455c`; this verifies the Edge Function deployment only, not worker availability.
- A successful source commit or CI contract test proves only the checked code paths; it does not prove every external service is deployed or operational.
