
'use strict';
const RELEASE=371;
const PREFIX='moriniwa-pwa-';
const CACHE=PREFIX+'v'+RELEASE;
// v303: portraits and the 3D engine have the version in their address, so they are kept when the game is updated.
const ART='moriniwa-art';
const ROOT=new URL('./',self.location.href);
const asset=p=>new URL(p,ROOT).href;
const ENGINE='https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.min.js';
// v313: a newer page fetched while this worker is still in charge waits here for that release's own worker.
const NEXT='moriniwa-next';
// v313: Google's sign-in code never changes under these addresses, so it is kept like the engine.
const SIGNIN=['app','auth'].map(k=>'https://www.gstatic.com/firebasejs/10.14.1/firebase-'+k+'.js');
const HTML={'content-type':'text/html; charset=utf-8'},JS={'content-type':'text/javascript; charset=utf-8'};
const SHELL=asset('island.html');
const OFFLINE_HTML='<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>森庭離線</title><body style="background:#162a29;color:#eee9d9;font:16px system-ui;padding:32px"><h1>森庭 MORINIWA</h1><p>尚未下載完整遊戲。請連線後重新開啟；原本的島嶼存檔不會被刪除。</p><button onclick="location.reload()">重新連線</button></body></html>';
const core=['design/forest.css?v=370','design/kamon.svg','design/ridges.svg','design/waves.svg','design/tsukiyo.webp','manifest.webmanifest?v=371','vendor/qrcode-generator.js?v=137','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png','icons/moriniwa.svg'];
const optional=['city-roster','cityGuard','net','royalGuardian','skyTransit','trade'].map(k=>'portraits/kami-'+k+'.webp.b64?v=135').concat(['sea','water','rice','harvest','mountain','forest','plain'].map(k=>'portraits/kami-'+k+'.webp?v=103'),'vendor/halls.js?v=370');
async function fetchTimed(request,ms=9000){const c=new AbortController(),timer=setTimeout(()=>c.abort(),ms);try{return await fetch(request,{cache:'no-store',signal:c.signal})}finally{clearTimeout(timer)}}
// The time limit covers the whole answer. A page whose download stalled half-way used to be waited for without end.
async function textTimed(url,ms){const c=new AbortController(),timer=setTimeout(()=>c.abort(),ms);try{const r=await fetch(url,{cache:'no-store',credentials:'same-origin',signal:c.signal});if(!r.ok)throw Error('HTTP '+r.status);return await r.text()}finally{clearTimeout(timer)}}
// v313: the game is one file on the server. Here it is kept as two, the page and its script, so that the browser can also
// keep the script it has already worked through instead of reading three million characters again on every visit.
function split(html){const m=/name="moriniwa-release" content="(\d+)"/.exec(html),open='<script type="module">',a=html.indexOf(open),b=a<0?-1:html.indexOf('</script>',a);if(!m||b<0)return null;const src='./game.js?v='+m[1],k=m.index-6;
 return {release:Number(m[1]),code:html.slice(a+open.length,b),page:html.slice(0,k)+'<link rel="modulepreload" href="'+src+'">'+html.slice(k,a)+'<script type="module" src="'+src+'"></script>'+html.slice(b+9)}}
