# PentAGI standalone deployment

This installs the official upstream PentAGI repository as a separate, isolated Docker Compose stack. It is deliberately not embedded in the AI Company specialist worker and no arbitrary target-execution endpoint is exposed through smooth-handler.

## Requirements

- Linux server with Docker Engine and Docker Compose plugin
- 2+ vCPU, 4+ GB RAM and 20+ GB free disk
- One supported provider API key (Anthropic, Gemini or OpenAI)
- Outbound internet access to pull upstream containers

## Install

From the AI Company repository root on the target Linux server:

```bash
export PENTAGI_REPO_REF=bfe9bf15a5748c71d265cad6c1ef8eab293ce98b\nexport PENTAGI_LLM_PROVIDER=anthropic
export PENTAGI_LLM_API_KEY='your-provider-key'
bash deploy/pentagi/install.sh
```

Supported providers: `anthropic`, `gemini`, `openai`.

The installer fetches the pinned upstream commit `bfe9bf15a5748c71d265cad6c1ef8eab293ce98b` from the official `vxcontrol/pentagi` repository into `~/pentagi`, creates a private `.env` with random database/cookie secrets, binds the web UI to localhost, and starts the upstream Compose stack. It does not retrieve provider keys from Supabase; supply the key securely in the deployment environment.

## Access

The UI is bound to `127.0.0.1:8443`. Use an SSH tunnel or a properly authenticated private reverse proxy. Do not expose the default UI directly to the public internet.

PentAGI is a powerful penetration-testing agent. Use it only against assets you own or have explicit written authorization to assess. This standalone deployment is not connected to AI Company's general-purpose chat execution path.

Upstream: https://github.com/vxcontrol/pentagi
