import asyncio
import hmac
import json
import os
import re
import secrets
import time
import uuid
from dataclasses import dataclass, field
from typing import Any

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from pipecat.frames.frames import LLMRunFrame
from pipecat.pipeline.pipeline import Pipeline
from pipecat.pipeline.worker import PipelineWorker, ProcessorUnusablePolicy
from pipecat.workers.runner import WorkerRunner
from pipecat.processors.aggregators.llm_context import LLMContext
from pipecat.processors.aggregators.llm_response_universal import LLMContextAggregatorPair
from pipecat.services.kokoro.tts import KokoroTTSService
from pipecat.services.openai.llm import OpenAILLMService
from pipecat.services.whisper.stt import WhisperSTTService
from pipecat.transports.base_transport import TransportParams
from pipecat.transports.smallwebrtc.connection import IceServer
from pipecat.transports.smallwebrtc.request_handler import (
    IceCandidate,
    SmallWebRTCPatchRequest,
    SmallWebRTCRequest,
    SmallWebRTCRequestHandler,
)
from pipecat.transports.smallwebrtc.transport import SmallWebRTCTransport
from pipecat.transcriptions.language import Language

SERVICE_TOKEN = os.getenv("PIPECAT_SESSION_TOKEN", "")
PUBLIC_URL = os.getenv("PIPECAT_PUBLIC_URL", "").rstrip("/")
OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"
DEFAULT_MODEL = os.getenv("PIPECAT_MODEL", "openai/gpt-4o-mini")
DEFAULT_VOICE = os.getenv("PIPECAT_VOICE", "af_heart")
MAX_SESSIONS = int(os.getenv("PIPECAT_MAX_SESSIONS", "50"))
SESSION_TTL = int(os.getenv("PIPECAT_SESSION_TTL_SECONDS", "1200"))
app = FastAPI(title="AI Company Pipecat Voice Session Service", version="1.0.0")

def create_webrtc_handler():
    raw = os.getenv("PIPECAT_ICE_SERVERS_JSON", "").strip()
    if not raw:
        return SmallWebRTCRequestHandler()
    try:
        values = json.loads(raw)
        if not isinstance(values, list) or len(values) > 8:
            raise ValueError("ICE server list must contain at most 8 entries")
        servers = [IceServer(**item) for item in values]
        return SmallWebRTCRequestHandler(ice_servers=servers)
    except Exception as exc:
        raise RuntimeError("PIPECAT_ICE_SERVERS_JSON is invalid: " + str(exc)[:200])

@dataclass
class Session:
    owner_id: str
    token: str
    api_key: str
    model: str
    voice: str
    language: str
    created_at: float = field(default_factory=time.time)
    handler: SmallWebRTCRequestHandler = field(default_factory=create_webrtc_handler)
    runners: set[asyncio.Task] = field(default_factory=set)

class CreateSessionRequest(BaseModel):
    owner_id: str = Field(min_length=3, max_length=128)
    provider_api_key: str = Field(min_length=8, max_length=512)
    model: str = Field(default=DEFAULT_MODEL, min_length=2, max_length=160)
    metadata: dict[str, Any] = Field(default_factory=dict)

class OfferRequest(BaseModel):
    sdp: str = Field(min_length=20, max_length=200000)
    type: str = Field(pattern="^(offer|answer)$")
    pc_id: str | None = None
    restart_pc: bool = False

class IceRequest(BaseModel):
    pc_id: str = Field(min_length=4, max_length=128)
    candidates: list[dict[str, Any]] = Field(default_factory=list, max_length=100)

sessions: dict[str, Session] = {}
lock = asyncio.Lock()

def service_auth(value: str | None):
    if not SERVICE_TOKEN or value != "Bearer " + SERVICE_TOKEN:
        raise HTTPException(401, "Unauthorized service request")

def session_for(session_id: str, token: str | None) -> Session:
    session = sessions.get(session_id)
    if not session or not token or not hmac.compare_digest(session.token, token):
        raise HTTPException(401, "Invalid or expired voice session")
    if time.time() - session.created_at > SESSION_TTL:
        sessions.pop(session_id, None)
        raise HTTPException(410, "Voice session expired")
    return session

