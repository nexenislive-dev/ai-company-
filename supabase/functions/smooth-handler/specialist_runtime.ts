/**
 * Runtime capability resolver for specialist repositories.
 * This module reports only concrete execution paths that exist in this app.
 * A repository reference is never promoted to an executable integration merely
 * because it appears in the import manifest.
 */
export type RuntimeBinding = {
  repository: string;
  capability: string;
  action: string;
  worker: string;
  requiredSecrets: string[];
  readiness: "app_local" | "secret_gated" | "reference_only";
  limitation: string;
};

const BINDINGS: RuntimeBinding[] = [
  { repository: "blender/blender", capability: "3D scene generation and rendering", action: "blender.generate", worker: "GitHub Actions Blender render workflow", requiredSecrets: ["GITHUB_TOKEN"], readiness: "secret_gated", limitation: "Scene-plan renderer; not a full interactive Blender desktop." },
  { repository: "FFmpeg/FFmpeg", capability: "Media encoding and conversion", action: "media pipeline", worker: "LTX and Blender worker images", requiredSecrets: [], readiness: "app_local", limitation: "Only media operations explicitly implemented by those workers." },
  { repository: "microsoft/playwright", capability: "Public-page browser research", action: "tools.browser.start", worker: "browser-worker", requiredSecrets: ["GITHUB_TOKEN"], readiness: "secret_gated", limitation: "Passive public-page inspection; no account login, form submission or exploitation." },
  { repository: "expo/expo", capability: "Android app build", action: "deploy.github_eas", worker: "eas-build.yml and project-apk-build.yml", requiredSecrets: ["GITHUB_TOKEN", "EAS_TOKEN"], readiness: "secret_gated", limitation: "Cloud build requires configured GitHub/EAS credentials." },
  { repository: "vercel/next.js", capability: "Next.js website build", action: "website.build", worker: "project-web-build.yml", requiredSecrets: ["GITHUB_TOKEN"], readiness: "secret_gated", limitation: "Build artifact only; production hosting and custom domains are not connected." },
  { repository: "withastro/astro", capability: "Astro website build", action: "website.build", worker: "project-web-build.yml", requiredSecrets: ["GITHUB_TOKEN"], readiness: "secret_gated", limitation: "Build artifact only; production hosting and custom domains are not connected." },
  { repository: "tailwindlabs/tailwindcss", capability: "Tailwind CSS compilation in generated sites", action: "website.build", worker: "project-web-build.yml", requiredSecrets: ["GITHUB_TOKEN"], readiness: "secret_gated", limitation: "Only generated projects with a valid Tailwind configuration and dependencies." },
  { repository: "shadcn-ui/ui", capability: "shadcn-compatible generated React components", action: "website.build", worker: "project-web-build.yml", requiredSecrets: ["GITHUB_TOKEN"], readiness: "secret_gated", limitation: "Components must be included in generated project source; no hosted component service." },
  { repository: "magicuidesign/magicui", capability: "Magic UI components in generated websites", action: "website.build", worker: "project-web-build.yml", requiredSecrets: ["GITHUB_TOKEN"], readiness: "secret_gated", limitation: "Components and dependencies must be included in generated project source." },
  { repository: "greensock/GSAP", capability: "Interactive web motion graphics", action: "website.build", worker: "project-web-build.yml", requiredSecrets: ["GITHUB_TOKEN"], readiness: "secret_gated", limitation: "Interactive browser animations only; no MP4 renderer." },
  { repository: "mrdoob/three.js", capability: "Interactive browser 3D scenes", action: "website.build", worker: "project-web-build.yml", requiredSecrets: ["GITHUB_TOKEN"], readiness: "secret_gated", limitation: "WebGL browser scenes only; no standalone video render path." },
  { repository: "nativewind/nativewind", capability: "NativeWind styling in generated Expo apps", action: "mobile.build", worker: "project-apk-build.yml and eas-build.yml", requiredSecrets: ["GITHUB_TOKEN"], readiness: "secret_gated", limitation: "Generated project must include compatible NativeWind Babel and Tailwind configuration." },
  { repository: "callstack/react-native-paper", capability: "React Native Paper UI in generated Expo apps", action: "mobile.build", worker: "project-apk-build.yml and eas-build.yml", requiredSecrets: ["GITHUB_TOKEN"], readiness: "secret_gated", limitation: "Generated project must include compatible dependencies and Paper provider." },
  { repository: "supabase/supabase", capability: "Auth, database, realtime and private storage", action: "Supabase client and Edge Function", worker: "Supabase managed services", requiredSecrets: ["SUPABASE_URL", "SUPABASE_ANON_KEY"], readiness: "secret_gated", limitation: "Supabase is orchestration/storage, not a GPU inference host." },
  { repository: "rany2/edge-tts", capability: "Text-to-speech MP3 synthesis", action: "voice.synthesize", worker: "voice-worker Edge TTS service", requiredSecrets: ["VOICE_WORKER_URL", "VOICE_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Requires deployment of voice-worker; Edge TTS requires network access to its upstream service." },
  { repository: "openai/whisper", capability: "Speech transcription and language detection", action: "voice.transcribe", worker: "voice-worker faster-whisper CPU service", requiredSecrets: ["VOICE_WORKER_URL", "VOICE_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Requires deployment; first transcription downloads the selected Whisper model and CPU speed depends on host resources." },
  { repository: "semgrep/semgrep", capability: "Static application security testing (SAST)", action: "GitHub Actions security scan + specialist.call / semgrep.scan", worker: ".github/workflows/semgrep-scan.yml and coding-agent-worker", requiredSecrets: ["CODING_AGENT_WORKER_URL", "CODING_AGENT_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Read-only scans of exact owner-allowlisted GitHub repositories; does not scan arbitrary third-party targets or run exploits." },
  { repository: "jdepoix/youtube-transcript-api", capability: "YouTube transcript retrieval", action: "specialist.call / youtube.transcript", worker: "specialist-worker", requiredSecrets: ["SPECIALIST_WORKER_URL", "SPECIALIST_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Public captions only; transcript may be unavailable." },
  { repository: "yt-dlp/yt-dlp", capability: "YouTube public metadata lookup", action: "specialist.call / youtube.metadata", worker: "specialist-worker", requiredSecrets: ["SPECIALIST_WORKER_URL", "SPECIALIST_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Metadata only; does not download media." },
  { repository: "comfyanonymous/ComfyUI", capability: "ComfyUI workflow queue bridge", action: "media.generate / media.image.status + specialist.call / comfyui.queue, comfyui.status, comfyui.result", worker: "specialist-worker -> ComfyUI GPU server", requiredSecrets: ["SPECIALIST_WORKER_URL", "SPECIALIST_WORKER_TOKEN"], readiness: "secret_gated", limitation: "The optional gpu Compose profile starts the private ComfyUI backend; compatible model weights and any custom nodes referenced by a workflow must be installed in the persistent model volume." },
  { repository: "lllyasviel/ControlNet", capability: "Controlled image generation using pose, edge, depth or line-art conditioning", action: "media.generate / media.controlnet.generate / comfyui.queue, comfyui.status, comfyui.result", worker: "specialist-worker -> ComfyUI GPU server", requiredSecrets: ["SPECIALIST_WORKER_URL", "SPECIALIST_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Requires compatible ControlNet weights, preprocessors and a matching ComfyUI workflow installed in the GPU model volume; not a bundled model." },
  { repository: "lllyasviel/FramePack", capability: "Image-conditioned video generation", action: "media.framepack.generate / media.framepack.status", worker: "framepack-worker + official FramePack Gradio inference process", requiredSecrets: ["FRAMEPACK_WORKER_URL", "FRAMEPACK_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Implementation committed but not deployed or GPU-tested. Requires supported NVIDIA GPU, 30GB+ model download and private worker URL/token." },
  { repository: "mem0ai/mem0", capability: "Long-term vector memory add/search", action: "specialist.call / memory.add, memory.search", worker: "specialist-worker", requiredSecrets: ["SPECIALIST_WORKER_URL", "SPECIALIST_WORKER_TOKEN"], readiness: "secret_gated", limitation: "MEM0_API_KEY is required; Supabase memory remains available separately." },
  { repository: "praw-dev/praw", capability: "Reddit public search", action: "specialist.call / reddit.search", worker: "specialist-worker", requiredSecrets: ["SPECIALIST_WORKER_URL", "SPECIALIST_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Reddit OAuth client credentials required; read-only search." },
  { repository: "googlemaps/google-maps-services-python", capability: "Google Maps geocoding", action: "specialist.call / maps.geocode", worker: "specialist-worker", requiredSecrets: ["SPECIALIST_WORKER_URL", "SPECIALIST_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Google Maps API key required; geocoding only." },
  { repository: "googleapis/google-api-python-client", capability: "YouTube video upload through Data API", action: "specialist.call / youtube.upload", worker: "specialist-worker", requiredSecrets: ["SPECIALIST_WORKER_URL", "SPECIALIST_WORKER_TOKEN"], readiness: "secret_gated", limitation: "YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET and YOUTUBE_REFRESH_TOKEN required; uploads signed Supabase Storage MP4 files." },
  { repository: "python-telegram-bot/python-telegram-bot", capability: "Telegram bot message sending", action: "specialist.call / telegram.send", worker: "specialist-worker", requiredSecrets: ["SPECIALIST_WORKER_URL", "SPECIALIST_WORKER_TOKEN"], readiness: "secret_gated", limitation: "TELEGRAM_BOT_TOKEN required; send-only endpoint." },
  { repository: "remotion-dev/remotion", capability: "React-based MP4 video rendering", action: "task.run / project-web-build.yml", worker: "Isolated GitHub Actions project builder", requiredSecrets: ["GITHUB_TOKEN"], readiness: "secret_gated", limitation: "Generated project must include a Remotion composition and render:video script that outputs an MP4." },

  { repository: "heygen-com/hyperframes", capability: "HTML video and motion-design skill guidance", action: "task.run / specialist_skills.ts", worker: "Pinned upstream SKILL.md loader", requiredSecrets: [], readiness: "app_local", limitation: "Loads motion-design guidance only; actual MP4 rendering uses the Remotion build path." },
  { repository: "AgriciDaniel/claude-youtube", capability: "YouTube channel research workflow guidance", action: "task.run / specialist_skills.ts", worker: "Pinned upstream SKILL.md loader", requiredSecrets: [], readiness: "app_local", limitation: "Skill guidance only; transcript, metadata and publishing APIs are separate specialist worker operations." },
  { repository: "Anil-matcha/AI-Youtube-Shorts-Generator", capability: "YouTube Shorts scripting workflow guidance", action: "task.run / specialist_skills.ts", worker: "Pinned upstream SKILL.md loader", requiredSecrets: [], readiness: "app_local", limitation: "Loads workflow instructions only; it does not install or execute the upstream generator application." },
  { repository: "nextlevelbuilder/ui-ux-pro-max-skill", capability: "UI/UX design system and interface guidance", action: "task.run / specialist_skills.ts", worker: "Pinned upstream SKILL.md loader", requiredSecrets: [], readiness: "app_local", limitation: "Design guidance only; visual output still requires generated project code and build verification." },
  { repository: "anthropics/skills", capability: "Frontend design skill guidance", action: "task.run / specialist_skills.ts", worker: "Pinned upstream SKILL.md loader", requiredSecrets: [], readiness: "app_local", limitation: "Loads the pinned frontend-design skill only; no Claude Code CLI is installed." },
  { repository: "obra/superpowers", capability: "Systematic debugging skill guidance", action: "task.run / specialist_skills.ts", worker: "Pinned upstream SKILL.md loader", requiredSecrets: [], readiness: "app_local", limitation: "Loads debugging guidance only; tests and patches still require separate execution." },
  { repository: "Panniantong/Agent-Reach", capability: "Agent research workflow guidance", action: "task.run / specialist_skills.ts", worker: "Pinned upstream SKILL.md loader", requiredSecrets: [], readiness: "app_local", limitation: "Loads skill instructions only; does not install its CLI or third-party account connectors." },
  { repository: "affaan-m/ECC", capability: "Engineering coding standards guidance", action: "task.run / specialist_skills.ts", worker: "Pinned upstream SKILL.md loader", requiredSecrets: [], readiness: "app_local", limitation: "Loads one pinned coding-standards skill; the complete ECC plugin suite is not installed." },

  { repository: "anthropics/claude-code", capability: "Autonomous repository coding via Claude Code CLI", action: "specialist.call / agent.run", worker: "coding-agent-worker", requiredSecrets: ["CODING_AGENT_WORKER_URL", "CODING_AGENT_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Requires Anthropic key, fine-grained GITHUB_TOKEN, and exact AI_AGENT_ALLOWED_REPOS allowlist." },
  { repository: "openai/codex", capability: "Autonomous repository coding via Codex CLI", action: "specialist.call / agent.run", worker: "coding-agent-worker", requiredSecrets: ["CODING_AGENT_WORKER_URL", "CODING_AGENT_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Uses OpenRouter custom provider because no OpenAI key is configured; worker pushes only an isolated branch." },
  { repository: "All-Hands-AI/OpenHands", capability: "Headless coding agent via OpenHands CLI", action: "specialist.call / agent.run", worker: "coding-agent-worker", requiredSecrets: ["CODING_AGENT_WORKER_URL", "CODING_AGENT_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Uses the OpenHands headless CLI inside the worker container, not the full OpenHands Docker runtime." },
  { repository: "Aider-AI/aider", capability: "Repository-aware AI code editing via Aider CLI", action: "specialist.call / agent.run", worker: "coding-agent-worker", requiredSecrets: ["CODING_AGENT_WORKER_URL", "CODING_AGENT_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Requires OpenRouter model, fine-grained GitHub token, and repository allowlist." },
  { repository: "context-dot-dev/blood-browser", capability: "Lightweight rendered-page browser and HTML extraction", action: "specialist.call / blood-browser.html", worker: "specialist-worker + Blood Browser service", requiredSecrets: ["SPECIALIST_WORKER_URL", "SPECIALIST_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Requires BLOOD_BROWSER_URL/TOKEN and a separately deployed Blood Browser service; public HTTPS URLs only." },
  { repository: "hexgrad/kokoro", capability: "Kokoro speech synthesis engine routing", action: "voice.synthesize", worker: "voice-worker engine router", requiredSecrets: ["VOICE_WORKER_URL", "VOICE_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Uses the Kokoro-82M inference container in deploy/specialists/compose.yaml; model weights download on first use and CPU/GPU capacity depends on the host." },
  { repository: "SWivid/F5-TTS", capability: "F5-TTS reference-audio synthesis routing", action: "voice.synthesize", worker: "voice-worker engine router", requiredSecrets: ["VOICE_WORKER_URL", "VOICE_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Uses the F5-TTS CUDA container in the optional gpu Compose profile; reference audio must be user-owned or explicitly authorized and common pretrained weights are CC-BY-NC." },
  { repository: "coqui-ai/TTS", capability: "Coqui multilingual TTS routing", action: "voice.synthesize", worker: "voice-worker engine router", requiredSecrets: ["VOICE_WORKER_URL", "VOICE_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Uses the Coqui XTTS container in the optional GPU profile; reference audio is required and XTTS model weights have separate Coqui Public Model License terms." },
  { repository: "myshell-ai/OpenVoice", capability: "OpenVoice authorized voice-style conversion routing", action: "voice.synthesize", worker: "voice-worker engine router", requiredSecrets: ["VOICE_WORKER_URL", "VOICE_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Uses the OpenVoice V2 GPU container in the optional gpu Compose profile; user-authorized reference audio is required and the first use downloads official checkpoints." },
  { repository: "resemble-ai/chatterbox", capability: "Chatterbox experimental speech synthesis routing", action: "voice.synthesize", worker: "voice-worker engine router", requiredSecrets: ["VOICE_WORKER_URL", "VOICE_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Uses the Chatterbox multilingual inference container in the optional GPU profile; first use downloads model files and upstream maintenance status is limited." },
  { repository: "pipecat-ai/pipecat", capability: "Realtime voice session orchestration", action: "voice.session", worker: "Pipecat session service", requiredSecrets: ["PIPECAT_SESSION_URL", "PIPECAT_SESSION_TOKEN"], readiness: "secret_gated", limitation: "Requires the Pipecat worker plus a public HTTPS reverse proxy and TURN ICE configuration for restrictive NATs; not a one-shot HTTP TTS call." },
  { repository: "BitterSecurity/Decepticon", capability: "Defensive Active Directory risk catalog", action: "security.catalog", worker: "specialist-worker guarded policy adapter", requiredSecrets: ["SPECIALIST_WORKER_URL", "SPECIALIST_WORKER_TOKEN"], readiness: "secret_gated", limitation: "Offensive execution is intentionally disabled; catalog and defensive review only." },
  { repository: "vxcontrol/pentagi", capability: "PentAGI isolated standalone deployment", action: "deploy/pentagi/install.sh", worker: "Official upstream Docker Compose stack on a separate Linux host", requiredSecrets: ["PENTAGI_LLM_API_KEY"], readiness: "secret_gated", limitation: "Installer deploys upstream source separately; it is not a general chat execution tool and requires 2+ vCPU, 4+ GB RAM and 20+ GB disk." },
  { repository: "gr33n37/gr33n37-ip-changer", capability: "Owner-triggered Tor privacy egress rotation and live public-IP verification", action: "specialist.call / ip.rotation.public_ip, ip.rotation.rotate", worker: "ip-rotation-worker via specialist-worker proxy", requiredSecrets: ["SPECIALIST_WORKER_URL", "SPECIALIST_WORKER_TOKEN", "IP_ROTATION_TOKEN", "TOR_CONTROL_PASSWORD"], readiness: "secret_gated", limitation: "Manual owner-triggered Tor circuit request; verify actual exit IP after rotation. Not for ban or access-control evasion." },
  { repository: "antoniaci/blackbird", capability: "Real upstream public username exposure search", action: "specialist.call / blackbird.self_audit", worker: "pinned upstream Blackbird CLI via blackbird-worker and specialist-worker proxy", requiredSecrets: ["SPECIALIST_WORKER_URL", "SPECIALIST_WORKER_TOKEN", "BLACKBIRD_WORKER_TOKEN"], readiness: "secret_gated", limitation: "One owner-authorized username per run; no bulk email harvesting, third-party profiling/tracking or AI profiling." },
  
];

export function runtimeBindingsForTask(task: string): RuntimeBinding[] {
  const value = task.toLowerCase();
  const terms: Record<string, string[]> = {
    "heygen-com/hyperframes": ["hyperframes", "html video", "motion design", "motion graphics", "animated text"],
    "AgriciDaniel/claude-youtube": ["claude-youtube", "youtube automation", "youtube channel research", "youtube seo"],
    "Anil-matcha/AI-Youtube-Shorts-Generator": ["youtube shorts generator", "shorts generator", "short video script"],
    "nextlevelbuilder/ui-ux-pro-max-skill": ["ui ux pro max", "design system", "interface design", "website design"],
    "anthropics/skills": ["frontend design", "responsive frontend", "frontend skill"],
    "obra/superpowers": ["superpowers", "systematic debugging", "test driven development", "tdd"],
    "Panniantong/Agent-Reach": ["agent reach", "public web research", "research sources"],
    "affaan-m/ECC": ["ecc", "engineering coding standards", "code quality"],
    "BitterSecurity/Decepticon": ["decepticon", "autonomous red team agent", "red team agent"],\n    "gr33n37/gr33n37-ip-changer": ["tor ip rotation", "tor privacy circuit", "rotate tor circuit", "privacy egress"],
    "antoniaci/blackbird": ["blackbird self audit", "my username exposure", "my public profile exposure"],
    "blender/blender": ["blender", "3d scene", "3d render"],
    "remotion-dev/remotion": ["remotion", "react video", "video render project", "render mp4", "motion graphics video"],
    "anthropics/claude-code": ["claude code", "claude-code"],
    "openai/codex": ["codex cli", "openai codex"],
    "All-Hands-AI/OpenHands": ["openhands"],
    "Aider-AI/aider": ["aider", "aider coding agent"],
    "context-dot-dev/blood-browser": ["blood browser", "blood-browser"],
    "FFmpeg/FFmpeg": ["ffmpeg", "encode", "convert video", "mp4"],
    "microsoft/playwright": ["browser", "playwright", "scrape", "website research"],
    "expo/expo": ["apk", "android app", "expo", "react native"],
    "vercel/next.js": ["next.js", "nextjs", "website", "web app", "landing page"],
    "withastro/astro": ["astro", "astro website", "website", "landing page"],
    "tailwindlabs/tailwindcss": ["tailwind", "tailwind css"],
    "shadcn-ui/ui": ["shadcn", "shadcn ui"],
    "magicuidesign/magicui": ["magic ui", "magicui"],
    "greensock/GSAP": ["gsap", "motion graphics"],
    "mrdoob/three.js": ["three.js", "three js", "3d web scene"],
    "nativewind/nativewind": ["nativewind"],
    "callstack/react-native-paper": ["react native paper", "paper ui"],
    "supabase/supabase": ["supabase", "database", "auth", "storage", "realtime"],
    "rany2/edge-tts": ["edge tts", "text to speech", "tts", "synthesize voice"],
    "openai/whisper": ["whisper", "transcribe", "transcription", "speech to text", "subtitles"],
    "jdepoix/youtube-transcript-api": ["youtube transcript", "video transcript", "transcript"],
    "yt-dlp/yt-dlp": ["yt-dlp", "youtube metadata", "youtube video info"],
    "googleapis/google-api-python-client": ["youtube upload", "youtube publish", "youtube data api"],
    "comfyanonymous/ComfyUI": ["comfyui", "diffusion workflow", "image generation"],
    "mem0ai/mem0": ["mem0", "vector memory", "long term memory"],
    "praw-dev/praw": ["reddit", "praw", "reddit research"],
    "googlemaps/google-maps-services-python": ["google maps", "maps api", "geocode"],
    "python-telegram-bot/python-telegram-bot": ["telegram", "telegram bot", "telegram message"],
    "semgrep/semgrep": ["semgrep", "sast", "static analysis", "security scan"],
    "hexgrad/kokoro": ["kokoro", "kokoro tts"],
    "SWivid/F5-TTS": ["f5-tts", "f5 tts"],
    "coqui-ai/TTS": ["coqui tts", "xtts"],
    "myshell-ai/OpenVoice": ["openvoice", "voice style conversion"],
    "resemble-ai/chatterbox": ["chatterbox tts"],
    "pipecat-ai/pipecat": ["pipecat", "realtime voice session"],
    "BitterSecurity/Decepticon": ["decepticon", "active directory defensive review"],
    "vxcontrol/pentagi": ["pentagi", "penetration testing agent", "authorized security assessment"],
    "gr33n37/gr33n37-ip-changer": ["ip changer defensive review"],
    "antoniaci/blackbird": ["blackbird", "blackbird self audit", "my username exposure", "my public profile exposure"],
  };
  return BINDINGS.filter((binding) =>
    (terms[binding.repository] ?? []).some((term) => value.includes(term))
  );
}

export function runtimeReadiness(binding: RuntimeBinding): { ready: boolean; missing: string[] } {
  const missing = binding.requiredSecrets.filter((key) => !Deno.env.get(key));
  return { ready: binding.readiness === "app_local" || (binding.readiness === "secret_gated" && missing.length === 0), missing };
}

export function describeRuntimePlan(task: string) {
  return runtimeBindingsForTask(task).map((binding) => ({
    ...binding,
    ...runtimeReadiness(binding),
  }));
}
