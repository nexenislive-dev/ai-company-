#!/usr/bin/env python3
"""Local, loopback-only Termux bridge for AI Company Ultimate.

Run from Termux after setting AICOMPANY_BRIDGE_TOKEN. Never expose this server
on 0.0.0.0 or the public internet.
"""
import json, os, subprocess, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HOST = "127.0.0.1"
PORT = int(os.environ.get("AICOMPANY_BRIDGE_PORT", "8765"))
TOKEN = os.environ.get("AICOMPANY_BRIDGE_TOKEN", "")
HOME = Path.home().resolve()
WORKSPACE = (HOME / "ai-company-workspace").resolve()
WORKSPACE.mkdir(parents=True, exist_ok=True)
READ_ROOTS = [WORKSPACE, (HOME / "storage" / "shared").resolve()]
ALLOWED = {"git", "python", "python3", "pip", "pip3", "node", "npm", "npx", "gradle", "java", "ffmpeg", "blender", "pkg", "termux-open"}
BLOCKED = {"rm", "sudo", "su", "dd", "mkfs", "reboot", "shutdown", "mount", "umount", "iptables", "ip", "ssh", "scp", "curl", "wget"}

def within(path: Path, roots):
    resolved = path.expanduser().resolve()
    return any(resolved == root or root in resolved.parents for root in roots)

class Handler(BaseHTTPRequestHandler):
    server_version = "AICompanyTermuxBridge/1.0"
    def log_message(self, fmt, *args):
        return
    def send_json(self, status, payload):
        raw = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)
    def authorized(self):
        return bool(TOKEN) and self.headers.get("Authorization", "") == "Bearer " + TOKEN
    def do_GET(self):
        if not self.authorized():
            return self.send_json(401, {"ok": False, "error": "Unauthorized"})
        if self.path == "/health":
            return self.send_json(200, {"ok": True, "service": "termux-bridge", "workspace": str(WORKSPACE), "capabilities": ["list_files", "read_file", "write_workspace_file", "run_allowlisted_command"]})
        self.send_json(404, {"ok": False, "error": "Not found"})
    def do_POST(self):
        if not self.authorized():
            return self.send_json(401, {"ok": False, "error": "Unauthorized"})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if size < 1 or size > 1_000_000:
                return self.send_json(413, {"ok": False, "error": "Request must be 1 byte to 1 MB"})
            data = json.loads(self.rfile.read(size))
            if self.path == "/files/list":
                root = Path(str(data.get("path", WORKSPACE))).expanduser()
                if not within(root, READ_ROOTS) or not root.is_dir():
                    return self.send_json(403, {"ok": False, "error": "Directory is outside approved read roots"})
                entries = []
                for item in list(root.iterdir())[:300]:
                    entries.append({"name": item.name, "directory": item.is_dir(), "size": item.stat().st_size if item.is_file() else None})
                return self.send_json(200, {"ok": True, "path": str(root.resolve()), "entries": entries})
            if self.path == "/files/read":
                target = Path(str(data.get("path", ""))).expanduser()
                if not within(target, READ_ROOTS) or not target.is_file():
                    return self.send_json(403, {"ok": False, "error": "File is outside approved read roots"})
                if target.stat().st_size > 2_000_000:
                    return self.send_json(413, {"ok": False, "error": "File exceeds 2 MB"})
                return self.send_json(200, {"ok": True, "path": str(target.resolve()), "content": target.read_text(errors="replace")})
            if self.path == "/files/write":
                target = (WORKSPACE / str(data.get("path", ""))).resolve()
                if not within(target, [WORKSPACE]) or target == WORKSPACE:
                    return self.send_json(403, {"ok": False, "error": "Writes are restricted to the AI Company workspace"})
                content = str(data.get("content", ""))
                if len(content.encode()) > 1_000_000:
                    return self.send_json(413, {"ok": False, "error": "File exceeds 1 MB"})
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text(content)
                return self.send_json(200, {"ok": True, "path": str(target), "bytes": len(content.encode())})
            if self.path == "/commands/run":
                argv = data.get("argv")
                if not isinstance(argv, list) or not argv or len(argv) > 40 or any(not isinstance(x, str) or len(x) > 4000 for x in argv):
                    return self.send_json(400, {"ok": False, "error": "argv must be a list of up to 40 strings"})
                executable = Path(argv[0]).name
                if executable in BLOCKED or executable not in ALLOWED:
                    return self.send_json(403, {"ok": False, "error": "Command is not allowlisted"})
                args = argv[1:]
                if executable == "git" and (not args or args[0] in {"clean", "reset", "filter-branch", "rebase", "gc", "submodule"} or "--force" in args or "--hard" in args or "-D" in args):
                    return self.send_json(403, {"ok": False, "error": "Destructive Git operation blocked"})
                if executable == "pkg" and args and args[0] in {"uninstall", "remove", "autoremove"}:
                    return self.send_json(403, {"ok": False, "error": "System package removal blocked"})
                if executable in {"pip", "pip3"} and args and args[0] == "uninstall":
                    return self.send_json(403, {"ok": False, "error": "Package removal blocked"})
                if executable == "npm" and args and args[0] in {"uninstall", "un"}:
                    return self.send_json(403, {"ok": False, "error": "Package removal blocked"})
                if executable in {"python", "python3", "node"} and any(x in args for x in {"-c", "-e", "--eval", "--exec"}):
                    return self.send_json(403, {"ok": False, "error": "Inline interpreter execution is blocked; run a reviewed workspace file instead"})
                cwd = Path(str(data.get("cwd", WORKSPACE))).expanduser().resolve()
                if not within(cwd, [WORKSPACE]) or not cwd.is_dir():
                    return self.send_json(403, {"ok": False, "error": "Commands can only run inside AI Company workspace"})
                timeout = max(1, min(120, int(data.get("timeout_seconds", 30))))
                # nosemgrep: python.lang.security.dangerous-subprocess-use.dangerous-subprocess-use -- argv list, shell=False, strict executable allowlist, destructive subcommands denied, workspace-confined cwd.
                result = subprocess.run(argv, cwd=cwd, shell=False, capture_output=True, text=True, timeout=timeout, env={**os.environ, "HOME": str(HOME)})
                return self.send_json(200, {"ok": result.returncode == 0, "exit_code": result.returncode, "stdout": result.stdout[-8000:], "stderr": result.stderr[-8000:], "duration_seconds": timeout})
            return self.send_json(404, {"ok": False, "error": "Not found"})
        except subprocess.TimeoutExpired:
            self.send_json(408, {"ok": False, "error": "Command timed out"})
        except Exception as exc:
            self.send_json(400, {"ok": False, "error": str(exc)[:500]})

if __name__ == "__main__":
    if not TOKEN:
        raise SystemExit("Set AICOMPANY_BRIDGE_TOKEN to a long random secret before starting.")
    print(f"AI Company Termux bridge listening only on {HOST}:{PORT}")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
