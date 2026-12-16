# AI Company Ultimate

Private Expo Router application for an owner-operated AI company workspace.

## App setup
1. Create the Supabase project and enable Email/Password authentication.
2. Configure build variables `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Apply `supabase/migrations/202612160001_ai_company.sql`.
4. Deploy the Edge Function with `supabase functions deploy smooth-handler`.
5. Set Edge Function secrets: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `AI_KEY_1` through `AI_KEY_5`. For provider 4 and 5, set compatible `AI_PROVIDER_4_URL` / `AI_PROVIDER_5_URL` and model names.
6. Set GitHub Edge Function secret `GITHUB_TOKEN` with Actions workflow dispatch permission for `nexenislive-dev/ai-company-`.
7. Run `npm install`, `npm run typecheck`, then `npx expo start`.

## APK build
Add GitHub Actions secret `EXPO_TOKEN`. In GitHub, open Actions → EAS Android APK → Run workflow. The workflow initializes/links EAS and builds the preview profile (APK), then uploads the APK as an Actions artifact. A real EAS account and project must be accessible to the token.

## Implemented in source
- Private email/password sign-in and owner-scoped row/storage policies.
- Expo Router screens for chat, team, tasks, terminal, files, analytics and deployment.
- Edge Function authentication and server-side provider failover across AI_KEY_1..AI_KEY_5 when endpoints are configured.
- Multi-role AI discussion for Client, Builder, Reviewer and Security agents.
- Piston remote code execution endpoint, DuckDuckGo Instant Answer lookup, AI-assisted code review.
- Task planning records, agent hiring, voting endpoint, GitHub workflow dispatch endpoint.
- Supabase migration for owner data, agent memories, votes, tasks, messages and private file storage.

## Not yet production-complete (do not treat these as enabled)
- Continuous autonomous task worker / resumable execution DAG.
- Agent-generated votes and automatic score-based leadership rotation.
- Full web search (the current endpoint is DuckDuckGo Instant Answer, not full search).
- Gemini Live WebSocket voice, cloud NPM module sandbox, media generation and Gemini Vision.
- Automated database backup/time-machine rollback.
- Supabase project migration/function deployment has not been executed from this repository.
- APK has not been built or device-tested until the Actions workflow succeeds and artifact is downloaded.

Provider API secrets and Supabase service-role key must never be placed in the mobile app or committed to Git.
