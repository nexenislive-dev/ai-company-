import base64
import json
import ipaddress
import os
import re
import socket
import subprocess
import tempfile
import uuid
from pathlib import Path
from urllib.parse import urlparse

import requests
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="AI Company Coding Agent Worker", version="1.0.0")
TOKEN = os.getenv("CODING_AGENT_TOKEN", "")
GITHUB_TOKEN = os.getenv("GITHUB_TOKEN", "")
ALLOWED_REPOS = {x.strip().lower() for x in os.getenv("AI_AGENT_ALLOWED_REPOS", "").split(",") if x.strip()}
AGENT_TIMEOUT = int(os.getenv("AGENT_TIMEOUT_SECONDS", "1200"))
MAX_OUTPUT = 12000


def authorize(authorization: str | None):
    if not TOKEN or authorization != "Bearer " + TOKEN:
        raise HTTPException(401, "Unauthorized")


class AgentRequest(BaseModel):
    owner_id: str = Field(min_length=3, max_length=128)
    agent: str = Field(pattern="^(codex|claude-code|openhands|aider)$")
    repository: str = Field(pattern="^[A-Za-z0-9_.-]{1,100}/[A-Za-z0-9_.-]{1,100}$")
    task: str = Field(min_length=5, max_length=12000)
    base_branch: str = Field(default="main", pattern="^[A-Za-z0-9._/-]{1,120}$")
    model: str = Field(default="openai/gpt-4o-mini", max_length=160)
    provider: str = Field(default="openrouter", pattern="^(openrouter|anthropic)$")
    provider_api_key: str = Field(min_length=8, max_length=512)


def run(argv: list[str], cwd: Path, env: dict[str, str], timeout: int):
    try:
        return subprocess.run(argv, cwd=str(cwd), env=env, stdin=subprocess.DEVNULL,
                              capture_output=True, text=True, timeout=timeout, shell=False)
    except subprocess.TimeoutExpired:
        raise HTTPException(504, "Coding agent exceeded its execution time limit")
    except FileNotFoundError as exc:
        raise HTTPException(503, "Coding agent executable is not installed: " + str(exc.filename))


def git_env(token: str):
    return {**os.environ, "GIT_TERMINAL_PROMPT": "0", "GIT_CONFIG_NOSYSTEM": "1"}


def git(repo_dir: Path, token: str, *args: str):
    auth = base64.b64encode(("x-access-token:" + token).encode()).decode()
    return subprocess.run(["git", "-c", "http.https://github.com/.extraheader=AUTHORIZATION: basic " + auth, *args],
                          cwd=str(repo_dir), env=git_env(token), stdin=subprocess.DEVNULL,
                          capture_output=True, text=True, timeout=180, shell=False)


def agent_command(data: AgentRequest, home: Path):
    env = {
        "PATH": os.getenv("PATH", "/usr/local/bin:/usr/bin:/bin"),
        "HOME": str(home),
        "LANG": "C.UTF-8",
        "CI": "1",
        "NO_COLOR": "1",
        "GIT_TERMINAL_PROMPT": "0",
    }
    if data.agent == "claude-code":
        if data.provider != "anthropic":
            raise HTTPException(400, "Claude Code requires the configured Anthropic provider key")
        env["ANTHROPIC_API_KEY"] = data.provider_api_key
        env["ANTHROPIC_MODEL"] = data.model
        return ["claude", "-p", data.task, "--output-format", "json",
                "--permission-mode", "acceptEdits", "--allowedTools", "Read,Edit,Bash"], env
    if data.provider != "openrouter":
        raise HTTPException(400, "Codex, OpenHands and Aider use the configured OpenRouter-compatible key")
    env["OPENAI_API_KEY"] = data.provider_api_key
    env["LLM_API_KEY"] = data.provider_api_key
    env["LLM_BASE_URL"] = "https://openrouter.ai/api/v1"
    env["LLM_MODEL"] = data.model
    if data.agent == "codex":
        codex_home = home / ".codex"
        codex_home.mkdir(parents=True, exist_ok=True)
        (codex_home / "config.toml").write_text(
            'model = "' + data.model.replace('"', "") + '"\n'
            'model_provider = "openrouter"\n'
            '[model_providers.openrouter]\n'
            'name = "OpenRouter"\n'
            'base_url = "https://openrouter.ai/api/v1"\n'
            'wire_api = "chat"\n'
            'env_key = "OPENAI_API_KEY"\n'
        )
        env["CODEX_HOME"] = str(codex_home)
        return ["codex", "exec", "--sandbox", "workspace-write", "--ephemeral",
                "--skip-git-repo-check", data.task], env
    if data.agent == "aider":
        env["OPENAI_API_BASE"] = "https://openrouter.ai/api/v1"
        return ["aider", "--yes", "--no-auto-commits", "--no-show-model-warnings",
                "--model", "openrouter/" + data.model, "--message", data.task], env
    if data.agent == "openhands":
        return ["openhands", "--headless", "--json", "--override-with-envs", "-t", data.task], env
    raise HTTPException(400, "Unsupported coding agent")


@app.get("/health")
def health(authorization: str | None = Header(default=None)):
    authorize(authorization)
    return {"ok": True, "service": "coding-agent-worker",
            "agents": {"codex": True, "claude-code": True, "openhands": True, "aider": True},
            "allowed_repositories": sorted(ALLOWED_REPOS)}


class SecurityScanRequest(BaseModel):
    owner_id: str = Field(min_length=3, max_length=128)
    repository: str = Field(pattern="^[A-Za-z0-9_.-]{1,100}/[A-Za-z0-9_.-]{1,100}$")
    base_branch: str = Field(default="main", pattern="^[A-Za-z0-9._/-]{1,120}$")

