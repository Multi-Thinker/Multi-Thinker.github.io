// This endpoint is separate from GitHub Pages. No token or visitor IP is stored in the static site.
const allowedPath=/^\/(?:[a-z0-9-]+\/)*$/;
const clean=(s,max=80)=>String(s??'Unknown').replace(/[\r\n\u0000-\u001f]/g,' ').slice(0,max);
export function maskIp(ip){
 if(!ip)return 'Unavailable';
 if(/^\d{1,3}(\.\d{1,3}){3}$/.test(ip))return ip.split('.').slice(0,3).join('.')+'.0/24';
 if(/^[0-9a-f:]+$/i.test(ip)){const sides=ip.split('::');if(sides.length>2)return 'Unavailable';const left=sides[0]?sides[0].split(':'):[],right=sides[1]?sides[1].split(':'):[];const groups=sides.length===2?[...left,...Array(Math.max(0,8-left.length-right.length)).fill('0'),...right]:left;if(groups.length===8&&groups.every(g=>/^[0-9a-f]{1,4}$/i.test(g)))return groups.slice(0,3).join(':')+'::/48';}
 return 'Unavailable'
}
function destination(env,text){
 const provider=env.NOTIFY_PROVIDER||'telegram';
 if(provider==='telegram'&&env.BOT_TOKEN&&env.CHAT_ID)return ['https://api.telegram.org/bot'+env.BOT_TOKEN+'/sendMessage',{}, {chat_id:env.CHAT_ID,text,link_preview_options:{is_disabled:true}}];
 if(provider==='discord'&&/^https:\/\/discord\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(env.DISCORD_WEBHOOK_URL||''))return [env.DISCORD_WEBHOOK_URL,{}, {content:text,allowed_mentions:{parse:[]}}];
 if(provider==='resend'&&env.RESEND_API_KEY&&env.EMAIL_FROM&&env.EMAIL_TO)return ['https://api.resend.com/emails',{Authorization:'Bearer '+env.RESEND_API_KEY},{from:env.EMAIL_FROM,to:[env.EMAIL_TO],subject:'talhahabib.com — new visit',text}];
 return null
}
export async function handle(request,env,send=fetch){
 const origin=request.headers.get('Origin');
 const headers={'Access-Control-Allow-Origin':env.SITE_ORIGIN,'Vary':'Origin','Cache-Control':'no-store'};
 const response=(status)=>new Response(null,{status,headers});
 if(new URL(request.url).pathname!=='/visit'||origin!==env.SITE_ORIGIN)return response(403);
 if(request.method!=='POST')return response(405);
 if(request.headers.get('DNT')==='1'||request.headers.get('Sec-GPC')==='1')return response(204);
 if(!destination(env,'')||!env.VISIT_LIMIT||!env.GLOBAL_LIMIT)return response(503);
 if(!request.headers.get('Content-Type')?.startsWith('text/plain'))return response(415);
 if(Number(request.headers.get('Content-Length')||0)>512)return response(413);
 const reader=request.body?.getReader();if(!reader)return response(400);
 let chunks=[],size=0;try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>512){await reader.cancel();return response(413)}chunks.push(value)}}catch{return response(400)}
 let body;try{body=JSON.parse(await new Blob(chunks).text())}catch{return response(400)}
 if(!body||typeof body.path!=='string'||body.path.length>180||!allowedPath.test(body.path))return response(400);
 const ip=request.headers.get('CF-Connecting-IP')||'unknown';
 const userKey=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip))),x=>x.toString(16).padStart(2,'0')).join('');
 const [per,global]=await Promise.all([env.VISIT_LIMIT.limit({key:userKey}),env.GLOBAL_LIMIT.limit({key:'visits'})]);if(!per.success||!global.success)return response(429);
 const cf=request.cf||{},location=clean(cf.country, 2);
 const mode=env.IP_MODE==='full'&&body.allowIp===true?'full':env.IP_MODE==='masked'&&body.allowIp===true?'masked':'off';
 const text=['talhahabib.com — visit',body.path,'Approximate country: '+location,mode==='off'?'':('IP: '+(mode==='full'?clean(ip):maskIp(ip))),new Date().toISOString()].filter(Boolean).join('\n');
 try{
  if(env.VISIT_QUEUE){await env.VISIT_QUEUE.send({text});return response(202)}
  const delivered=await deliver(env,text,send);
  return response(delivered.ok?204:502)
 }catch{return response(502)}
}
async function deliver(env,text,send){
 const [url,auth,payload]=destination(env,text);
 return send(url,{method:'POST',headers:{'Content-Type':'application/json',...auth},body:JSON.stringify(payload)});
}
export async function consume(batch,env,send=fetch){
 // Group small batches into one Discord message, preserving every visit.
 const messages=batch.messages;
 const max=1800;
 let group=[],length=0;
 async function flush(){
  if(!group.length)return;
  try{
   const result=await deliver(env,group.map(m=>m.body.text).join('\n\n'),send);
   if(result.ok){for(const m of group)m.ack()}
   else{
    const delay=result.status===429?Math.max(5,Math.ceil(Number(result.headers.get('Retry-After'))||30)):60;
    for(const m of group)m.retry({delaySeconds:Math.min(delay,3600)});
   }
  }catch{for(const m of group)m.retry({delaySeconds:60})}
  group=[];length=0;
 }
 for(const m of messages){
  if(length+m.body.text.length+2>max)await flush();
  group.push(m);length+=m.body.text.length+2;
 }
 await flush();
}
export default {fetch(request,env){return handle(request,env)},queue(batch,env){return consume(batch,env)}};