async def start_pipeline(connection, session: Session):
    transport = SmallWebRTCTransport(
        webrtc_connection=connection,
        params=TransportParams(audio_in_enabled=True, audio_out_enabled=True),
    )
    language = Language.HI if session.language.lower().startswith("hi") else Language.EN
    stt = WhisperSTTService(
        model=os.getenv("PIPECAT_WHISPER_MODEL", "base"),
        device=os.getenv("PIPECAT_WHISPER_DEVICE", "cpu"),
        compute_type=os.getenv("PIPECAT_WHISPER_COMPUTE_TYPE", "int8"),
    )
    tts = KokoroTTSService(
        settings=KokoroTTSService.Settings(voice=session.voice, language=language, speed=1.0),
    )
    llm = OpenAILLMService(
        api_key=session.api_key,
        base_url=OPENROUTER_BASE_URL,
        settings=OpenAILLMService.Settings(
            model=session.model,
            temperature=0.3,
            max_tokens=600,
            system_instruction="You are AI Company Ultimate speaking in a live voice conversation. Reply naturally and concisely in the user's language. Do not use markdown, lists, emojis, or visual formatting. Never claim to have performed an action unless a tool actually confirms it.",
        ),
    )
    context = LLMContext()
    user_aggregator, assistant_aggregator = LLMContextAggregatorPair(context)
    pipeline = Pipeline([
        transport.input(),
        stt,
        user_aggregator,
        llm,
        tts,
        transport.output(),
        assistant_aggregator,
    ])
    worker = PipelineWorker(pipeline, idle_timeout_secs=300, processor_unusable_policy=ProcessorUnusablePolicy.END)
    runner = WorkerRunner()
    await runner.add_workers(worker)
    runner_task = asyncio.create_task(runner.run())
    session.runners.add(runner_task)
    runner_task.add_done_callback(session.runners.discard)

    @transport.event_handler("on_client_connected")
    async def on_client_connected(transport, client):
        context.add_message({"role": "developer", "content": "Greet the user briefly in their selected language."})
        await worker.queue_frames([LLMRunFrame()])

    @transport.event_handler("on_client_disconnected")
    async def on_client_disconnected(transport, client):
        await runner.cancel()

@app.get("/health")
def health(authorization: str | None = Header(default=None)):
    service_auth(authorization)
    return {"ok": True, "service": "pipecat-session-worker", "transport": "small-webrtc", "active_sessions": len(sessions)}

@app.post("/sessions")
async def create_session(body: CreateSessionRequest, authorization: str | None = Header(default=None)):
    service_auth(authorization)
    if not SERVICE_TOKEN:
        raise HTTPException(503, "PIPECAT_SESSION_TOKEN is not configured")
    if not PUBLIC_URL.startswith("https://"):
        raise HTTPException(503, "PIPECAT_PUBLIC_URL must be a public HTTPS base URL")
    async with lock:
        now = time.time()
        for key in [key for key, value in sessions.items() if now - value.created_at > SESSION_TTL]:
            stale = sessions.pop(key)
            await stale.handler.close()
            for runner in list(stale.runners):
                runner.cancel()
        if len(sessions) >= MAX_SESSIONS:
            raise HTTPException(429, "Voice session capacity reached")
        voice = str(body.metadata.get("voice") or DEFAULT_VOICE)[:80]
        if not re.fullmatch(r"[a-z]{2}_[a-z0-9_]+", voice):
            voice = DEFAULT_VOICE
        language = str(body.metadata.get("language") or "en")[:12]
        session_id = str(uuid.uuid4())
        token = secrets.token_urlsafe(32)
        sessions[session_id] = Session(body.owner_id, token, body.provider_api_key, body.model, voice, language)
    return {
        "ok": True,
        "session_id": session_id,
        "session_token": token,
        "transport": "small-webrtc",
        "signaling_url": PUBLIC_URL + "/sessions/" + session_id + "/offer",
        "ice_url": PUBLIC_URL + "/sessions/" + session_id + "/ice",
        "expires_in": SESSION_TTL,
        "model": body.model,
        "voice": voice,
    }

@app.post("/sessions/{session_id}/offer")
async def offer(session_id: str, body: OfferRequest, authorization: str | None = Header(default=None)):
    session = session_for(session_id, authorization.removeprefix("Bearer ") if authorization else None)
    request = SmallWebRTCRequest(sdp=body.sdp, type=body.type, pc_id=body.pc_id, restart_pc=body.restart_pc)
    try:
        answer = await session.handler.handle_web_request(request, lambda connection: start_pipeline(connection, session))
        return {"ok": True, **(answer or {})}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(502, "Pipecat WebRTC negotiation failed: " + str(exc)[:300])

@app.post("/sessions/{session_id}/ice")
async def ice(session_id: str, body: IceRequest, authorization: str | None = Header(default=None)):
    session = session_for(session_id, authorization.removeprefix("Bearer ") if authorization else None)
    try:
        candidates = [IceCandidate(candidate=str(x.get("candidate") or ""), sdp_mid=str(x.get("sdp_mid", x.get("sdpMid")) or ""), sdp_mline_index=int(x.get("sdp_mline_index", x.get("sdpMLineIndex")) or 0)) for x in body.candidates]
        await session.handler.handle_patch_request(SmallWebRTCPatchRequest(pc_id=body.pc_id, candidates=candidates))
        return {"ok": True}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(502, "ICE candidate update failed: " + str(exc)[:300])

@app.delete("/sessions/{session_id}")
async def close_session(session_id: str, authorization: str | None = Header(default=None)):
    session = session_for(session_id, authorization.removeprefix("Bearer ") if authorization else None)
    sessions.pop(session_id, None)
    await session.handler.close()
    for runner in list(session.runners):
        runner.cancel()
    return {"ok": True, "closed": True}
