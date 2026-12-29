// Optional GA4: no requests, cookies, or events before explicit consent.
(()=>{
 const {analytics:cfg,links}=window.TALHA_CONTENT?.config||{};
 if(!cfg?.enabled||!/^G-[A-Z0-9]+$/.test(cfg.measurementId)||navigator.globalPrivacyControl||cfg.respectDnt&&(navigator.doNotTrack==='1'||window.doNotTrack==='1'))return;
 const id=cfg.measurementId;
 let granted=false,loaded=false,articleTimer,engaged=false;
 const locationSafe=location.origin+location.pathname;
 const referrerSafe=()=>{try{const ref=new URL(document.referrer);return ref.origin===location.origin?ref.origin+ref.pathname:ref.origin+'/'}catch{return ''}};
 const emit=(name,params={})=>{if(granted&&cfg.events[name])window.gtag('event',name,params)};
 function consent(allow){
  granted=allow===true;
  window['ga-disable-'+id]=!granted;
  if(!granted){
   clearTimeout(articleTimer);articleTimer=null;
   if(loaded)window.gtag('consent','update',{analytics_storage:'denied'});
   return;
  }
  if(!loaded){
   window.dataLayer=window.dataLayer||[];
   window.gtag=function(){window.dataLayer.push(arguments)};
   window.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
   window.gtag('consent','update',{analytics_storage:'granted'});
   window.gtag('js',new Date());
   window.gtag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false,send_page_view:false,page_location:locationSafe,page_referrer:referrerSafe()});
   window.gtag('event','page_view',{page_location:locationSafe,page_referrer:referrerSafe()});
   const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+id;document.head.append(script);loaded=true;
  }else window.gtag('consent','update',{analytics_storage:'granted'});
  articleVisibility();
 }
 function articleVisibility(){
  clearTimeout(articleTimer);articleTimer=null;
  if(granted&&!engaged&&document.visibilityState==='visible'&&window.TALHA_CONTENT.page.type==='article'&&cfg.events.article_engaged){
   articleTimer=setTimeout(()=>{engaged=true;emit('article_engaged',{article_path:location.pathname})},cfg.articleEngagementSeconds*1000);
  }
 }
 document.addEventListener('visibilitychange',articleVisibility);
 document.addEventListener('talha:analytics-consent',e=>consent(e.detail===true));
 document.addEventListener('click',e=>{
  if(!granted)return;
  const target=e.target.closest?.('a,button');if(!target)return;
  if(target.matches('.th-terminal-button')&&target.getAttribute('aria-expanded')!=='true')emit('terminal_open');
  const section=target.dataset.section;if(section){emit('section_select',{section});if(section==='hire')emit('hire_click');}
  if(!target.matches('a[href]'))return;
  const href=target.getAttribute('href');
  if(href==='/assets/Talha-Habib-Resume.pdf'){emit('resume_download');return}
  const match=Object.entries(links).find(([,link])=>href===link.href);
  if(match){const [key]=match;if(['calendly','calendar'].includes(key))emit('meeting_click',{destination:key});else if(key==='email')emit('hire_click',{destination:'email'});else emit('profile_click',{destination:key})}
 },true);
})();
