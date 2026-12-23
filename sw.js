
'use strict';
const RELEASE=304;
const PREFIX='moriniwa-pwa-';
const CACHE=PREFIX+'v'+RELEASE;
// v303: portraits and the 3D engine have the version in their address, so they are kept when the game is updated.
const ART='moriniwa-art';
const ROOT=new URL('./',self.location.href);
const asset=p=>new URL(p,ROOT).href;
const ENGINE='https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
const SHELL=asset('island.html');
const INDEX=asset('index.html');
const OFFLINE_HTML='<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>森庭離線</title><body style="background:#162a29;color:#eee9d9;font:16px system-ui;padding:32px"><h1>森庭 MORINIWA</h1><p>尚未下載完整遊戲。請連線後重新開啟；原本的島嶼存檔不會被刪除。</p><button onclick="location.reload()">重新連線</button></body></html>';
const core=['index.html','manifest.webmanifest?v=304','vendor/qrcode-generator.js?v=137','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png','icons/moriniwa.svg'];
const optional=['city-roster','cityGuard','net','royalGuardian','skyTransit','trade'].map(k=>'portraits/kami-'+k+'.webp.b64?v=135').concat(['sea','water','rice','harvest','mountain','forest','plain'].map(k=>'portraits/kami-'+k+'.webp?v=103'));
async function fetchTimed(request,ms=9000){const c=new AbortController(),timer=setTimeout(()=>c.abort(),ms);try{return await fetch(request,{cache:'no-store',signal:c.signal})}finally{clearTimeout(timer)}}
async function checkedShell(response){if(!response?.ok)return false;const html=await response.clone().text();return html.includes('name="moriniwa-release" content="'+RELEASE+'"')}
function lasting(u){return u.href===ENGINE||u.origin===ROOT.origin&&u.pathname.startsWith(ROOT.pathname+'portraits/')&&u.searchParams.has('v')}
async function keepArt(url,r){const art=await caches.open(ART);await art.put(url,r);if(url===ENGINE)return;const u=new URL(url);for(const k of await art.keys()){const o=new URL(k.url);if(o.pathname===u.pathname&&o.href!==u.href)await art.delete(k)}}
async function warm(cache,path){try{const url=path.startsWith('https:')?path:asset(path);if(lasting(new URL(url))){if(await (await caches.open(ART)).match(url))return true;const a=await fetchTimed(new Request(url,{mode:'cors',credentials:url===ENGINE?'omit':'same-origin'}),12000);if(a.ok)await keepArt(url,a);return a.ok}const r=await fetchTimed(new Request(url,{mode:'cors',credentials:'same-origin'}),12000);if(r.ok)await cache.put(url,r);return r.ok}catch(e){return false}}
self.addEventListener('install',event=>{event.waitUntil((async()=>{const cache=await caches.open(CACHE);const r=await fetchTimed(asset('island.html?v='+RELEASE),15000);if(!await checkedShell(r))throw Error('Release shell not yet available');await cache.put(SHELL,r);const ok=await Promise.all([warm(cache,ENGINE),warm(cache,'vendor/qrcode-generator.js?v=137')]);if(ok.some(x=>!x))throw Error('Core engine or QR encoder unavailable');await Promise.allSettled(core.filter(x=>!x.startsWith('vendor/')).map(x=>warm(cache,x)));await self.skipWaiting()})())});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{const art=await caches.open(ART);for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE){try{const old=await caches.open(name);for(const k of await old.keys())if(lasting(new URL(k.url))&&!await art.match(k.url)){const r=await old.match(k);if(r)await art.put(k.url,r)}}catch(e){}await caches.delete(name)}await self.clients.claim();for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true}))c.postMessage({type:'MORINIWA_VERSION',release:RELEASE});const cache=await caches.open(CACHE);await Promise.allSettled(optional.map(x=>warm(cache,x)))})())});
self.addEventListener('message',event=>{if(event.data?.type==='MORINIWA_GET_VERSION')event.source?.postMessage({type:'MORINIWA_VERSION',release:RELEASE});
 if(event.data?.type==='MORINIWA_LANG'&&/^(zh|en|th|ja)$/.test(event.data.lang))event.waitUntil(caches.open('moriniwa-lang').then(c=>c.put(asset('__lang'),new Response(event.data.lang))))});
