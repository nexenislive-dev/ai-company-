#!/usr/bin/env bash
set -euo pipefail

PENTAGI_DIR="${PENTAGI_DIR:-$HOME/pentagi}"
PENTAGI_REPO="${PENTAGI_REPO:-https://github.com/vxcontrol/pentagi.git}"\nPENTAGI_REPO_REF="${PENTAGI_REPO_REF:-bfe9bf15a5748c71d265cad6c1ef8eab293ce98b}"
PENTAGI_LLM_PROVIDER="${PENTAGI_LLM_PROVIDER:-anthropic}"
PENTAGI_LLM_API_KEY="${PENTAGI_LLM_API_KEY:-}"

if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
  echo "Docker Engine with the Compose plugin is required." >&2
  exit 1
fi
if [ -z "$PENTAGI_LLM_API_KEY" ]; then
  echo "Set PENTAGI_LLM_API_KEY and PENTAGI_LLM_PROVIDER (anthropic, gemini, or openai) before running." >&2
  exit 1
fi
case "$PENTAGI_LLM_PROVIDER" in
  anthropic) KEY_NAME="ANTHROPIC_API_KEY" ;;
  gemini) KEY_NAME="GEMINI_API_KEY" ;;
  openai) KEY_NAME="OPEN_AI_KEY" ;;
  *) echo "Unsupported provider. Choose anthropic, gemini, or openai." >&2; exit 1 ;;
esac
if [ -e "$PENTAGI_DIR" ] && [ ! -d "$PENTAGI_DIR/.git" ]; then
  echo "Refusing to overwrite non-Git directory: $PENTAGI_DIR" >&2
  exit 1
fi
if [ ! -d "$PENTAGI_DIR/.git" ]; then
  git init "$PENTAGI_DIR"\n  git -C "$PENTAGI_DIR" remote add origin "$PENTAGI_REPO"\n  git -C "$PENTAGI_DIR" fetch --depth 1 origin "$PENTAGI_REPO_REF"\n  git -C "$PENTAGI_DIR" checkout --detach FETCH_HEAD
else
  git -C "$PENTAGI_DIR" fetch --depth 1 origin "$PENTAGI_REPO_REF"\n  git -C "$PENTAGI_DIR" checkout --detach FETCH_HEAD
fi
cd "$PENTAGI_DIR"
[ -f .env ] || cp .env.example .env
export KEY_NAME PENTAGI_LLM_API_KEY
python3 - <<'PY'
import os
from pathlib import Path
p = Path(".env")
lines = p.read_text().splitlines()
updates = {
    os.environ["KEY_NAME"]: os.environ["PENTAGI_LLM_API_KEY"],
    "COOKIE_SIGNING_SALT": os.urandom(32).hex(),
    "PENTAGI_POSTGRES_PASSWORD": os.urandom(24).hex(),
    "NEO4J_PASSWORD": os.urandom(24).hex(),
    "PENTAGI_LISTEN_IP": "127.0.0.1",
    "PENTAGI_LISTEN_PORT": "8443",
    "PUBLIC_URL": "https://localhost:8443",
}
seen = set()
out = []
for line in lines:
    key = line.split("=", 1)[0].strip() if "=" in line else ""
    if key in updates:
        out.append(f"{key}={updates[key]}")
        seen.add(key)
    else:
        out.append(line)
for key, value in updates.items():
    if key not in seen:
        out.append(f"{key}={value}")
p.write_text("\n".join(out) + "\n")
p.chmod(0o600)
PY
docker compose up -d
echo "PentAGI containers requested. Verify with: cd '$PENTAGI_DIR' && docker compose ps"
echo "UI is bound to localhost: https://127.0.0.1:8443 (use a private tunnel; do not expose it directly)."
echo "Only assess systems you own or are explicitly authorized to test."
