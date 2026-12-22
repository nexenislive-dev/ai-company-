# Open-source integration register

This register tracks the six repositories supplied by the owner. A public repository is not automatically public-domain software. AI Company may inspect any public source as untrusted data, but direct code reuse is enabled only when the upstream license permits it and all notices/conditions are preserved.

| Upstream repository | License observed in review | Reuse decision | Useful capability |
|---|---|---|---|
| A-poc/BlueTeam-Tools | No clear repository license located | No direct source copy; use as a tool-discovery catalogue only | Defensive security tool discovery |
| A-poc/RedTeam-Tools | No clear repository license located | No direct source copy; use as a tool-discovery catalogue only | Authorized security testing tool discovery |
| open-gsd/gsd-core | MIT | Reviewed only; no upstream source files vendored yet. Workflow concepts were adapted independently. | Spec-driven planning, context management, execution and verification |
| elementalsouls/Claude-BugHunter | MIT | Reviewed only; no upstream source files vendored yet. AI Company has its own passive website/APK review paths, not a full port. | Bug triage, evidence and validation |
| CyberStrikeus/CyberStrike | AGPL-3.0 | Reuse only as a separate compliant service or provide corresponding source and preserve AGPL obligations; do not silently embed into proprietary APK | Security analysis and orchestration |
| kaifcodec/user-scanner | MIT | Reviewed only; no upstream scanner code integrated yet. | Consent-based username/email OSINT |

## Current reality\n\nAs of this register revision, none of the six repositories has been copied wholesale into AI Company. The three MIT projects were reviewed and selected behaviors were adapted where useful; this is not equivalent to importing their complete codebases. CyberStrike is not deployed as a separate service yet. BlueTeam-Tools and RedTeam-Tools remain reference catalogues only because their repositories declare no license.\n\n## Integration policy

- Repository README, tree, source and license must be inspected before adoption.
- Pin versions/commits and retain upstream LICENSE/NOTICE files for copied MIT/Apache/BSD code.
- AGPL components must remain separately deployable with source-offer/compliance workflow; do not copy into the app bundle without satisfying the license.
- No-license code is not free to copy. Use independent implementations based on publicly described behavior instead.
- Never execute untrusted repository install scripts or code automatically. Static inspect first, run isolated tests, and require owner approval before changing production repositories or deploying generated changes.
- The user-facing chat reports progress and outcomes, not source dumps, diffs, or raw terminal logs.
- Expensive tasks (Blender, video, APK analysis) run on demand, never as idle 24/7 workers. Inputs and outputs live in private Supabase Storage; temporary runner disks are ephemeral.
