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
    if not STATE_FILE.exists():
        return 0.0
    try:
        value = json.loads(STATE_FILE.read_text())
        timestamp = float(value["last_rotation"])
        if not (timestamp > 0 and timestamp < float("inf")):
            raise ValueError("invalid rotation timestamp")
        return timestamp
    except (OSError, ValueError, TypeError, KeyError, AttributeError) as exc:
        raise RuntimeError("Tor rotation state is unreadable; refusing to reset cooldown") from exc


def save_last_rotation(timestamp):
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
    temporary = STATE_FILE.with_suffix(".tmp")
    temporary.write_text(json.dumps({"last_rotation": timestamp}))
    temporary.replace(STATE_FILE)


LAST_ROTATION = load_last_rotation()


def fetch_exit_ip():
    with requests.Session() as session:
        session.trust_env = False
        response = session.get(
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


def tor_bootstrap_progress(controller):
    status = controller.get_info("status/bootstrap-phase")
    match = __import__("re").search(r"PROGRESS=(\\d+)", status)
    return int(match.group(1)) if match else 0


@app.on_event("startup")
def start_tor():
    if not PASSWORD:
        raise RuntimeError("TOR_CONTROL_PASSWORD is required")
    hashed = subprocess.check_output(["tor", "--hash-password", PASSWORD], text=True).strip()
    TOR_CONFIG.write_text("\n".join([
        "RunAsDaemon 0",
        "SocksPort 0.0.0.0:9050",
        "ControlPort 127.0.0.1:9051",
        "CookieAuthentication 0",
        "HashedControlPassword " + hashed,
        "DataDirectory /var/lib/tor",
        "User debian-tor",
        "Log notice stdout",
    ]) + "\n")
    global TOR_PROCESS
    TOR_PROCESS = subprocess.Popen(
        ["tor", "-f", str(TOR_CONFIG)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.STDOUT,
    )
    deadline = time.time() + 240
    while time.time() < deadline:
        if TOR_PROCESS.poll() is not None:
            raise RuntimeError("Tor exited during startup")
        try:
            with Controller.from_port(port=9051) as controller:
                controller.authenticate(password=PASSWORD)
                if tor_bootstrap_progress(controller) >= 100:
                    return
        except Exception:
            pass
        time.sleep(2)
    raise RuntimeError("Tor did not reach 100% bootstrap within 240 seconds")


@app.on_event("shutdown")
def stop_tor():
    process = globals().get("TOR_PROCESS")
    if process and process.poll() is None:
        process.terminate()
        try:
            process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            process.kill()


@app.get("/health")
def health(authorization: str | None = Header(default=None)):
    auth(authorization)
    try:
        with Controller.from_port(port=9051) as controller:
            controller.authenticate(password=PASSWORD)
            status = controller.get_info("status/bootstrap-phase")
            progress = tor_bootstrap_progress(controller)
        if progress < 100:
            raise HTTPException(503, "Tor bootstrap is incomplete: " + status[:160])
        return {
            "ok": True,
            "service": "privacy-egress",
            "socks_proxy": "socks5h://tor-worker:9050",
            "tor_bootstrap": status,
            "bootstrap_progress": progress,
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

            deadline = time.time() + 90
            while time.time() < deadline:
                time.sleep(4)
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
                    "message": "Tor accepted NEWNYM but the public exit IP did not change within 90 seconds; rotation is not reported as successful.",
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
