# Termux local bridge

This is the local-device side of the AI Company Termux bridge. It is intentionally bound to 127.0.0.1 and never exposes a shell to the LAN.

## Install in Termux

```sh
pkg update
pkg install python git nodejs-lts
mkdir -p ~/ai-company-workspace
```

Copy `server.py` to Termux, then start it with a strong random token:

```sh
export AICOMPANY_BRIDGE_TOKEN="$(python -c 'import secrets; print(secrets.token_urlsafe(32))')"
python server.py
```

The app-side connector must use the same token stored in the device's secure local settings. Do not put it in a public GitHub repository or Supabase table.

## Supported actions

- Health check
- List/read files under `~/ai-company-workspace` and `~/storage/shared`
- Write files only under `~/ai-company-workspace`
- Run allowlisted tools inside the workspace (Git, Python, Node, npm, Gradle, FFmpeg, Blender, etc.)

The bridge blocks destructive system commands, shell interpreters and arbitrary network download tools. It is not a hidden remote-control service. The Android app must obtain the owner's permission for local file access and command execution. It must not claim phone automation is active unless this bridge responds successfully.

## Current integration status

The Termux-side service is implemented. The React Native app-side local connector and automatic task handoff are not yet complete. A server running in Termux is required; Android does not allow a cloud Edge Function to open a local Termux session directly.
