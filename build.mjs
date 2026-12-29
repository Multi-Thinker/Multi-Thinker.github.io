import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {origin, links, sections,routePages,config} from './src/content.mjs';
const base=path.dirname(fileURLToPath(import.meta.url)),dist=path.join(base,'dist');
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const json=v=>JSON.stringify(v).replaceAll('<','\\u003c');
const shell=await fs.readFile(path.join(base,'src/shell.html'),'utf8');
await fs.rm(dist,{recursive:true,force:true});await fs.mkdir(dist,{recursive:true});
await fs.mkdir(path.join(dist,'assets'),{recursive:true});
for(const name of ['icons','Talha-Habib-Resume.pdf','static']){const source=path.join(base,'assets',name);if(await fs.stat(source).catch(()=>null))await fs.cp(source,path.join(dist,'assets',name),{recursive:true});}
const cfg=config, a=cfg.animation, l=cfg.layout, t=cfg.typography;
function style(source){
 const colors={...cfg.palette,...cfg.shades};
 let css=source;
 for(const [key,old] of Object.entries(originalColors))css=css.replace(new RegExp(old+'(?![0-9a-fA-F])','gi'),'var(--'+key+')');
 for(const [from,to] of Object.entries({'ui-monospace,SFMono-Regular,Consolas,monospace':'var(--font-mono)','ui-monospace,monospace':'var(--font-mono)','system-ui,sans-serif':'var(--font-sans)','clamp(30px,4.7vw,53px)':'var(--font-heading)','clamp(30px,7vw,42px)':'var(--font-headingMobile)','clamp(53px,4vw,120px)':'var(--font-headingWide)','clamp(23px,3vw,34px)':'var(--font-brand)','clamp(34px,2.2vw,78px)':'var(--font-brandWide)','14px/1.65':'var(--font-body)/1.65','13px/1.6':'var(--font-article)/1.6','15px/1.4':'var(--font-articleHeading)/1.4','font-size:9px':'font-size:var(--font-control)','font-size:12px':'font-size:var(--font-nav)','max-width:2880px':'max-width:'+l.maxWidth+'px','min-height:430px':'min-height:'+l.minArtHeight+'px','min-height:365px':'min-height:'+l.mobileArtHeight+'px','minmax(365px,':'minmax('+l.mobileArtHeight+'px,'}))css=css.replaceAll(from,to);
 for(const [from,to] of Object.entries({'max-width:355px':'max-width:'+l.smallPhone+'px','max-width:665px':'max-width:'+l.compact+'px','max-width:767px':'max-width:'+l.mobileMax+'px','min-width:768px':'min-width:'+(l.mobileMax+1)+'px','max-width:1023px':'max-width:'+l.tabletMax+'px','min-width:1600px':'min-width:'+l.largeMin+'px','min-width:2560px':'min-width:'+l.ultraMin+'px'}))css=css.replaceAll(from,to);
 css=css.replaceAll('--panel:var(--panel);','');
 return ':root{'+Object.entries(colors).map(([k,v])=>'--'+k+':'+v).concat(Object.entries(t).map(([k,v])=>'--font-'+k+':'+v)).join(';')+'}\n'+css;
}
const originalColors=JSON.parse(await fs.readFile(path.join(base,'config/color-map.json'),'utf8'));
async function fingerprint(name,data){
 const ext=path.extname(name),stem=name.slice(0,-ext.length),hash=createHash('sha256').update(data).digest('hex').slice(0,12),file=stem+'.'+hash+ext;
 await fs.writeFile(path.join(dist,'assets',file),data);return '/assets/'+file
}
const runtimeAssets={};
for(const name of ['signal.css','content.css','signal.js','rail.js','analytics.js','visitor.js']){
 const src=await fs.readFile(path.join(base,'assets',name),'utf8');
 runtimeAssets[name]=await fingerprint(name,name.endsWith('.css')?style(src):src);

}
const packed=await fs.readFile(path.join(base,'src/portrait.bin.gz'));
runtimeAssets.portraitGzip=await fingerprint('portrait.bin.gz',packed);
runtimeAssets.portraitRaw=await fingerprint('portrait.bin',gunzipSync(packed));
const id=p=>p==='/'?'home':p.replace(/^\/|\/$/g,'').replaceAll('/','-');
export const urls=routePages.map(p=>p.path);
for(const page of routePages){
 const s=sections[page.section],title=page.heading||s.title, url=origin+page.path, image=origin+'/assets/og/'+id(page.path)+'.png';
 const cover=(page.type==='article'||page.type==='case')?'<figure class="article-cover"><img src="/assets/og/'+id(page.path)+'.png" width="1200" height="630" alt="'+esc(page.heading+' — '+page.description)+'" loading="lazy" decoding="async"><figcaption>'+esc(page.heading)+'</figcaption></figure>':'';
 const byline=page.type==='article'?'<p class="article-byline">By <a href="/about/">'+esc(cfg.site.name)+'</a> · <time datetime="'+esc(page.datePublished)+'">'+esc(page.datePublished)+'</time></p>':'';
 const body=byline+cover+page.body;
 const runtimePage={...page,body};
 let markup=shell.replace('<div id="th-console">','<main id="th-console">').replace(/<\/div>\s*$/,'</main>');
 markup=markup.replace(/<button type="button" class="th-brand([^"]*)" data-section="about">(.*?)<\/button>/,'<a href="/" class="th-brand$1" data-section="about">$2</a>');
 markup=markup.replace(/<button class="th-hire([^"]*)" data-section="hire" type="button">(.*?)<\/button>/,'<a href="/hire/" class="th-hire$1" data-section="hire">$2</a>');
 markup=markup.replace(/<button type="button" class="th-pill([^"]*)" data-section="([^"]+)" aria-pressed="[^"]+" aria-label="([^"]+)">(.*?)<\/button>/g,(_,cls,k,label,inner)=>'<a href="'+sections[k].url+'" class="th-pill'+cls+'" data-section="'+k+'" aria-current="'+(k===page.section?'true':'false')+'" aria-label="'+esc(cfg.navigation[k]||label)+'"><span>'+esc(cfg.navigation[k]||label)+'</span></a>');
 markup=markup.replace('id="th-category">ABOUT ME','id="th-category">'+esc(s.category))
 .replace(/<h1 id="th-title">.*?<\/h1>/s,'<h1 id="th-title">'+esc(title).replaceAll('\n','<br>')+'</h1>')
 .replace(/<p id="th-description">.*?<\/p>/s,'<p id="th-description">'+esc(page.description)+'</p>')
 .replace(/<div id="th-tags" class="th-tags">.*?<\/div>/s,'<div id="th-tags" class="th-tags">'+s.tags.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>')
 .replace(/<button type="button" class="th-more[^"]*">.*?<\/button>/s,'<a class="th-more cursor-interaction" href="'+(page.path===s.url||page.heading?'#th-detail':s.url)+'"><span>'+esc(s.action)+'</span> ↗</a>')
 .replace(/<div class="th-extra" hidden="">.*?<\/div>/s,'<div id="th-detail" class="th-extra">'+body+'</div>')
 .replace('<span class="th-footer-brand">talhahabib.com</span>','<a class="th-footer-brand" href="/links/">talhahabib.com</a>');
 markup=markup.replace('Open to work',esc(cfg.site.availability)).replace('AZ +00° · EL +22°','AZ '+a.autoAz.startDeg+'° · EL '+a.defaultElevationDeg+'°');
 for(const [key,def] of Object.entries(a.particles)){if(!['density','dot','radius'].includes(key))continue;markup=markup.replace(new RegExp('(id="th-'+key+'"[^>]*?min=")([^"]+)(" max=")([^"]+)'),(_,prefix,old,middle)=>prefix+def.min+middle+def.max).replace(new RegExp('(id="th-'+key+'"[^>]*?value=")([^"]+)'),(_,prefix)=>prefix+def.default).replace(new RegExp('(id="th-'+key+'-out">)[^<]+'),(_,prefix)=>prefix+def.default+(key==='density'?'%':''));if(def.step)markup=markup.replace(new RegExp('(id="th-'+key+'"[^>]*?step=")[^"]+'),(_,prefix)=>prefix+def.step);}
 markup=markup.replaceAll('data-turn="-22"','data-turn="-'+a.manualAz.stepDeg+'"').replaceAll('data-turn="22"','data-turn="'+a.manualAz.stepDeg+'"');
 const person={'@type':'Person','@id':origin+'/#talha-habib',name:cfg.site.name,url:origin+'/',jobTitle:cfg.site.jobTitle,sameAs:[links.github,links.npm,links.linkedin,links.codepen,links.toptal],knowsAbout:['Software architecture','Distributed systems','JavaScript','Applied AI','Engineering leadership'],alumniOf:{'@type':'CollegeOrUniversity',name:'National College of Business Administration & Economics'}};
 const web={'@type':page.section==='about'&&page.path!='/links/'?'ProfilePage':'WebPage','@id':url+'#page',url,name:page.title,description:page.description,mainEntity:{'@id':page.type==='article'?url+'#article':person['@id']}};
 const graph=[person,web,{'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:'Talha Habib',publisher:{'@id':person['@id']}}];
 if(page.type==='article')graph.push({'@type':'Article','@id':url+'#article',headline:page.heading,description:page.description,author:{'@id':person['@id']},publisher:{'@id':person['@id']},datePublished:page.datePublished,dateModified:page.dateModified,mainEntityOfPage:{'@id':web['@id']},image});
 if(page.type==='case')graph.push({'@type':'CreativeWork',name:page.heading,url,description:page.description,creator:{'@id':person['@id']}});
 if(page.path!=='/')graph.push({'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:origin+'/'},...(page.heading&&page.path!='/links/'?[{'@type':'ListItem',position:2,name:s.category,item:origin+s.url},{'@type':'ListItem',position:3,name:page.heading,item:url}]:[{'@type':'ListItem',position:2,name:page.heading||s.category,item:url}])]});
 const verification=Object.entries({"google-site-verification":cfg.searchVerification.google,"msvalidate.01":cfg.searchVerification.bing}).filter(([,value])=>value).map(([name,value])=>'<meta name="'+name+'" content="'+esc(value)+'">').join('');
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+verification+'<title>'+esc(page.title)+'</title><meta name="description" content="'+esc(page.description)+'"><link rel="canonical" href="'+url+'"><meta name="robots" content="index,follow,max-image-preview:large"><meta name="theme-color" content="'+esc(cfg.palette.background)+'"><meta property="og:title" content="'+esc(page.title)+'"><meta property="og:description" content="'+esc(page.description)+'"><meta property="og:url" content="'+url+'"><meta property="og:type" content="'+(page.type==='article'?'article':'website')+'"><meta property="og:site_name" content="Talha Habib"><meta property="og:image" content="'+image+'"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="'+esc(page.title)+'"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+esc(page.title)+'"><meta name="twitter:description" content="'+esc(page.description)+'"><meta name="twitter:image" content="'+image+'"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="'+runtimeAssets["signal.css"]+'"><link rel="stylesheet" href="'+runtimeAssets["content.css"]+'"><link rel="alternate" type="application/rss+xml" title="Talha Habib — Playbook" href="/feed.xml"><script type="application/ld+json">'+json({'@context':'https://schema.org','@graph':graph})+'</script><script>window.TALHA_CONTENT='+json({sections,links,page:runtimePage,config:cfg,assets:runtimeAssets})+'</script><script defer src="'+runtimeAssets["signal.js"]+'"></script><script defer src="'+runtimeAssets["rail.js"]+'"></script><script defer src="'+runtimeAssets['analytics.js']+'"></script><script defer src="'+runtimeAssets['visitor.js']+'"></script></head><body>'+markup+'</body></html>';
 const dir=path.join(dist,page.path);await fs.mkdir(dir,{recursive:true});await fs.writeFile(path.join(dir,'index.html'),html);
}
await fs.writeFile(path.join(dist,'CNAME'),new URL(origin).hostname+'\n');
await fs.writeFile(path.join(dist,'.nojekyll'),'');
await fs.writeFile(path.join(dist,'robots.txt'),'User-agent: *\nAllow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nSitemap: '+origin+'/sitemap.xml\n');
await fs.writeFile(path.join(dist,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+routePages.map(p=>'<url><loc>'+origin+p.path+'</loc>'+(p.dateModified?'<lastmod>'+esc(p.dateModified)+'</lastmod>':'')+'</url>').join('')+'</urlset>');
await fs.writeFile(path.join(dist,'feed.xml'),'<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Talha Habib — Playbook</title><link>'+origin+'/playbook/</link><description>Engineering notes and working methods.</description>'+routePages.filter(x=>x.type==='article').map(p=>'<item><title>'+esc(p.heading)+'</title><link>'+origin+p.path+'</link><guid>'+origin+p.path+'</guid>'+(p.datePublished?'<pubDate>'+new Date(p.datePublished+'T00:00:00Z').toUTCString()+'</pubDate>':'')+'<description>'+esc(p.description)+'</description></item>').join('')+'</channel></rss>');
await fs.writeFile(path.join(dist,'llms.txt'),'# '+cfg.site.name+'\n\n> '+cfg.site.description+'\n\n'+[['Profile and sections',p=>!p.type],['Engineering articles',p=>p.type==='article'],['Case studies',p=>p.type==='case'],['Other pages',p=>p.type==='page']].map(([heading,test])=>'## '+heading+'\n'+routePages.filter(test).map(p=>'- ['+p.title+']('+origin+p.path+'): '+p.description).join('\n')).join('\n\n')+'\n');
await fs.writeFile(path.join(dist,'404.html'),'<!doctype html><html lang="en"><meta charset="utf-8"><title>404 | Talha Habib</title><body style="background:#060b0e;color:#b0f78d;font:18px monospace;padding:2rem"><h1>404 / signal lost</h1><a style="color:inherit" href="/">Return to Talha Habib</a></body></html>');
await fs.writeFile(path.join(dist,'assets/favicon.svg'),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="8" fill="#060b0e"/><text x="9" y="40" font-family="monospace" font-size="29" font-weight="bold" fill="#b0f78d">th_</text></svg>');
await fs.writeFile(path.join(base,'src/og-index.json'),JSON.stringify(routePages.map(p=>({id:id(p.path),heading:p.heading||sections[p.section].title.replaceAll('\n',' '),section:p.section,description:p.description})),null,2));
console.log('Generated '+routePages.length+' static pages.');

// Retire the previous cache-first PWA service worker on its original URL.
const retire="self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k==='talhahabib-portfolio-v1'||k==='pwabuilder-offline')await caches.delete(k);await self.clients.claim();await self.registration.unregister()})()));";
await fs.writeFile(path.join(dist,'sw.js'),retire);
await fs.writeFile(path.join(dist,'pwabuilder-sw.js'),retire);
await fs.mkdir(path.join(dist,'blog'),{recursive:true});
await fs.writeFile(path.join(dist,'blog/index.html'),'<!doctype html><html lang="en"><meta charset="utf-8"><title>Playbook | Talha Habib</title><link rel="canonical" href="'+origin+'/playbook/"><meta http-equiv="refresh" content="0;url=/playbook/"><a href="/playbook/">Read the Playbook</a></html>');
