import os, re, ipaddress, socket, json, base64, threading, uuid
from pathlib import Path
from typing import Any
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
import requests
from guarded_security import get_security_catalog, SAFE_CATALOG

app = FastAPI(title="AI Company Specialist Worker", version="1.0.0")
TOKEN = os.getenv("SPECIALIST_WORKER_TOKEN", "")
COMFY_URL = os.getenv("COMFYUI_URL", "").rstrip("/")
MEM0_API_KEY = os.getenv("MEM0_API_KEY", "")
GOOGLE_MAPS_API_KEY = os.getenv("GOOGLE_MAPS_API_KEY", "")
REDDIT_CLIENT_ID = os.getenv("REDDIT_CLIENT_ID", "")
REDDIT_CLIENT_SECRET = os.getenv("REDDIT_CLIENT_SECRET", "")
REDDIT_USER_AGENT = os.getenv("REDDIT_USER_AGENT", "AICompanyUltimate/1.0")
TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")
YOUTUBE_CLIENT_ID = os.getenv("YOUTUBE_CLIENT_ID", "")
YOUTUBE_CLIENT_SECRET = os.getenv("YOUTUBE_CLIENT_SECRET", "")
YOUTUBE_REFRESH_TOKEN = os.getenv("YOUTUBE_REFRESH_TOKEN", "")
SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
BLOOD_BROWSER_URL = os.getenv("BLOOD_BROWSER_URL", "").rstrip("/")
BLOOD_BROWSER_TOKEN = os.getenv("BLOOD_BROWSER_TOKEN", "")
BLACKBIRD_WORKER_URL = os.getenv("BLACKBIRD_WORKER_URL", "").rstrip("/")
BLACKBIRD_WORKER_TOKEN = os.getenv("BLACKBIRD_WORKER_TOKEN", "")
IP_ROTATION_WORKER_URL = os.getenv("IP_ROTATION_WORKER_URL", "").rstrip("/")
IP_ROTATION_TOKEN = os.getenv("IP_ROTATION_TOKEN", "")
COMFY_JOB_STORE = Path(os.getenv("COMFY_JOB_STORE_PATH", "/data/comfy-jobs.json"))
COMFY_JOB_LOCK = threading.Lock()

def load_comfy_jobs():
    try:
        value = json.loads(COMFY_JOB_STORE.read_text())
        return value if isinstance(value, dict) else {}
    except Exception:
        return {}

COMFY_JOBS = load_comfy_jobs()

def remember_comfy_job(prompt_id: str, owner_id: str):
    with COMFY_JOB_LOCK:
        COMFY_JOBS[prompt_id] = owner_id
        while len(COMFY_JOBS) > 5000:
            COMFY_JOBS.pop(next(iter(COMFY_JOBS)))
        COMFY_JOB_STORE.parent.mkdir(parents=True, exist_ok=True)
        temp = COMFY_JOB_STORE.with_suffix(".tmp")
        temp.write_text(json.dumps(COMFY_JOBS))
        temp.replace(COMFY_JOB_STORE)

def authorize_comfy_job(prompt_id: str, owner_id: str):
    with COMFY_JOB_LOCK:
        if COMFY_JOBS.get(prompt_id) != owner_id:
            raise HTTPException(404, "ComfyUI job was not found in this owner's workspace")


def auth(authorization: str | None):
    if not TOKEN or authorization != "Bearer " + TOKEN:
        raise HTTPException(401, "Unauthorized")

class OwnerRequest(BaseModel):
    owner_id: str = Field(min_length=3, max_length=128)
class TranscriptRequest(OwnerRequest):
    video_id: str = Field(min_length=6, max_length=32)
    languages: list[str] = Field(default_factory=lambda: ["hi", "en"], max_length=8)
class VideoInfoRequest(OwnerRequest):
    url: str = Field(min_length=8, max_length=2048)
class ComfyRequest(OwnerRequest):
    workflow: dict[str, Any]
    prompt_id: str | None = None
class MemoryRequest(OwnerRequest):
    text: str = Field(default="", max_length=12000)
    user_id: str | None = None
    query: str | None = None
class RedditRequest(OwnerRequest):
    query: str = Field(min_length=2, max_length=300)
    subreddit: str = Field(default="all", max_length=80)
    limit: int = Field(default=10, ge=1, le=25)
