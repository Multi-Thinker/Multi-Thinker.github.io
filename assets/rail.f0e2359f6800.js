
(()=>{
 const rail=document.querySelector('#th-console .th-content-rail'),sc=document.getElementById('th-context-scroll');
 if(!rail||!sc)return;
 function sync(){const max=sc.scrollHeight-sc.clientHeight,track=rail.clientHeight,h=max>0?Math.max(34,track*sc.clientHeight/sc.scrollHeight):34,y=max>0?(track-h)*sc.scrollTop/max:0;
 rail.style.setProperty('--rail-h',Math.min(h,track)+'px');rail.style.setProperty('--rail-y',Math.max(0,y)+'px');rail.setAttribute('aria-valuenow',String(max>0?Math.round(100*sc.scrollTop/max):0));rail.setAttribute('aria-disabled',String(max<=0))}
 function jump(e){const rect=rail.getBoundingClientRect(),max=sc.scrollHeight-sc.clientHeight;if(max<=0)return;sc.scrollTop=Math.max(0,Math.min(1,(e.clientY-rect.top)/Math.max(1,rect.height)))*max}
 rail.addEventListener('pointerdown',e=>{e.preventDefault();rail.setPointerCapture(e.pointerId);jump(e)});
 rail.addEventListener('pointermove',e=>{if(rail.hasPointerCapture(e.pointerId))jump(e)});
 rail.addEventListener('keydown',e=>{const steps={ArrowDown:40,ArrowUp:-40,PageDown:sc.clientHeight,PageUp:-sc.clientHeight,Home:-Infinity,End:Infinity};if(!(e.key in steps))return;e.preventDefault();const d=steps[e.key];sc.scrollTop=Number.isFinite(d)?sc.scrollTop+d:d<0?0:sc.scrollHeight});
 sc.addEventListener('scroll',sync,{passive:true});new ResizeObserver(sync).observe(sc);new ResizeObserver(sync).observe(sc.firstElementChild);sync();
})();
