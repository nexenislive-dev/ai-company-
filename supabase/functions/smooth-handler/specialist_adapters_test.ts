import { assertEquals, assert } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { SPECIALIST_ADAPTERS, specialistAdaptersForTask, specialistAdapterCounts } from "./specialist_adapters.ts";
import { specialistSkillsForTask } from "./specialist_skills.ts";

Deno.test("adapter registry has explicit and honest integration statuses", () => {
  const counts = specialistAdapterCounts();
  assertEquals(counts.total, 51);
  assertEquals(counts.integrated, 50);
  assertEquals(counts.reference_only, 1);
});


Deno.test("ControlNet and FramePack have concrete worker execution paths", () => {
  const control = SPECIALIST_ADAPTERS.find(x => x.repository === "lllyasviel/ControlNet");
  const framepack = SPECIALIST_ADAPTERS.find(x => x.repository === "lllyasviel/FramePack");
  assert(control && control.status === "integrated");
  assert(control.invocation.includes("media.controlnet.generate"));
  assert(framepack && framepack.status === "integrated");
  assert(framepack.invocation.includes("media.framepack.generate"));
  assertEquals(SPECIALIST_ADAPTERS.length, 51);
});

Deno.test("video 3D tasks route to Blender and FFmpeg adapters", () => {
  const matches = specialistAdaptersForTask("Create a Blender 3D scene and render MP4 with FFmpeg");
  const repos = matches.map(x => x.repository);
  assert(repos.includes("blender/blender"));
  assert(repos.includes("FFmpeg/FFmpeg"));
  assert(matches.every(x => x.status === "integrated"));
});

Deno.test("browser, Expo and Supabase routes map to implemented runtime paths", () => {
  assertEquals(specialistAdaptersForTask("Run Playwright browser research")[0]?.status, "integrated");
  assertEquals(specialistAdaptersForTask("Build Expo Android APK")[0]?.status, "integrated");
  assertEquals(specialistAdaptersForTask("Use Supabase storage and database")[0]?.status, "integrated");
});

Deno.test("Blackbird and Tor privacy egress expose owner-authorized execution paths", () => {
  const blackbird = specialistAdaptersForTask("Run Blackbird self audit for my public profile");
  const ip = specialistAdaptersForTask("Rotate my Tor privacy circuit");
  const decepticon = specialistAdaptersForTask("Use Decepticon autonomous red team agent");
  assert(blackbird.some(x => x.repository === "antoniaci/blackbird" && x.status === "integrated" && x.invocation.includes("blackbird.self_audit")));
  assert(ip.some(x => x.repository === "gr33n37/gr33n37-ip-changer" && x.status === "integrated" && x.invocation.includes("ip.rotation.rotate")));
  assertEquals(specialistAdaptersForTask("Rotate my Tor privacy circuit")[0]?.repository, "gr33n37/gr33n37-ip-changer");
  assertEquals(decepticon[0]?.status, "reference_only");
  assertEquals(SPECIALIST_ADAPTERS.filter(x => x.status === "integrated").length, 50);
  assertEquals(SPECIALIST_ADAPTERS.filter(x => x.status === "reference_only").length, 1);
});

Deno.test("PentAGI remains an isolated standalone deployment and Decepticon is not exposed", () => {
  const pentagi = specialistAdaptersForTask("Deploy PentAGI standalone security platform");
  assert(pentagi.some(x => x.repository === "vxcontrol/pentagi" && x.status === "integrated" && x.invocation.includes("deploy/pentagi/install.sh")));
  assertEquals(specialistAdaptersForTask("Use Decepticon autonomous red team agent")[0]?.status, "reference_only");
});

Deno.test("Next.js and Astro routes map to isolated website build workflow", () => {
  const next = specialistAdaptersForTask("Build a Next.js website");
  const astro = specialistAdaptersForTask("Create an Astro website");
  assert(next.some(x => x.repository === "vercel/next.js" && x.status === "integrated"));
  assert(astro.some(x => x.repository === "withastro/astro" && x.status === "integrated"));
});

