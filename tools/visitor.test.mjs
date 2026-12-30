import test from 'node:test';
import assert from 'node:assert/strict';
import {handle,maskIp} from '../visitor/worker.mjs';
const env={SITE_ORIGIN:'https://talhahabib.com',IP_MODE:'off',BOT_TOKEN:'test-token',CHAT_ID:'test-chat',VISIT_LIMIT:{limit:async()=>({success:true})},GLOBAL_LIMIT:{limit:async()=>({success:true})}};
const req=(body={path:'/playbook/entity-fifo/',allowIp:false},headers={})=>new Request('https://worker.example/visit',{method:'POST',headers:{Origin:env.SITE_ORIGIN,'Content-Type':'text/plain','CF-Connecting-IP':'192.0.2.12',...headers},body:JSON.stringify(body)});
test('allowed alert includes path, excludes IP by default',async()=>{let sent;const r=await handle(req(),env,async(url,opt)=>{sent=JSON.parse(opt.body);return new Response(null,{status:200})});assert.equal(r.status,204);assert.match(sent.text,/entity-fifo/);assert(!sent.text.includes('192.0.2.12'))});
test('full IP requires enabled server and explicit opt in',async()=>{let sent;await handle(req({path:'/',allowIp:true}),{...env,IP_MODE:'full'},async(u,o)=>{sent=JSON.parse(o.body);return new Response()});assert.match(sent.text,/192\.0\.2\.12/);assert.equal(maskIp('192.0.2.12'),'192.0.2.0/24')});
test('rejects other origins, bad paths, opt-out and rate limits',async()=>{const never=()=>{throw Error('Unexpected send')};assert.equal((await handle(req({}, {Origin:'https://other.example'}),env,never)).status,403);assert.equal((await handle(req({path:'/bad?secret'}),env,never)).status,400);assert.equal((await handle(req({}, {DNT:'1'}),env,never)).status,204);assert.equal((await handle(req(),{...env,GLOBAL_LIMIT:{limit:async()=>({success:false})}},never)).status,429)});

test('Discord private webhook with mention suppression',async()=>{let sent;const endpoint='https://discord.com/api/webhooks/123456/test-token';const r=await handle(req(),{...env,NOTIFY_PROVIDER:'discord',DISCORD_WEBHOOK_URL:endpoint},async(url,opt)=>{assert.equal(url,endpoint);sent=JSON.parse(opt.body);return new Response(null,{status:204})});assert.equal(r.status,204);assert.match(sent.content,/entity-fifo/);assert.deepEqual(sent.allowed_mentions,{parse:[]});assert(!sent.content.includes('192.0.2.12'))});
test('Resend authenticated email',async()=>{let sent;const r=await handle(req(),{...env,NOTIFY_PROVIDER:'resend',RESEND_API_KEY:'test-key',EMAIL_FROM:'alerts@example.com',EMAIL_TO:'me@example.com'},async(url,opt)=>{assert.equal(url,'https://api.resend.com/emails');assert.equal(opt.headers.Authorization,'Bearer test-key');sent=JSON.parse(opt.body);return new Response()});assert.equal(r.status,204);assert.deepEqual(sent.to,['me@example.com']);assert.match(sent.text,/entity-fifo/)});
test('missing or invalid destination rejected',async()=>{assert.equal((await handle(req(),{...env,NOTIFY_PROVIDER:'discord',DISCORD_WEBHOOK_URL:'https://example.com/hook'},()=>{throw Error('unexpected')})).status,503)});

test('queue accepts visit durably before delivery',async()=>{
 let queued;
 const r=await handle(req(),{...env,VISIT_QUEUE:{send:async v=>{queued=v}}},()=>{throw Error('must not send inline')});
 assert.equal(r.status,202);assert.match(queued.text,/entity-fifo/);assert(!queued.text.includes('192.0.2.'));
});
test('queue only acknowledges delivered batches; retries failed deliveries',async()=>{
 const {consume}=await import('../visitor/worker.mjs');
 let ack=0,retry=0,calls=0;
 const messages=['first','second'].map(text=>({body:{text},ack:()=>ack++,retry:()=>retry++}));
 const discord={...env,NOTIFY_PROVIDER:'discord',DISCORD_WEBHOOK_URL:'https://discord.com/api/webhooks/123/test'};
 await consume({messages},discord,async(u,o)=>{calls++;assert.match(JSON.parse(o.body).content,/first\n\nsecond/);return new Response(null,{status:429})});
 assert.equal(retry,2);assert.equal(ack,0);
 await consume({messages},discord,async()=>new Response(null,{status:204}));
 assert.equal(ack,2);assert.equal(calls,1);
});
