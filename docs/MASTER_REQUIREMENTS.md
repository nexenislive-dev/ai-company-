# AI Company Ultimate — Master Requirements

Role: Lead Architect and Expert Full-Stack Developer (React Native Expo + Supabase).

Task: Build a complete, fresh web application from scratch called "AI Company (Ultimate)". Provide full project structure and complete code for every file. Do not use any old code.

Core philosophy: A real, self-organizing multi-agent system. No simulations. Agents have distinct personalities, talk to each other, use real APIs to execute code, audit security, manage cloud modules, and deploy real APKs.

## Critical features — all real, no simulation

1. Agent-to-agent chat: all AI agents communicate in a single group chat, ask each other for help, brainstorm, review code, and fix mistakes together. Modules/bots also communicate.
2. Five AI providers (Groq, OpenRouter, Gemini, Claude, etc.) with automatic failover through five provider keys.
3. Dynamic leader selection and voting: leaders rotate based on scores; agents can vote to fire non-performing agents.
4. User-fire feature: agents may jokingly vote to fire the user for wrong instructions, but the owner cannot actually be removed or restricted.
5. Cloud module management: autonomously install, use, and delete NPM modules/tools strictly in the cloud, not on local phone storage.
6. Autonomous work: agents complete tasks without asking the user for permission and deliver the final product.
7. Real code execution through Piston API with actual output/errors.
8. Real web search through DuckDuckGo.
9. Real-time voice through Gemini Live API WebSockets.
10. Real APK build: push to GitHub and trigger EAS build to generate an APK.
11. Cloud file system using Supabase Storage.
12. Security auditor reviews code for vulnerabilities before delivery.
13. Automatic backup and rollback/time machine.
14. Client Agent is first point of contact for requirements.
15. Distinct agent personalities and per-agent memory.
16. Real analytics dashboard and agent performance scores.
17. Media generation and file upload; image/PDF reading through Gemini Vision.
18. Sector selection for each agent's role.
19. No local API-key checks: frontend only calls Supabase Edge Function smooth-handler.
20. A real advanced app, not a test module.

## Architecture

- Frontend: Expo Router (web/mobile).
- Backend: Supabase Database, Realtime, Edge Functions, Storage.
- Supabase URL: https://dqilmgqhgzgxygwtpcgo.supabase.co
- Frontend key: Supabase publishable/anon key only. Provider secrets remain in Supabase Edge Function secrets.

## Required source files/screens

- app/_layout.tsx — Chat, Team, Files, Terminal, Analytics, Deploy tabs
- app/index.tsx — chat, voice, file upload, Client Agent
- app/team.tsx — agent management, personalities, hire/fire, voting
- app/terminal.tsx — Piston execution
- app/files.tsx — cloud storage and backups
- app/analytics.tsx — charts and scores
- app/deploy.tsx — GitHub and EAS build UI
- lib/supabase.ts
- lib/types.ts — Agent, Message, Tool, Task, Memory
- lib/agents.ts — DB operations
- lib/orchestrator.ts — agent group chat, memory, review, security, modules
- lib/tools.ts — Piston, GitHub, Search, OCR, NPM module installer
- lib/ai.ts — calls smooth-handler
- supabase/functions/smooth-handler/index.ts — backend orchestration, five-provider failover and tool calling

## Acceptance rule

A feature is not complete merely because a screen, label, mock response, or endpoint name exists. Verify its end-to-end behavior against the real Supabase project and provider services. Record blocked/unverified items separately. The final APK must be built by EAS and its artifact must be downloaded and checked as an installable Android APK.
