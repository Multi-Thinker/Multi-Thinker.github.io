// Separate opt-in decisions for owner alerts and aggregate analytics.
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
 const notify=()=>{try{if(sessionStorage.getItem('talha-visitor-sent'))return;sessionStorage.setItem('talha-visitor-sent','1');fetch(cfg.endpoint,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain'},body:JSON.stringify({path:location.pathname,allowIp:cfg.includeIp===true}),keepalive:true}).catch(()=>{})}catch{}};
 const analyticsConsent=allow=>document.dispatchEvent(new CustomEvent('talha:analytics-consent',{detail:allow}));
 const footer=document.querySelector('.th-footer');if(!footer)return;
 const button=document.createElement('button'),box=document.createElement('div');
 button.type='button';button.className='th-privacy-toggle';button.textContent='Privacy / analytics';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','th-privacy-panel');
 box.className='th-privacy-panel';box.id='th-privacy-panel';box.hidden=true;
 const toggle=open=>{box.hidden=!open;button.setAttribute('aria-expanded',String(open))};
 button.onclick=()=>toggle(box.hidden);
 const add=(key,label,change)=>{
  const row=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=read(key)==='yes';row.append(input,document.createTextNode(label));box.append(row);return {input,apply:()=>{save(key,input.checked);change(input.checked)}};
 };
 const choices=[];
 if(useVisitor){if(!cfg.consentRequired||read(visitorKey)==='yes')notify();if(cfg.consentRequired)choices.push(add(visitorKey,'Visit alert to the site owner via '+({discord:'Discord',resend:'email',telegram:'Telegram'}[cfg.provider]||'notification service')+' (page, approximate location'+(cfg.includeIp?', IP':'')+')',allow=>{if(allow)notify()}))}
 if(useAnalytics){choices.push(add(analyticsKey,'Usage analytics via Google Analytics (page views, interactions and traffic sources)',analyticsConsent));if(read(analyticsKey)==='yes')analyticsConsent(true)}
 if(!choices.length)return;
 const description=document.createElement('p');description.textContent='Optional. The site works without either.';box.prepend(description);
 const apply=document.createElement('button'),decline=document.createElement('button');
 apply.type=decline.type='button';apply.textContent='Save choices';decline.textContent='Decline all';
 const finish=()=>{choices.forEach(c=>c.apply());toggle(false);button.focus()};
 apply.onclick=finish;decline.onclick=()=>{choices.forEach(c=>c.input.checked=false);finish()};box.append(apply,decline);
 box.addEventListener('keydown',e=>{if(e.key==='Escape'){toggle(false);button.focus()}});
 footer.append(button,box);
})();
