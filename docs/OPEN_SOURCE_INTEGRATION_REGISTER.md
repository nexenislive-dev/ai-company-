# Open-source integration register

This register tracks the six repositories supplied by the owner. A public repository is not automatically public-domain software. AI Company may inspect any public source as untrusted data, but direct code reuse is enabled only when the upstream license permits it and all notices/conditions are preserved.

| Upstream repository | License observed in review | Reuse decision | Useful capability |
|---|---|---|---|
| A-poc/BlueTeam-Tools | No clear repository license located | No direct source copy; use as a tool-discovery catalogue only | Defensive security tool discovery |
| A-poc/RedTeam-Tools | No clear repository license located | No direct source copy; use as a tool-discovery catalogue only | Authorized security testing tool discovery |
| open-gsd/gsd-core | MIT | Source reuse permitted with MIT notice retained; integrate workflow concepts and compatible code selectively | Spec-driven planning, context management, execution and verification |
| elementalsouls/Claude-BugHunter | MIT | Source reuse permitted with MIT notice retained; use defensive analysis and triage modules after dependency review | Bug triage, evidence and validation |
| CyberStrikeus/CyberStrike | AGPL-3.0 | Reuse only as a separate compliant service or provide corresponding source and preserve AGPL obligations; do not silently embed into proprietary APK | Security analysis and orchestration |
| kaifcodec/user-scanner | MIT | Source reuse permitted with MIT notice retained; keep use consent-based and rate-limited | Username/email OSINT |

## Integration policy

- Repository README, tree, source and license must be inspected before adoption.
- Pin versions/commits and retain upstream LICENSE/NOTICE files for copied MIT/Apache/BSD code.
- AGPL components must remain separately deployable with source-offer/compliance workflow; do not copy into the app bundle without satisfying the license.
- No-license code is not free to copy. Use independent implementations based on publicly described behavior instead.
- Never execute untrusted repository install scripts or code automatically. Static inspect first, run isolated tests, and require owner approval before changing production repositories or deploying generated changes.
- The user-facing chat reports progress and outcomes, not source dumps, diffs, or raw terminal logs.
- Expensive tasks (Blender, video, APK analysis) run on demand, never as idle 24/7 workers. Inputs and outputs live in private Supabase Storage; temporary runner disks are ephemeral.
