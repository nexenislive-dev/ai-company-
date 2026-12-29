import os, re, subprocess, threading, uuid, json
from pathlib import Path
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

TOKEN=os.getenv("BLACKBIRD_WORKER_TOKEN","")
ROOT=Path("/opt/blackbird")
RESULTS=Path(os.getenv("BLACKBIRD_RESULTS","/data/results"))
LOCK=threading.Lock()
app=FastAPI(title="AI Company Blackbird Self-Audit Worker",version="1.0.0")

class AuditRequest(BaseModel):
    owner_id:str=Field(min_length=3,max_length=128)
    username:str=Field(min_length=3,max_length=30,pattern=r"^[A-Za-z0-9_.-]+$")
    owner_authorized:bool=False

def auth(value):
    if not TOKEN or value!="Bearer "+TOKEN: raise HTTPException(401,"Unauthorized")

@app.get("/health")
def health(authorization:str|None=Header(default=None)):
    auth(authorization)
    return {"ok":True,"service":"blackbird-worker","upstream":"antoniaci/blackbird","upstream_ref":"471ef970b4cd45378de1270c1b2b06687aa158b7","capabilities":{"username_search":True,"email_search":False,"bulk_search":False,"ai_profiling":False,"csv_pdf_json_exports":True}}

@app.post("/self-audit")
def self_audit(data:AuditRequest,authorization:str|None=Header(default=None)):
    auth(authorization)
    if not data.owner_authorized: raise HTTPException(403,"Explicit owner consent is required")
    username=data.username.strip().lstrip("@")
    if not re.fullmatch(r"[A-Za-z0-9_.-]{3,30}",username): raise HTTPException(400,"Invalid username")
    if not LOCK.acquire(blocking=False): raise HTTPException(429,"Another Blackbird audit is running")
    run_id=uuid.uuid4().hex
    try:
        RESULTS.mkdir(parents=True,exist_ok=True)
        started={p.resolve() for p in RESULTS.rglob("*") if p.is_file()}
        command=["python","blackbird.py","--username",username,"--json","--no-nsfw","--max-concurrent-requests","5","--timeout","12"]
        try:
            result=subprocess.run(command,cwd=ROOT,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=240,check=False,env={**os.environ,"HOME":"/tmp"})
        except subprocess.TimeoutExpired:
            raise HTTPException(504,"Blackbird audit exceeded the 240-second safety limit")
        created=[p for p in RESULTS.rglob("*") if p.is_file() and p.resolve() not in started]
        reports=[]
        for path in created[:10]:
            try:
                if path.stat().st_size<=5_000_000 and path.suffix.lower()==".json":
                    reports.append({"name":path.name,"json":json.loads(path.read_text(errors="replace"))})
            except Exception: pass
        return {"ok":result.returncode==0,"repository":"antoniaci/blackbird","upstream_ref":"471ef970b4cd45378de1270c1b2b06687aa158b7","mode":"single-username owner-consented self-audit","username":username,"exit_code":result.returncode,"output":result.stdout[-16000:],"reports":reports,"limitations":["One username per run; no email, bulk files, permutation, proxy, AI profiling or HTML dumping.","Public-site checks can produce false positives; matches are leads, not proof of identity."]}
    finally:
        LOCK.release()
