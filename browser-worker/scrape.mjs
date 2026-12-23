import { createRequire } from 'node:module';
const require = createRequire('/tmp/browser/package.json');
const { chromium } = require('playwright');
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { readFile, writeFile } from 'node:fs/promises';

const input = JSON.parse(await readFile('/tmp/browser-job.json', 'utf8'));
const urlText = String(input.url || '');
const forbiddenQuery = /(?:^|[?&])(token|access_token|api[_-]?key|secret|password|session|signature|auth)=/i;
function privateV4(ip) {
  const n=ip.split('.').map(Number);
  if(n.length!==4||n.some(x=>!Number.isInteger(x)||x<0||x>255)) return true;
  return n[0]===0||n[0]===10||n[0]===127||n[0]>=224||
    (n[0]===169&&n[1]===254)||(n[0]===172&&n[1]>=16&&n[1]<=31)||
    (n[0]===192&&(n[1]===168||n[1]===0))||
    (n[0]===198&&(n[1]===18||n[1]===19))||
    (n[0]===100&&n[1]>=64&&n[1]<=127);
}
function privateV6(ip) {
  const x=ip.toLowerCase();
  return x==='::'||x==='::1'||x.startsWith('fc')||x.startsWith('fd')||
    x.startsWith('fe8')||x.startsWith('fe9')||x.startsWith('fea')||
    x.startsWith('feb')||x.startsWith('ff')||x.startsWith('::ffff:')||
    x.startsWith('2001:db8')||!x.startsWith('2')&&!x.startsWith('3');
}
async function assertPublic(raw) {
  const u=new URL(raw);
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password) throw new Error('Only public HTTP(S) URLs without embedded credentials are allowed.');
  if(forbiddenQuery.test(u.search)) throw new Error('URLs containing credential-like query parameters are blocked.');
  const host=u.hostname.toLowerCase();
  if(host==='localhost'||host.endsWith('.localhost')||host.endsWith('.local')||host.endsWith('.internal')||host==='metadata.google.internal') throw new Error('Local and metadata hosts are blocked.');
  if(isIP(host)===4) { if(privateV4(host)) throw new Error('Private or reserved IP address blocked.'); }
  else if(isIP(host)===6) { if(privateV6(host)) throw new Error('Private or reserved IPv6 address blocked.'); }
  else {
    const resolved=await lookup(host,{all:true,verbatim:true});
    if(!resolved.length||resolved.some(x=>x.family===4?privateV4(x.address):privateV6(x.address))) throw new Error('Host resolves to a private or reserved IP.');
  }
  return u;
}

