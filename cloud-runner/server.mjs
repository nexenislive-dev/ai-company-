import http from 'node:http';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
const PORT=Number(process.env.PORT||8787),TOKEN=process.env.CLOUD_RUNNER_TOKEN||'',ROOT=process.env.WORKSPACE_ROOT||'/data/workspaces';
const ALLOW=new Set(['lodash','dayjs','zod','uuid','date-fns','nanoid','marked','yaml']);
await mkdir(ROOT,{recursive:true});
function send(res,status,data){res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(data));}
function run(cmd,args,timeout=90000){return new Promise((resolve,reject)=>{const p=spawn(cmd,args,{stdio:['ignore','pipe','pipe'],timeout});let out='',err='';p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>err+=d);p.on('error',reject);p.on('close',code=>code===0?resolve({out,err}):reject(new Error((err||out||'Command failed').slice(-3000))));});}
async function body(req){let raw='';for await(const part of req){raw+=part;if(raw.length>16000)throw new Error('Request too large');}return raw?JSON.parse(raw):{};}
function workspace(owner){if(!/^[0-9a-f-]{36}$/i.test(owner))throw new Error('Invalid owner id');return path.join(ROOT,owner);}
const server=http.createServer(async(req,res)=>{
 if(req.url==='/health'&&req.method==='GET')return send(res,200,{ok:true,service:'cloud-module-runner'});
 if(!TOKEN||req.headers.authorization!=='Bearer '+TOKEN)return send(res,401,{error:'Unauthorized'});
 try{
  const data=await body(req),owner=String(data.owner_id||''),dir=workspace(owner);await mkdir(dir,{recursive:true});
  if(req.url==='/modules/list'&&req.method==='POST'){
   try{const pkg=JSON.parse(await readFile(path.join(dir,'package.json'),'utf8'));return send(res,200,{ok:true,modules:pkg.dependencies||{}});}catch{return send(res,200,{ok:true,modules:{}});}
  }
  if((req.url==='/modules/install'||req.url==='/modules/delete')&&req.method==='POST'){
   const name=String(data.package||'');if(!ALLOW.has(name))return send(res,403,{error:'Package is not on the cloud module allowlist',allowlist:[...ALLOW]});
   const command=req.url.endsWith('install')?'install':'uninstall';
   const args=[command,'--ignore-scripts','--no-audit','--no-fund','--no-save','--prefix',dir,name];
   const result=await run('npm',args,90000);return send(res,200,{ok:true,action:command,package:name,log:(result.out+'\n'+result.err).slice(-4000)});
  }
  return send(res,404,{error:'Not found'});
 }catch(e){return send(res,400,{error:e instanceof Error?e.message:String(e)});}
});
server.listen(PORT,'0.0.0.0',()=>process.stdout.write('Cloud module runner listening on '+PORT+'\n'));
