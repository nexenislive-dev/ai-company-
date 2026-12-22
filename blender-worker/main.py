import os, subprocess, tempfile, urllib.request, urllib.parse, base64
from pathlib import Path
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
TOKEN=os.environ.get("BLENDER_WORKER_TOKEN","")
app=FastAPI(title="AI Company Blender Render Worker",version="1.0.0")
class RenderRequest(BaseModel):
 scene_url:str=Field(min_length=20,max_length=4096)
 filename:str=Field(default="scene.blend",max_length=120)
 width:int=Field(default=1280,ge=64,le=1920)
 height:int=Field(default=720,ge=64,le=1920)
 frame:int=Field(default=1,ge=1,le=10000)
def auth(value):
 if not TOKEN or value!="Bearer "+TOKEN: raise HTTPException(status_code=401,detail="Unauthorized")
@app.get("/health")
def health():
 try:
  p=subprocess.run(["blender","--version"],capture_output=True,text=True,timeout=10)
  return {"ok":p.returncode==0,"service":"blender-render-worker","version":p.stdout.splitlines()[0] if p.stdout else "unknown"}
 except Exception as e: return {"ok":False,"error":str(e)}
@app.post("/render")
def render(req:RenderRequest,authorization:str=Header(default="")):
 auth(authorization)
 if not req.filename.lower().endswith(".blend"): raise HTTPException(status_code=415,detail="Only .blend scene files are accepted")
 host=os.environ.get("SUPABASE_STORAGE_HOST","dqilmgqhgzgxygwtpcgo.supabase.co")
 parsed=urllib.parse.urlparse(req.scene_url)
 if parsed.scheme!="https" or parsed.hostname!=host or not parsed.path.startswith("/storage/v1/object/sign/"):
  raise HTTPException(status_code=400,detail="Only signed URLs from the configured Supabase Storage host are accepted")
 try:
  request=urllib.request.Request(req.scene_url,headers={"User-Agent":"AICompanyBlenderWorker/1.0"})
  with urllib.request.urlopen(request,timeout=30) as response:
   if response.status!=200: raise HTTPException(status_code=502,detail="Could not download private scene")
   raw=response.read(25_000_001)
 except HTTPException: raise
 except Exception as e: raise HTTPException(status_code=502,detail="Scene download failed: "+str(e)[:500])
 if len(raw)>25_000_000: raise HTTPException(status_code=413,detail="Blend file exceeds 25MB limit")
 with tempfile.TemporaryDirectory(prefix="ai-company-blender-") as tmp:
  root=Path(tmp);scene=root/"scene.blend";scene.write_bytes(raw);output_prefix=root/"render_"
  expr=("import bpy; s=bpy.context.scene; "
   f"s.render.resolution_x={req.width}; s.render.resolution_y={req.height}; "
   "s.render.resolution_percentage=100; s.render.image_settings.file_format='PNG'; "
   "s.render.image_settings.color_mode='RGBA'; s.render.filepath=r'"+str(output_prefix)+"'; "
   "s.render.use_file_extension=True; s.render.threads_mode='FIXED'; s.render.threads=2")
  command=["blender","--background","--disable-autoexec",str(scene),"--threads","2","--python-expr",expr,"-f",str(req.frame)]
  try: result=subprocess.run(command,capture_output=True,text=True,timeout=90,env={**os.environ,"HOME":"/tmp","OMP_NUM_THREADS":"2"})
  except subprocess.TimeoutExpired: raise HTTPException(status_code=504,detail="Blender render exceeded 90 second limit")
  outputs=list(root.glob("render_*.png"))
  if result.returncode!=0 or not outputs:
   detail=(result.stderr or result.stdout or "No rendered PNG produced")[-5000:]
   raise HTTPException(status_code=422,detail="Blender render failed: "+detail)
  image=outputs[0].read_bytes()
  if len(image)>20_000_000: raise HTTPException(status_code=413,detail="Rendered image exceeds 20MB limit")
  return {"ok":True,"filename":outputs[0].name,"mime_type":"image/png","size_bytes":len(image),"image_base64":base64.b64encode(image).decode("ascii"),"blender_log":(result.stdout or "")[-2000:]}
