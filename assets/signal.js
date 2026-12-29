
(()=>{
const root=document.getElementById('th-console'),stage=root.querySelector('.th-stage'),visual=root.querySelector('.th-visual'),canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
const $=s=>root.querySelector(s),clamp=(v,min,max)=>Math.min(max,Math.max(min,v)),lerp=(a,b,t)=>a+(b-a)*t;
const site=window.TALHA_CONTENT,sections=site.sections,initial=site.page.section;
const cfg=site.config, anim=cfg.animation, pc=anim.particles, pal=cfg.palette, az=anim.autoAz, manualAz=anim.manualAz;
const N=pc.shapeCount, shapes={};let seed=2831;
function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
function point(x,y,z,l=1){return {x,y,z,l}}
function sampleShape(fn){return Array.from({length:N},(_,i)=>fn(i,rnd(),rnd(),rnd()))}
// Original procedural objects. No geographic claims are encoded in the network globe.
shapes.work=sampleShape((i,a,b,c)=>{const boxes=[[-.49,-.49,.15],[.49,-.49,-.13],[-.49,.49,-.13],[.49,.49,.15]];const [x,y,z]=boxes[i%4];const side=Math.floor(a*6),r=.36;let p=[(b*2-1)*r,(c*2-1)*r,side%2?r:-r];if(side<2)p=[p[2],p[0],p[1]];else if(side<4)p=[p[0],p[2],p[1]];return point(x+p[0],y+p[1],z+p[2],.5+.5*c)});
shapes.lab=sampleShape((i,a,b,c)=>{const x=(a*2-1)*1.07,z=(b*2-1)*.95;return point(x,.36*Math.sin(x*4.2+z*2.8)+.17*Math.cos(z*5.2-x),z,.49+.5*c)});
shapes.playbook=sampleShape((i,a,b,c)=>{const s=i%2?1:-1,x=.07+a*.92,y=b*1.3-.65,z=.16*(1-x)+.17*Math.sin(x*Math.PI)+.06*(c-.5);return point(s*x,y,z,.3+.7*Math.pow(Math.sin(b*75),2))});
shapes.community=sampleShape((i,a,b,c)=>{const y=2*a-1,t=b*Math.PI*2,r=Math.sqrt(1-y*y);return point(.96*r*Math.cos(t),.96*y,.96*r*Math.sin(t),.43+.55*c)});
shapes.resume=sampleShape((i,a,b,c)=>{const x=(a*2-1)*.72,y=(b*2-1)*.96,edge=Math.abs(x)>.65||Math.abs(y)>.88;const band=(Math.floor((y+.86)*21)%3)!==2&&x>-.52&&x<.48;return point(x,y,(c-.5)*.10,edge||band?.9:.065)});
shapes.hire=sampleShape((i,a,b,c)=>{const t=a*Math.PI*2,r=.2+.77*(i%5)/4;return point(r*Math.cos(t),r*Math.sin(t),.22*Math.cos(r*5)+(c-.5)*.09,.45+.5*b)});

// A lightweight procedural fallback is immediately available on every route.
shapes.about=shapes.community;
let PN=N, pts=shapes[initial]?.map(p=>({...p,dx:0,dy:0,vis:0}))||shapes.about.map(p=>({...p,dx:0,dy:0,vis:0}));
let portraitPromise=null, portraitLoaded=false;
async function loadPortrait(){
 if(portraitLoaded)return;
 if(portraitPromise)return portraitPromise;
 portraitPromise=(async()=>{
  try{
   async function read(url){const res=await fetch(url);if(!res.ok)throw Error('portrait HTTP '+res.status);let data=await res.arrayBuffer();const magic=new Uint8Array(data,0,2);if(magic[0]===31&&magic[1]===139)data=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();return data}
   const buffer=typeof DecompressionStream==='function'?await read(site.assets.portraitGzip).catch(()=>read(site.assets.portraitRaw)):await read(site.assets.portraitRaw);
   const dv=new DataView(buffer), pointLength=dv.getUint32(0,true),meshLength=dv.getUint32(4,true),indexLength=dv.getUint32(8,true);
   if(buffer.byteLength!==12+pointLength+meshLength+indexLength||pointLength%12||meshLength%8||indexLength%6)throw Error('invalid portrait data');
   const bytes=new Uint8Array(buffer,12,pointLength),pv=new DataView(buffer,12,pointLength);
   PN=pointLength/12;
   shapes.about=Array.from({length:PN},(_,i)=>{const k=i*12,R=bytes[k+9]/255,G=bytes[k+10]/255,B=bytes[k+11]/255;return {x:pv.getInt16(k,true)/32000,y:-pv.getInt16(k+2,true)/32000,z:pv.getInt16(k+4,true)/32000,nx:pv.getInt8(k+6)/127,ny:pv.getInt8(k+7)/127,nz:pv.getInt8(k+8)/127,l:.2126*R+.7152*G+.0722*B,R,G,B}});
   const prior=pts;
   pts=Array.from({length:PN},(_,i)=>({...((active==='about'&&!portraitLoaded)?shapes.about[i]:prior[i%prior.length]),dx:0,dy:0,vis:i<(active==='about'?PN:N)*density?1:0}));
   initMesh(new Uint8Array(buffer,12+pointLength,meshLength),new Uint8Array(buffer,12+pointLength+meshLength,indexLength));
   portraitLoaded=true;root.classList.remove('portrait-unavailable');
   if(active==='about'){targetShape=shapes.about;randomMarker();schedule()}
  }catch(err){portraitPromise=null;console.warn('Portrait unavailable:',err);if(active==='about')root.classList.add('portrait-unavailable')}
 })();
 return portraitPromise
}

let active='about',pinned='about',targetShape=shapes.about,angle=0,targetAngle=0,phase=0,mouse=null,drag=null,ready=true,W=0,H=0,ratio=1,raf=0,linkProgress=1,markerWorld=[...sections.about.m],visible=true,lastFrame=0,faceMix=1;
const net=Array.from({length:anim.network.enabled?anim.network.nodes:0},(_,i)=>({x:rnd(),y:rnd(),a:rnd()*6.28,b:rnd()*6.28,s:.3+rnd()*.5}));

const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const reduce={get matches(){return !anim.enabled||motionPreference.matches}};
const RAD=Math.PI/180, EL=anim.defaultElevationDeg*RAD, DURATION=anim.transitionMs, minAZ=az.minDeg*RAD,maxAZ=az.maxDeg*RAD, startAZ=az.startDeg*RAD;
const startPhase=()=>Math.acos(clamp(1-2*(startAZ-minAZ)/(maxAZ-minAZ),-1,1));
let elevation=EL,targetElevation=EL,mode=0,previousMode=0,modeBlend=1,modeAt=-10000,burstAt=-10000,cycleTimers=[],returnPose=null,effect={kind:0,sign:1,amp:1,seed:0,axis:0},density=pc.density.default/100,dot=pc.dot.default,radiusSetting=pc.radius.default,terminalOpen=false,autoPhase=startPhase(),manualUntil=0,hovered=null,markerTarget=[...sections.about.m],nextMarker=0,anchor=null;
const storageKey='talha-signal-settings-v2';
try{const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');if(Number.isFinite(saved.density))density=clamp(saved.density,pc.density.min/100,pc.density.max/100);if(Number.isFinite(saved.dot))dot=clamp(saved.dot,pc.dot.min,pc.dot.max);if(Number.isFinite(saved.radius))radiusSetting=clamp(saved.radius,pc.radius.min,pc.radius.max)}catch{}
function save(){try{localStorage.setItem(storageKey,JSON.stringify({density,dot,radius:radiusSetting}))}catch{}}
function controls(){ $('#th-density').value=Math.round(density*100);$('#th-density-out').textContent=Math.round(density*100)+'%';$('#th-dot').value=dot;$('#th-dot-out').textContent=dot.toFixed(1);$('#th-radius').value=radiusSetting;$('#th-radius-out').textContent=Math.round(radiusSetting)}
controls();for(let i=0;i<PN;i++)pts[i].vis=i<PN*density?1:0;
function randomMarker(){const shape=targetShape;let q;for(let i=0;i<16;i++){q=shape[Math.floor(Math.random()*shape.length)];if(Math.abs(q.x)<.85&&Math.abs(q.y)<.82)break}markerTarget=[q.x,q.y,q.z];nextMarker=performance.now()+anim.markerIntervalMs}
function manual(){manualUntil=performance.now()+az.manualPauseMs;autoPhase=Math.acos(clamp(1-2*(clamp(targetAngle,minAZ,maxAZ)-minAZ)/(maxAZ-minAZ),-1,1))}
function smooth(t){t=clamp(t,0,1);return t*t*(3-2*t)}


let meshCount=0,meshP,meshN,meshI,px3,gpuSolid=null;
function initMesh(meshBytes,indexBytes){
 const meshView=new DataView(meshBytes.buffer,meshBytes.byteOffset,meshBytes.byteLength);meshCount=meshBytes.length/8;
 meshP=new Float32Array(meshCount*3);meshN=new Float32Array(meshCount*3);
 for(let i=0;i<meshCount;i++){const k=i*8,j=i*3;meshP[j]=meshView.getInt16(k,true)/32000;meshP[j+1]=meshView.getInt16(k+2,true)/32000;meshP[j+2]=meshView.getInt16(k+4,true)/32000;
 let x=meshView.getInt8(k+6)/127,y=meshView.getInt8(k+7)/127,z=1-Math.abs(x)-Math.abs(y);if(z<0){const ox=x;x=(1-Math.abs(y))*(ox>=0?1:-1);y=(1-Math.abs(ox))*(y>=0?1:-1)}const n=Math.hypot(x,y,z)||1;meshN[j]=x/n;meshN[j+1]=y/n;meshN[j+2]=z/n}
 meshI=new Uint16Array(indexBytes.buffer,indexBytes.byteOffset,indexBytes.byteLength/2);px3=new Float32Array(meshCount*4);
}
const meshCanvas=document.createElement('canvas');
function solidRenderer(){
 // GPU path: genuine triangles and interpolated vertex normals, no angular frames.
 try{
  const gl=meshCanvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true,premultipliedAlpha:true});
  if(!gl)return null;
  function compile(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error('mesh shader');return sh}
  const p=gl.createProgram(),vs=compile(gl.VERTEX_SHADER,`attribute vec3 aP;attribute vec3 aN;uniform vec4 uR;uniform float uS;varying float vL;
   vec3 turn(vec3 p){float x=p.x*uR.x+p.z*uR.y,z=p.z*uR.x-p.x*uR.y;return vec3(x,p.y*uR.z-z*uR.w,z*uR.z+p.y*uR.w);}
   void main(){vec3 p=turn(aP),n=turn(aN);float perspective=1.0+.11*p.z;gl_Position=vec4(p.xy*uS*perspective,-p.z*.45,1.0);vL=.20+.71*clamp(.27+.73*dot(n,vec3(-.28,.48,.83)),.12,1.0);}`),fs=compile(gl.FRAGMENT_SHADER,`precision mediump float;varying float vL;void main(){gl_FragColor=vec4(vec3(vL),1.0);}`);
  gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('mesh program');gl.useProgram(p);
  function buffer(name,data){const loc=gl.getAttribLocation(p,name),buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0)}
  buffer('aP',meshP);buffer('aN',meshN);const idx=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,meshI,gl.STATIC_DRAW);
  const rot=gl.getUniformLocation(p,'uR'),size=gl.getUniformLocation(p,'uS');gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);
  return (co,si,ce,se,res)=>{if(gl.isContextLost())return null;if(meshCanvas.width!==res){meshCanvas.width=res;meshCanvas.height=res}gl.viewport(0,0,res,res);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(p);gl.uniform4f(rot,co,si,ce,se);gl.uniform1f(size,237/256);gl.drawElements(gl.TRIANGLES,meshI.length,gl.UNSIGNED_SHORT,0);return meshCanvas};
 }catch{return null}
}
const cpuCanvas=document.createElement('canvas');let cpuCtx=null,depth=null,rgba=null,cpuSize=0;