Deno.test("generated UI libraries route to the appropriate isolated build worker", () => {
  for (const query of ["Tailwind CSS website", "shadcn UI website", "Magic UI landing page"]) {
    assert(specialistAdaptersForTask(query).some(x => x.status === "integrated"));
  }
  assert(specialistAdaptersForTask("NativeWind Expo Android app").some(x => x.repository === "nativewind/nativewind" && x.status === "integrated"));
  assert(specialistAdaptersForTask("React Native Paper mobile app").some(x => x.repository === "callstack/react-native-paper" && x.status === "integrated"));
});

Deno.test("Three.js and GSAP route to the generated website build worker", () => {
  assert(specialistAdaptersForTask("Create a Three.js 3D web scene").some(x => x.repository === "mrdoob/three.js" && x.status === "integrated"));
  assert(specialistAdaptersForTask("Build GSAP motion graphics for a website").some(x => x.repository === "greensock/GSAP" && x.status === "integrated"));
});

Deno.test("specialist worker adapters expose concrete YouTube, ComfyUI, Mem0, Reddit, Maps and Telegram paths", () => {
  const cases: [string, string][] = [
    ["YouTube transcript for this video", "jdepoix/youtube-transcript-api"],
    ["Get YouTube video metadata with yt-dlp", "yt-dlp/yt-dlp"],
    ["Queue a ComfyUI diffusion workflow", "comfyanonymous/ComfyUI"],
    ["Search long-term Mem0 vector memory", "mem0ai/mem0"],
    ["Search Reddit with PRAW", "praw-dev/praw"],
    ["Geocode an address with Google Maps", "googlemaps/google-maps-services-python"],
    ["Upload an MP4 to YouTube Data API", "googleapis/google-api-python-client"],
    ["Send a Telegram bot message", "python-telegram-bot/python-telegram-bot"],
    ["Run Semgrep static security scan", "semgrep/semgrep"],
    ["Render a Remotion React video to MP4", "remotion-dev/remotion"],
  ];
  for (const [query, repository] of cases) {
    assert(specialistAdaptersForTask(query).some(x => x.repository === repository && x.status === "integrated"), query);
  }
});

Deno.test("pinned specialist skills route design, debugging, video and YouTube tasks", () => {
  const cases: [string, string][] = [
    ["Design a UI UX system for an Android app", "nextlevelbuilder/ui-ux-pro-max-skill"],
    ["Debug this TypeScript build failure", "obra/superpowers"],
    ["Create YouTube Shorts scripts", "Anil-matcha/AI-Youtube-Shorts-Generator"],
    ["Create animated text video with Hyperframes", "heygen-com/hyperframes"],
    ["Build a responsive frontend", "anthropics/skills"],
    ["Review coding standards and refactor", "affaan-m/ECC"],
    ["Research the web with Agent Reach", "Panniantong/Agent-Reach"],
    ["Automate YouTube channel research", "AgriciDaniel/claude-youtube"]
  ];
  for (const [query, repository] of cases) {
    assert(specialistSkillsForTask(query).some(skill => skill.repository === repository), query);
  }
  assert(specialistSkillsForTask("ordinary greeting").length === 0);
  assert(specialistSkillsForTask("Create a UI UX YouTube Shorts video and debug it").length <= 3);
});

Deno.test("coding agents and Blood Browser route to dedicated workers", () => {
  const cases: [string, string][] = [
    ["Use Claude Code to edit this repository", "anthropics/claude-code"],
    ["Run OpenAI Codex CLI to implement this feature", "openai/codex"],
    ["Use OpenHands to fix the code", "All-Hands-AI/OpenHands"],
    ["Use Aider coding agent to refactor the project", "Aider-AI/aider"],
    ["Use Blood Browser to inspect this public website", "context-dot-dev/blood-browser"]
  ];
  for (const [query, repository] of cases) {
    assert(specialistAdaptersForTask(query).some(x => x.repository === repository && x.status === "integrated"), query);
  }
});
