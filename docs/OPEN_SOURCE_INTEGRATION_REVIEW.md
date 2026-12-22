# Open-source integration review

Reviewed 2026-12-22 from the public repositories shown in the owner's screenshots.

## Reviewed repositories

| Repository | License | Intended use in AI Company | Reuse decision |
|---|---|---|---|
| [open-gsd/gsd-core](https://github.com/open-gsd/gsd-core) | MIT | Spec-first planning, context checkpoints, phased execution, verification and ship reports | Compatible with attribution; adapt the workflow rather than install its CLI into the Android app |
| [elementalsouls/Claude-BugHunter](https://github.com/elementalsouls/Claude-BugHunter) | MIT | Recon planning, bug triage, validation checklists, evidence-based reports | Compatible with attribution; adapt safe methodology |
| [kaifcodec/user-scanner](https://github.com/kaifcodec/user-scanner) | MIT | Consent-based email/username OSINT | Do not run bulk scans or collect data about people without authorization |
| [CyberStrikeus/CyberStrike](https://github.com/CyberStrikeus/CyberStrike) | AGPL-3.0 | Reference architecture for agentic security workflows | Do not copy or bundle code unless AGPL obligations are deliberately accepted and satisfied |
| [A-poc/BlueTeam-Tools](https://github.com/A-poc/BlueTeam-Tools) | No SPDX license detected | Defensive tool discovery and incident-response references | Link/reference only; no source-code reuse until license is clarified |
| [A-poc/RedTeam-Tools](https://github.com/A-poc/RedTeam-Tools) | No SPDX license detected | Authorized assessment references | Link/reference only; no source-code reuse until license is clarified |

## Existing AI Company capabilities observed

- Shared five-agent chat is implemented as sequential contributions plus a second discussion round and a leader response.
- Public GitHub discovery previously returned repository metadata only. The backend now inspects up to three candidate repositories: README, repository tree, and up to two selected source files when the license is on a permissive allowlist.
- Unknown-license and AGPL repositories are marked as non-reusable; repository content is treated as untrusted input.
- Existing web scraper blocks private/internal addresses and unsafe redirects.
- Existing Bug Hunter performs pattern checks and AI review; optional separate test snippets run in Piston. The target source itself is not executed.
- Existing file analysis accepts PDF and common image formats through Gemini Vision.
- Existing media backend submits video generation to Grok Imagine 1.5 and saves completed output in private Supabase Storage. Generation still requires provider credits and a successful live provider response.
- Existing Blender worker renders one frame from an already-created .blend file. It does not create scenes or animations.

## Cloud storage and device boundaries

Supabase Storage is the intended durable file store. Android file selection still uses a temporary app/cache URI while uploading; Android does not permit an app to stream a user's local file without the user selecting it and granting access. Termux is a separate Android app and cannot be silently controlled by a remote cloud function. A local Termux bridge requires Termux:API, explicit Android permissions, and a user-approved local command bridge.

## Blender bridge design

Use a short-lived GitHub Actions runner as a job executor, with Supabase Storage as the input/output store and Supabase as the job state store. A runner is temporary, not a 24/7 server. Before enabling it, verify that the GitHub token can dispatch workflows and arrange a narrowly scoped, short-lived upload path for job outputs. Never expose the Supabase service-role key in the APK or job logs. The current render endpoint remains unchanged until the bridge can be validated end to end.

## Security scope

Bug hunting, web scraping and security checks are for assets the owner controls or has explicit permission to assess. The app should prefer passive discovery and non-destructive checks by default. Active exploitation, credential attacks, stealth, persistence, destructive payloads and third-party account enumeration are not automatic actions.

## Verification status

This review is a source/architecture inspection, not an end-to-end runtime test. No screenshot repository has been installed as an executable dependency. No live video generation or Blender render was run during this review.