// Depth-buffered CPU fallback keeps rotation continuous even without WebGL.
function cpuSolid(co,si,ce,se,res){
 res=Math.min(400,res);
 if(!cpuCtx)cpuCtx=cpuCanvas.getContext('2d');if(!cpuCtx)return null;
 if(cpuSize!==res){cpuSize=res;cpuCanvas.width=cpuCanvas.height=res;depth=new Float32Array(res*res);rgba=cpuCtx.createImageData(res,res)}
 depth.fill(-Infinity);rgba.data.fill(0);
 const sc=res*237/512,mid=res/2;
 for(let i=0;i<meshCount;i++){const j=i*3,k=i*4,x=meshP[j]*co+meshP[j+2]*si,z=meshP[j+2]*co-meshP[j]*si,y=meshP[j+1]*ce-z*se,zz=meshP[j+1]*se+z*ce;
  const nx=meshN[j]*co+meshN[j+2]*si,nz=meshN[j+2]*co-meshN[j]*si,ny=meshN[j+1]*ce-nz*se,nzz=meshN[j+1]*se+nz*ce,persp=1+.11*zz;
  px3[k]=mid+x*sc*persp;px3[k+1]=mid-y*sc*persp;px3[k+2]=zz;px3[k+3]=255*(.20+.71*clamp(.27+.73*(-.28*nx+.48*ny+.83*nzz),.12,1))}
 for(let i=0;i<meshI.length;i+=3){const a=meshI[i]*4,b=meshI[i+1]*4,c=meshI[i+2]*4,ax=px3[a],ay=px3[a+1],bx=px3[b],by=px3[b+1],cx=px3[c],cy=px3[c+1],den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<.0001)continue;
  const minX=Math.max(0,Math.floor(Math.min(ax,bx,cx))),maxX=Math.min(res-1,Math.ceil(Math.max(ax,bx,cx))),minY=Math.max(0,Math.floor(Math.min(ay,by,cy))),maxY=Math.min(res-1,Math.ceil(Math.max(ay,by,cy)));
  for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const u=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/den,v=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/den,w=1-u-v;if(u<-.0001||v<-.0001||w<-.0001)continue;const z=px3[a+2]*u+px3[b+2]*v+px3[c+2]*w,k=y*res+x;if(z<depth[k])continue;depth[k]=z;const g=px3[a+3]*u+px3[b+3]*v+px3[c+3]*w,j=k*4;rgba.data[j]=rgba.data[j+1]=rgba.data[j+2]=g;rgba.data[j+3]=255}
 }
 cpuCtx.putImageData(rgba,0,0);return cpuCanvas
}
function drawSolid(co,si,ce,se,res){if(!meshCount)return null;if(gpuSolid===null)gpuSolid=solidRenderer()||false;return (gpuSolid&&gpuSolid(co,si,ce,se,res))||cpuSolid(co,si,ce,se,res)}
function burst(){burstAt=performance.now();
 // A new non-repeating, parametrically varied transition on each invocation.
 effect={kind:(effect.kind+1+Math.floor(Math.random()*3))%4,sign:Math.random()<.5?-1:1,amp:.76+Math.random()*.44,seed:Math.random()*6.283,axis:Math.random()<.5?0:1};
 schedule()
}
function setMode(next){if(next===3&&(active!=='about'||!portraitLoaded))return;if(mode===next)return;previousMode=mode;mode=next;modeAt=performance.now();modeBlend=0;burst();randomMarker();$('.th-tuning').hidden=mode===3;for(const id of ['#th-density','#th-dot','#th-radius'])$(id).disabled=mode===3}
function stopCycle(){cycleTimers.forEach(clearTimeout);cycleTimers=[];returnPose=null}
function cycle(){stopCycle();if(terminalOpen)return;if(mode!==0)setMode(0);else burst();if(reduce.matches)return;
 const modes=active==='about'?[1,2,3,0]:[1,2,0];let delay=DURATION+anim.initialHoldMs;
 for(const m of modes){cycleTimers.push(setTimeout(()=>{if(m===0&&active==='about'&&mode===3){returnPose={at:performance.now(),az:angle,el:elevation,duration:clamp(Math.abs(angle)*anim.returnMsPerRadian,anim.returnMinMs,anim.returnMaxMs)};schedule()}else setMode(m)},delay));delay+=DURATION+(m===3?anim.solidHoldMs:anim.accentHoldMs)}
}
function baseMode(){stopCycle();setMode(0)}
$('#th-density').oninput=e=>{density=+e.target.value/100;controls();save();schedule()};
$('#th-dot').oninput=e=>{dot=+e.target.value;controls();save();schedule()};
$('#th-radius').oninput=e=>{radiusSetting=+e.target.value;controls();save();schedule()};

