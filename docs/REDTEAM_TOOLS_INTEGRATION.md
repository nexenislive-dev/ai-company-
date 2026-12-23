# RedTeam-Tools catalogue integration

AI Company loads the public resource index from [A-poc/RedTeam-Tools](https://github.com/A-poc/RedTeam-Tools) when a security-related chat request is received. The upstream README advertises 150+ tools and resources across 15 sections (including Red Team Tips).

## What is integrated

- Runtime retrieval and parsing of the upstream section names and tool names.
- The catalogue is supplied to the five-agent shared chat as discovery context for security-related requests.
- Agents can use the index to identify relevant projects and explain what a tool is suited for.
- The index is not treated as executable code. A catalogue entry does not mean that the tool is installed, callable, or available in the cloud runtime.

## Execution and safety boundary

AI Company should prefer passive OSINT, owner-controlled asset inventory, configuration review, safe vulnerability checks, and remediation validation. Before an active scan, the user must identify an owner-controlled or explicitly authorized target and a bounded scope.

The agent must not execute credential spraying, phishing, malware or payload creation, stealth/evasion, persistence, command-and-control, lateral movement, exfiltration, destructive actions, or tests against third-party systems. For entries in those categories, the agent may explain defensive risks and suggest safe validation or mitigation instead.

## Licensing and supply chain

The upstream repository currently exposes no recognized repository license metadata or LICENSE file. Therefore AI Company only retrieves names and category labels as a resource index; it does not copy, vendor, install, or execute its source code. Each linked project needs its own license and security review before any future integration. Public visibility alone does not grant source-code reuse rights.

## Verification still required

The runtime parser is covered by the Supabase Edge Function TypeScript check in the Source Validation workflow. End-to-end validation requires a security-related chat request against the deployed Edge Function and confirmation that the five agents receive the catalogue context. No external red-team tools are installed by this change.
