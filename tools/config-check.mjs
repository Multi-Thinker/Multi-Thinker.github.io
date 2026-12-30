import assert from 'node:assert/strict';
import {config,routePages} from '../src/content.mjs';
const {animation:a,layout:l,links,visitors:v}=config;
for(const [key,val] of Object.entries({...config.palette,...config.shades}))assert(/^#[\da-f]{6}([\da-f]{2})?$/i.test(val),'Invalid color '+key);
assert(a.autoAz.minDeg<a.autoAz.maxDeg&&a.autoAz.startDeg>=a.autoAz.minDeg&&a.autoAz.startDeg<=a.autoAz.maxDeg);
assert(a.manualAz.minDeg<=a.autoAz.minDeg&&a.manualAz.maxDeg>=a.autoAz.maxDeg);
for(const name of ['periodMs','manualPauseMs'])assert(Number.isFinite(a.autoAz[name])&&a.autoAz[name]>0);
for(const key of ['transitionMs','accentHoldMs','solidHoldMs','rotationEaseMs','maxFps','maxCanvasPixels','maxDpr'])assert(Number.isFinite(a[key])&&a[key]>0);
assert(a.maxFps<=120&&a.maxDpr<=4&&a.radar.rings>=1&&a.radar.rings<=12&&a.network.nodes<=100);
for(const key of ['density','dot','radius']){const p=a.particles[key];assert(p.min<=p.default&&p.default<=p.max,key)}
assert(l.smallPhone<l.compact&&l.compact<l.mobileMax&&l.mobileMax<l.tabletMax&&l.tabletMax<l.largeMin&&l.largeMin<l.ultraMin);
assert(['discord','resend','telegram'].includes(v.provider),'Unknown visitor provider');
assert(v.enabled===false||/^https:\/\//.test(v.endpoint),'Visitor endpoint must be HTTPS');assert(!v.includeIp||!v.defaultEnabled,'IP alerts require explicit consent');
assert(Array.isArray(v.retryDelaysMs)&&v.retryDelaysMs.every(x=>Number.isFinite(x)&&x>0),'Invalid visitor retry delays');
assert(!config.analytics.enabled||/^G-[A-Z0-9]+$/.test(config.analytics.measurementId),'Invalid GA4 measurement ID');
assert(Number.isFinite(config.analytics.articleEngagementSeconds)&&config.analytics.articleEngagementSeconds>0);
for(const token of Object.values(config.searchVerification))assert(!token||/^[A-Za-z0-9_-]+$/.test(token),'Invalid search verification token');
for(const [key,link] of Object.entries(links)){assert(/^(https:\/\/|mailto:)/.test(link.href),'Unsafe link '+key);assert(link.label)}
assert.equal(new Set(routePages.map(x=>x.path)).size,routePages.length,'Duplicate route');for(const p of routePages){assert(p.title&&p.description&&p.body&&p.path.startsWith('/'));if(p.type==='article')assert(/^\d{4}-\d{2}-\d{2}$/.test(p.datePublished))}
assert(config.og.width===1200&&config.og.height===630,'OG artwork uses the approved 1200 × 630 canvas');
console.log('PASS: configuration, navigation, links, and content routes.');
