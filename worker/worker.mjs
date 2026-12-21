import {createClient} from '@supabase/supabase-js';
import JSZip from 'jszip';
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
async function packageTaskProject(ownerId,task){
 const generated=await ask([
  {role:'system',content:'You are an autonomous multi-file software builder. Return ONLY JSON with name and files:[{path,content}]. Generate a coherent small project with real implementation, README and tests when relevant. No markdown, secrets, env files, binaries, node_modules, .git or placeholders. Max 30 files.'},
  {role:'user',content:'Build the deliverable for this task. Title: '+task.title+'\nRequirements: '+task.description+'\nCreate the actual source project, not just a plan.'}
 ]);
 const match=generated.output.match(/\{[\s\S]*\}/);if(!match)throw new Error('Project generator did not return JSON');
 const project=JSON.parse(match[0]);if(!Array.isArray(project.files)||project.files.length<1||project.files.length>30)throw new Error('Generated project must contain 1-30 files');
 const zip=new JSZip(),paths=[];let total=0;
 for(const file of project.files){
  const path=String(file.path??'').replace(/\\/g,'/'),parts=path.split('/');
  if(!path||path.startsWith('/')||/^[A-Za-z]:/.test(path)||parts.some(p=>!p||p==='.'||p==='..')||parts.some(p=>['.git','node_modules'].includes(p))||/^(.env|.*\.pem|.*\.key)$/i.test(path))throw new Error('Unsafe generated path rejected: '+path);
  const content=String(file.content??'');if(content.length>300000)throw new Error('Generated file exceeds 300KB: '+path);
  total+=Buffer.byteLength(content);if(total>3000000)throw new Error('Generated project exceeds 3MB');
  zip.file(path,content);paths.push(path);
 }
 const review=await ask([
  {role:'system',content:'You are the independent security reviewer. Review generated source for hardcoded secrets, unsafe file paths, injection, missing auth and test gaps. Do not claim execution or compilation.'},
  {role:'user',content:'Task: '+task.title+'\nFiles: '+paths.join('\n')+'\n'+project.files.map(f=>'FILE '+f.path+'\n'+String(f.content).slice(0,8000)).join('\n\n')}
 ]);
 zip.file('AI-COMPANY-REVIEW.txt','Provider: '+generated.provider+'\nIndependent reviewer: '+review.provider+'\n\n'+review.output+'\n\nThis source package was not compiled or executed by the task worker.\n');
 const archive=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:6}});
 const id=crypto.randomUUID(),storagePath=ownerId+'/tasks/'+task.id+'/'+id+'.zip';
 const {error:uploadError}=await db.storage.from('company-files').upload(storagePath,archive,{contentType:'application/zip',upsert:false});if(uploadError)throw uploadError;
 const {data:record,error:recordError}=await db.from('company_artifacts').insert({id,owner_id:ownerId,task_id:task.id,name:String(project.name||task.title)+'.zip',kind:'task_source_zip',storage_path:storagePath,mime_type:'application/zip',size_bytes:archive.length}).select().single();if(recordError)throw recordError;
 return {artifact:record,files:paths,provider:generated.provider,review:review.output};
}
async function storeChatMessage(ownerId,senderName,content){
 const {error}=await db.from('messages').insert({owner_id:ownerId,room_id:'company',sender_id:senderName.toLowerCase().replace(/[^a-z0-9]+/g,'-'),sender_name:senderName,content,kind:'agent'});
 if(error)throw error;
}
async function processTask(task){
 const {data:claimed,error}=await db.from('tasks').update({status:'running',updated_at:new Date().toISOString()}).eq('id',task.id).eq('status','queued').select().maybeSingle();
 if(error)throw error;if(!claimed)return;
 try{await storeChatMessage(claimed.owner_id,'Background Worker','Started task: '+claimed.title+'\\nTask ID: '+claimed.id+'. You can continue chatting.');}catch(e){process.stderr.write('Could not post task start: '+String(e)+'\\n');}
 try{
  const result=await ask([
   {role:'system',content:'You are the execution worker of a private AI company. Complete the task as far as possible in this text-based worker. Return concrete deliverables, decisions, code snippets only when requested, tests to run and remaining blockers. Never claim you deployed, executed or changed external systems unless this worker actually did so.'},
   {role:'user',content:'Task: '+claimed.title+'\\nRequirements: '+claimed.description+'\\nInitial agent plan: '+(claimed.result||'No plan')}
  ]);
  const review=await ask([
   {role:'system',content:'You are the independent Security and Quality Reviewer. Review the proposed deliverable for security flaws, missing requirements, false claims and test gaps. Return actionable findings. Do not approve unsafe assumptions.'},
   {role:'user',content:'Task: '+claimed.title+'\\nProposed deliverable:\\n'+result.output}
  ]);
  let projectResult=null;
  if(/\\b(build|create|generate|develop|implement|make)\\b.*\\b(app|website|project|code|script|tool|api|bot|software)\\b/i.test(claimed.title+' '+claimed.description)){
   projectResult=await packageTaskProject(claimed.owner_id,claimed);
  }
  const final='Completed by background worker using '+result.provider+'.\\n\\n'+result.output+'\\n\\nIndependent review ('+review.provider+'):\\n'+review.output+(projectResult?'\\n\\nSource ZIP artifact: '+projectResult.artifact.id+'\\nFiles: '+projectResult.files.join(', ')+'\\nProject provider: '+projectResult.provider+'\\nProject review: '+projectResult.review:'');
  const {error:updateError}=await db.from('tasks').update({status:'completed',result:final,updated_at:new Date().toISOString()}).eq('id',claimed.id);
  if(updateError)throw updateError;
  process.stdout.write('Completed task '+claimed.id+'\n');
 }catch(e){
  const failure='Background task failed: '+String(e);
  await db.from('tasks').update({status:'failed',result:failure,updated_at:new Date().toISOString()}).eq('id',claimed.id);
  try{await storeChatMessage(claimed.owner_id,'Background Worker','Task failed: '+claimed.title+'\\n'+failure);}catch{}
  process.stderr.write('Task '+claimed.id+' failed: '+String(e)+'\\n');
 }
}
async function backupDueOwners(){
 const ownerSet=new Set();
 for(const table of ['agents','tasks','messages']){
  const {data,error}=await db.from(table).select('owner_id').not('owner_id','is',null).limit(10000);
  if(error)throw error;for(const row of data??[])if(row.owner_id)ownerSet.add(row.owner_id);
 }
 for(const owner of ownerSet){
  const {data:latest,error:latestError}=await db.from('company_backups').select('created_at').eq('owner_id',owner).order('created_at',{ascending:false}).limit(1).maybeSingle();
  if(latestError)throw latestError;
  if(latest&&Date.now()-new Date(latest.created_at).getTime()<24*60*60*1000)continue;
  const snapshot={schema_version:1,created_at:new Date().toISOString()};
  for(const table of ['agents','messages','tasks','agent_votes','agent_memories']){
   const {data,error}=await db.from(table).select('*').eq('owner_id',owner);if(error)throw error;snapshot[table]=data??[];
  }
  const bytes=Buffer.from(JSON.stringify(snapshot));const path=owner+'/backups/auto-'+Date.now()+'.json';
  const {error:uploadError}=await db.storage.from('company-files').upload(path,bytes,{contentType:'application/json',upsert:false});if(uploadError)throw uploadError;
  const {error:recordError}=await db.from('company_backups').insert({owner_id:owner,storage_path:path,size_bytes:bytes.length});if(recordError)throw recordError;
  process.stdout.write('Created daily backup for owner '+owner+'\\n');
 }
}
let stopping=false,lastBackupCheck=0,lastHeartbeat=0;process.on('SIGTERM',()=>stopping=true);process.on('SIGINT',()=>stopping=true);
process.stdout.write('AI Company task worker started\n');
while(!stopping){
 try{if(Date.now()-lastHeartbeat>30000){const {error:heartbeatError}=await db.from('company_worker_heartbeats').upsert({worker_name:'task-worker',last_seen:new Date().toISOString(),status:'online',details:{pid:process.pid}},{onConflict:'worker_name'});if(heartbeatError)throw heartbeatError;lastHeartbeat=Date.now();}if(Date.now()-lastBackupCheck>60000){lastBackupCheck=Date.now();await backupDueOwners();}const {data,error}=await db.from('tasks').select('*').eq('status','queued').order('created_at',{ascending:true}).limit(1);if(error)throw error;if(data?.[0])await processTask(data[0]);else await new Promise(r=>setTimeout(r,5000));}
 catch(e){process.stderr.write('Worker loop: '+String(e)+'\n');await new Promise(r=>setTimeout(r,10000));}
}
process.stdout.write('AI Company task worker stopped\n');
