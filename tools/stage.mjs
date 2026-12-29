import fs from 'node:fs/promises';
import path from 'node:path';
const root=new URL('../',import.meta.url),dir=new URL('release/',root);
await fs.rm(dir,{recursive:true,force:true});await fs.mkdir(dir);
for(const name of ['.github','.gitignore','README.md','build.mjs','package.json','config','content','src','tools','visitor']) await fs.cp(new URL(name,root),new URL(name,dir),{recursive:true,filter:source=>!/(?:^|\/)(?:\.env(?:\..*)?|\.dev\.vars|\.wrangler|__pycache__)(?:\/|$)/.test(source)});
await fs.mkdir(new URL('assets/',dir));
for(const file of ['signal.css','content.css','signal.js','rail.js','analytics.js','visitor.js','icons','Talha-Habib-Resume.pdf','static']){
 const src=new URL('assets/'+file,root);if(await fs.stat(src).catch(()=>null))await fs.cp(src,new URL('assets/'+file,dir),{recursive:true});
}
await fs.cp(new URL('dist/',root),dir,{recursive:true});
console.log('Release staged in release/; nothing committed or deployed.');
