# Specialist Repository Integration Status

Last implementation update: 2026-12-29

## What the counts mean

The registry currently contains 49 repository references. These are **49 code paths/contracts/policies**, not 49 deployed upstream services. The table below separates code present in this repository from external services that still need infrastructure or credentials.

| Measure | Count |
|---|---:|
| Repository references | 49 |
| Entries with an adapter, workflow, skill loader, or guarded policy | 49 |
| Entries with no application path | 0 |
| TTS model engines with endpoint contracts only | 5 |
| Entries requiring separately deployed services or credentials | Multiple; see limitations below |

## Actual implementations in this repository

- Coding agents: Claude Code, Codex, OpenHands and Aider have a worker invocation path. The worker must be deployed and configured with provider credentials, a fine-grained GitHub token and repository allowlist.
- Browser: Blood Browser has a worker adapter and deployment files. The separate upstream browser service must be deployed; it is pre-alpha and should remain private.
- Voice: Edge TTS and faster-whisper have local worker implementations. Kokoro, F5-TTS, Coqui TTS, OpenVoice and Chatterbox have remote HTTPS engine routing only; no model weights or inference runtime are bundled.
- Realtime voice: Pipecat has a separate session gateway contract. A Pipecat service, WebRTC/audio transport and TURN infrastructure are not bundled.
- Security: Decepticon, IP Changer and Blackbird have fail-closed policy/catalog paths only. Offensive execution, IP evasion and bulk third-party enumeration are not exposed.
- PentAGI: the upstream repository is available at https://github.com/vxcontrol/pentagi. A standalone deployment installer is provided at deploy/pentagi/install.sh. PentAGI is not embedded into the main worker or exposed as an autonomous target-execution API; deploy it separately, keep it private, and use it only for owner-controlled or explicitly authorized security assessments. It requires Docker Compose, at least 2 vCPU, 4 GB RAM and 20 GB disk. The install script has not been executed against a cloud host from this repository-editing session.

## Known code-level fixes in this pass

- specialist-worker/Dockerfile now copies guarded_security.py. Without this, importing specialist-worker/app.py fails at startup.
- smooth-handler no longer requires SPECIALIST_WORKER_URL/TOKEN for voice.session, because Pipecat uses its own PIPECAT_SESSION_URL/TOKEN endpoint.
- voice.session endpoint URL trimming uses a slash-safe expression.
- The obsolete historical pending list has been removed; it contradicted the current registry state.

## External deployment/configuration still required

- Deploy specialist-worker, voice-worker, coding-agent-worker and Blood Browser, then configure their URLs and tokens in Supabase Edge Function secrets.
- Deploy separate private inference endpoints for the five optional TTS engines and configure their URL/token pairs.
- Deploy a Pipecat session gateway and TURN/WebRTC transport.
- Deploy ComfyUI on suitable GPU infrastructure if image generation through that adapter is required.
- Deploy PentAGI separately using deploy/pentagi/install.sh. The installer needs a supported provider key supplied by the operator at deployment time; it does not extract secrets from Supabase.
- Configure the required third-party OAuth/API credentials for YouTube, Telegram, Reddit, Maps and Mem0 features.

## Verification status

No manual tests or cloud deployments were run in this pass. A GitHub commit proves that source files were changed, not that external workers are live or that every integration works end to end.