const gameUrl=v=>asset('game.js?v='+v),pageUrl=v=>asset('island.html?v='+v);
async function keepPage(cache,at,p){await Promise.all([cache.put(at,new Response(p.page,{headers:HTML})),cache.put(gameUrl(p.release),new Response(p.code,{headers:JS}))])}
const remote=h=>h===ENGINE||SIGNIN.includes(h);
// v317: the insides of the shrines (vendor/halls.js) have a version of their own as well, and stay through updates that do not touch them.
function lasting(u){return remote(u.href)||u.origin===ROOT.origin&&(u.pathname.startsWith(ROOT.pathname+'portraits/')||u.pathname===ROOT.pathname+'vendor/halls.js')&&u.searchParams.has('v')}
async function keepArt(url,r){const art=await caches.open(ART);await art.put(url,r);if(remote(url))return;const u=new URL(url);for(const k of await art.keys()){const o=new URL(k.url);if(o.pathname===u.pathname&&o.href!==u.href)await art.delete(k)}}
async function warm(cache,path){try{const url=path.startsWith('https:')?path:asset(path);if(lasting(new URL(url))){if(await (await caches.open(ART)).match(url))return true;const a=await fetchTimed(new Request(url,{mode:'cors',credentials:remote(url)?'omit':'same-origin'}),12000);if(a.ok)await keepArt(url,a);return a.ok}const r=await fetchTimed(new Request(url,{mode:'cors',credentials:'same-origin'}),12000);if(r.ok)await cache.put(url,r);return r.ok}catch(e){return false}}
// v313: newer Chromes fetch the page themselves while this worker is waking up, and hand that same download to the worker.
// Reading it to the end before answering left both sides waiting for each other, so opening the game after the browser had
// been closed stopped at a blank screen. Pages are now answered here alone, and never from that download.
self.addEventListener('install',event=>{try{if(event.addRoutes)event.waitUntil(Promise.resolve(event.addRoutes({condition:{requestMode:'navigate'},source:'fetch-event'})).catch(()=>{}))}catch(e){}
event.waitUntil((async()=>{const cache=await caches.open(CACHE),kept=await (await caches.open(NEXT)).match(pageUrl(RELEASE));let p=kept?split(await kept.text()):null;if(p?.release!==RELEASE)p=split(await textTimed(pageUrl(RELEASE),30000));if(p?.release!==RELEASE)throw Error('Release shell not yet available');await keepPage(cache,SHELL,p);const ok=await Promise.all([warm(cache,ENGINE),warm(cache,'vendor/qrcode-generator.js?v=137')]);if(ok.some(x=>!x))throw Error('Core engine or QR encoder unavailable');await Promise.allSettled(core.filter(x=>!x.startsWith('vendor/')).concat(SIGNIN).map(x=>warm(cache,x)));await self.skipWaiting()})())});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{const art=await caches.open(ART);for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE){try{const old=await caches.open(name);for(const k of await old.keys())if(lasting(new URL(k.url))&&!await art.match(k.url)){const r=await old.match(k);if(r)await art.put(k.url,r)}}catch(e){}await caches.delete(name)}for(const k of await art.keys())if(!k.url.startsWith(ROOT.origin)&&!remote(k.url))await art.delete(k);const next=await caches.open(NEXT);for(const k of await next.keys())if(!(Number(new URL(k.url).searchParams.get('v'))>RELEASE))await next.delete(k);await self.clients.claim();for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true}))c.postMessage({type:'MORINIWA_VERSION',release:RELEASE});const cache=await caches.open(CACHE);await Promise.allSettled(optional.map(x=>warm(cache,x)))})())});
self.addEventListener('message',event=>{if(event.data?.type==='MORINIWA_GET_VERSION')event.source?.postMessage({type:'MORINIWA_VERSION',release:RELEASE});
 if(event.data?.type==='MORINIWA_LANG'&&/^(zh|en|th|ja)$/.test(event.data.lang))event.waitUntil(caches.open('moriniwa-lang').then(c=>c.put(asset('__lang'),new Response(event.data.lang))))});
// v294 語言: notifications in the player's language — the same dictionary the page uses, looked up whole or piece by piece.
async function pushLang(){try{const r=await (await caches.open('moriniwa-lang')).match(asset('__lang'));return r?await r.text():'zh'}catch(e){return 'zh'}}
async function pushDict(lang){if(lang!=='en'&&lang!=='th')return null;try{const r=await getAsset(new Request(asset('i18n/'+lang+'.json?v='+RELEASE)));return r.ok?await r.json():null}catch(e){return null}}
function pushTr(d,s){if(!d||!/[\u3400-\u9fff]/.test(s))return s;if(d[s])return d[s].replace(/\u200b/g,'');const keys=Object.keys(d).filter(k=>s.includes(k)).sort((a,b)=>b.length-a.length);let out='',i=0;
 while(i<s.length){const k=keys.find(k=>s.startsWith(k,i));if(k){const t=d[k].replace(/\u200b/g,'');if(t&&out&&/\w$/.test(out)&&/^\w/.test(t))out+=' ';out+=t;i+=k.length;if(t&&/\w$/.test(t)&&/^\w/.test(s.slice(i)))out+=' '}else out+=s[i++]}
 return /[\u3400-\u9fff]/.test(out)?out:out.replace(/[，。：；！？、]/g,c=>({'，':', ','。':'. ','：':': ','；':'; ','！':'! ','？':'? ','、':', '})[c]).replace(/[「『]/g,'“').replace(/[」』]/g,'”').replace(/ {2,}/g,' ').trim()}

