import ipaddress
import json
import os
import subprocess
import threading
import time
from pathlib import Path

import requests
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel
from stem import Signal
from stem.control import Controller

TOKEN = os.getenv("IP_ROTATION_TOKEN", "")
PASSWORD = os.getenv("TOR_CONTROL_PASSWORD", "")
COOLDOWN = max(60, int(os.getenv("TOR_ROTATION_COOLDOWN_SECONDS", "600")))
STATE_FILE = Path(os.getenv("TOR_ROTATION_STATE_FILE", "/var/lib/tor/rotation-state.json"))
LOCK = threading.Lock()
TOR_CONFIG = Path("/tmp/torrc")
app = FastAPI(title="AI Company Privacy Egress Worker", version="1.1.0")


def auth(value):
    if not TOKEN or value != "Bearer " + TOKEN:
        raise HTTPException(401, "Unauthorized")


def load_last_rotation():
    try:
        value = json.loads(STATE_FILE.read_text())
        return float(value.get("last_rotation", 0))
    except (OSError, ValueError, TypeError, AttributeError):
        return 0.0


def save_last_rotation(timestamp):
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
    temporary = STATE_FILE.with_suffix(".tmp")
    temporary.write_text(json.dumps({"last_rotation": timestamp}))
    temporary.replace(STATE_FILE)


LAST_ROTATION = load_last_rotation()


def fetch_exit_ip():
    response = requests.get(
        "https://checkip.amazonaws.com",
        proxies={
            "http": "socks5h://127.0.0.1:9050",
            "https": "socks5h://127.0.0.1:9050",
        },
        timeout=25,
    )
    response.raise_for_status()
    value = response.text.strip()
    try:
        return str(ipaddress.ip_address(value))
    except ValueError:
        raise HTTPException(502, "Tor IP verification endpoint returned an invalid IP")


@app.on_event("startup")
def start_tor():
    if not PASSWORD:
        raise RuntimeError("TOR_CONTROL_PASSWORD is required")
    hashed = subprocess.check_output(["tor", "--hash-password", PASSWORD], text=True).strip()
    TOR_CONFIG.write_text("\\n".join([
        "RunAsDaemon 0",
        "SocksPort 0.0.0.0:9050",
        "ControlPort 127.0.0.1:9051",
        "CookieAuthentication 0",
        "HashedControlPassword " + hashed,
        "DataDirectory /var/lib/tor",
        "User debian-tor",
        "Log notice stdout",
    ]) + "\\n")
    global TOR_PROCESS
    TOR_PROCESS = subprocess.Popen(
        ["tor", "-f", str(TOR_CONFIG)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.STDOUT,
    )
    deadline = time.time() + 90
    while time.time() < deadline:
        if TOR_PROCESS.poll() is not None:
            raise RuntimeError("Tor exited during startup")
        try:
            with Controller.from_port(port=9051) as controller:
                controller.authenticate(password=PASSWORD)
                return
        except Exception:
            time.sleep(1)
    raise RuntimeError("Tor control port did not become ready")


@app.get("/health")
def health(authorization: str | None = Header(default=None)):
    auth(authorization)
    try:
        with Controller.from_port(port=9051) as controller:
            controller.authenticate(password=PASSWORD)
            status = controller.get_info("status/bootstrap-phase")
        return {
            "ok": True,
            "service": "privacy-egress",
            "socks_proxy": "socks5h://tor-worker:9050",
            "tor_bootstrap": status,
            "rotation_cooldown_seconds": COOLDOWN,
        }
    except Exception as exc:
        raise HTTPException(503, "Tor is not ready: " + str(exc)[:200])


@app.get("/public-ip")
def public_ip(authorization: str | None = Header(default=None)):
    auth(authorization)
    try:
        return {"ok": True, "egress_ip": fetch_exit_ip(), "network": "Tor", "verified": True}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(502, "Tor egress check failed: " + str(exc)[:200])


class RotateRequest(BaseModel):
    owner_confirmed: bool = False


@app.post("/rotate")
def rotate(data: RotateRequest, authorization: str | None = Header(default=None)):
    global LAST_ROTATION
    auth(authorization)
    if not data.owner_confirmed:
        raise HTTPException(403, "Owner confirmation is required")

    with LOCK:
        remaining = COOLDOWN - (time.time() - LAST_ROTATION)
        if remaining > 0:
            raise HTTPException(
                429,
                detail={
                    "message": "Tor identity rotation is rate-limited",
                    "retry_after_seconds": int(remaining),
                },
            )

        try:
            previous_ip = fetch_exit_ip()
            with Controller.from_port(port=9051) as controller:
                controller.authenticate(password=PASSWORD)
                controller.signal(Signal.NEWNYM)

            LAST_ROTATION = time.time()
            save_last_rotation(LAST_ROTATION)

            deadline = time.time() + 60
            while time.time() < deadline:
                time.sleep(3)
                try:
                    current_ip = fetch_exit_ip()
                except Exception:
                    continue
                if current_ip != previous_ip:
                    return {
                        "ok": True,
                        "changed": True,
                        "previous_exit_ip": previous_ip,
                        "egress_ip": current_ip,
                        "verified": True,
                        "network": "Tor",
                        "cooldown_seconds": COOLDOWN,
                    }

            raise HTTPException(
                504,
                detail={
                    "message": "Tor accepted NEWNYM but the public exit IP did not change within 60 seconds; rotation is not reported as successful.",
                    "changed": False,
                    "previous_exit_ip": previous_ip,
                    "verified": True,
                    "cooldown_seconds": COOLDOWN,
                },
            )
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(502, "Tor circuit rotation failed: " + str(exc)[:200])
