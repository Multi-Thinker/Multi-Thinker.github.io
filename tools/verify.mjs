import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {routePages,origin} from '../src/content.mjs';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../dist');
const names=new Set(routePages.map(p=>p.path));
for(const p of routePages){
 const html=await fs.readFile(path.join(root,p.path,'index.html'),'utf8');
 assert(html.includes('<link rel="canonical" href="'+origin+p.path+'">'));
 assert(html.includes('<h1 id="th-title">'));assert(html.includes('id="th-detail"'));
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
 assert(graph['@graph'].some(x=>x['@type']==='Person'));
 const og=html.match(/property="og:image" content="([^"]+)"/)[1].replace(origin,'');
 const png=await fs.readFile(path.join(root,og));assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);
 for(const [,href] of html.matchAll(/href="(\/[^"#]+)"/g)){
  if(href.endsWith('/'))assert(names.has(href),'Missing page '+href);
  else await fs.access(path.join(root,href));
 }
}
const data=await fs.readFile(path.join(root,'assets/portrait-data.js'),'utf8');
assert.equal(Buffer.from(data.match(/"th-portrait-data":\s*"([^"]+)"/)[1],'base64').length/12,108000);
assert.equal(Buffer.from(data.match(/"th-index-data":\s*"([^"]+)"/)[1],'base64').length/6,27500);
assert.equal((await fs.readFile(path.join(root,'CNAME'),'utf8')).trim(),'talhahabib.com');
console.log('PASS: '+routePages.length+' routes, links, unique canonical URLs, schema, OGP dimensions, portrait and CNAME.');
