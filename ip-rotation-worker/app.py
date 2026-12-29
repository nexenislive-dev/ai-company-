import os,subprocess,tempfile,time,threading
from pathlib import Path
from fastapi import FastAPI,Header,HTTPException
from pydantic import BaseModel
from stem import Signal
from stem.control import Controller
import requests

TOKEN=os.getenv("IP_ROTATION_TOKEN","")
PASSWORD=os.getenv("TOR_CONTROL_PASSWORD","")
COOLDOWN=int(os.getenv("TOR_ROTATION_COOLDOWN_SECONDS","600"))
LAST_ROTATION=0.0
LOCK=threading.Lock()
TOR_CONFIG=Path("/tmp/torrc")
app=FastAPI(title="AI Company Privacy Egress Worker",version="1.0.0")

def auth(value):
    if not TOKEN or value!="Bearer "+TOKEN: raise HTTPException(401,"Unauthorized")

@app.on_event("startup")
def start_tor():
    if not PASSWORD: raise RuntimeError("TOR_CONTROL_PASSWORD is required")
    hashed=subprocess.check_output(["tor","--hash-password",PASSWORD],text=True).strip()
    TOR_CONFIG.write_text("\n".join(["RunAsDaemon 0","SocksPort 0.0.0.0:9050","ControlPort 127.0.0.1:9051","CookieAuthentication 0","HashedControlPassword "+hashed,"DataDirectory /var/lib/tor","User debian-tor","Log notice stdout"])+"\n")
    global TOR_PROCESS
    TOR_PROCESS=subprocess.Popen(["tor","-f",str(TOR_CONFIG)],stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT)
    deadline=time.time()+90
    while time.time()<deadline:
        if TOR_PROCESS.poll() is not None: raise RuntimeError("Tor exited during startup")
        try:
            with Controller.from_port(port=9051) as c:
                c.authenticate(password=PASSWORD)
                return
        except Exception: time.sleep(1)
    raise RuntimeError("Tor control port did not become ready")

@app.get("/health")
def health(authorization:str|None=Header(default=None)):
    auth(authorization)
    try:
        with Controller.from_port(port=9051) as c:
            c.authenticate(password=PASSWORD)
            status=c.get_info("status/bootstrap-phase")
        return {"ok":True,"service":"privacy-egress","socks_proxy":"socks5h://tor-worker:9050","tor_bootstrap":status,"rotation_cooldown_seconds":COOLDOWN}
    except Exception as e: raise HTTPException(503,"Tor is not ready: "+str(e)[:200])

@app.get("/public-ip")
def public_ip(authorization:str|None=Header(default=None)):
    auth(authorization)
    try:
        r=requests.get("https://checkip.amazonaws.com",proxies={"http":"socks5h://127.0.0.1:9050","https":"socks5h://127.0.0.1:9050"},timeout=25)
        r.raise_for_status()
        return {"ok":True,"egress_ip":r.text.strip(),"network":"Tor"}
    except Exception as e: raise HTTPException(502,"Tor egress check failed: "+str(e)[:200])

class RotateRequest(BaseModel):
    owner_confirmed:bool=False

@app.post("/rotate")
def rotate(data:RotateRequest,authorization:str|None=Header(default=None)):
    global LAST_ROTATION
    auth(authorization)
    if not data.owner_confirmed: raise HTTPException(403,"Owner confirmation is required")
    with LOCK:
        remaining=COOLDOWN-(time.time()-LAST_ROTATION)
        if remaining>0: raise HTTPException(429,detail={"message":"Tor identity rotation is rate-limited","retry_after_seconds":int(remaining)})
        try:
            with Controller.from_port(port=9051) as c:
                c.authenticate(password=PASSWORD)
                c.signal(Signal.NEWNYM)
            LAST_ROTATION=time.time()
            return {"ok":True,"message":"Tor requested a new circuit; exit IP may change after circuit establishment","cooldown_seconds":COOLDOWN}
        except Exception as e: raise HTTPException(502,"Tor circuit rotation failed: "+str(e)[:200])
