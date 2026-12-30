import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {config} from '../src/content.mjs';
const source=fs.readFileSync(new URL('../assets/visitor.js',import.meta.url),'utf8');
function harness({choice,navigator={},statuses=[202]}={}){
 const key='talha-visitor-alert-consent-discord-noip',store=new Map(choice?[[key,choice]]:[]),calls=[],timers=[],nodes=[];
 const node=()=>{const n={children:[],append(...parts){this.children.push(...parts)},prepend(...parts){this.children.unshift(...parts)},setAttribute(){},addEventListener(){},focus(){}};nodes.push(n);return n};
 const footer=node(),document={querySelector:()=>footer,createElement:node,createTextNode:s=>s,dispatchEvent(){}};
 vm.runInNewContext(source,{window:{TALHA_CONTENT:{config}},navigator,document,location:{pathname:'/about/'},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},fetch:async(u,o)=>{calls.push(JSON.parse(o.body));const status=statuses.shift()??202;return {ok:status>=200&&status<300,status}},setTimeout:fn=>{timers.push(fn);return timers.length},clearTimeout(){},CustomEvent:class{}});
 return {calls,timers,nodes,store,key};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('default-on page alerts, no IP and no duplicate after successful send',async()=>{
 const h=harness();await tick();assert.equal(h.calls.length,1);assert.equal(h.calls[0].allowIp,false);assert.equal(h.calls[0].path,'/about/');
 h.nodes.find(n=>n.textContent==='Save choices').onclick();await tick();assert.equal(h.calls.length,1);
});
test('transient failure retries, success stops retrying',async()=>{
 const h=harness({statuses:[502,202]});await tick();assert.equal(h.timers.length,1);await h.timers.shift()();await tick();assert.equal(h.calls.length,2);assert.equal(h.timers.length,0);
});
test('existing opt-out, DNT and GPC are respected',async()=>{
 for(const opts of [{choice:'no'},{navigator:{doNotTrack:'1'}},{navigator:{globalPrivacyControl:true}}]){const h=harness(opts);await tick();assert.equal(h.calls.length,0)}
});
