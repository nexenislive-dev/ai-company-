import { assertEquals, assert } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { SPECIALIST_ADAPTERS, specialistAdaptersForTask, specialistAdapterCounts } from "./specialist_adapters.ts";

Deno.test("adapter registry has explicit and honest integration statuses", () => {
  const counts = specialistAdapterCounts();
  assertEquals(counts.total, 49);
  assertEquals(counts.integrated, 14);
  assertEquals(counts.reference_only, 35);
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

Deno.test("unknown upstream projects remain reference-only", () => {
  const match = specialistAdaptersForTask("Use Remotion for React video");
  assertEquals(match[0]?.repository, "remotion-dev/remotion");
  assertEquals(match[0]?.status, "reference_only");
  assertEquals(SPECIALIST_ADAPTERS.filter(x => x.status === "integrated").length, 14);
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
