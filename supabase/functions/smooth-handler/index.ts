import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";
const cors = { "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods":"POST, OPTIONS" };
const json = (body: unknown, status=200) => new Response(JSON.stringify(body), { status, headers:{...cors,"Content-Type":"application/json"} });
const providers = [
  { name:"groq", key:"AI_KEY_1", url:"https://api.groq.com/openai/v1/chat/completions", model:Deno.env.get("GROQ_MODEL") ?? "llama-3.3-70b-versatile" },
  { name:"openrouter", key:"AI_KEY_2", url:"https://openrouter.ai/api/v1/chat/completions", model:Deno.env.get("OPENROUTER_MODEL") ?? "openai/gpt-4o-mini" },
  { name:"gemini", key:"AI_KEY_3", url:"https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", model:Deno.env.get("GEMINI_MODEL") ?? "gemini-2.0-flash" },
  { name:"provider4", key:"AI_KEY_4", url:Deno.env.get("AI_PROVIDER_4_URL") ?? "", model:Deno.env.get("AI_PROVIDER_4_MODEL") ?? "default" },
  { name:"provider5", key:"AI_KEY_5", url:Deno.env.get("AI_PROVIDER_5_URL") ?? "", model:Deno.env.get("AI_PROVIDER_5_MODEL") ?? "default" }
];
async function ai(messages: unknown[]) {
  const failures: string[] = [];
  for (const p of providers) {
    const key = Deno.env.get(p.key);
    if (!key || !p.url) { failures.push(p.name+": secret/url missing"); continue; }
    try {
      const res = await fetch(p.url, { method:"POST", headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"}, body:JSON.stringify({model:p.model,messages,temperature:0.3}) , signal:AbortSignal.timeout(55000) });
      if (!res.ok) { failures.push(p.name+": HTTP "+res.status); continue; }
      const body = await res.json();
      const reply = body.choices?.[0]?.message?.content;
      if (typeof reply === "string" && reply.trim()) return { reply, provider:p.name };
      failures.push(p.name+": empty response");
    } catch (e) { failures.push(p.name+": "+String(e)); }
  }
  throw new Error("All configured AI providers failed: "+failures.join("; "));
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok",{headers:cors});
  if (req.method !== "POST") return json({error:"POST required"},405);
  try {
    const body = await req.json();
    const action = String(body.action ?? "");
    const url = Deno.env.get("SUPABASE_URL")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const db = createClient(url,service);
    if (action === "chat") {
      const message = String(body.message ?? "").trim();
      if (!message) return json({error:"message required"},400);
      const system = "You are AI Company Ultimate, an autonomous multi-agent company. Be honest about tools actually executed. Never claim an external action succeeded unless a tool result confirms it. Delegate conceptually to Client, Developer, Reviewer and Security agents; return useful actionable work.";
      const result = await ai([{role:"system",content:system},{role:"user",content:message}]);
      await db.from("messages").insert({room_id:"company",sender_id:"company-brain",sender_name:"Company Brain",content:result.reply,kind:"agent"});
      return json(result);
    }
    if (action === "tools.execute") {
      const language = String(body.language ?? "python");
      const code = String(body.code ?? "");
      if (!code || code.length > 50000) return json({ok:false,error:"Code is empty or exceeds 50KB"},400);
      const allowed = new Set(["python","javascript","typescript","java","c","cpp","go","rust","ruby","php","bash","sql"]);
      if (!allowed.has(language)) return json({ok:false,error:"Unsupported language"},400);
      const r = await fetch("https://emkc.org/api/v2/piston/execute",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({language,version:"*",files:[{content:code}],stdin:String(body.stdin ?? "")}),signal:AbortSignal.timeout(25000)});
      const out = await r.json(); return json({ok:r.ok,output:out.run?.output ?? "",error:out.message ?? out.run?.stderr ?? null,data:out});
    }
    if (action === "tools.search") {
      const q = String(body.query ?? "").trim(); if (!q) return json({ok:false,error:"query required"},400);
      const r = await fetch("https://api.duckduckgo.com/?q="+encodeURIComponent(q)+"&format=json&no_html=1&skip_disambig=1",{signal:AbortSignal.timeout(15000)});
      const d = await r.json();
      const results = (d.RelatedTopics ?? []).flatMap((x:any)=>x.Topics ?? [x]).filter((x:any)=>x.Text).slice(0,8).map((x:any)=>({title:x.Text,url:x.FirstURL}));
      return json({ok:true,output:results.map((x:any)=>x.title+" "+x.url).join("\n"),data:results});
    }
    if (action === "security.audit") {
      const code = String(body.code ?? ""); const lang = String(body.language ?? "typescript");
      const review = await ai([{role:"system",content:"Act as a defensive application security reviewer. Identify concrete vulnerabilities, severity, affected lines if possible, and mitigations. Do not claim static scanning or execution."},{role:"user",content:"Review this "+lang+" code:\n"+code}]);
      return json({ok:true,output:review.reply,data:{provider:review.provider,mode:"AI review; not a sandbox/static analyzer"}});
    }
    if (action === "agents.vote") {
      const target = String(body.target_agent_id ?? ""); const vote = body.vote === "fire" ? "fire" : "retain";
      const {error} = await db.from("agent_votes").insert({target_agent:target,voter_agent:"owner",vote,reason:String(body.reason ?? "")});
      if (error) throw error; return json({ok:true,output:"Vote recorded. Owner role cannot be removed."});
    }
    if (action === "task.create_and_orchestrate") {
      const title=String(body.title ?? "Untitled task"), description=String(body.description ?? "");
      const {data,error}=await db.from("tasks").insert({title,description,status:"queued"}).select().single();
      if(error) throw error; return json({ok:true,task:data,output:"Task queued. Autonomous worker execution requires a separately deployed worker service."});
    }
    return json({error:"Unknown action: "+action},404);
  } catch(e) { return json({error:e instanceof Error?e.message:String(e)},500); }
});
