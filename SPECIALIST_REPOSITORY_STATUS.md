# Specialist Repository Integration Status

Last audited: 2026-12-29
Registry source: `supabase/functions/smooth-handler/specialist_adapters.ts`

## Current count

| Measure | Count |
|---|---:|
| Total curated repository references | 49 |
| Main app integration status = integrated | 34 |
| Reference-only | 15 |
| TTS repositories excluded from the active count by owner request | 5 |
| Active non-TTS set | 44 |
| Active non-TTS integrated | 34 |
| Active non-TTS remaining | 10 |

**Important meaning:** `integrated` means a concrete adapter/runtime path exists in this repository. It does not mean every upstream source is vendored, every worker is deployed, or every external credential is configured. The 34 comprises 26 runtime adapter paths plus 8 task-triggered skill packs. The 8 skill packs load pinned `SKILL.md` guidance; they are not standalone CLI/runtime integrations.

## Added in this pass

Eight pinned task-triggered skills now load in `task.run` from fixed commit SHAs, with a maximum of three skills and 16 KB per skill. Loaded text is explicitly treated as untrusted task guidance and cannot override system/security policy.

- `heygen-com/hyperframes` — motion-design skill; video tasks route to the Remotion MP4 build path.
- `AgriciDaniel/claude-youtube` — YouTube creator/research workflow.
- `Anil-matcha/AI-Youtube-Shorts-Generator` — Shorts scripting workflow.
- `nextlevelbuilder/ui-ux-pro-max-skill` — UI/UX design system guidance.
- `anthropics/skills` — frontend-design skill.
- `obra/superpowers` — systematic debugging skill.
- `Panniantong/Agent-Reach` — research workflow skill.
- `affaan-m/ECC` — coding-standards skill.

## Remaining 10 active non-TTS references

| Repository | Status / reason |
|---|---|
| `anthropics/claude-code` | Not integrated. Requires a separately isolated CLI execution worker; provider API support alone is not Claude Code. |
| `openai/codex` | Not integrated. Requires a separately isolated Codex CLI runtime and supported authentication. |
| `All-Hands-AI/OpenHands` | Not integrated. Requires its own sandboxed agent-server/runtime and resource controls. |
| `Aider-AI/aider` | Not integrated. Requires a repository-scoped code-editing worker, credential handoff and isolated execution. |
| `context-dot-dev/blood-browser` | Not integrated. Existing Playwright worker already covers the current browser-testing/research need; this is redundant until a distinct capability is demonstrated. |
| `BitterSecurity/Decepticon` | Intentionally not integrated. Offensive Active Directory/red-team tooling is not enabled in the owner-facing production workflow. |
| `vxc0ntrol/pentagi` | Blocked. Upstream GitHub repository lookup returned 404; no source/runtime can be verified. |
| `gr33n37/gr33n37-ip-changer` | Intentionally not integrated. Network identity switching/evasion is not enabled. |
| `antoniaci/blackbird` | Not integrated. Broad username OSINT is privacy-sensitive and has no authorized-target scope in the app. |
| `pipecat-ai/pipecat` | Deferred. It is voice-session orchestration; voice-specific expansion was previously deferred by the owner. |

## Five TTS references excluded from the active count

- `hexgrad/kokoro`
- `SWivid/F5-TTS`
- `coqui-ai/TTS`
- `myshell-ai/OpenVoice`
- `resemble-ai/chatterbox`

These remain reference-only and are not counted in the 44 active non-TTS set.

## Deployment / verification caveats

- Specialist worker adapters require `SPECIALIST_WORKER_URL` and `SPECIALIST_WORKER_TOKEN`; individual capabilities also require their documented external credentials and services.
- ComfyUI still requires a separate GPU/model server.
- YouTube publishing still requires channel OAuth credentials.
- The pinned skill loader is part of `task.run`; its upstream skill sources are fetched at runtime over HTTPS.
- GitHub Actions validation and Semgrep must pass on the latest commit before these changes are considered verified.
- The upstream submodule import workflow is a separate process. A registry adapter does not prove a submodule checkout succeeded.
