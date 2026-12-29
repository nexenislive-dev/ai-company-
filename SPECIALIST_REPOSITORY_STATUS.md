# Specialist Repository Integration Status

Last implementation update: 2026-12-29
Registry: `supabase/functions/smooth-handler/specialist_adapters.ts`

## Registry count

| Measure | Count |
|---|---:|
| Total references | 49 |
| Integrated adapter/runtime paths | 39 |
| Reference-only | 10 |
| TTS repositories excluded from active work count | 5 |
| Active non-TTS repositories | 44 |
| Active non-TTS integrated | 39 |
| Active non-TTS still pending | 5 |

The 39 integrated entries include concrete runtime adapters, task-triggered skill loaders, and dedicated worker routes. They are not a claim that every remote worker has been deployed or every secret configured.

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

## Still not integrated: 5 active non-TTS references

| Repository | Reason |
|---|---|
| `BitterSecurity/Decepticon` | Offensive Active Directory/red-team tooling. Not enabled in the general production app. |
| `vxc0ntrol/pentagi` | Upstream GitHub lookup previously returned 404; source cannot be verified or installed. |
| `gr33n37/gr33n37-ip-changer` | Network identity switching/evasion capability is not enabled. |
| `antoniaci/blackbird` | Broad username OSINT is privacy-sensitive; no target-authorization model exists in this app. |
| `pipecat-ai/pipecat` | Deferred voice-session orchestration. The owner previously asked to stop voice-specific expansion; current one-shot voice worker remains separate. |

## Five TTS repositories excluded from active work count

- `hexgrad/Kokoro-82M`
- `SWivid/F5-TTS`
- `coqui-ai/TTS`
- `myshell-ai/OpenVoice`
- `resemble-ai/chatterbox`

## Deployment configuration still required

Coding-agent worker:
- `CODING_AGENT_WORKER_URL`
- `CODING_AGENT_WORKER_TOKEN`
- `CODING_AGENT_TOKEN`
- `GITHUB_TOKEN` (fine-grained, repository-scoped)
- `AI_AGENT_ALLOWED_REPOS` (exact repository names)

Specialist worker:
- `SPECIALIST_WORKER_URL`
- `SPECIALIST_WORKER_TOKEN`
- `BLOOD_BROWSER_URL`
- `BLOOD_BROWSER_TOKEN`

AI provider keys are forwarded from Supabase for one request and are not persisted by the coding-agent worker. The coding-agent worker must be deployed as a dedicated non-root container with CPU, memory, PID and outbound-network limits. Its GitHub token must have access only to the allowlisted repository. `.github/workflows/publish-specialist-worker-images.yml` publishes the coding-agent, specialist and Blood Browser images to GHCR on relevant source changes. Image names are `ghcr.io/nexenislive-dev/ai-company-coding-agent-worker:latest`, `ghcr.io/nexenislive-dev/ai-company-specialist-worker:latest`, and `ghcr.io/nexenislive-dev/ai-company-blood-browser-worker:latest`.

No test or APK build was intentionally started as part of this implementation pass. GitHub Actions may still run automatically on pushes according to repository workflow triggers.
