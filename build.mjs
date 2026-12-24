import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {origin, links, sections,routePages} from './src/content.mjs';
const base=path.dirname(fileURLToPath(import.meta.url)),dist=path.join(base,'dist');
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const json=v=>JSON.stringify(v).replaceAll('<','\\u003c');
const shell=await fs.readFile(path.join(base,'src/shell.html'),'utf8');
await fs.rm(dist,{recursive:true,force:true});await fs.mkdir(dist,{recursive:true});
await fs.cp(path.join(base,'assets'),path.join(dist,'assets'),{recursive:true});
const id=p=>p==='/'?'home':p.replace(/^\/|\/$/g,'').replaceAll('/','-');
export const urls=routePages.map(p=>p.path);
for(const page of routePages){
 const s=sections[page.section],title=page.heading||s.title, url=origin+page.path, image=origin+'/assets/og/'+id(page.path)+'.png';
 let markup=shell.replace('<div id="th-console">','<main id="th-console">').replace(/<\/div>\s*$/,'</main>');
 markup=markup.replace(/<button type="button" class="th-brand([^"]*)" data-section="about">(.*?)<\/button>/,'<a href="/" class="th-brand$1" data-section="about">$2</a>');
 markup=markup.replace(/<button class="th-hire([^"]*)" data-section="hire" type="button">(.*?)<\/button>/,'<a href="/hire/" class="th-hire$1" data-section="hire">$2</a>');
 markup=markup.replace(/<button type="button" class="th-pill([^"]*)" data-section="([^"]+)" aria-pressed="[^"]+" aria-label="([^"]+)">(.*?)<\/button>/g,(_,cls,k,label,inner)=>'<a href="'+sections[k].url+'" class="th-pill'+cls+'" data-section="'+k+'" aria-pressed="'+(k===page.section)+'" aria-label="'+label+'">'+inner+'</a>');
 markup=markup.replace('id="th-category">ABOUT ME','id="th-category">'+esc(s.category))
 .replace(/<h1 id="th-title">.*?<\/h1>/s,'<h1 id="th-title">'+esc(title).replaceAll('\n','<br>')+'</h1>')
 .replace(/<p id="th-description">.*?<\/p>/s,'<p id="th-description">'+esc(page.description)+'</p>')
 .replace(/<div id="th-tags" class="th-tags">.*?<\/div>/s,'<div id="th-tags" class="th-tags">'+s.tags.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>')
 .replace(/<button type="button" class="th-more[^"]*">.*?<\/button>/s,'<a class="th-more cursor-interaction" href="'+(page.path===s.url||page.heading?'#th-detail':s.url)+'"><span>'+esc(s.action)+'</span> ↗</a>')
 .replace(/<div class="th-extra" hidden="">.*?<\/div>/s,'<div id="th-detail" class="th-extra">'+page.body+'</div>')
 .replace('<span class="th-footer-brand">talhahabib.com</span>','<a class="th-footer-brand" href="/links/">talhahabib.com</a>');
 const person={'@type':'Person','@id':origin+'/#talha-habib',name:'Talha Habib',url:origin+'/',jobTitle:'Staff Software Engineer',sameAs:[links.github,links.npm,links.linkedin,links.codepen,links.toptal],knowsAbout:['Software architecture','Distributed systems','JavaScript','Applied AI','Engineering leadership'],alumniOf:{'@type':'CollegeOrUniversity',name:'National College of Business Administration & Economics'}};
 const web={'@type':page.section==='about'&&page.path!='/links/'?'ProfilePage':'WebPage','@id':url+'#page',url,name:page.title,description:page.description,mainEntity:{'@id':person['@id']}};
 const graph=[person,web,{'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:'Talha Habib',publisher:{'@id':person['@id']}}];
 if(page.type==='article')graph.push({'@type':'Article','@id':url+'#article',headline:page.heading,description:page.description,author:{'@id':person['@id']},mainEntityOfPage:{'@id':web['@id']},image});
 if(page.type==='case')graph.push({'@type':'CreativeWork',name:page.heading,url,description:page.description,creator:{'@id':person['@id']}});
 if(page.path!=='/')graph.push({'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:origin+'/'},...(page.heading&&page.path!='/links/'?[{'@type':'ListItem',position:2,name:s.category,item:origin+s.url},{'@type':'ListItem',position:3,name:page.heading,item:url}]:[{'@type':'ListItem',position:2,name:page.heading||s.category,item:url}])]});
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(page.title)+'</title><meta name="description" content="'+esc(page.description)+'"><link rel="canonical" href="'+url+'"><meta name="robots" content="index,follow,max-image-preview:large"><meta name="theme-color" content="#060b0e"><meta property="og:title" content="'+esc(page.title)+'"><meta property="og:description" content="'+esc(page.description)+'"><meta property="og:url" content="'+url+'"><meta property="og:type" content="'+(page.type==='article'?'article':'website')+'"><meta property="og:site_name" content="Talha Habib"><meta property="og:image" content="'+image+'"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="'+esc(page.title)+'"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+esc(page.title)+'"><meta name="twitter:description" content="'+esc(page.description)+'"><meta name="twitter:image" content="'+image+'"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/signal.css"><link rel="stylesheet" href="/assets/content.css"><link rel="alternate" type="application/rss+xml" title="Talha Habib — Playbook" href="/feed.xml"><script type="application/ld+json">'+json({'@context':'https://schema.org','@graph':graph})+'</script><script>window.TALHA_CONTENT='+json({sections,links,page})+'</script><script defer src="/assets/portrait-data.js"></script><script defer src="/assets/signal.js"></script><script defer src="/assets/rail.js"></script></head><body>'+markup+'</body></html>';
 const dir=path.join(dist,page.path);await fs.mkdir(dir,{recursive:true});await fs.writeFile(path.join(dir,'index.html'),html);
}
await fs.writeFile(path.join(dist,'CNAME'),'talhahabib.com\n');
await fs.writeFile(path.join(dist,'.nojekyll'),'');
await fs.writeFile(path.join(dist,'robots.txt'),'User-agent: *\nAllow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nSitemap: '+origin+'/sitemap.xml\n');
await fs.writeFile(path.join(dist,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+routePages.map(p=>'<url><loc>'+origin+p.path+'</loc></url>').join('')+'</urlset>');
await fs.writeFile(path.join(dist,'feed.xml'),'<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Talha Habib — Playbook</title><link>'+origin+'/playbook/</link><description>Engineering notes and working methods.</description>'+routePages.filter(x=>x.type==='article').map(p=>'<item><title>'+esc(p.heading)+'</title><link>'+origin+p.path+'</link><guid>'+origin+p.path+'</guid><description>'+esc(p.description)+'</description></item>').join('')+'</channel></rss>');
await fs.writeFile(path.join(dist,'llms.txt'),'# Talha Habib\n\nSoftware engineer, architect and applied AI practitioner.\n\n## Pages\n'+routePages.map(p=>'- ['+p.title+']('+origin+p.path+'): '+p.description).join('\n'));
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
