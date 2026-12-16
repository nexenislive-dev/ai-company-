# AI Company Ultimate

Private owner-operated Expo Router Android application with Supabase Edge Functions and isolated cloud workers.

## Mobile features
- Email/password sign-in and owner-scoped database/storage.
- Client Agent chat with sequential Client, Builder, Reviewer, Security and Company Leader contributions.
- Agent hiring, sectors, personalities, persistent owner preferences/memories, performance scores, committee voting, score-based leader selection and protected owner joke-voting.
- Task queue with background worker. Build/create tasks can produce reviewed multi-file source ZIP artifacts.
- Multi-file Project Builder, Bug Hunter (static checks + AI analysis + optional Piston test snippet), and Self Repair (original/patched source ZIP with independent review; never auto-pushes).
- Real Piston code execution, DuckDuckGo web search and server-side HTML scraping with URL/redirect/IP checks.
- Gemini Live voice using short-lived tokens and streamed PCM audio.
- Gemini Vision PDF/image analysis, Gemini Nano Banana image generation, private Storage uploads.
- Blender scene upload and headless render worker.
- Cloud NPM dependency manager, backups/restore, analytics, integration health and GitHub/EAS build dispatch.

## Supabase setup
Project ref: `dqilmgqhgzgxygwtpcgo`.

1. Enable Email/Password in Supabase Auth.
2. Apply `supabase/migrations/202612160001_ai_company.sql`.
3. Deploy `supabase/functions/smooth-handler`.
4. Keep provider keys only in Supabase Edge Function secrets: `AI_KEY_1` through `AI_KEY_5`. Defaults: Groq, OpenRouter, Gemini, Claude, DeepSeek. Optional provider overrides: `AI_PROVIDER_4_URL`, `AI_PROVIDER_4_MODEL`, `AI_PROVIDER_5_URL`, `AI_PROVIDER_5_MODEL`.
5. Set `GITHUB_TOKEN` as an Edge Function secret if the in-app Deploy button should dispatch the GitHub Actions EAS workflow.
6. Set `CLOUD_RUNNER_URL` and `CLOUD_RUNNER_TOKEN` after deploying the cloud module service.
7. Set `BLENDER_WORKER_URL` and `BLENDER_WORKER_TOKEN` after deploying the Blender worker.
8. Image generation uses `AI_KEY_3` and `gemini-nano-banana-3` by default; override with `IMAGE_MODEL` if needed.
9. Optional: `GEMINI_LIVE_MODEL` selects the Gemini Live model; default is `gemini-2.5-flash-native-audio-preview-12-2025`. Live voice uses `AI_KEY_3` to mint one-use ephemeral tokens. The long-lived key is never sent to the app. Override with `GEMINI_LIVE_MODEL` when switching to a newer Live model.

Supabase supplies the standard Edge Function environment values including URL, anon/publishable and service-role keys. Never place service-role keys or provider secrets in the mobile app.

## Blender render worker
From `blender-worker/`, copy `.env.example` to `.env`, set a long random `BLENDER_WORKER_TOKEN`, and set `SUPABASE_STORAGE_HOST=dqilmgqhgzgxygwtpcgo.supabase.co`. Run:

```sh
docker compose up -d --build
```

Keep port 8788 private and expose it only through an authenticated reverse proxy/tunnel reachable by the Supabase Edge Function. The worker downloads a short-lived signed Storage URL, accepts only the configured Supabase host, disables Blender auto-execution, runs as non-root with resource caps, limits scenes to 25MB, outputs to 20MB, and enforces a 90-second render timeout. This is a headless render service, not a hosted Blender UI.

## Background task worker and daily backups
From `worker/`, copy `.env.example` to `.env`, set Supabase URL, service-role key and provider keys, then run:

```sh
docker compose up -d --build
```

The worker claims queued tasks, uses provider failover, independently reviews deliverables, creates source ZIPs for build/create tasks, stores artifacts in private Storage and creates daily owner-scoped backups. It does not compile generated projects, run arbitrary generated scripts, or edit/push arbitrary Git repositories.

## Cloud NPM module manager
From `cloud-runner/`, copy `.env.example` to `.env`, set a long random `CLOUD_RUNNER_TOKEN`, then run:

```sh
docker compose up -d --build
```

It installs/removes only allowlisted packages, disables npm install scripts and stores per-owner workspaces. It does not execute arbitrary installed modules.

## Deploying Supabase
GitHub Actions → **Deploy Supabase Backend** → Run workflow. Required GitHub Actions secrets:
- `SUPABASE_ACCESS_TOKEN`
- `SUPABASE_DB_PASSWORD`

## Building and downloading the Android APK/source ZIP
GitHub Actions → **EAS Android APK** → Run workflow. Required GitHub Actions secret:
- `EXPO_TOKEN`

The workflow creates/links the EAS project, builds an APK using the preview profile, then publishes the source ZIP and (if the build succeeds) APK as GitHub Release assets. The in-app Deploy button additionally requires the Supabase Edge Function secret `GITHUB_TOKEN`.

## Verification status — read before calling this production-ready
Source code exists for all features listed above. CI checks the Expo TypeScript project, Edge Function types, task worker syntax/dependencies and Blender worker container build.

Not verified as live yet until deployed and exercised against the user's services:
- Supabase migration and Edge Function deployment.
- Blender worker hosting and a real .blend render.
- Cloud NPM runner and background task worker hosting.
- Gemini Live session on a physical Android device with microphone/speaker.
- Web scraping against real target websites; some sites block automated requests or require JavaScript rendering.
- APK cloud build and install/on-device testing.
- Generated source ZIPs are reviewed but not compiled/tested automatically. Self Repair requires owner review and manual application.

Do not treat a source commit or a green static CI run as proof that a cloud service is deployed or that an APK exists.
