# Specialist Repository Integration Status

Last implementation update: 2026-12-29

## What the counts mean

**Audit correction (2026-12-29): the repository is currently inconsistent.** The import script contains 43 requested upstreams, while the adapter and runtime registries still contain the older 49-entry set. The old 49/49 parity claim is therefore invalid and must not be used as a completion metric. The 43-entry import run is queued, not completed. These counts describe source references only, never live deployments.

| Measure | Count |
|---|---:|
| Requested upstreams in import script | 43 |
| Entries in the current (older) adapter/runtime registries | 49 |
| Requested 43-entry registry parity | Pending |
| TTS engines with inference containers in this repository | 5 (Kokoro-82M, F5-TTS, Coqui XTTS, OpenVoice V2, Chatterbox) |
| TTS engines still requiring separate inference containers | 0 |
| Entries requiring separately deployed services or credentials | Multiple; see limitations below |

## Actual implementations in this repository

- Coding agents: Claude Code, Codex, OpenHands and Aider have a worker invocation path. The worker must be deployed and configured with provider credentials, a fine-grained GitHub token and repository allowlist.
- Browser: Playwright's isolated Chromium worker is used by browser-research.yml. Blood Browser is included as an internal-only upstream service in the specialist Compose stack; it is pre-alpha and should remain private.
- Voice: Edge TTS and faster-whisper have local worker implementations. Kokoro-82M, F5-TTS, Coqui XTTS, OpenVoice V2 and Chatterbox have dedicated inference containers wired into `deploy/specialists/compose.yaml`; Kokoro runs in the default CPU-capable stack, while the other four are optional CUDA profiles. The voice assistant's `speak_text` tool uses automatic engine selection: Kokoro first for general speech, Chatterbox first for Indian-language requests, optional reference-audio engines when authorized audio is supplied, and Edge TTS as the final fallback. This is separate from Gemini Live's realtime conversational voice. F5-TTS, Coqui and OpenVoice require owner-authorized reference audio; Chatterbox supports it optionally. Common F5-TTS pretrained weights are CC-BY-NC; XTTS has separate Coqui Public Model License terms; OpenVoice V2 source is MIT but MeloTTS/checkpoint terms must also be reviewed.
- Realtime voice: Pipecat now has a dedicated FastAPI SmallWebRTC session worker using local Whisper STT, Kokoro ONNX TTS and the existing OpenRouter key. It returns short-lived session tokens and accepts SDP/ICE signaling. Public HTTPS reverse proxy and TURN configuration are still required for production reachability. The mobile voice screen now includes an optional Pipecat WebRTC mode using the Pipecat worker, Whisper STT and Kokoro TTS; Gemini Live remains the default tool-enabled mode for the five-agent shared chat.
- Security: Decepticon, IP Changer and Blackbird have fail-closed policy/catalog paths only. Offensive execution, IP evasion and bulk third-party enumeration are not exposed.
- PentAGI: the upstream repository is available at https://github.com/vxcontrol/pentagi. A standalone deployment installer is provided at deploy/pentagi/install.sh. PentAGI is not embedded into the main worker or exposed as an autonomous target-execution API; deploy it separately, keep it private, and use it only for owner-controlled or explicitly authorized security assessments. It requires Docker Compose, at least 2 vCPU, 4 GB RAM and 20 GB disk. The install script has not been executed against a cloud host from this repository-editing session.

## Repository coverage

- The import script currently contains the requested 43 upstream repositories. The adapter/runtime registries still contain 49 entries from the previous set, so there is no current parity between the requested import set and runtime routing. Do not report 43/43 or 49/49 integration completion.
- GitHub Actions import run 52491571682 is queued; earlier import attempts 52491500625, 52491133987, 52491089759 and 52487785146 were cancelled. No successful submodule-import commit is confirmed.
- Image publish run 52489102000 remains pending with all 11 image jobs queued. No image publication is confirmed.

## Shared five-provider chat

- The owner chat now provisions five named provider-backed teammates (Grok, OpenRouter, Gemini, NVIDIA and Claude), each using its own configured Supabase Edge Function provider key.
- Every message is answered in an independent first round; all available first-round contributions are passed to a second cross-review round so agents can address one another by name.
- Individual agent messages are persisted in the same owner-scoped `company` room and displayed in the mobile chat; the response reports actual first-round and cross-review counts, including provider failures.
- Existing custom agents are preserved, and committee-fired provider agents are not silently reactivated. The elected leader is preserved across roster initialization.

## Known code-level fixes in this pass

- specialist-worker/Dockerfile copies guarded_security.py. The worker health endpoint is bearer-authenticated, and Mem0 add/search rejects cross-owner user_id overrides.
- The specialist Compose health check now supplies the worker bearer token.
- ComfyUI has a pinned upstream GPU container, private-only Compose networking and persistent model/custom-node/output volumes; Media Studio now queues SDXL workflows, polls owner-scoped jobs and copies bounded generated images into owner-private Supabase Storage without calling Gemini image generation.
- The specialist Compose stack includes the Kokoro inference service and routes voice synthesis to it over the private Docker network.
- The specialist Compose stack includes F5-TTS, Coqui XTTS, OpenVoice V2 and Chatterbox as optional GPU profiles; the main voice worker forwards explicit reference audio (and transcript for F5-TTS) and language settings to the matching inference service.
- Pipecat has a dedicated worker image, authenticated session creation, expiring client tokens, WebRTC SDP negotiation and ICE candidate endpoints. The Edge Function passes the configured OpenRouter key only to session creation.
- GitHub Actions is configured to publish the specialist, coding-agent, Blood Browser, Pipecat, ComfyUI and all five neural TTS inference images; run 52489102000 has 11 jobs queued and none is confirmed complete.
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
- Deploy PentAGI separately using deploy/pentagi/install.sh. The installer needs a supported provider key supplied by the operator at deployment time; it does not extract secrets from Supabase.
- Configure the required third-party OAuth/API credentials for YouTube, Telegram, Reddit, Maps and Mem0 features.

## Verification status

No test suite was manually run during the implementation phase. The five-agent chat and automatic TTS routing code are source-committed, and `smooth-handler` v82 is deployed to the linked Supabase project. The live chat/provider replies and TTS worker path have not been exercised. Automatic GitHub validation triggers have been paused until the implementation phase is complete. A GitHub commit proves that source files were changed, not that external workers are live or that every integration works end to end. The 43-repository import workflow is queued; no completed submodule-import commit is confirmed yet. The requested combined verification remains deferred until implementation is complete. The Expo app has not been built after adding the WebRTC native module.
