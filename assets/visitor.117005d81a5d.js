// Anonymous visit alerts default on; aggregate analytics remains explicit opt-in.
(()=>{
 const {visitors:cfg,analytics}=window.TALHA_CONTENT?.config||{};
 const blocked=respect=>navigator.globalPrivacyControl||respect&&(navigator.doNotTrack==='1'||window.doNotTrack==='1');
 const useVisitor=cfg?.enabled&&cfg.endpoint&&!blocked(cfg.respectDnt);
 const useAnalytics=analytics?.enabled&&!blocked(analytics.respectDnt);
 if(!useVisitor&&!useAnalytics)return;
 const visitorKey='talha-visitor-alert-consent-'+(cfg?.provider||'telegram')+'-'+(cfg?.includeIp?'ip':'noip');
 const analyticsKey='talha-analytics-consent-v1';
 const read=key=>{try{return localStorage.getItem(key)}catch{return null}};
 const save=(key,allow)=>{try{localStorage.setItem(key,allow?'yes':'no')}catch{}};
 let enabled=false,sent=false,inflight=false,retryTimer,attempts=0;
 const defaultVisitor=cfg?.defaultEnabled===true&&!cfg?.includeIp;
 const visitorAllowed=()=>read(visitorKey)==='yes'||(read(visitorKey)!=='no'&&defaultVisitor);
 const notify=async()=>{
  if(!enabled||sent||inflight)return;
  inflight=true;attempts++;
  let retry=false;
  try{
   const response=await fetch(cfg.endpoint,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain'},body:JSON.stringify({path:location.pathname,allowIp:cfg.includeIp===true}),keepalive:true});
   if(response.ok)sent=true;
   else retry=response.status===429||response.status>=500;
  }catch{retry=true}
  finally{inflight=false}
  if(retry&&enabled&&attempts<=cfg.retryDelaysMs.length)retryTimer=setTimeout(notify,cfg.retryDelaysMs[attempts-1]);
 };
 const visitorConsent=allow=>{enabled=allow;clearTimeout(retryTimer);if(allow){attempts=0;notify()}};
 const analyticsConsent=allow=>document.dispatchEvent(new CustomEvent('talha:analytics-consent',{detail:allow}));
 const footer=document.querySelector('.th-footer');if(!footer)return;
 const button=document.createElement('button'),box=document.createElement('div');
 button.type='button';button.className='th-privacy-toggle';button.textContent='Privacy / analytics';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','th-privacy-panel');
 box.className='th-privacy-panel';box.id='th-privacy-panel';box.hidden=true;
 const toggle=open=>{box.hidden=!open;button.setAttribute('aria-expanded',String(open))};
 button.onclick=()=>toggle(box.hidden);
 const add=(key,label,change,checked=read(key)==='yes')=>{
  const row=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=checked;row.append(input,document.createTextNode(label));box.append(row);return {input,apply:()=>{save(key,input.checked);change(input.checked)}};
 };
 const choices=[];
 if(useVisitor){
  visitorConsent(visitorAllowed());
  choices.push(add(visitorKey,'Minimal visit alert via '+({discord:'Discord',resend:'email',telegram:'Telegram'}[cfg.provider]||'notification service')+' (page, country'+(cfg.includeIp?', IP':'')+')',visitorConsent,visitorAllowed()));
 }
 if(useAnalytics){choices.push(add(analyticsKey,'Usage analytics via Google Analytics (page views, interactions and traffic sources)',analyticsConsent));if(read(analyticsKey)==='yes')analyticsConsent(true)}
 if(!choices.length)return;
 const description=document.createElement('p');description.textContent=[useVisitor?(defaultVisitor?'Visit alerts are on by default (page and country, no IP). You can opt out.':'Visit alerts are optional and off by default.'):'',useAnalytics?'Google Analytics is optional and off by default.':''].filter(Boolean).join(' ');box.prepend(description);
 const apply=document.createElement('button'),decline=document.createElement('button');
 apply.type=decline.type='button';apply.textContent='Save choices';decline.textContent='Decline all';
 const finish=()=>{choices.forEach(c=>c.apply());toggle(false);button.focus()};
 apply.onclick=finish;decline.onclick=()=>{choices.forEach(c=>c.input.checked=false);finish()};box.append(apply,decline);
 box.addEventListener('keydown',e=>{if(e.key==='Escape'){toggle(false);button.focus()}});
 footer.append(button,box);
})();
