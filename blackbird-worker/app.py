import os
import re
import subprocess
import threading
import uuid
import json
from pathlib import Path

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

TOKEN = os.getenv("BLACKBIRD_WORKER_TOKEN", "")
ROOT = Path("/opt/blackbird")
RESULTS = Path(os.getenv("BLACKBIRD_RESULTS", "/data/results"))
RESULTS_LINK = ROOT / "results"
LOCK = threading.Lock()
app = FastAPI(title="AI Company Blackbird Self-Audit Worker", version="1.1.0")


class AuditRequest(BaseModel):
    owner_id: str = Field(min_length=3, max_length=128)
    username: str = Field(min_length=3, max_length=30, pattern=r"^[A-Za-z0-9_.-]+$")
    owner_authorized: bool = False


def auth(value):
    if not TOKEN or value != "Bearer " + TOKEN:
        raise HTTPException(401, "Unauthorized")


@app.get("/health")
def health(authorization: str | None = Header(default=None)):
    auth(authorization)
    return {
        "ok": True,
        "service": "blackbird-worker",
        "upstream": "antoniaci/blackbird",
        "upstream_ref": "471ef970b4cd45378de1270c1b2b06687aa158b7",
        "capabilities": {
            "username_search": True,
            "email_search": False,
            "bulk_search": False,
            "ai_profiling": False,
            "csv_pdf_json_exports": True,
        },
    }


@app.post("/self-audit")
def self_audit(data: AuditRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not data.owner_authorized:
        raise HTTPException(403, "Explicit owner consent is required")
    username = data.username.strip().lstrip("@")
    if not re.fullmatch(r"[A-Za-z0-9_.-]{3,30}", username):
        raise HTTPException(400, "Invalid username")
    if not LOCK.acquire(blocking=False):
        raise HTTPException(429, "Another Blackbird audit is running")

    run_id = uuid.uuid4().hex
    switched_results_link = False
    try:
        RESULTS.mkdir(parents=True, exist_ok=True)
        run_results = RESULTS / run_id
        run_results.mkdir(parents=True, exist_ok=False)

        if not RESULTS_LINK.is_symlink() or RESULTS_LINK.resolve() != RESULTS.resolve():
            raise HTTPException(500, "Blackbird results directory link is not in its expected isolated state")

        RESULTS_LINK.unlink()
        switched_results_link = True
        RESULTS_LINK.symlink_to(run_results, target_is_directory=True)

        command = [
            "python",
            "blackbird.py",
            "--username",
            username,
            "--json",
            "--no-nsfw",
            "--max-concurrent-requests",
            "5",
            "--timeout",
            "12",
        ]
        try:
            result = subprocess.run(
                command,
                cwd=ROOT,
                text=True,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                timeout=240,
                check=False,
                env={**os.environ, "HOME": "/tmp"},
            )
        except subprocess.TimeoutExpired:
            raise HTTPException(504, "Blackbird audit exceeded the 240-second safety limit")

        reports = []
        for path in sorted(run_results.rglob("*.json")):
            try:
                if path.is_file() and path.stat().st_size <= 5_000_000:
                    reports.append({
                        "name": str(path.relative_to(run_results)),
                        "json": json.loads(path.read_text(errors="replace")),
                    })
                    if len(reports) >= 10:
                        break
            except (OSError, ValueError, json.JSONDecodeError):
                continue

        return {
            "ok": result.returncode == 0,
            "repository": "antoniaci/blackbird",
            "upstream_ref": "471ef970b4cd45378de1270c1b2b06687aa158b7",
            "mode": "single-username owner-consented self-audit",
            "run_id": run_id,
            "username": username,
            "exit_code": result.returncode,
            "report_status": "report_generated" if reports else "no_json_report_generated",
            "output": result.stdout[-16000:],
            "reports": reports,
            "limitations": [
                "One username per run; no email, bulk files, permutation, proxy, AI profiling or HTML dumping.",
                "Public-site checks can produce false positives; matches are leads, not proof of identity.",
                "Each run writes to a unique result directory so older reports cannot be returned as new results.",
            ],
        }
    finally:
        if switched_results_link:
            if RESULTS_LINK.is_symlink() or RESULTS_LINK.exists():
                RESULTS_LINK.unlink()
            RESULTS_LINK.symlink_to(RESULTS, target_is_directory=True)
        LOCK.release()
