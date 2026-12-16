import {createClient} from '@supabase/supabase-js';
const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!url||!key)throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required');
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const providers=[
 {name:'groq',key:'AI_KEY_1',url:'https://api.groq.com/openai/v1/chat/completions',model:process.env.GROQ_MODEL||'llama-3.3-70b-versatile'},
 {name:'openrouter',key:'AI_KEY_2',url:'https://openrouter.ai/api/v1/chat/completions',model:process.env.OPENROUTER_MODEL||'openai/gpt-4o-mini'},
 {name:'gemini',key:'AI_KEY_3',url:'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',model:process.env.GEMINI_MODEL||'gemini-2.0-flash'},
 {name:'claude',key:'AI_KEY_4',url:process.env.AI_PROVIDER_4_URL||'https://api.anthropic.com/v1/messages',model:process.env.AI_PROVIDER_4_MODEL||'claude-3-5-sonnet-latest'},
 {name:'provider5',key:'AI_KEY_5',url:process.env.AI_PROVIDER_5_URL||'https://api.deepseek.com/chat/completions',model:process.env.AI_PROVIDER_5_MODEL||'deepseek-chat'}
];
async function ask(messages){
 const errors=[];
 for(const p of providers){const token=process.env[p.key];if(!token){errors.push(p.name+': key missing');continue;}
  try{const claude=p.name==='claude';const headers=claude?{'x-api-key':token,'anthropic-version':'2023-06-01','Content-Type':'application/json'}:{Authorization:'Bearer '+token,'Content-Type':'application/json'};
   const body=claude?{model:p.model,max_tokens:4096,system:messages.find(m=>m.role==='system')?.content||'',messages:messages.filter(m=>m.role!=='system')}:{model:p.model,messages,temperature:0.2};
   const res=await fetch(p.url,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(60000)});
   if(!res.ok){errors.push(p.name+': HTTP '+res.status);continue;}
   const data=await res.json();const output=claude?(data.content||[]).map(x=>x.text||'').join('\n'):data.choices?.[0]?.message?.content;
   if(output)return {output,provider:p.name};errors.push(p.name+': empty response');
  }catch(e){errors.push(p.name+': '+String(e));}
 }
 throw new Error('Provider failover exhausted: '+errors.join(' | '));
}
async function processTask(task){
 const {data:claimed,error}=await db.from('tasks').update({status:'running',updated_at:new Date().toISOString()}).eq('id',task.id).eq('status','queued').select().maybeSingle();
 if(error)throw error;if(!claimed)return;
 try{
  const result=await ask([
   {role:'system',content:'You are the execution worker of a private AI company. Complete the task as far as possible in this text-based worker. Return concrete deliverables, decisions, code snippets only when requested, tests to run and remaining blockers. Never claim you deployed, executed or changed external systems unless this worker actually did so.'},
   {role:'user',content:'Task: '+claimed.title+'\nRequirements: '+claimed.description+'\nInitial agent plan: '+(claimed.result||'No plan')}
  ]);
  const final='Completed by background worker using '+result.provider+'.\n\n'+result.output;
  const {error:updateError}=await db.from('tasks').update({status:'completed',result:final,updated_at:new Date().toISOString()}).eq('id',claimed.id);
  if(updateError)throw updateError;
  process.stdout.write('Completed task '+claimed.id+'\n');
 }catch(e){await db.from('tasks').update({status:'failed',result:'Worker error: '+String(e),updated_at:new Date().toISOString()}).eq('id',claimed.id);process.stderr.write('Task '+claimed.id+' failed: '+String(e)+'\n');}
}
let stopping=false;process.on('SIGTERM',()=>stopping=true);process.on('SIGINT',()=>stopping=true);
process.stdout.write('AI Company task worker started\n');
while(!stopping){
 try{const {data,error}=await db.from('tasks').select('*').eq('status','queued').order('created_at',{ascending:true}).limit(1);if(error)throw error;if(data?.[0])await processTask(data[0]);else await new Promise(r=>setTimeout(r,5000));}
 catch(e){process.stderr.write('Worker loop: '+String(e)+'\n');await new Promise(r=>setTimeout(r,10000));}
}
process.stdout.write('AI Company task worker stopped\n');
