# Coding Agent Worker

A separate, non-root container for running real coding-agent CLIs against an allowlisted GitHub repository.

## Included upstream runtimes

- OpenAI Codex CLI: `codex exec --sandbox workspace-write --ephemeral`
- Anthropic Claude Code: `claude -p` with explicit allowed tools
- OpenHands CLI: headless JSON mode
- Aider: non-interactive message mode
- Semgrep: read-only static analysis through `/security/scan` for exact owner-allowlisted GitHub repositories

## Required environment

- `CODING_AGENT_TOKEN`: bearer token used by the Edge Function.
- `GITHUB_TOKEN`: fine-grained token with Contents read/write for only the target repository.
- `AI_AGENT_ALLOWED_REPOS`: comma-separated exact `owner/repo` allowlist; no wildcard support.
- `AGENT_TIMEOUT_SECONDS`: defaults to 1200, hard-capped at 1800.
- `BLOOD_BROWSER_URL` and `BLOOD_BROWSER_TOKEN`: optional Blood Browser HTTP service.

The Edge Function sends the selected provider key for one request only. The worker does not persist it:
- Claude Code requires the Anthropic key.
- Codex, Aider and OpenHands use an OpenRouter-compatible key and model.

## API

- `GET /health`
- `POST /agent/run`: clones the allowlisted repository and requested base branch into a temporary workspace, runs one agent, commits changes and pushes a new isolated branch. It never pushes to the base branch.
- `POST /security/scan`: clones an allowlisted repository and returns a bounded Semgrep JSON findings report without changing the repository.

## Isolation and limits

Run this image as a dedicated container with no Docker socket, no host filesystem mounts, CPU/memory/PID limits and outbound network restrictions. Each request gets a temporary checkout; the API token is not passed to agent processes. The agent can execute code inside this container, so do not deploy it with privileged mode or sensitive host mounts. Configure the GitHub token for a single repository and keep the repository allowlist narrow.

OpenHands headless CLI is included as the upstream CLI integration; it is not the full OpenHands Docker sandbox deployment. The worker's own container is the execution boundary.