// v294 語言: notifications in the player's language — the same dictionary the page uses, looked up whole or piece by piece.
async function pushLang(){try{const r=await (await caches.open('moriniwa-lang')).match(asset('__lang'));return r?await r.text():'zh'}catch(e){return 'zh'}}
async function pushDict(lang){if(lang!=='en'&&lang!=='th')return null;try{const r=await getAsset(new Request(asset('i18n/'+lang+'.json?v='+RELEASE)));return r.ok?await r.json():null}catch(e){return null}}
function pushTr(d,s){if(!d||!/[\u3400-\u9fff]/.test(s))return s;if(d[s])return d[s].replace(/\u200b/g,'');const keys=Object.keys(d).filter(k=>s.includes(k)).sort((a,b)=>b.length-a.length);let out='',i=0;
 while(i<s.length){const k=keys.find(k=>s.startsWith(k,i));if(k){const t=d[k].replace(/\u200b/g,'');if(t&&out&&/\w$/.test(out)&&/^\w/.test(t))out+=' ';out+=t;i+=k.length;if(t&&/\w$/.test(t)&&/^\w/.test(s.slice(i)))out+=' '}else out+=s[i++]}
 return /[\u3400-\u9fff]/.test(out)?out:out.replace(/[，。：；！？、]/g,c=>({'，':', ','。':'. ','：':': ','；':'; ','！':'! ','？':'? ','、':', '})[c]).replace(/[「『]/g,'“').replace(/[」』]/g,'”').replace(/ {2,}/g,' ').trim()}

function isGameNav(u){return u.origin===ROOT.origin&&(u.pathname===ROOT.pathname||u.pathname===new URL('index.html',ROOT).pathname||u.pathname===new URL('island.html',ROOT).pathname)}
async function navigation(req){const cache=await caches.open(CACHE),u=new URL(req.url),isIndex=u.pathname!==new URL('island.html',ROOT).pathname,canonical=isIndex?INDEX:SHELL;try{const r=await fetchTimed(req,6500);if(r.ok){if(!isIndex){const html=await r.clone().text();const match=html.match(/name="moriniwa-release" content="(\d+)"/);if(match&&Number(match[1])>=RELEASE){if(Number(match[1])===RELEASE)await cache.put(SHELL,r.clone());return r}const known=await cache.match(SHELL);if(known)return known}else{await cache.put(INDEX,r.clone());return r}}}catch(e){}const hit=await cache.match(canonical);if(hit)return hit;if(isIndex)return Response.redirect(SHELL+'?v='+RELEASE,302);return new Response(OFFLINE_HTML,{status:503,headers:{'Content-Type':'text/html;charset=utf-8'}})}
function allowedAsset(u){return u.href===ENGINE||u.origin===ROOT.origin&&u.pathname.startsWith(ROOT.pathname)&&(/^(?:icons|portraits|vendor|i18n)\//.test(u.pathname.slice(ROOT.pathname.length))||u.pathname===new URL('manifest.webmanifest',ROOT).pathname)}
async function getAsset(req){if(lasting(new URL(req.url))){const art=await caches.open(ART),had=await art.match(req.url);if(had)return had;try{const r=await fetchTimed(req,20000);if(r.ok)await keepArt(req.url,r.clone());return r}catch(e){return new Response('',{status:503,statusText:'Offline'})}}const cache=await caches.open(CACHE);const hit=await cache.match(req);if(hit)return hit;try{const r=await fetchTimed(req,12000);if(r.ok)await cache.put(req,r.clone());return r}catch(e){return new Response('',{status:503,statusText:'Offline'})}}
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET'||req.headers.has('range'))return;const u=new URL(req.url);if(req.mode==='navigate'&&isGameNav(u)){event.respondWith(navigation(req));return}if(allowedAsset(u)){event.respondWith(getAsset(req));return}});
// version.json is deliberately never cached so update checks reflect the deployed release.
// v241 推播通知: the game server's encrypted messages (friend visits, gifts, festivals, the evening reminder).
self.addEventListener('push',event=>{let d={};try{d=event.data?event.data.json():{}}catch(e){d={body:event.data?event.data.text():''}}const icon=new URL('icons/icon-192.png',ROOT).href;
 event.waitUntil((async()=>{const lang=await pushLang(),dict=await pushDict(lang);
  return self.registration.showNotification(pushTr(dict,String(d.title||'森庭')).slice(0,80),{body:pushTr(dict,String(d.body||'')).slice(0,200),tag:String(d.tag||'moriniwa').slice(0,40),renotify:!!d.tag,icon,badge:icon,lang:dict?lang:'zh-TW',data:{url:new URL(d.url||'island.html',ROOT).href}})})())});
self.addEventListener('notificationclick',event=>{event.notification.close();const url=event.notification.data?.url||new URL('island.html',ROOT).href;
 event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{for(const c of list)if(c.url.startsWith(ROOT.href)&&'focus' in c)return c.focus();return self.clients.openWindow(url)}))});
