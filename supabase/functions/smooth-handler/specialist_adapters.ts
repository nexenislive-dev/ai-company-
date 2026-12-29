/**
 * Runtime adapter registry for curated upstream repositories.
 * "integrated" means this repository contains a concrete adapter/workflow path;
 * it does not mean upstream source was copied into this project.
 */
export type AdapterStatus = "integrated" | "reference_only";
export type SpecialistAdapter = {
  repository: string;
  area: string;
  keywords: string[];
  status: AdapterStatus;
  runtime: string;
  invocation: string;
  limits: string;
};

export const SPECIALIST_ADAPTERS: SpecialistAdapter[] = [
  { repository:"blender/blender", area:"video-3d", keywords:["blender","3d scene","3d animation","3d render"], status:"integrated", runtime:"blender-worker/scene_from_plan.py + blender-cloud-render.yml", invocation:"smooth-handler action blender.generate; poll blender.status", limits:"Ephemeral GitHub runner; validated JSON scene plan; render test only proves a short MP4 path." },
  { repository:"FFmpeg/FFmpeg", area:"video", keywords:["ffmpeg","video encode","mp4","video render","video conversion"], status:"integrated", runtime:"Blender render worker and LTX worker compression", invocation:"Used by Blender MP4 rendering and ltx-worker/app.py post-render compression", limits:"Codec availability depends on runner image; no arbitrary shell commands from user input." },
  { repository:"microsoft/playwright", area:"browser-research", keywords:["browser","playwright","scrape","web research","website audit","browser test"], status:"integrated", runtime:"browser-worker/scrape.mjs + browser-research.yml", invocation:"smooth-handler actions tools.browser.start and tools.browser.status", limits:"Unauthenticated passive public-page review; SSRF checks; no form submission or exploitation." },
  { repository:"expo/expo", area:"mobile-app", keywords:["expo","android apk","mobile app","react native app","apk build"], status:"integrated", runtime:"project-apk-build.yml + Expo SDK 54 app", invocation:"Generated project branch -> GitHub Actions APK build -> artifact/emulator verification", limits:"APK build must pass compile, bundle, checksum and emulator checks; no claim of success before workflow completes." },
  { repository:"supabase/supabase", area:"memory-backend", keywords:["supabase","database","storage","authentication","realtime","backend"], status:"integrated", runtime:"Supabase Edge Function, Postgres migrations, Storage and RLS", invocation:"smooth-handler owner-scoped actions and Supabase client", limits:"Owner-scoped RLS and private Storage paths; Supabase is not a GPU inference host." },

  { repository:"remotion-dev/remotion", area:"video", keywords:["remotion","react video"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"Review its separate licensing model and eligibility before production use." },
  { repository:"heygen-com/hyperframes", area:"video", keywords:["hyperframes","html video"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"Requires separate renderer integration and FFmpeg packaging." },
  { repository:"greensock/GSAP", area:"video", keywords:["gsap","motion graphics"], status:"integrated", runtime:"Generated Next.js/Astro projects + project-web-build.yml", invocation:"Task agent adds GSAP timelines to requested interactive web motion graphics and isolated web worker compiles them", limits:"Interactive web animation only; no standalone MP4 renderer." },
  { repository:"mrdoob/three.js", area:"video-3d", keywords:["three.js","webgl scene"], status:"integrated", runtime:"Generated Next.js/Astro projects + project-web-build.yml", invocation:"Task agent adds Three.js scenes for interactive 3D web experiences and isolated web worker compiles them", limits:"Interactive browser 3D only; no standalone MP4 render path." },
  { repository:"comfyanonymous/ComfyUI", area:"video-3d", keywords:["comfyui","image workflow","diffusion workflow"], status:"reference_only", runtime:"No ComfyUI endpoint configured", invocation:"No runtime adapter yet", limits:"Requires an authorized model server and workflow API." },
  { repository:"rany2/edge-tts", area:"voice-subtitles", keywords:["edge tts","text to speech","tts"], status:"integrated", runtime:"voice-worker/app.py + voice-worker/Dockerfile", invocation:"smooth-handler action voice.synthesize; stores MP3 in private company-files storage", limits:"Requires deployment of voice-worker and VOICE_WORKER_URL/TOKEN; Edge TTS requires network access." },
  { repository:"openai/whisper", area:"voice-subtitles", keywords:["whisper","transcription","speech to text","subtitles"], status:"integrated", runtime:"voice-worker/app.py + faster-whisper CPU runtime", invocation:"smooth-handler action voice.transcribe; returns transcript and detected language", limits:"Requires deployment of voice-worker; model download and CPU speed depend on host resources." },
  { repository:"hexgrad/kokoro", area:"voice-tts", keywords:["kokoro","natural voice","fast tts"], status:"reference_only", runtime:"Imported upstream source; no production adapter yet", invocation:"Candidate TTS engine for voice synthesis selection", limits:"Language/voice coverage and Hindi quality must be benchmarked on the target runtime." },
  { repository:"SWivid/F5-TTS", area:"voice-tts", keywords:["f5-tts","voice cloning","reference voice"], status:"reference_only", runtime:"Imported upstream source; no production adapter yet", invocation:"Candidate reference-audio-conditioned TTS engine", limits:"Requires compatible Python/PyTorch runtime and model weights; benchmark latency and Hindi quality." },
  { repository:"coqui-ai/TTS", area:"voice-tts", keywords:["coqui tts","xtts","multilingual tts"], status:"reference_only", runtime:"Imported upstream source; no production adapter yet", invocation:"Candidate multilingual TTS engine", limits:"Check each model's license separately; upstream project maintenance and runtime compatibility need review." },
  { repository:"myshell-ai/OpenVoice", area:"voice-tts", keywords:["openvoice","voice cloning","voice style"], status:"reference_only", runtime:"Imported upstream source; no production adapter yet", invocation:"Candidate voice-style conversion/cloning engine", limits:"Voice cloning only with the user's own or explicitly authorized reference audio." },
  { repository:"resemble-ai/chatterbox", area:"voice-tts", keywords:["chatterbox","expressive speech","hindi tts"], status:"reference_only", runtime:"Imported upstream source; archived research code", invocation:"Experimental TTS candidate; Hindi model pack available", limits:"Upstream announced retirement in August 2026; no upstream maintenance/support, so not production default." },
  { repository:"pipecat-ai/pipecat", area:"voice-agent", keywords:["voice conversation","voice agent","realtime voice"], status:"reference_only", runtime:"Imported upstream source; no conversational voice session wired yet", invocation:"Candidate real-time voice orchestration between microphone, STT, AI provider and TTS", limits:"Requires a deployed low-latency session service and audio transport; current Edge Function request/response is not a live voice call." },
  { repository:"AgriciDaniel/claude-youtube", area:"youtube", keywords:["youtube automation","youtube research"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"No authenticated publishing adapter." },
  { repository:"Anil-matcha/AI-Youtube-Shorts-Generator", area:"youtube", keywords:["youtube shorts generator"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"No source integration or end-to-end channel test." },
  { repository:"jdepoix/youtube-transcript-api", area:"youtube", keywords:["youtube transcript","video transcript"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"No transcript adapter or dependency." },
  { repository:"yt-dlp/yt-dlp", area:"youtube", keywords:["yt-dlp","download video"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"Must restrict downloads to content the owner is authorized to access." },
  { repository:"googleapis/google-api-python-client", area:"youtube", keywords:["youtube data api","youtube publish"], status:"reference_only", runtime:"No Python API client installed", invocation:"No runtime adapter yet", limits:"OAuth token and channel permission flow not wired into this worker." },
  { repository:"vercel/next.js", area:"website", keywords:["next.js","nextjs website"], status:"integrated", runtime:"project-web-build.yml + generated-projects task branch", invocation:"task.run dispatches isolated Next.js build and uploads a verified build artifact", limits:"Build artifact only; production hosting, custom domains and deployment are not yet connected." },
  { repository:"withastro/astro", area:"website", keywords:["astro website"], status:"integrated", runtime:"project-web-build.yml + generated-projects task branch", invocation:"task.run dispatches isolated Astro build and uploads a verified build artifact", limits:"Build artifact only; production hosting, custom domains and deployment are not yet connected." },
  { repository:"tailwindlabs/tailwindcss", area:"website", keywords:["tailwind css","tailwind"], status:"integrated", runtime:"Generated Next.js/Astro projects + project-web-build.yml", invocation:"Task agent generates Tailwind config and the isolated web worker compiles it", limits:"Only generated projects that include valid Tailwind dependencies/configuration; no root-app dependency." },
  { repository:"shadcn-ui/ui", area:"website", keywords:["shadcn","shadcn ui"], status:"integrated", runtime:"Generated Next.js projects + project-web-build.yml", invocation:"Task agent generates shadcn-compatible components and web worker compiles the project", limits:"Components must be generated/copied into the project; no shadcn hosted runtime." },
  { repository:"magicuidesign/magicui", area:"website", keywords:["magic ui"], status:"integrated", runtime:"Generated Next.js projects + project-web-build.yml", invocation:"Task agent adds requested Magic UI components/dependencies and web worker builds them", limits:"Only components/dependencies included in the generated project; no hosted service." },
  { repository:"nativewind/nativewind", area:"mobile-app", keywords:["nativewind"], status:"integrated", runtime:"Generated Expo projects + project-apk-build.yml / eas-build.yml", invocation:"Task agent generates NativeWind dependencies and Babel/Tailwind config; Android build worker compiles project", limits:"Only when generated project includes compatible NativeWind configuration and dependencies." },
  { repository:"callstack/react-native-paper", area:"mobile-app", keywords:["react native paper","paper ui"], status:"integrated", runtime:"Generated Expo projects + project-apk-build.yml / eas-build.yml", invocation:"Task agent generates Paper dependencies/provider and Android build worker compiles project", limits:"Only when generated project includes required compatible peer dependencies and provider." },
  { repository:"nextlevelbuilder/ui-ux-pro-max-skill", area:"design", keywords:["ui ux pro max","design skill"], status:"reference_only", runtime:"Reference only", invocation:"No runtime adapter yet", limits:"Skill content is not installed or executed." },
  { repository:"anthropics/skills", area:"design", keywords:["anthropic skills","agent skill"], status:"reference_only", runtime:"Reference only", invocation:"No runtime adapter yet", limits:"No skill loader integration." },
  { repository:"anthropics/claude-code", area:"coding-agents", keywords:["claude code"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"No CLI runtime; Anthropic API provider is separate from Claude Code." },
  { repository:"openai/codex", area:"coding-agents", keywords:["openai codex"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"No Codex CLI sandbox integration." },
  { repository:"All-Hands-AI/OpenHands", area:"coding-agents", keywords:["openhands"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"No isolated coding-agent runtime." },
  { repository:"Aider-AI/aider", area:"coding-agents", keywords:["aider"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"No repository editing runtime." },
  { repository:"obra/superpowers", area:"coding-agents", keywords:["superpowers"], status:"reference_only", runtime:"Reference only", invocation:"No skill loader integration", limits:"No skill pack installation." },
  { repository:"Panniantong/Agent-Reach", area:"coding-agents", keywords:["agent reach"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"No connector or browser bridge." },
  { repository:"googlemaps/google-maps-services-python", area:"business-social", keywords:["google maps","maps api"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"No Maps API key/configuration flow." },
  { repository:"praw-dev/praw", area:"business-social", keywords:["reddit","praw"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"No Reddit OAuth integration." },
  { repository:"python-telegram-bot/python-telegram-bot", area:"business-social", keywords:["telegram bot","telegram"], status:"reference_only", runtime:"Not installed in worker", invocation:"No runtime adapter yet", limits:"No Telegram bot token or deployment adapter." },
  { repository:"context-dot-dev/blood-browser", area:"browser-research", keywords:["blood browser"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"Existing Playwright worker is independent; this repo is not integrated." },
  { repository:"mem0ai/mem0", area:"memory-backend", keywords:["mem0","vector memory"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"Current memory uses Supabase tables; no Mem0 vector service." },
  { repository:"semgrep/semgrep", area:"security-defensive", keywords:["semgrep","static analysis","sast","security scan","code vulnerability scan"], status:"integrated", runtime:".github/workflows/semgrep-scan.yml", invocation:"Push/PR/manual workflow runs Semgrep auto rules against first-party source and uploads a JSON report", limits:"CI source scan only; generated customer projects and arbitrary live targets are not scanned unless explicitly checked out into this repository. ERROR-severity findings fail the workflow." },
  { repository:"BitterSecurity/Decepticon", area:"security-defensive", keywords:["decepticon"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"No execution adapter; require separate defensive review." },
  { repository:"vxc0ntrol/pentagi", area:"security-defensive", keywords:["pentagi"], status:"reference_only", runtime:"Unavailable upstream: GitHub repository API returned 404; excluded from submodule checkout manifest", invocation:"No runtime adapter; no source checkout", limits:"Cannot integrate or execute until the upstream repository is publicly accessible or owner provides authorized access." },
  { repository:"gr33n37/gr33n37-ip-changer", area:"security-defensive", keywords:["ip changer"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"No runtime adapter; network identity modification is not enabled." },
  { repository:"antoniaci/blackbird", area:"security-defensive", keywords:["blackbird"], status:"reference_only", runtime:"Not installed", invocation:"No runtime adapter yet", limits:"No authorized target-scoped adapter." },
  { repository:"affaan-m/ECC", area:"agent-skills", keywords:["ecc skills"], status:"reference_only", runtime:"Reference only", invocation:"No skill loader integration", limits:"No skill pack installation." }
];

export function specialistAdaptersForTask(task: string): SpecialistAdapter[] {
  const value = task.toLowerCase();
  const matched = SPECIALIST_ADAPTERS.filter(adapter =>
    adapter.keywords.some(keyword => value.includes(keyword)) ||
    value.includes(adapter.repository.toLowerCase())
  );
  return matched;
}

export function specialistAdapterCounts() {
  return {
    total: SPECIALIST_ADAPTERS.length,
    integrated: SPECIALIST_ADAPTERS.filter(x => x.status === "integrated").length,
    reference_only: SPECIALIST_ADAPTERS.filter(x => x.status === "reference_only").length
  };
}
