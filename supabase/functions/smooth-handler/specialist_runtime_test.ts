import { runtimeBindingsForTask } from "./specialist_runtime.ts";

Deno.test("Blackbird resolves to the real upstream self-audit worker, never the catalog adapter", () => {
  const bindings = runtimeBindingsForTask("Run Blackbird self audit for my username exposure");
  const blackbird = bindings.filter((item) => item.repository === "antoniaci/blackbird");
  if (blackbird.length !== 1) throw new Error("Expected exactly one Blackbird runtime binding");
  if (blackbird[0].action !== "specialist.call / blackbird.self_audit") {
    throw new Error("Blackbird must invoke its real upstream worker");
  }
  if (blackbird[0].worker.includes("catalog")) {
    throw new Error("Blackbird must not resolve to a fake catalog checker");
  }
  for (const request of ["Search my username", "Check my username exposure"]) {
    const matched = runtimeBindingsForTask(request).filter((item) => item.repository === "antoniaci/blackbird");
    if (matched.length !== 1 || matched[0].action !== "specialist.call / blackbird.self_audit") {
      throw new Error("Self-username requests must resolve to the real Blackbird worker: " + request);
    }
  }
});

Deno.test("Tor IP rotation task resolves to the live rotation and public-IP verification worker", () => {
  const bindings = runtimeBindingsForTask("Rotate my Tor privacy circuit and verify public IP");
  for (const request of [
    "Rotate my Tor privacy circuit and verify public IP",
    "Change my IP",
    "Check my public IP",
  ]) {
    const tor = runtimeBindingsForTask(request).filter((item) => item.repository === "gr33n37/gr33n37-ip-changer");
    if (tor.length !== 1) throw new Error("Expected exactly one Tor binding for: " + request);
    if (!tor[0].action.includes("ip.rotation.public_ip") || !tor[0].action.includes("ip.rotation.rotate")) {
      throw new Error("Tor binding must expose rotation and public-IP verification");
    }
  }
});
