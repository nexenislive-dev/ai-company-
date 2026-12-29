# Specialist Repository Integration Status

Last implementation update: 2026-12-29
Registry: `supabase/functions/smooth-handler/specialist_adapters.ts`

## Registry count

| Measure | Count |
|---|---:|
| Total references | 49 |
| Integrated adapter/runtime or guarded-policy paths | 49 |
| Reference-only | 0 |
| TTS repositories excluded from active work count | 5 |
| Active non-TTS repositories | 44 |
| Active non-TTS with adapter/policy path | 44 |
| Active non-TTS pending adapter path | 0 |

The 49 entries now have an application adapter, external-service contract, or guarded policy path. This is not a claim that all upstream source code is installed, inference services are deployed, or secrets are configured. Pentagi is represented only by an unavailable-state guard because upstream returned 404.

## Added in the latest implementation pass

### Coding agent runtimes
- `anthropics/claude-code` — Claude Code CLI, using the Anthropic provider key from Supabase.
- `openai/codex` — Codex CLI with an OpenRouter custom provider, because no OpenAI API key is configured.
- `All-Hands-AI/OpenHands` — OpenHands headless CLI.
- `Aider-AI/aider` — Aider non-interactive repository editor.

Worker implementation:
- `coding-agent-worker/app.py`
- `coding-agent-worker/Dockerfile`
- `coding-agent-worker/requirements.txt`
- `coding-agent-worker/.env.example`

The `task.run` path invokes the selected agent when the user explicitly names Claude Code, Codex, OpenHands or Aider. The worker checks an exact `AI_AGENT_ALLOWED_REPOS` allowlist, clones a temporary repository checkout, runs the chosen CLI in a separate non-root container, and pushes changes only to a new `ai-company-agent/*` branch. The Edge Function then opens a review PR; it does not push directly to the base branch. Configure a fine-grained GitHub token with Contents read/write limited to the intended repository. No Docker socket or host filesystem should be mounted into this worker.

### Browser runtime
- `context-dot-dev/blood-browser` — separate lightweight rendered-page browser service.
- `blood-browser-worker/Dockerfile` and README provide the upstream service deployment.
- `specialist-worker/app.py` exposes `/blood-browser/html`, with HTTPS-only URL validation and private/reserved DNS rejection.
- Edge Function operation: `specialist.call` / `blood-browser.html`.

Blood Browser is pre-alpha and its TLS implementation is unaudited. Keep it private, use a bearer token, and do not send sensitive authenticated sessions.

## Remaining repository adapters added (guarded / secret-gated)

- Kokoro, F5-TTS, Coqui TTS, OpenVoice and Chatterbox now have an engine selector contract in `voice-worker/engine_router.py`. The model engines are **not bundled**: each requires its own private HTTPS inference endpoint and token. `voice-worker/app.py` routes `engine` requests to those endpoints; Edge TTS remains the default.
- Pipecat has an explicit realtime session deployment contract in `voice-worker/PIPECAT_INTEGRATION.md`; it still requires a separately deployed Pipecat/WebRTC service and TURN/audio transport.
- Decepticon, Pentagi, IP Changer and Blackbird have a fail-closed security catalog at `specialist-worker/guarded_security.py` and `/security/catalog`. Offensive execution, IP evasion and bulk username enumeration remain disabled. Blackbird catalog access requires owner authorization.
- Pentagi remains unavailable upstream (previous GitHub lookup returned 404); only its unavailable-state guard is integrated, not Pentagi itself.

## Still not integrated: none of the above upstream model/runtime services are bundled or deployed. The guarded adapters are code paths, not proof of live service availability.

## Historical pending list (now represented by guarded adapters)

## Still not integrated: 5 active non-TTS references

| Repository | Reason |
|---|---|
| `BitterSecurity/Decepticon` | Offensive Active Directory/red-team tooling. Not enabled in the general production app. |
| `vxc0ntrol/pentagi` | Upstream GitHub lookup previously returned 404; source cannot be verified or installed. |
| `gr33n37/gr33n37-ip-changer` | Network identity switching/evasion capability is not enabled. |
| `antoniaci/blackbird` | Broad username OSINT is privacy-sensitive; no target-authorization model exists in this app. |
| `pipecat-ai/pipecat` | Deferred voice-session orchestration. The owner previously asked to stop voice-specific expansion; current one-shot voice worker remains separate. |