let browser;
try {
  const initial=await assertPublic(urlText);
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-sync','--disable-extensions','--disable-features=Translate,MediaRouter']});
  const context=await browser.newContext({javaScriptEnabled:true,acceptDownloads:false,serviceWorkers:'block',locale:'en-US',timezoneId:'UTC',viewport:{width:1365,height:900}});
  const page=await context.newPage();
  page.setDefaultNavigationTimeout(30000);page.setDefaultTimeout(8000);
  let requestCount=0,blocked=0;
  await page.route('**/*',async route=>{
    requestCount++;
    if(requestCount>120){blocked++;return route.abort();}
    const req=route.request(),type=req.resourceType();
    if(['image','media','font','websocket'].includes(type)){blocked++;return route.abort();}
    try { await assertPublic(req.url()); return route.continue(); }
    catch { blocked++; return route.abort(); }
  });
  const response=await page.goto(initial.href,{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForTimeout(1200);
  const responseHeaders=response?await response.allHeaders():{};
  const networkIssues=[];
  page.on('requestfailed',req=>{if(networkIssues.length<80)networkIssues.push({url:req.url().slice(0,500),reason:String(req.failure()?.errorText??'request failed').slice(0,180)});});
  const result=await page.evaluate(()=>{
    const clean=s=>(s||'').replace(/\\s+/g,' ').trim();
    const title=clean(document.title);
    const description=clean(document.querySelector('meta[name="description"]')?.getAttribute('content')||document.querySelector('meta[property="og:description"]')?.getAttribute('content')||'');
    const headings=[...document.querySelectorAll('h1,h2,h3')].slice(0,80).map(x=>({level:Number(x.tagName.slice(1)),text:clean(x.textContent)})).filter(x=>x.text);
    const text=clean(document.body?.innerText||'').slice(0,180000);
    const links=[...document.querySelectorAll('a[href]')].slice(0,400).map(a=>({url:a.href,text:clean(a.innerText||a.getAttribute('aria-label')||'').slice(0,180)})).filter(x=>/^https?:/.test(x.url));
    const metadata=[...document.querySelectorAll('meta[name],meta[property]')].slice(0,60).map(m=>({name:m.getAttribute('name')||m.getAttribute('property'),content:clean(m.getAttribute('content')||'').slice(0,500)})).filter(x=>x.content);
    const forms=[...document.forms].slice(0,50).map(f=>({method:(f.method||'get').toLowerCase(),action:f.action||location.href,password_fields:f.querySelectorAll('input[type="password"]').length,fields:f.querySelectorAll('input,select,textarea').length}));
    const scripts=[...document.scripts].slice(0,100).map(x=>x.src).filter(Boolean);
    const mixedContent=[...document.querySelectorAll('[src],[href]')].map(x=>x.getAttribute('src')||x.getAttribute('href')).filter(x=>x&&x.startsWith('http://')).slice(0,80);
    const iframes=[...document.querySelectorAll('iframe[src]')].slice(0,40).map(x=>x.src);
    return {title,description,headings,text,links,metadata,forms,scripts,mixedContent,iframes};
  });
  const headerNames=['content-security-policy','strict-transport-security','x-content-type-options','referrer-policy','permissions-policy','cross-origin-opener-policy','cross-origin-resource-policy'];
  const securityHeaders=Object.fromEntries(headerNames.map(name=>[name,responseHeaders[name]??null]));
  const findings=[];
  if(initial.protocol==='https:'&&!securityHeaders['strict-transport-security'])findings.push({severity:'medium',title:'HSTS header missing',evidence:'HTTPS response did not include Strict-Transport-Security.'});
  if(!securityHeaders['content-security-policy'])findings.push({severity:'medium',title:'Content Security Policy missing',evidence:'No Content-Security-Policy response header was observed.'});
  if(!securityHeaders['x-content-type-options'])findings.push({severity:'low',title:'X-Content-Type-Options missing',evidence:'No nosniff response header was observed.'});
  if(!securityHeaders['referrer-policy'])findings.push({severity:'low',title:'Referrer-Policy missing',evidence:'No explicit Referrer-Policy response header was observed.'});
  if(result.mixedContent.length)findings.push({severity:'medium',title:'HTTP resources referenced by page',evidence:result.mixedContent.length+' insecure HTTP resource references were found in rendered DOM.'});
  const insecureForms=result.forms.filter(f=>initial.protocol==='https:'&&String(f.action).startsWith('http://'));
  if(insecureForms.length)findings.push({severity:'high',title:'HTTPS page contains insecure form actions',evidence:insecureForms.length+' form(s) submit to HTTP destinations.'});
  const output={ok:true,requested_url:initial.href,final_url:page.url(),http_status:response?.status()??null,...result,security_headers:securityHeaders,passive_security_findings:findings,network_issues:networkIssues,request_count:requestCount,blocked_requests:blocked,limitations:['Passive, unauthenticated review only; no login, cookies, form submission, fuzzing, exploitation or state-changing actions.','Security header and DOM checks are heuristic signals, not proof of exploitable vulnerabilities.','Images, media, fonts and WebSockets are blocked; maximum 120 network requests and 180,000 characters of page text.'],captured_at:new Date().toISOString()};
  await writeFile('/tmp/browser-result.json',JSON.stringify(output));
} catch(error) {
  await writeFile('/tmp/browser-result.json',JSON.stringify({ok:false,error:String(error).slice(0,700),captured_at:new Date().toISOString()}));
  process.exitCode=1;
} finally { if(browser) await browser.close(); }