@app.post("/security/scan")
def security_scan(data: SecurityScanRequest, authorization: str | None = Header(default=None)):
    authorize(authorization)
    repo = data.repository.lower()
    if not GITHUB_TOKEN:
        raise HTTPException(503, "GITHUB_TOKEN is not configured on the coding-agent worker")
    if not ALLOWED_REPOS or repo not in ALLOWED_REPOS:
        raise HTTPException(403, "Repository is not in AI_AGENT_ALLOWED_REPOS")
    if data.base_branch.startswith(("-", "/")) or ".." in data.base_branch.split("/"):
        raise HTTPException(400, "Invalid base branch")
    with tempfile.TemporaryDirectory(prefix="ai-company-semgrep-") as folder:
        root = Path(folder)
        work = root / "repo"
        clone = git(root, GITHUB_TOKEN, "clone", "--depth", "1", "--branch", data.base_branch,
                    "https://github.com/" + repo + ".git", str(work))
        if clone.returncode:
            raise HTTPException(502, "Repository checkout failed: " + clone.stderr[-800:])
        home = root / "home"
        home.mkdir()
        env = {**os.environ, "HOME": str(home), "PATH": os.getenv("PATH", "/usr/local/bin:/usr/bin:/bin"),
               "NO_COLOR": "1", "SEMGREP_SEND_METRICS": "off"}
        result = run(["semgrep", "scan", "--json", "--config", "auto", "--metrics=off",
                      "--disable-version-check", "."], work, env, min(max(60, AGENT_TIMEOUT), 1800))
        if result.returncode not in (0, 1):
            raise HTTPException(502, "Semgrep scan failed: " + (result.stderr or result.stdout)[-1600:])
        try:
            report = json.loads(result.stdout)
        except Exception:
            raise HTTPException(502, "Semgrep returned invalid JSON: " + result.stderr[-800:])
        findings = report.get("results", []) if isinstance(report, dict) else []
        errors = report.get("errors", []) if isinstance(report, dict) else []
        counts = {}
        for finding in findings:
            severity = str(finding.get("extra", {}).get("severity", "UNKNOWN")).upper()
            counts[severity] = counts.get(severity, 0) + 1
        return {"ok": True, "repository": repo, "branch": data.base_branch,
                "findings_count": len(findings), "severity_counts": counts,
                "findings": findings[:150], "errors": errors[:30],
                "engine": "semgrep", "truncated": len(findings) > 150}

@app.post("/agent/run")
def run_agent(data: AgentRequest, authorization: str | None = Header(default=None)):
    authorize(authorization)
    repo = data.repository.lower()
    if not GITHUB_TOKEN:
        raise HTTPException(503, "GITHUB_TOKEN is not configured on the coding-agent worker")
    if not ALLOWED_REPOS or repo not in ALLOWED_REPOS:
        raise HTTPException(403, "Repository is not in AI_AGENT_ALLOWED_REPOS")
    if data.base_branch.startswith("/") or ".." in data.base_branch.split("/"):
        raise HTTPException(400, "Invalid base branch")
    branch = "ai-company-agent/" + data.agent + "/" + uuid.uuid4().hex[:12]
    with tempfile.TemporaryDirectory(prefix="ai-company-agent-") as folder:
        root = Path(folder)
        work = root / "repo"
        clone = git(root, GITHUB_TOKEN, "clone", "--depth", "1", "--branch", data.base_branch,
                    "https://github.com/" + repo + ".git", str(work))
        if clone.returncode:
            raise HTTPException(502, "Repository checkout failed: " + clone.stderr[-800:])
        git(work, GITHUB_TOKEN, "config", "user.name", "AI Company Agent")
        git(work, GITHUB_TOKEN, "config", "user.email", "ai-company-agent@users.noreply.github.com")
        created = git(work, GITHUB_TOKEN, "checkout", "-b", branch)
        if created.returncode:
            raise HTTPException(502, "Could not create isolated agent branch")
        home = root / "home"
        home.mkdir()
        argv, env = agent_command(data, home)
        result = run(argv, work, env, min(max(60, AGENT_TIMEOUT), 1800))
        diff = git(work, GITHUB_TOKEN, "diff", "--stat")
        status = git(work, GITHUB_TOKEN, "status", "--short")
        if result.returncode != 0:
            return {"ok": False, "agent": data.agent, "repository": repo, "branch": branch,
                    "error": (result.stderr or result.stdout)[-MAX_OUTPUT:],
                    "changed_files": status.stdout.splitlines()[:100]}
        if not status.stdout.strip():
            return {"ok": True, "agent": data.agent, "repository": repo, "branch": None,
                    "message": "Agent completed but produced no repository changes.",
                    "summary": result.stdout[-MAX_OUTPUT:]}
        added = git(work, GITHUB_TOKEN, "add", "-A")
        if added.returncode:
            raise HTTPException(502, "Could not stage agent changes")
        committed = git(work, GITHUB_TOKEN, "commit", "-m", "AI Company: " + data.agent + " task")
        if committed.returncode:
            return {"ok": False, "agent": data.agent, "error": committed.stderr[-2000:]}
        pushed = git(work, GITHUB_TOKEN, "push", "origin", "HEAD:" + branch)
        if pushed.returncode:
            raise HTTPException(502, "Agent branch push failed: " + pushed.stderr[-800:])
        return {"ok": True, "agent": data.agent, "repository": repo, "branch": branch,
                "compare_url": "https://github.com/" + repo + "/compare/" + data.base_branch + "..." + branch,
                "changed_files": status.stdout.splitlines()[:100],
                "diff_stat": diff.stdout[-4000:], "summary": result.stdout[-MAX_OUTPUT:]}