function refresh(key){const base=sections[key],d=key===initial&&site.page.heading?{...base,title:site.page.heading,description:site.page.description,body:site.page.body}:base;const changed=active!==key;if(changed){targetElevation=key==='about'?EL:0;if(key==='about'){autoPhase=startPhase();manualUntil=0}}active=key;$('#th-category').textContent=d.category;$('#th-title').replaceChildren(...d.title.split('\n').flatMap((s,i)=>i?[document.createElement('br'),document.createTextNode(s)]:[document.createTextNode(s)]));$('#th-description').textContent=d.description;$('#th-tags').replaceChildren(...d.tags.map(s=>{const e=document.createElement('span');e.textContent=s;return e}));$('.th-more span').textContent=key===initial&&site.page.heading?(site.page.type==='article'?'Read article':site.page.type==='case'?'Read case study':'Read profile'):d.action;$('.th-extra').hidden=false;$('.th-extra').innerHTML=d.body;$('.th-more').href=(site.page.path===d.url||site.page.heading&&key===initial)?'#th-detail':d.url;$('#th-context-scroll').scrollTop=0;$('#th-shape').textContent=d.shape;root.querySelectorAll('.th-pill').forEach(b=>{b.setAttribute('aria-current',String(b.dataset.section===pinned));b.classList.toggle('is-preview',b.dataset.section===active&&active!==pinned)});targetShape=shapes[key]||shapes.community;if(key==='about'&&!portraitLoaded)loadPortrait();if(changed)targetAngle=key==='about'?startAZ:d.a;randomMarker();schedule()}
function select(key,shuffle=true){if(!sections[key])return;pinned=key;refresh(key);if(shuffle&&!terminalOpen)cycle()}
root.querySelectorAll('[data-section]').forEach(b=>{const key=b.dataset.section;b.onclick=e=>{if(b.classList.contains('th-brand')&&site.page.path!=='/')return;if(e&&(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey))return;if(site.page.path==='/'){e&&e.preventDefault();select(key)}else if(key===initial&&site.page.path===sections[key].url){e&&e.preventDefault();select(key)}};if(b.classList.contains('th-pill')){b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'&&!terminalOpen){hovered=key;refresh(key);cycle()}});b.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'){hovered=null;if(active!==pinned){refresh(pinned);cycle()}}});b.addEventListener('blur',()=>{hovered=null;if(active!==pinned){refresh(pinned);cycle()}})}});
// Brief terminal-style text decoding, with a stable accessible name.
root.querySelectorAll('.th-pill').forEach(button=>{
  const span=button.querySelector('span'),label=span.textContent,alphabet='01ABCDEF/<>_';let frame=0;
  button.setAttribute('aria-label',label);
  function reset(){cancelAnimationFrame(frame);span.textContent=label}
  function animate(){
    if(reduce.matches)return;reset();const start=performance.now();
    function step(now){const t=clamp((now-start)/anim.textDecodeMs,0,1),revealed=Math.floor(t*label.length);span.textContent=label.split('').map((c,i)=>c===' '||i<revealed?c:alphabet[Math.floor((now/38+i*9)%alphabet.length)]).join('');if(t<1)frame=requestAnimationFrame(step);else span.textContent=label}
    frame=requestAnimationFrame(step);
  }
  button.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')animate()});button.addEventListener('pointerleave',reset);button.addEventListener('focus',animate);button.addEventListener('blur',reset)
});
$('.th-more').onclick=e=>{if($('.th-more').getAttribute('href')==='#th-detail'){e.preventDefault();$('.th-extra').scrollIntoView({block:'nearest',behavior:reduce.matches?'instant':'smooth'})}};
function resize(){const r=stage.getBoundingClientRect();W=r.width;H=r.height;ratio=Math.min(devicePixelRatio||1,anim.maxDpr,Math.sqrt(anim.maxCanvasPixels/Math.max(W*H,1)));canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);schedule()}
new ResizeObserver(resize).observe(stage);
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)schedule()}).observe(root);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
function schedule(){if(!raf&&visible&&!document.hidden)raf=requestAnimationFrame(draw)}
function draw(now){
  raf=0;if(!W||!H||!visible||document.hidden)return;
  if(!reduce.matches&&now-lastFrame<1000/anim.maxFps){schedule();return}const elapsed=lastFrame?clamp(now-lastFrame,15,500):33,dt=Math.min(elapsed,100);lastFrame=now;
  const sr=stage.getBoundingClientRect(),vr=visual.getBoundingClientRect(),vx=vr.left-sr.left,vy=vr.top-sr.top,vw=vr.width,vh=vr.height,cx=vx+vw*.5,cy=vy+vh*.46,scale=Math.min(vw*.36,vh*.37);
  const a=reduce.matches?1:1-Math.exp(-dt/anim.rotationEaseMs);
  if(returnPose&&active==='about'&&mode===3){
    const t=smooth((now-returnPose.at)/returnPose.duration);
    angle=lerp(returnPose.az,0,t);elevation=lerp(returnPose.el,EL,t);targetAngle=0;targetElevation=EL;
    if(now-returnPose.at>=returnPose.duration+anim.returnPauseMs){returnPose=null;angle=targetAngle=0;elevation=targetElevation=EL;autoPhase=startPhase();manualUntil=now+DURATION;setMode(0)}
  }else{
    if(az.enabled&&active==='about'&&!drag&&!terminalOpen&&!reduce.matches&&now>manualUntil){autoPhase=(autoPhase+elapsed*Math.PI*2/az.periodMs)%(Math.PI*2);targetAngle=minAZ+(maxAZ-minAZ)*.5*(1-Math.cos(autoPhase))}
    angle=lerp(angle,targetAngle,a);elevation=lerp(elevation,targetElevation,a);
  }
  modeBlend=reduce.matches?1:smooth((now-modeAt)/DURATION);let moving=Math.abs(angle-targetAngle)>.001||modeBlend<1;
  if(hovered&&now>nextMarker&&!reduce.matches)randomMarker();
  faceMix=lerp(faceMix,active==='about'&&ready?1:0,a);
  const co=Math.cos(angle),si=Math.sin(angle),ce=Math.cos(elevation),se=Math.sin(elevation),morphT=reduce.matches?1:clamp((now-burstAt)/DURATION,0,1),explosion=Math.pow(Math.sin(Math.PI*morphT),1.35);
  function project(x,y,z){const X=x*co+z*si,Z=z*co-x*si,Y=y*ce+Z*se,Z2=Z*ce-y*se,perspective=1+.11*Z2;return [cx+X*scale*perspective,cy+Y*scale*perspective,Z2]}
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,W,H);
  // Faint animated graph plus orthogonal traces; attenuated behind the main object and the text.
  const clock=reduce.matches?0:now*anim.network.speed;
  const nn=net.map(n=>({x:n.x*W+Math.sin(clock*n.s+n.a)*22,y:n.y*H+Math.cos(clock*n.s+n.b)*15}));
  function quiet(x,y){const d=Math.hypot((x-cx)/(radiusHint(vw,vh)),(y-cy)/(radiusHint(vw,vh)));return .25+.75*clamp(d-.55,0,1)}
  function radiusHint(w,h){return Math.max(1,Math.min(w,h)*.45)}
  for(let i=0;i<nn.length;i++){
    const p=nn[i];for(let j=i+1;j<nn.length;j++){
      const q=nn[j],d=Math.hypot(p.x-q.x,p.y-q.y),reach=Math.min(anim.network.reachPx,W*.24);
      if(d<reach){const opacity=(1-d/reach)*anim.network.opacity*quiet((p.x+q.x)/2,(p.y+q.y)/2);ctx.globalAlpha=opacity;ctx.strokeStyle=(i+j)%3===0?pal.networkMint:pal.networkCyan;ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(p.x,p.y);if((i+j)%4===0){const mid=(p.x+q.x)/2;ctx.lineTo(mid,p.y);ctx.lineTo(mid,q.y)}ctx.lineTo(q.x,q.y);ctx.stroke()}
    }
    ctx.globalAlpha=(.12+.13*(.5+.5*Math.sin(clock*3+net[i].a)))*quiet(p.x,p.y);ctx.fillStyle=i%3===0?pal.nodeMint:pal.nodeCyan;ctx.beginPath();ctx.arc(p.x,p.y,i%4===0?1.8:.9,0,Math.PI*2);ctx.fill();
  }
  ctx.globalAlpha=1;
  if(terminalOpen){if(!reduce.matches)schedule();return}
  // Quiet radar grid behind the object.
  if(anim.radar.enabled){
  const radius=Math.min(vw,vh)*.405*(1+(reduce.matches?0:anim.radar.breathingAmplitude*Math.sin(now/anim.radar.breathingMs))),radarTurn=reduce.matches?0:now/anim.radar.speedMs+.1*Math.sin(now/4900);ctx.strokeStyle=pal.radar;ctx.lineWidth=.75;ctx.globalAlpha=.85;for(let i=1;i<=anim.radar.rings;i++){ctx.beginPath();ctx.arc(cx,cy,radius*i/anim.radar.rings,0,Math.PI*2);ctx.stroke()}
  ctx.beginPath();ctx.moveTo(cx-radius-9,cy);ctx.lineTo(cx+radius+9,cy);ctx.moveTo(cx,cy-radius-9);ctx.lineTo(cx,cy+radius+9);ctx.stroke();
  ctx.strokeStyle=pal.radarTicks;ctx.beginPath();for(let i=0;i<60;i++){const t=i*Math.PI/30+radarTurn,r=radius+4,l=i%5===0?8:3;ctx.moveTo(cx+r*Math.cos(t),cy+r*Math.sin(t));ctx.lineTo(cx+(r+l)*Math.cos(t),cy+(r+l)*Math.sin(t))}ctx.stroke();ctx.globalAlpha=1;}

  if(active==='about'&&!portraitLoaded){if(!reduce.matches)schedule();return}
  const originalSignature=active!=='about'&&mode===0&&modeBlend>.98&&faceMix<.02,originalBuckets=Array.from({length:32},()=>[]),buckets=new Map(),facePoints=[],solidMix=active==='about'?(mode===3?smooth((modeBlend-.35)/.65):previousMode===3?1-smooth(modeBlend/.75):0):0,mold=solidMix>.995;
  ctx.save();ctx.beginPath();ctx.rect(vx,vy,vw,vh);ctx.clip();
  const pointLimit=active==='about'?Math.floor(PN*density):Math.floor(N*density);
  function dotColor(m,p,t,z){const normalZ=((t.nz??1)*co-(t.nx??0)*si)*ce+(t.ny??0)*se,nx=(t.nx??0)*co+(t.nz??1)*si,ny=(t.ny??0)*ce-((t.nz??1)*co-(t.nx??0)*si)*se;
    const ll=clamp(.27+.73*(-.28*nx+.48*ny+.83*normalZ),.12,1);
    if(active==='about'){
      if(m===1)return [180*ll+22,218*ll+25,217*ll+25];
      if(m===2)return [255*(t.R??.5)*(.77+.33*ll),255*(t.G??.5)*(.77+.33*ll),255*(t.B??.5)*(.77+.33*ll)];
      if(m===3)return [200*ll+32,200*ll+32,200*ll+32];
      const power=clamp((.42+.85*ll)*(.42+1.45*Math.pow(t.l,.8)),.18,1.05),u=clamp(.5-p.y*.35-p.x*.25,0,1);return pc.portraitSignature.from.map((v,j)=>lerp(v,pc.portraitSignature.to[j],u)*power);
    }
    const l=clamp(p.l*(.57+.43*clamp((z+.85)/1.7,0,1)),0,1),m2=clamp((z+.65)/1.4*.65+(p.x+.9)/1.8*.35,0,1);
    if(m===1)return [100+100*l,140+80*l,145+75*l];if(m===2)return [160*l+35,172*l+32,184*l+28];if(m===3)return [180*l+35,180*l+35,180*l+35];
    return [lerp(pc.shapeSignature.from[0],pc.shapeSignature.to[0],m2),lerp(pc.shapeSignature.from[1],pc.shapeSignature.to[1],l),lerp(pc.shapeSignature.from[2],pc.shapeSignature.to[2],m2)]
  }
  for(let i=0;i<PN;i++){
    const p=pts[i],t=targetShape[i%targetShape.length],vis=i<pointLimit?1:0;
    if(!vis&&p.vis<.008){p.vis=0;continue}
    const d=Math.abs(t.x-p.x)+Math.abs(t.y-p.y)+Math.abs(t.z-p.z)+Math.abs(t.l-p.l);if(d>.003)moving=true;
    const ease=reduce.matches?1:1-Math.exp(-dt/(anim.morphEaseMs+(i%17)*anim.morphStaggerMs));p.x=lerp(p.x,t.x,ease);p.y=lerp(p.y,t.y,ease);p.z=lerp(p.z,t.z,ease);p.l=lerp(p.l,t.l,ease);p.vis=lerp(p.vis,vis,ease);
    if(p.vis<.008||mold)continue;
    const band=clamp((p.y+1)/2,0,1),axisBand=effect.axis?clamp((p.x+1)/2,0,1):band,localT=clamp((morphT-axisBand*.24)/.76,0,1),wave=explosion>.0001?Math.sin(Math.PI*localT):0;
    let xx=p.x,yy=p.y,zz=p.z;
    if(wave>.0001){
      const w=wave*effect.amp,sign=effect.sign,k=(i%13)/12,phi=effect.seed;
      if(effect.kind===0){const twist=w*sign*(.75+.5*Math.sin(band*6.283+i%3*2.094+phi)),c=Math.cos(twist),sn=Math.sin(twist),spread=1+w*(.15+.23*k);xx=(p.x*c+p.z*sn)*spread;zz=(p.z*c-p.x*sn)*spread;yy+=w*.13*Math.sin(i*.53+band*8+phi)}
      else if(effect.kind===1){const layer=Math.floor(axisBand*9),shift=sign*w*.33*Math.sin(layer*1.7+phi);xx+=shift;zz+=w*.29*Math.cos(layer*1.7+phi);yy+=w*.1*Math.sin(i*.31+phi)}
      else if(effect.kind===2){const a=w*sign*(.5+1.05*k),c=Math.cos(a),sn=Math.sin(a),spread=1+w*.26;xx=(p.x*c-p.y*sn)*spread;yy=(p.x*sn+p.y*c)*spread;zz+=w*.20*Math.cos(k*6.28+phi)}
      else {const spread=1+w*(.14+.32*k),shift=w*.19*Math.sin(band*13+phi);xx=p.x*spread+sign*shift;yy=p.y*spread+w*.07*Math.cos(i*.37+phi);zz=p.z*spread+shift}
    }
    const [x,y,z]=project(xx,yy,zz);let dx=0,dy=0;
    if(mouse&&!terminalOpen&&radiusSetting>0&&!reduce.matches){const xx=x-mouse.x,yy=y-mouse.y,r=Math.min(radiusSetting,vw*.45),dist=Math.hypot(xx,yy);if(dist<r){const force=Math.pow(1-dist/r,1.4)*r*1.32;dx=xx/(dist||1)*force;dy=yy/(dist||1)*force}}
    p.dx=lerp(p.dx,dx,.21);p.dy=lerp(p.dy,dy,.21);
    const normalZ=((t.nz??1)*co-(t.nx??0)*si)*ce+(t.ny??0)*se;
    const occlusion=lerp(1,clamp((normalZ+.16)/.34,.015,1),faceMix),alpha=p.vis*occlusion*(1-solidMix)*(active==='about'?1:(.10+p.l*.86));
    if(alpha<.025)continue;
    if(originalSignature){const light=clamp(p.l*(.57+.43*clamp((z+.85)/1.7,0,1)),0,1),mix=clamp((z+.65)/1.4*.65+(p.x+.9)/1.8*.35,0,1);const b=clamp(Math.floor(light*8),0,7)+8*clamp(Math.floor(mix*4),0,3);originalBuckets[b].push([x+p.dx,y+p.dy]);continue}
    const c2=dotColor(mode,p,t,z),c1=modeBlend<.999?dotColor(previousMode,p,t,z):c2,mixT=smooth(clamp(modeBlend+(band-.5)*explosion*.38,0,1));
    if(active==='about'){
      if(faceMix>.98&&normalZ<-.09&&explosion<.01)continue;
      const col=c1.map((v,j)=>clamp(Math.round(lerp(v,c2[j],mixT)),0,255));
      const nx=(t.nx??0)*co+(t.nz??1)*si,ny=(t.ny??0)*ce-((t.nz??1)*co-(t.nx??0)*si)*se,light=clamp(.27+.73*(-.28*nx+.48*ny+.83*normalZ),.12,1);
      facePoints.push([z,x+p.dx,y+p.dy,alpha,col,dot*.5*clamp(scale/225,.52,1.2)*(.84+.22*light)*(reduce.matches?1:1+anim.dotPulseAmplitude*Math.sin(now*anim.dotPulseSpeed+(i%17)*.37))]);continue;
    }
    const col=c1.map((v,j)=>clamp(Math.round(lerp(v,c2[j],mixT)/16)*16,0,255)),al=Math.max(1,Math.round(alpha*5))/5,bucketKey=(((col[0]*256+col[1])*256+col[2])*5+Math.round(al*5));
    let bucket=buckets.get(bucketKey);if(!bucket){bucket={col,al,pts:[]};buckets.set(bucketKey,bucket)}bucket.pts.push([x+p.dx,y+p.dy]);
  }
  // Far-to-near compositing preserves the approved face's depth and exact 8-bit photo colors.
  if(facePoints.length){facePoints.sort((a,b)=>a[0]-b[0]);for(const q of facePoints){ctx.globalAlpha=q[3];ctx.fillStyle='rgb('+q[4].join(',')+')';ctx.beginPath();ctx.arc(q[1],q[2],q[5],0,Math.PI*2);ctx.fill()}}
  if(originalSignature)for(let i=0;i<32;i++){const l=(i%8)/7,m=Math.floor(i/8)/3;ctx.globalAlpha=.10+l*.86;ctx.fillStyle='rgb('+Math.round(lerp(pc.shapeSignature.from[0],pc.shapeSignature.to[0],m))+','+Math.round(lerp(pc.shapeSignature.from[1],pc.shapeSignature.to[1],l))+','+Math.round(lerp(pc.shapeSignature.from[2],pc.shapeSignature.to[2],m))+')';const pulse=reduce.matches?1:1+anim.shapePulseAmplitude*Math.sin(now*anim.dotPulseSpeed+i*.65),r=clamp(vw/505,.63,1.12)*(.64+l*.55)*pulse*dot/1.8;ctx.beginPath();for(const [x,y] of originalBuckets[i]){ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2)}ctx.fill()}
  let bi=0;
  for(const b of buckets.values()){const lum=(b.col[0]+b.col[1]+b.col[2])/765,pulse=reduce.matches?1:1+anim.shapePulseAmplitude*Math.sin(now*anim.dotPulseSpeed+(b.col[0]*.019+b.col[1]*.031+b.col[2]*.043)),r=(active==='about'?dot*.5:clamp(vw/505,.63,1.12)*(.64+lum*.55)*dot/1.8)*pulse;bi++;ctx.globalAlpha=b.al;ctx.fillStyle='rgb('+b.col.join(',')+')';ctx.beginPath();for(const [x,y] of b.pts){ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2)}ctx.fill()}
  if(solidMix>.005){
    const size=scale*256/237*2,res=Math.round(clamp(size*ratio,256,1024));
    const image=drawSolid(co,si,ce,se,res);
    if(image){ctx.globalAlpha=solidMix;ctx.drawImage(image,cx-size/2,cy-size/2,size,size)}
  }
  if(mouse&&!terminalOpen&&radiusSetting>0&&!drag){ctx.globalAlpha=.20;ctx.strokeStyle=pal.secondary;ctx.lineWidth=.7;ctx.beginPath();ctx.arc(mouse.x,mouse.y,Math.min(radiusSetting,vw*.45),0,Math.PI*2);ctx.stroke()}
  // A luminous scan line travels through the transforming cloud only during transitions.
  if(explosion>.045&&!terminalOpen){const progress=effect.sign>0?morphT:1-morphT,sy=cy-scale+2*scale*progress,sx=cx-scale+2*scale*progress;ctx.globalAlpha=explosion*.32;ctx.strokeStyle=pal.scan;ctx.lineWidth=.9;ctx.setLineDash([3,7]);ctx.beginPath();if(effect.axis){ctx.moveTo(sx,cy-scale*.91);ctx.lineTo(sx,cy+scale*.91)}else{ctx.moveTo(cx-scale*.91,sy);ctx.lineTo(cx+scale*.91,sy)}ctx.stroke();ctx.setLineDash([])}
  ctx.restore();ctx.globalAlpha=1;
  markerWorld=markerWorld.map((v,i)=>lerp(v,markerTarget[i],reduce.matches?1:1-Math.exp(-dt/anim.markerEaseMs)));
  const marker=project(...markerWorld),pill=root.querySelector('.th-pill[data-section="'+active+'"]')||root.querySelector('.th-hire'),pr=pill.getBoundingClientRect(),nextAnchor=[pr.left-sr.left+pr.width/2,pr.bottom-sr.top],elbow=vy+18;
  if(!anchor)anchor=nextAnchor;else anchor=anchor.map((v,i)=>lerp(v,nextAnchor[i],reduce.matches?1:1-Math.exp(-dt/anim.anchorEaseMs)));
  ctx.strokeStyle=pal.legend;ctx.lineWidth=.9;ctx.globalAlpha=.65;ctx.beginPath();ctx.moveTo(...anchor);ctx.lineTo(anchor[0],elbow);ctx.lineTo(marker[0],elbow);ctx.lineTo(marker[0],marker[1]-6);ctx.stroke();ctx.globalAlpha=1;
  ctx.strokeStyle=pal.markerRing;ctx.lineWidth=1;ctx.beginPath();ctx.arc(marker[0],marker[1],6,0,Math.PI*2);ctx.stroke();ctx.fillStyle=pal.markerDot;ctx.beginPath();ctx.arc(marker[0],marker[1],2,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  const fmt=n=>(n>=0?'+':'-')+String(Math.abs(Math.round(n/RAD))).padStart(2,'0')+'°';
  $('#th-azimuth').textContent='AZ '+fmt(angle)+' · EL '+fmt(elevation);
  if(moving||!reduce.matches)schedule();
}

