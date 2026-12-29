import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {config} from '../src/content.mjs';

const source=fs.readFileSync(new URL('../assets/analytics.js',import.meta.url),'utf8');
function harness(navigator={}){
 const listeners={},scripts=[];
 const window={TALHA_CONTENT:{config,page:{type:'article'}}};
 const document={referrer:'https://chatgpt.com/c/private?token=secret',visibilityState:'visible',addEventListener:(name,fn)=>listeners[name]=fn,createElement:()=>({}),head:{append:node=>scripts.push(node)}};
 const location={origin:'https://talhahabib.com',pathname:'/playbook/entity-fifo/'};
 vm.runInNewContext(source,{window,document,navigator,location,URL,setTimeout:()=>1,clearTimeout:()=>{}});
 const grant=allow=>listeners['talha:analytics-consent']?.({detail:allow});
 const events=()=>Array.from(window.dataLayer||[],args=>Array.from(args)).filter(a=>a[0]==='event');
 const click=(properties)=>listeners.click?.({target:{closest:()=>({dataset:{},matches:()=>false,...properties})}});
 return {window,grant,events,scripts,click};
}
test('no third-party load until analytics opt-in; once granted, only safe page/referrer are sent',()=>{
 const h=harness();
 h.grant(false);assert.equal(h.scripts.length,0);assert.equal(h.events().length,0);
 h.grant(true);assert.equal(h.scripts.length,1);assert.equal(h.events()[0][1],'page_view');
 assert.equal(h.events()[0][2].page_referrer,'https://chatgpt.com/');assert.equal(h.events()[0][2].page_location,'https://talhahabib.com/playbook/entity-fifo/');
 h.grant(true);assert.equal(h.scripts.length,1);
});
test('only explicit allowlisted link categories; after revocation no further custom events',()=>{
 const h=harness();h.grant(true);
 h.click({matches:s=>s==='a[href]',getAttribute:()=>config.links.calendly.href});
 assert.equal(h.events().at(-1)[1],'meeting_click');
 h.grant(false);const n=h.events().length;
 h.click({matches:s=>s==='a[href]',getAttribute:()=>config.links.github.href});
 assert.equal(h.events().length,n);assert.equal(h.window['ga-disable-'+config.analytics.measurementId],true);
});
test('global privacy control and do-not-track prevent GA loading',()=>{
 for(const n of [{globalPrivacyControl:true},{doNotTrack:'1'}]){const h=harness(n);h.grant(true);assert.equal(h.scripts.length,0);assert.equal(h.events().length,0)}
});
