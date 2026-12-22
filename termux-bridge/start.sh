#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="$HOME/.config/ai-company"
mkdir -p "$ROOT"
chmod 700 "$ROOT"
TOKEN_FILE="$ROOT/bridge.token"
if [ ! -s "$TOKEN_FILE" ]; then
  python - <<'PY' > "$TOKEN_FILE"
import secrets
print(secrets.token_urlsafe(40))
PY
  chmod 600 "$TOKEN_FILE"
fi
export AICOMPANY_BRIDGE_TOKEN="$(cat "$TOKEN_FILE")"
echo "AI Company Termux bridge token (paste into AI Company > Files > Termux bridge):"
cat "$TOKEN_FILE"
echo
echo "Bridge runs only while this Termux process is active. Press Ctrl+C to stop."
python "$(dirname "$0")/server.py"