function position(e){const r=stage.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
visual.addEventListener('pointermove',e=>{if(terminalOpen||e.target.closest('button,input,label,.th-shell')){mouse=null;return}mouse=position(e);if(drag){targetAngle=active==='about'?clamp(drag.angle+(e.clientX-drag.x)*manualAz.dragSensitivity,manualAz.minDeg*RAD,manualAz.maxDeg*RAD):clamp(drag.angle+(e.clientX-drag.x)*manualAz.dragSensitivity,-manualAz.shapeCapDeg*RAD,manualAz.shapeCapDeg*RAD);if(active==='about')targetElevation=clamp(drag.el+(e.clientY-drag.y)*manualAz.elevationSensitivity,-manualAz.elevationCapDeg*RAD,manualAz.elevationCapDeg*RAD);manual()}schedule()});
visual.addEventListener('pointerleave',()=>{if(!drag){mouse=null;schedule()}});
visual.addEventListener('pointerdown',e=>{if(terminalOpen||e.target.closest('button,input,label,.th-shell'))return;manual();drag={x:e.clientX,y:e.clientY,angle:targetAngle,el:targetElevation};visual.setPointerCapture(e.pointerId)});
const release=()=>{if(drag)manual();mouse=null;drag=null;schedule()};visual.addEventListener('pointerup',release);visual.addEventListener('pointercancel',release);
visual.addEventListener('wheel',e=>{if(terminalOpen||e.target.closest('input,.th-shell'))return;phase+=e.deltaY*manualAz.scrollSensitivity;targetAngle=active==='about'?clamp(targetAngle+e.deltaY*manualAz.scrollSensitivity,manualAz.minDeg*RAD,manualAz.maxDeg*RAD):manualAz.shapeCapDeg*RAD*Math.sin(phase+.19);manual();schedule()},{passive:true});
root.querySelectorAll('[data-turn]').forEach(b=>b.onclick=()=>{targetAngle=clamp(targetAngle+Number(b.dataset.turn)*Math.PI/180,active==='about'?manualAz.minDeg*RAD:-manualAz.shapeCapDeg*RAD,active==='about'?manualAz.maxDeg*RAD:manualAz.shapeCapDeg*RAD);manual();schedule()});

const shell=$('.th-shell'),out=$('.th-shell-output'),input=$('.th-shell input');let cwd='~',history=[],hi=0;
function toggleShell(open=shell.hidden){shell.hidden=!open;terminalOpen=open;stage.classList.toggle('terminal-open',open);$('.th-terminal-button').setAttribute('aria-expanded',String(open));if(open){hovered=null;mouse=null;baseMode();schedule();input.focus({preventScroll:true})}else { $('.th-terminal-button').focus({preventScroll:true});burst();schedule() }}
function line(text,cls=''){const p=document.createElement('p');p.className=cls;p.textContent=text;out.append(p);out.scrollTop=out.scrollHeight}
function component(id){select(id,false);baseMode();const d=sections[id],card=document.createElement('div');card.className='th-terminal-component';const h=document.createElement('h3');h.textContent=d.category;const p=document.createElement('p');p.textContent=d.description;const e=document.createElement('div');e.className='th-extra';e.innerHTML=d.body;card.append(h,p,e);out.append(card);out.scrollTop=out.scrollHeight}
function list(keys){if(!keys.length){line('No matches.');return}const wrap=document.createElement('div');for(const k of keys){const b=document.createElement('button');b.type='button';b.textContent=k+'/';b.onclick=()=>component(k);wrap.append(b)}out.append(wrap);out.scrollTop=out.scrollHeight}
$('.th-terminal-button').onclick=()=>toggleShell();$('.th-shell-top button').onclick=()=>toggleShell(false);
$('.th-shell form').onsubmit=e=>{e.preventDefault();const str=input.value.trim();input.value='';if(!str)return;history.push(str);hi=history.length;line(cwd+' $ '+str,'th-command-echo');const [cmd,...parts]=str.toLowerCase().split(/\s+/),arg=parts.join(' ').replace(/^\/+|\/+$/g,'').replace(/\.md$/,'');
 if(cmd==='ls'&&arg==='packages')line(site.links.npm);else if(cmd==='ls')list([...Object.keys(sections),'packages','credentials','links']);else if(cmd==='glob'){const pattern=arg||'*',re=new RegExp('^'+pattern.split('').map(c=>c==='*'?'.*':c==='?'?'.':/[a-z0-9_-]/i.test(c)?c:'\\'+c).join('')+'$');list(Object.keys(sections).filter(k=>re.test(k)))}
 else if(cmd==='help')line('ls · cd <section> · cat <section> · open <section> · whoami · grep <term> · glob <pattern> · pwd · clear · exit');
 else if(cmd==='clear')out.replaceChildren();else if(cmd==='exit')toggleShell(false);else if(cmd==='pwd')line(cwd==='~'?'/':'/'+cwd);else if(cmd==='whoami')component('about');
 else if(cmd==='cd'&&(!arg||arg==='..'||arg==='~')){cwd='~';$('#th-prompt').textContent='~ $'}
 else if(['cat','open'].includes(cmd)&&(Object.hasOwn(site.links,arg)||['packages','credentials','links'].includes(arg))){const href=arg==='packages'?site.links.npm:arg==='credentials'?'/resume/':arg==='links'?'/links/':site.links[arg];const link=document.createElement('a');link.href=href;link.textContent=href;out.append(link)}
 else if(['cd','cat','open'].includes(cmd)&&sections[arg||cwd]){const key=arg||cwd;if(cmd==='cd'){cwd=key;$('#th-prompt').textContent=cwd+' $'}component(key)}
 else if(cmd==='grep')list(Object.keys(sections).filter(k=>arg&&(k+' '+JSON.stringify(sections[k])).toLowerCase().includes(arg)));
 else line('Try help.');out.scrollTop=out.scrollHeight};
input.addEventListener('keydown',e=>{if(e.key==='Escape')toggleShell(false);else if(e.key==='ArrowUp'){e.preventDefault();hi=Math.max(0,hi-1);input.value=history[hi]||''}else if(e.key==='ArrowDown'){e.preventDefault();hi=Math.min(history.length,hi+1);input.value=history[hi]||''}});
if(initial==='about'){angle=targetAngle=startAZ;}else{active=pinned=initial;targetShape=shapes[initial];angle=targetAngle=sections[initial].a;elevation=targetElevation=0;for(let i=0;i<PN;i++){const t=targetShape[i%targetShape.length];Object.assign(pts[i],t,{vis:i<N*density?1:0})}}refresh(initial);
if(typeof window!=='undefined'&&window.self!==window.top)root.classList.add('th-embedded');resize();
})();
