import fs from 'node:fs/promises';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {routePages,sections} from '../src/content.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const [command,kind,slug,...args]=process.argv.slice(2);
const folder=kind==='post'?'posts':kind==='page'?'pages':null;
function fail(msg){console.error(msg);process.exit(1)}
if(!folder||!slug||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))fail('Usage: npm run new:post -- slug "Title" | npm run new:page -- slug "Title" | npm run publish -- post|page slug');
const target=path.join(root,'content',folder,slug+'.json'),route=kind==='post'?'/playbook/'+slug+'/':'/'+slug+'/';
if(command==='new'){
 if(routePages.some(p=>p.path===route))fail('Route already exists: '+route);
 const date=new Date().toISOString().slice(0,10),entry={slug,title:args.join(' ')||slug.replaceAll('-',' '),description:'',draft:true,datePublished:date,dateModified:date,...(kind==='page'?{section:'about'}:{cover:'default'}),parts:[{heading:'Introduction',text:''}],references:[]};
 await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,JSON.stringify(entry,null,2)+'\n',{flag:'wx'});
 console.log('Draft created: '+path.relative(root,target));console.log('Edit title, description and sections, then npm run publish -- '+kind+' '+slug);
}else if(command==='publish'){
 const entry=JSON.parse(await fs.readFile(target,'utf8'));
 if(!entry.draft)fail('Already published; edit content and set dateModified before rebuilding.');
 if(routePages.some(p=>p.path===route))fail('Route already exists: '+route);
 if(!entry.title?.trim()||!entry.description?.trim()||!entry.parts?.length||entry.parts.some(p=>!p.heading?.trim()||!p.text?.trim()))fail('Complete title, description and body first.');
 if(kind==='page'&&!sections[entry.section])fail('Invalid section.');
 if((entry.references||[]).some(r=>!r.label?.trim()||!/^(https:\/\/|\/(?!\/))/.test(r.href)))fail('References must have labels and HTTPS or internal URLs.');
 const old=JSON.stringify(entry,null,2)+'\n';entry.draft=false;entry.datePublished=entry.dateModified=new Date().toISOString().slice(0,10);
 await fs.writeFile(target,JSON.stringify(entry,null,2)+'\n');
 const run=spawnSync('npm',['run','check'],{cwd:root,stdio:'inherit'});
 if(run.status!==0){await fs.writeFile(target,old);fail('Build failed; draft flag restored.')}
 console.log('Generated locally: '+route+' — no Git commit or deployment performed.');
}else fail('Unknown command');
