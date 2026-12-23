import { SECURITY_TOOL_CATALOG } from "./security_tool_catalog.ts";

Deno.test("security catalog preserves all upstream README entries", () => {
  const counts = SECURITY_TOOL_CATALOG.counts;
  if (counts.red_team_tools !== 133 || counts.red_team_tips !== 19) {
    throw new Error("Unexpected Red Team catalogue counts");
  }
  if (counts.blue_team_tools !== 70 || counts.blue_team_tips !== 5) {
    throw new Error("Unexpected Blue Team catalogue counts");
  }
});

Deno.test("unlicensed upstream tools are references, not executable binaries", () => {
  for (const catalog of SECURITY_TOOL_CATALOG.catalogs) {
    for (const category of catalog.categories) {
      for (const tool of category.tools) {
        if (tool.execution !== "not_installed" || tool.adapter !== null) {
          throw new Error("A README entry was incorrectly marked executable: " + tool.name);
        }
        if (!tool.source_url.startsWith("https://github.com/")) {
          throw new Error("Missing upstream source link: " + tool.name);
        }
      }
    }
  }
});

Deno.test("offensive Red Team categories remain blocked", () => {
  const red = SECURITY_TOOL_CATALOG.catalogs.find((x) => x.id === "red-team");
  if (!red) throw new Error("Red Team catalogue missing");
  const blocked = new Set([
    "Initial Access", "Execution", "Persistence", "Privilege Escalation",
    "Defense Evasion", "Credential Access", "Lateral Movement",
    "Command and Control", "Exfiltration", "Impact", "Resource Development",
  ]);
  for (const category of red.categories) {
    if (blocked.has(category.category) && category.policy !== "blocked") {
      throw new Error("Offensive category is not blocked: " + category.category);
    }
  }
});