function isGameNav(u){return u.origin===ROOT.origin&&(u.pathname===ROOT.pathname||u.pathname===new URL('index.html',ROOT).pathname||u.pathname===new URL('island.html',ROOT).pathname)}
// Which release is on the server? A tiny file; asked at most every 20 seconds and never waited for long.
let heard=0,heardAt=0;
async function newest(ms){if(Date.now()-heardAt<20000)return heard;try{heard=Number(JSON.parse(await textTimed(asset('version.json?check='+Date.now()),ms)).release)||0;heardAt=Date.now()}catch(e){}return heard}
// The page from the server: shown now, and kept for the worker of its own release.
async function fresh(v){const html=await textTimed(pageUrl(v),20000),p=split(html);if(!p)throw Error('Not the game page');
 if(p.release===RELEASE)await keepPage(await caches.open(CACHE),SHELL,p);
 else if(p.release>RELEASE){await caches.delete(NEXT);const next=await caches.open(NEXT);await Promise.all([next.put(pageUrl(p.release),new Response(html,{headers:HTML})),next.put(gameUrl(p.release),new Response(p.code,{headers:JS}))])}
 else throw Error('An older page');
 return new Response(p.page,{headers:HTML})}
// v313: the kept page opens at once when it is still the newest. Only a newer release is fetched before it is shown.
async function navigation(req){const u=new URL(req.url);
 if(u.pathname!==new URL('island.html',ROOT).pathname){const to=new URL('island.html',ROOT);to.search=u.search;to.searchParams.set('v',RELEASE);return Response.redirect(to.href,302)}
 const cache=await caches.open(CACHE),hit=await cache.match(SHELL),whole=hit&&await cache.match(gameUrl(RELEASE)),known=Math.max(await newest(hit?1300:5000),Number(u.searchParams.get('v'))||0);
 if(whole&&!(known>RELEASE))return hit;
 try{return await fresh(Math.max(known,RELEASE))}catch(e){}
 return whole?hit:new Response(OFFLINE_HTML,{status:503,headers:HTML})}
// The script that belongs to a kept page. Should it ever be missing, it is read out of the page on the server again.
async function gameCode(req){const v=Number(new URL(req.url).searchParams.get('v'))||RELEASE;for(const name of [CACHE,NEXT]){const r=await (await caches.open(name)).match(gameUrl(v));if(r)return r}try{const p=split(await textTimed(pageUrl(v),20000));if(p)return new Response(p.code,{headers:JS})}catch(e){}return new Response('',{status:503,statusText:'Offline'})}
function allowedAsset(u){return remote(u.href)||u.origin===ROOT.origin&&u.pathname.startsWith(ROOT.pathname)&&(/^(?:icons|portraits|vendor|i18n|design)\//.test(u.pathname.slice(ROOT.pathname.length))||u.pathname===new URL('manifest.webmanifest',ROOT).pathname)}
async function getAsset(req){if(lasting(new URL(req.url))){const art=await caches.open(ART),had=await art.match(req.url);if(had)return had;try{const r=await fetchTimed(req,20000);if(r.ok)await keepArt(req.url,r.clone());return r}catch(e){return new Response('',{status:503,statusText:'Offline'})}}const cache=await caches.open(CACHE);const hit=await cache.match(req);if(hit)return hit;try{const r=await fetchTimed(req,12000);if(r.ok)await cache.put(req,r.clone());return r}catch(e){return new Response('',{status:503,statusText:'Offline'})}}
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET'||req.headers.has('range'))return;const u=new URL(req.url);if(req.mode==='navigate'&&isGameNav(u)){event.respondWith(navigation(req));return}if(u.origin===ROOT.origin&&u.pathname===ROOT.pathname+'game.js'){event.respondWith(gameCode(req));return}if(allowedAsset(u)){event.respondWith(getAsset(req));return}});
// version.json is deliberately never cached so update checks reflect the deployed release.
// v241 推播通知: the game server's encrypted messages (friend visits, gifts, festivals, the evening reminder).
self.addEventListener('push',event=>{let d={};try{d=event.data?event.data.json():{}}catch(e){d={body:event.data?event.data.text():''}}const icon=new URL('icons/icon-192.png',ROOT).href;
 event.waitUntil((async()=>{const lang=await pushLang(),dict=await pushDict(lang);
  return self.registration.showNotification(pushTr(dict,String(d.title||'森庭')).slice(0,80),{body:pushTr(dict,String(d.body||'')).slice(0,200),tag:String(d.tag||'moriniwa').slice(0,40),renotify:!!d.tag,icon,badge:icon,lang:dict?lang:'zh-TW',data:{url:new URL(d.url||'island.html',ROOT).href}})})())});
self.addEventListener('notificationclick',event=>{event.notification.close();const url=event.notification.data?.url||new URL('island.html',ROOT).href;
 event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{for(const c of list)if(c.url.startsWith(ROOT.href)&&'focus' in c)return c.focus();return self.clients.openWindow(url)}))});