class MapsRequest(OwnerRequest):
    address: str = Field(min_length=3, max_length=500)
class TelegramRequest(OwnerRequest):
    chat_id: str = Field(min_length=1, max_length=128)
    text: str = Field(min_length=1, max_length=4000)

@app.get("/health")
def health(authorization: str | None = Header(default=None)):
    auth(authorization)
    return {"ok": True, "service": "specialist-worker", "capabilities": {"youtube_transcript": True, "youtube_metadata": True, "comfyui": bool(COMFY_URL), "mem0": bool(MEM0_API_KEY), "reddit": bool(REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET), "google_maps": bool(GOOGLE_MAPS_API_KEY), "telegram": bool(TELEGRAM_BOT_TOKEN), "blood_browser": bool(BLOOD_BROWSER_URL and BLOOD_BROWSER_TOKEN), "decepticon_defensive_assessment": True, "blackbird_consent_self_audit": bool(BLACKBIRD_WORKER_URL and BLACKBIRD_WORKER_TOKEN), "privacy_egress_rotation": bool(IP_ROTATION_WORKER_URL and IP_ROTATION_TOKEN)}}

@app.post("/youtube/transcript")
def youtube_transcript(data: TranscriptRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not re.fullmatch(r"[A-Za-z0-9_-]{6,32}", data.video_id): raise HTTPException(400, "Invalid YouTube video ID")
    try:
        from youtube_transcript_api import YouTubeTranscriptApi
        transcript = YouTubeTranscriptApi().fetch(data.video_id, languages=data.languages)
        segments = [{"text": x.text, "start": x.start, "duration": x.duration} for x in transcript]
        return {"ok": True, "video_id": data.video_id, "language": getattr(transcript, "language_code", None), "segments": segments, "text": " ".join(x["text"] for x in segments)}
    except Exception as exc: raise HTTPException(502, "Transcript unavailable: " + str(exc)[:300])

@app.post("/youtube/metadata")
def youtube_metadata(data: VideoInfoRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    from urllib.parse import urlparse
    u = urlparse(data.url)
    if u.scheme != "https" or u.hostname not in {"youtube.com", "www.youtube.com", "youtu.be", "m.youtube.com"}: raise HTTPException(400, "Only public YouTube URLs are accepted")
    try:
        import yt_dlp
        with yt_dlp.YoutubeDL({"quiet": True, "skip_download": True, "noplaylist": True}) as ydl: info = ydl.extract_info(data.url, download=False)
        return {"ok": True, "id": info.get("id"), "title": info.get("title"), "description": (info.get("description") or "")[:12000], "duration": info.get("duration"), "channel": info.get("channel"), "channel_url": info.get("channel_url"), "webpage_url": info.get("webpage_url"), "thumbnail": info.get("thumbnail")}
    except Exception as exc: raise HTTPException(502, "YouTube metadata lookup failed: " + str(exc)[:300])


class ComfyUploadRequest(OwnerRequest):
    image_base64: str = Field(min_length=32, max_length=20000000)
    mime_type: str = Field(pattern="^(image/png|image/jpeg|image/webp)$")


@app.post("/comfyui/upload")
def comfy_upload(data: ComfyUploadRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not COMFY_URL:
        raise HTTPException(503, "COMFYUI_URL is not configured")
    if not re.fullmatch(r"[0-9a-f-]{36}", data.owner_id):
        raise HTTPException(400, "Invalid owner ID")
    try:
        raw = base64.b64decode(data.image_base64, validate=True)
    except Exception:
        raise HTTPException(400, "Invalid base64 image")
    if not raw or len(raw) > 15_000_000:
        raise HTTPException(413, "Control image must be 1–15MB")
    extension = {"image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp"}[data.mime_type]
    filename = data.owner_id + "_" + uuid.uuid4().hex + extension
    try:
        response = requests.post(
            COMFY_URL + "/upload/image",
            data={"type": "input", "overwrite": "false"},
            files={"image": (filename, raw, data.mime_type)},
            timeout=60,
        )
        response.raise_for_status()
        result = response.json()
        stored_name = str(result.get("name") or "")
        subfolder = str(result.get("subfolder") or "")
        if not stored_name or "/" in stored_name or "\\" in stored_name or ".." in stored_name:
            raise HTTPException(502, "ComfyUI returned an invalid input image name")
        if subfolder.startswith("/") or ".." in subfolder.replace("\\\\", "/").split("/"):
            raise HTTPException(502, "ComfyUI returned an invalid input subfolder")
        return {"ok": True, "name": stored_name, "subfolder": subfolder, "type": str(result.get("type") or "input")}
    except HTTPException:
        raise
    except requests.RequestException as exc:
        raise HTTPException(502, "ComfyUI image upload failed: " + str(exc)[:300])

class ComfyStatusRequest(OwnerRequest):
    prompt_id: str = Field(min_length=8, max_length=128)

@app.post("/comfyui/status")
def comfy_status(data: ComfyStatusRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not COMFY_URL: raise HTTPException(503, "COMFYUI_URL is not configured")
    if not re.fullmatch(r"[A-Za-z0-9_-]{8,128}", data.prompt_id): raise HTTPException(400, "Invalid ComfyUI prompt id")
    authorize_comfy_job(data.prompt_id, data.owner_id)
    try:
        response = requests.get(COMFY_URL + "/history/" + data.prompt_id, timeout=30)
        response.raise_for_status()
        history = response.json()
        if len(json.dumps(history, separators=(",", ":"))) > 1_000_000: raise HTTPException(502, "ComfyUI history response exceeds 1MB")
        item = history.get(data.prompt_id) if isinstance(history, dict) else None
        if item is None: return {"ok": True, "prompt_id": data.prompt_id, "status": "pending"}
        status = item.get("status", {}) if isinstance(item, dict) else {}
        return {"ok": True, "prompt_id": data.prompt_id, "status": status.get("status_str", "completed"), "completed": bool(status.get("completed", False)), "outputs": item.get("outputs", {}), "messages": (status.get("messages") or [])[-10:]}
    except requests.RequestException as exc:
        raise HTTPException(502, "ComfyUI status request failed: " + str(exc)[:300])

class ComfyResultRequest(OwnerRequest):
    prompt_id: str = Field(min_length=8, max_length=128)
    filename: str = Field(min_length=1, max_length=255)
    subfolder: str = Field(default="", max_length=255)
    file_type: str = Field(default="output", pattern="^(output|input|temp)$")

@app.post("/comfyui/result")
def comfy_result(data: ComfyResultRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not COMFY_URL: raise HTTPException(503, "COMFYUI_URL is not configured")
    authorize_comfy_job(data.prompt_id, data.owner_id)
    if "/" in data.filename or "\\" in data.filename or data.filename in {".", ".."}: raise HTTPException(400, "Invalid ComfyUI output filename")
    normalized_subfolder = data.subfolder.replace("\\", "/")
    if normalized_subfolder.startswith("/") or ":" in normalized_subfolder or any(part in {".", ".."} for part in normalized_subfolder.split("/")): raise HTTPException(400, "Invalid ComfyUI output subfolder")
    try:
        response = requests.get(COMFY_URL + "/view", params={"filename": data.filename, "subfolder": normalized_subfolder, "type": data.file_type}, timeout=60, stream=True)
        response.raise_for_status()
        content_type = response.headers.get("content-type", "").split(";")[0].lower()
        if content_type not in {"image/png", "image/jpeg", "image/webp"}: raise HTTPException(415, "ComfyUI output is not a supported image")
        chunks = []
        size = 0
        for chunk in response.iter_content(1024 * 256):
            if chunk:
                size += len(chunk)
                if size > 15_000_000: raise HTTPException(413, "ComfyUI output exceeds 15MB")
                chunks.append(chunk)
        raw = b"".join(chunks)
        if not raw: raise HTTPException(502, "ComfyUI returned an empty output")
        return {"ok": True, "filename": data.filename, "mime_type": content_type, "size_bytes": len(raw), "image_base64": base64.b64encode(raw).decode("ascii")}
    except HTTPException:
        raise
    except requests.RequestException as exc:
        raise HTTPException(502, "ComfyUI output fetch failed: " + str(exc)[:300])

@app.post("/comfyui/queue")
def comfy_queue(data: ComfyRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not COMFY_URL: raise HTTPException(503, "COMFYUI_URL is not configured; no image worker is connected")
    if not isinstance(data.workflow, dict) or len(data.workflow) > 300: raise HTTPException(400, "Invalid ComfyUI workflow")
    if len(json.dumps(data.workflow, separators=(",", ":"))) > 2_000_000: raise HTTPException(413, "ComfyUI workflow exceeds 2MB")
    try:
        r = requests.post(COMFY_URL + "/prompt", json={"prompt": data.workflow, "client_id": data.prompt_id or data.owner_id}, timeout=30); r.raise_for_status()
        result = r.json()
        prompt_id = str(result.get("prompt_id", ""))
        if prompt_id: remember_comfy_job(prompt_id, data.owner_id)
        return {"ok": True, "result": result}
    except Exception as exc: raise HTTPException(502, "ComfyUI request failed: " + str(exc)[:300])

@app.post("/memory/add")
def memory_add(data: MemoryRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not MEM0_API_KEY: raise HTTPException(503, "MEM0_API_KEY is not configured")
    if not data.text: raise HTTPException(400, "text is required")
    if data.user_id and data.user_id != data.owner_id: raise HTTPException(403, "Memory user_id must match authenticated owner_id")
    try:
        from mem0 import MemoryClient
        result = MemoryClient(api_key=MEM0_API_KEY).add(data.text, user_id=data.owner_id, metadata={"owner_id": data.owner_id})
        return {"ok": True, "result": result}
    except Exception as exc: raise HTTPException(502, "Mem0 add failed: " + str(exc)[:300])

@app.post("/memory/search")
def memory_search(data: MemoryRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not MEM0_API_KEY: raise HTTPException(503, "MEM0_API_KEY is not configured")
    if not data.query: raise HTTPException(400, "query is required")
    if data.user_id and data.user_id != data.owner_id: raise HTTPException(403, "Memory user_id must match authenticated owner_id")
    try:
        from mem0 import MemoryClient
        result = MemoryClient(api_key=MEM0_API_KEY).search(data.query, user_id=data.owner_id)
        return {"ok": True, "results": result}
    except Exception as exc: raise HTTPException(502, "Mem0 search failed: " + str(exc)[:300])

@app.post("/reddit/search")
def reddit_search(data: RedditRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not REDDIT_CLIENT_ID or not REDDIT_CLIENT_SECRET: raise HTTPException(503, "Reddit OAuth credentials are not configured")
    try:
        import praw
        reddit = praw.Reddit(client_id=REDDIT_CLIENT_ID, client_secret=REDDIT_CLIENT_SECRET, user_agent=REDDIT_USER_AGENT, check_for_async=False)
        items = [{"title": x.title, "url": x.url, "permalink": "https://reddit.com" + x.permalink, "score": x.score, "created_utc": x.created_utc, "selftext": (x.selftext or "")[:3000]} for x in reddit.subreddit(data.subreddit).search(data.query, sort="relevance", limit=data.limit)]
        return {"ok": True, "results": items}
    except Exception as exc: raise HTTPException(502, "Reddit search failed: " + str(exc)[:300])

@app.post("/maps/geocode")
def maps_geocode(data: MapsRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not GOOGLE_MAPS_API_KEY: raise HTTPException(503, "GOOGLE_MAPS_API_KEY is not configured")
    try:
        import googlemaps
        client = googlemaps.Client(key=GOOGLE_MAPS_API_KEY)
        results = client.geocode(data.address)
        if not results: raise HTTPException(404, "Address not found")
        return {"ok": True, "results": [{"formatted_address": x.get("formatted_address"), "location": x.get("geometry", {}).get("location"), "place_id": x.get("place_id")} for x in results[:5]]}
    except HTTPException: raise
    except Exception as exc: raise HTTPException(502, "Google Maps request failed: " + str(exc)[:300])


class YouTubeUploadRequest(OwnerRequest):
    storage_url: str = Field(min_length=20, max_length=4096)
    title: str = Field(min_length=1, max_length=100)
    description: str = Field(default="", max_length=5000)
    tags: list[str] = Field(default_factory=list, max_length=30)
    privacy_status: str = Field(default="private", pattern="^(private|unlisted|public)$")
    category_id: str = Field(default="22", max_length=4)

@app.post("/youtube/upload")
def youtube_upload(data: YouTubeUploadRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not all([YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN]):
        raise HTTPException(503, "YouTube OAuth client and refresh token are not configured")
    from urllib.parse import urlparse
    storage_url = urlparse(data.storage_url)
    supabase_host = urlparse(SUPABASE_URL).hostname if SUPABASE_URL else None
    if (not supabase_host or storage_url.scheme != "https" or storage_url.hostname != supabase_host or storage_url.port not in (None, 443) or storage_url.username or storage_url.password or not storage_url.path.startswith("/storage/v1/object/sign/")):
        raise HTTPException(400, "Only HTTPS signed files from the configured Supabase Storage host are accepted")
    try:
        from google.oauth2.credentials import Credentials
        from googleapiclient.discovery import build
        from googleapiclient.http import MediaFileUpload
        import tempfile
        creds = Credentials(None, refresh_token=YOUTUBE_REFRESH_TOKEN, token_uri="https://oauth2.googleapis.com/token", client_id=YOUTUBE_CLIENT_ID, client_secret=YOUTUBE_CLIENT_SECRET, scopes=["https://www.googleapis.com/auth/youtube.upload"])
        with tempfile.NamedTemporaryFile(suffix=".mp4") as tmp:
            # nosemgrep: python.flask.security.injection.ssrf-requests.ssrf-requests -- URL is restricted above to the exact HTTPS Supabase host, signed-object path, standard port, no userinfo; redirects are disabled.
            response = requests.get(data.storage_url, stream=True, timeout=(15, 180), allow_redirects=False)
            response.raise_for_status()
            total = 0
            for chunk in response.iter_content(1024 * 1024):
                if chunk:
                    total += len(chunk)
                    if total > 1_500_000_000: raise HTTPException(413, "Video exceeds 1.5GB upload limit")
                    tmp.write(chunk)
            tmp.flush()
            if total == 0: raise HTTPException(400, "Video file is empty")
            youtube = build("youtube", "v3", credentials=creds, cache_discovery=False)
            request = youtube.videos().insert(part="snippet,status", body={"snippet":{"title":data.title,"description":data.description,"tags":data.tags,"categoryId":data.category_id},"status":{"privacyStatus":data.privacy_status}}, media_body=MediaFileUpload(tmp.name, mimetype="video/mp4", chunksize=8*1024*1024, resumable=True))
            result = None
            while result is None: _, result = request.next_chunk()
        return {"ok": True, "video_id": result["id"], "url": "https://www.youtube.com/watch?v=" + result["id"], "privacy_status": data.privacy_status}
    except HTTPException: raise
    except Exception as exc: raise HTTPException(502, "YouTube upload failed: " + str(exc)[:300])

@app.post("/telegram/send")
def telegram_send(data: TelegramRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not TELEGRAM_BOT_TOKEN: raise HTTPException(503, "TELEGRAM_BOT_TOKEN is not configured")
    try:
        import asyncio
        from telegram import Bot
        async def send():
            async with Bot(token=TELEGRAM_BOT_TOKEN) as bot:
                return await bot.send_message(chat_id=data.chat_id, text=data.text, disable_web_page_preview=True)
        message = asyncio.run(send())
        return {"ok": True, "message_id": message.message_id, "chat_id": message.chat_id}
    except HTTPException: raise
    except Exception as exc: raise HTTPException(502, "Telegram send failed: " + str(exc)[:300])

class BrowserRequest(OwnerRequest):
    url: str = Field(min_length=8, max_length=2048)


def assert_public_browser_url(value: str):
    from urllib.parse import urlparse
    parsed = urlparse(value)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        raise HTTPException(400, "Blood Browser accepts HTTPS public URLs only")
    if re.search(r"(?:^|[?&])(token|access_token|api[_-]?key|secret|password|session|signature|auth)=", parsed.query, re.I):
        raise HTTPException(400, "URLs containing credential-like query parameters are blocked")
    host = parsed.hostname.lower()
    if host == "localhost" or host.endswith((".local", ".internal", ".localhost")):
        raise HTTPException(400, "Private hostnames are blocked")
    try:
        addresses = {item[4][0] for item in socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)}
        if not addresses or any(not ipaddress.ip_address(addr).is_global for addr in addresses):
            raise HTTPException(400, "Private or reserved destination address blocked")
    except socket.gaierror:
        raise HTTPException(400, "Destination hostname could not be resolved")


@app.post("/blood-browser/html")
def blood_browser_html(data: BrowserRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not BLOOD_BROWSER_URL or not BLOOD_BROWSER_TOKEN:
        raise HTTPException(503, "BLOOD_BROWSER_URL and BLOOD_BROWSER_TOKEN are not configured")
    assert_public_browser_url(data.url)
    try:
        response = requests.post(BLOOD_BROWSER_URL + "/v1/html",
                                 headers={"Authorization": "Bearer " + BLOOD_BROWSER_TOKEN, "Accept": "application/json"},
                                 json={"url": data.url}, timeout=(10, 45), allow_redirects=False)
        response.raise_for_status()
        body = response.json()
        html = str(body.get("html") or body.get("content") or "")
        return {"ok": True, "url": data.url, "html": html[:2_000_000], "engine": "context-dot-dev/blood-browser"}
    except requests.RequestException as exc:
        raise HTTPException(502, "Blood Browser request failed: " + str(exc)[:300])



class DecepticonAssessmentRequest(OwnerRequest):
    target_url: str = Field(min_length=12, max_length=2048)
    owner_authorized: bool = False

class BlackbirdSelfAuditRequest(OwnerRequest):
    username: str = Field(min_length=3, max_length=30, pattern=r"^[A-Za-z0-9_.-]+$")
    owner_authorized: bool = False

class SecurityCatalogRequest(OwnerRequest):
    repository: str = Field(min_length=2, max_length=32)
    owner_authorized: bool = False


@app.post("/security/decepticon/assess")
def decepticon_defensive_assess(data: DecepticonAssessmentRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not data.owner_authorized:
        raise HTTPException(403, "Owner authorization is required for the assessment target")
    assert_public_browser_url(data.target_url)
    try:
        response = requests.get(data.target_url, headers={"User-Agent": "AICompany-Defensive-Audit/1.0", "Accept": "text/html,application/json;q=0.9,*/*;q=0.5"},
                                timeout=(5, 12), allow_redirects=False, stream=True)
        headers = {key.lower(): value for key, value in response.headers.items()}
        checks = {
            "strict_transport_security": bool(headers.get("strict-transport-security")),
            "content_security_policy": bool(headers.get("content-security-policy")),
            "x_content_type_options": headers.get("x-content-type-options", "").lower() == "nosniff",
            "frame_protection": bool(headers.get("frame-ancestors") or headers.get("x-frame-options")),
            "referrer_policy": bool(headers.get("referrer-policy")),
            "permissions_policy": bool(headers.get("permissions-policy")),
        }
        cookies = response.headers.get("set-cookie", "")
        cookie_flags = {
            "secure": "secure" in cookies.lower(),
            "httponly": "httponly" in cookies.lower(),
            "samesite": "samesite=" in cookies.lower(),
        }
        response.close()
        missing = [name for name, present in checks.items() if not present]
        return {"ok": True, "repository": "BitterSecurity/Decepticon", "mode": "owner-authorized passive defensive HTTP assessment",
                "target": data.target_url, "http_status": response.status_code, "security_headers": checks,
                "cookie_flags": cookie_flags, "missing_headers": missing,
                "limitations": ["No port scanning, exploitation, credential access, persistence or lateral movement was performed."]}
    except requests.RequestException as exc:
        raise HTTPException(502, "Defensive assessment request failed: " + str(exc)[:240])


@app.post("/security/blackbird/self-audit")
def blackbird_self_audit(data: BlackbirdSelfAuditRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not data.owner_authorized:
        raise HTTPException(403, "Explicit owner consent is required for a self-audit")
    username = data.username.strip().lstrip("@")
    if not re.fullmatch(r"[A-Za-z0-9_.-]{3,30}", username):
        raise HTTPException(400, "Invalid public username format")
    platforms = {
        "github": "https://github.com/" + username,
        "reddit": "https://www.reddit.com/user/" + username + "/",
        "x": "https://x.com/" + username,
        "instagram": "https://www.instagram.com/" + username + "/",
        "tiktok": "https://www.tiktok.com/@" + username,
    }
    results = []
    for platform, profile_url in platforms.items():
        try:
            response = requests.get(profile_url, headers={"User-Agent": "AICompany-ConsentSelfAudit/1.0", "Accept": "text/html"},
                                    timeout=(4, 8), allow_redirects=False, stream=True)
            status = response.status_code
            response.close()
            results.append({"platform": platform, "url": profile_url,
                            "http_status": status,
                            "signal": "candidate_profile_reachable" if status == 200 else "not_confirmed",
                            "confidence": "low",
                            "note": "HTTP status alone cannot prove account ownership or identity."})
        except requests.RequestException:
            results.append({"platform": platform, "url": profile_url, "http_status": None,
                            "signal": "not_checked", "confidence": "none"})
    return {"ok": True, "repository": "antoniaci/blackbird", "mode": "single-identifier consent-based public self-audit",
            "username": username, "results": results,
            "limitations": ["One identifier only; no bulk enumeration, scraping of private data or third-party profiling."]}


class BlackbirdSelfAuditRequest(OwnerRequest):
    username: str = Field(min_length=3, max_length=30, pattern=r"^[A-Za-z0-9_.-]+$")
    owner_authorized: bool = False

@app.post("/blackbird/self-audit")
def blackbird_upstream_self_audit(data: BlackbirdSelfAuditRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not BLACKBIRD_WORKER_URL or not BLACKBIRD_WORKER_TOKEN:
        raise HTTPException(503, "BLACKBIRD_WORKER_URL/TOKEN are not configured")
    if not data.owner_authorized:
        raise HTTPException(403, "Explicit owner consent is required")
    try:
        response = requests.post(BLACKBIRD_WORKER_URL + "/self-audit",
            headers={"Authorization": "Bearer " + BLACKBIRD_WORKER_TOKEN},
            json={"owner_id": data.owner_id, "username": data.username, "owner_authorized": True},
            timeout=(10, 260))
        result = response.json()
        if not response.ok:
            raise HTTPException(response.status_code, str(result.get("detail") or "Blackbird audit failed")[:400])
        return result
    except requests.RequestException as exc:
        raise HTTPException(502, "Blackbird worker request failed: " + str(exc)[:240])


class TorRotationRequest(BaseModel):
    owner_confirmed: bool = False

@app.post("/ip-rotation/rotate")
def request_tor_rotation(data: TorRotationRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    if not IP_ROTATION_WORKER_URL or not IP_ROTATION_TOKEN:
        raise HTTPException(503, "IP rotation worker is not configured")
    if not data.owner_confirmed:
        raise HTTPException(403, "Owner confirmation is required")
    try:
        response = requests.post(IP_ROTATION_WORKER_URL + "/rotate",
            headers={"Authorization": "Bearer " + IP_ROTATION_TOKEN},
            json={"owner_confirmed": True}, timeout=20)
        result = response.json()
        if not response.ok:
            raise HTTPException(response.status_code, result.get("detail") or "Tor rotation failed")
        return result
    except requests.RequestException as exc:
        raise HTTPException(502, "Tor rotation worker request failed: " + str(exc)[:240])


@app.get("/ip-rotation/public-ip")
def tor_public_ip(authorization: str | None = Header(default=None)):
    auth(authorization)
    if not IP_ROTATION_WORKER_URL or not IP_ROTATION_TOKEN:
        raise HTTPException(503, "IP rotation worker is not configured")
    try:
        response = requests.get(IP_ROTATION_WORKER_URL + "/public-ip",
            headers={"Authorization": "Bearer " + IP_ROTATION_TOKEN}, timeout=30)
        result = response.json()
        if not response.ok:
            raise HTTPException(response.status_code, result.get("detail") or "Tor egress check failed")
        return result
    except requests.RequestException as exc:
        raise HTTPException(502, "Tor egress worker request failed: " + str(exc)[:240])

@app.post("/security/catalog")
def security_catalog(data: SecurityCatalogRequest, authorization: str | None = Header(default=None)):
    auth(authorization)
    return get_security_catalog(data.repository, data.owner_authorized)
