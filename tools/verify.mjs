import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {routePages,origin,config} from '../src/content.mjs';
const root=fileURLToPath(new URL('../dist/',import.meta.url)), names=new Set(routePages.map(p=>p.path));
assert.equal(names.size,routePages.length);
for(const p of routePages){
 const html=await fs.readFile(path.join(root,p.path,'index.html'),'utf8');
 assert(html.includes('<link rel="canonical" href="'+origin+p.path+'">'));
 for(const [name,value] of Object.entries({'google-site-verification':config.searchVerification.google,'msvalidate.01':config.searchVerification.bing}))if(value)assert(html.includes('<meta name="'+name+'" content="'+value+'">'));
 assert(html.includes('/assets/analytics.')&&!html.includes('src="https://www.googletagmanager.com/'),'GA4 must not load directly');
 assert(html.includes('<h1 id="th-title">'));assert(html.includes('id="th-detail"'));
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph'];
 assert(graph.some(x=>x['@type']==='Person'));
 const og=html.match(/property="og:image" content="([^"]+)"/)[1].replace(origin,'');
 const png=await fs.readFile(path.join(root,og));assert.equal(png.readUInt32BE(16),config.og.width);assert.equal(png.readUInt32BE(20),config.og.height);
 if(p.type==='article'||p.type==='case')assert(html.includes('<img src="'+og+'"'),'Missing inline cover '+p.path);
 if(p.type==='article'){const article=graph.find(x=>x['@type']==='Article');assert(article.datePublished&&article.dateModified&&article.author&&article.image);assert(html.includes('<time datetime='));}
 for(const [,href] of html.matchAll(/(?:href|src)="(\/[^"#]+)"/g)){if(href.endsWith('/'))assert(names.has(href),'Missing page '+href);else await fs.access(path.join(root,href))}
 assert(!html.includes('/assets/portrait-data.js'));assert(!/<a[^>]*aria-pressed=/.test(html),'Invalid ARIA on link '+p.path);
}
const source=await fs.readFile(new URL('../src/portrait.bin.gz',import.meta.url));const raw=gunzipSync(source);
assert.equal(raw.readUInt32LE(0)/12,108000);assert.equal(raw.readUInt32LE(8)/6,27500);
assert.equal(createHash('sha256').update(raw).digest('hex'),(await fs.readFile(new URL('../src/portrait.sha256',import.meta.url),'utf8')).trim());
const files=await fs.readdir(path.join(root,'assets'));const zip=files.find(n=>/^portrait\.bin\.[\da-f]+\.gz$/.test(n)),bin=files.find(n=>/^portrait\.[\da-f]+\.bin$/.test(n));
assert.deepEqual(gunzipSync(await fs.readFile(path.join(root,'assets',zip))),raw);
assert.deepEqual(await fs.readFile(path.join(root,'assets',bin)),raw);
for(const file of ['sitemap.xml','robots.txt','llms.txt','feed.xml'])assert((await fs.readFile(path.join(root,file),'utf8')).length>0);
const sitemap=await fs.readFile(path.join(root,'sitemap.xml'),'utf8');assert.equal([...sitemap.matchAll(/<loc>/g)].length,names.size);
assert.equal((await fs.readFile(path.join(root,'CNAME'),'utf8')).trim(),new URL(origin).hostname);
console.log('PASS: '+routePages.length+' routes, links, canonical URLs, schema, inline covers, OGP dimensions, bit-exact portrait/mesh, sitemap and CNAME.');
