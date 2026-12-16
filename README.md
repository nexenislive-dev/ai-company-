# AI Company Ultimate

Private owner-operated AI company application built with Expo Router, Supabase and isolated cloud services.

## Mobile app
- Email/password Supabase Auth sign-in.
- Autonomous multi-file project builder that produces a reviewed source ZIP in private Storage.\n- Chat with Client, Builder, Reviewer and Security agents. Each specialist sees the previous agent's contribution before the Company Leader synthesizes the answer.
- Agent hiring, owner-protected voting committee and score-based active leader rotation.
- Task board, remote Piston execution, AI security review, cloud files, Gemini Vision PDF/image analysis and Imagen image generation.
- Analytics, GitHub/EAS deployment request and private backup history/restore.

## Supabase setup
1. Supabase project: `dqilmgqhgzgxygwtpcgo`.
2. The public publishable key and project URL are configured as app fallbacks in `lib/supabase.ts`; RLS policies still protect owner data.
3. Enable Email/Password in Supabase Auth.
4. Apply `supabase/migrations/202612160001_ai_company.sql`.
5. Deploy `supabase/functions/smooth-handler` with `supabase functions deploy smooth-handler`.
6. Edge Function secrets required: `AI_KEY_1` through `AI_KEY_5`. The defaults map to Groq, OpenRouter, Gemini, Claude and DeepSeek. If provider 4 or 5 is different, set `AI_PROVIDER_4_URL` / `AI_PROVIDER_5_URL` and model variables. Supabase supplies its standard URL, anon and service-role environment variables.
7. For GitHub/EAS build requests from the app, set Edge Function secret `GITHUB_TOKEN` with Actions workflow-dispatch permission for this repository.
8. For the cloud module service, set `CLOUD_RUNNER_URL` and `CLOUD_RUNNER_TOKEN` after deploying `cloud-runner`.
9. Imagen uses `AI_KEY_3`; set `IMAGEN_MODEL` if your Gemini project uses a different enabled Imagen model.

## Blender render worker\nFrom `blender-worker/`, copy `.env.example` to `.env`, set a long random `BLENDER_WORKER_TOKEN`, then run `docker compose up -d --build`. Keep the service private. Set Edge Function secrets `BLENDER_WORKER_URL` and `BLENDER_WORKER_TOKEN`. The worker accepts only signed URLs from the configured Supabase Storage host, disables Blender auto-execution, and enforces CPU, memory, file-size and timeout limits.\n\n## Background services
### Task worker and automatic daily backup
From `worker/`, copy `.env.example` to `.env`, set the Supabase URL, service-role key and AI provider secrets, then run:
```sh
docker compose up -d --build
```
The worker claims queued tasks, uses provider failover to produce a deliverable, and writes task status/results. It also creates daily owner-scoped snapshots in private Storage. It does not execute arbitrary code or build APKs.

### Cloud NPM module manager
From `cloud-runner/`, copy `.env.example` to `.env`, set a long random `CLOUD_RUNNER_TOKEN`, then run:
```sh
docker compose up -d --build
```
It installs/removes only allowlisted packages, disables npm install scripts, stores per-owner workspaces in a persistent volume, and runs with resource/security limits. Keep it on a private network and configure its URL/token as Supabase Edge Function secrets.

## Deploying Supabase
GitHub Actions → **Deploy Supabase Backend** → Run workflow. Required GitHub secrets:
- `SUPABASE_ACCESS_TOKEN`
- `SUPABASE_DB_PASSWORD`

## Building the Android APK
GitHub Actions → **EAS Android APK** → Run workflow. Required GitHub secret:
- `EXPO_TOKEN`

The preview EAS profile builds an APK and uploads it as the `AI-Company-Ultimate-APK` workflow artifact. A successful source commit does not itself prove an APK exists; download only after the workflow passes.

## Implemented vs remaining
Implemented in source: authenticated owner-scoped DB/storage, multi-role sequential AI discussion, provider failover adapters, agent committee voting and score-based leader selection, task queue worker, Piston execution endpoint, DuckDuckGo Instant Answer lookup, AI security review, Gemini Vision, Imagen, cloud module manager, backup/restore, GitHub dispatch and EAS APK workflow.

Not yet verified or fully implemented: Supabase migration/function deployment has not been run from this repo; worker and cloud-runner are source-only until deployed; Gemini Live real-time voice WebSocket is not connected; worker produces AI task deliverables but does not autonomously edit arbitrary Git repositories; cloud modules are dependency management only and do not execute arbitrary module code; generated project ZIPs receive AI review but are not compiled or executed in a test sandbox; EAS build and on-device testing are pending.

Never commit service-role keys, provider secrets, runner tokens, or `.env` files.