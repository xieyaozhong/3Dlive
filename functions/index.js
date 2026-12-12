'use strict';
const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {initializeApp}=require('firebase-admin/app');
const {getFirestore}=require('firebase-admin/firestore');
const {randomInt,randomBytes}=require('node:crypto');
const C=require('./core');
initializeApp();const db=getFirestore(),players=db.collection('moriniwaPlayers'),codes=db.collection('moriniwaCodes');
const uidOk=s=>typeof s==='string'&&s.length>0&&s.length<=128&&!s.includes('/');
const id=()=>randomBytes(16).toString('hex'),seed=()=>randomInt(1,1000000000);
const starterInventory={raise:8,path:12,grass:5,tree:3,flower:5,lamp:2};
function publicPlayer(p){return {uid:p.uid,name:p.name,code:p.code,faith:p.faith,tickets:p.tickets,inventory:p.inventory,generated:!!p.island,revision:p.revision,friendIds:p.friendIds,incoming:p.incoming,outgoing:p.outgoing,visits:p.visits||[]}}
function state(p){return {player:publicPlayer(p),island:p.island||null}}
async function read(tx,uid){C.ensure(uidOk(uid),'無效帳號');const d=await tx.get(players.doc(uid));C.ensure(d.exists,'找不到玩家');return d.data()}
function write(tx,p){tx.set(players.doc(p.uid),p)}
function invalidateSession(p){p.session=null;p.ritual=null}
const config={region:'asia-east1',maxInstances:5,timeoutSeconds:30,memory:'256MiB'};
exports.game=onCall(config,async req=>{
 if(!req.auth||req.auth.token.firebase?.sign_in_provider!=='google.com')throw new HttpsError('unauthenticated','請使用 Google 帳號登入');
 const uid=req.auth.uid,d=req.data||{},action=d.action,now=Date.now(),name=String(req.auth.token.name||'森庭旅人').trim().slice(0,24)||'森庭旅人';
 try{
 if(action==='bootstrap'){return await db.runTransaction(async tx=>{const snap=await tx.get(players.doc(uid));if(snap.exists)return state(snap.data());let code;for(let j=0;j<8;j++){code=randomBytes(6).toString('hex').toUpperCase();const c=await tx.get(codes.doc(code));if(!c.exists)break;code=null}C.ensure(code,'好友代碼建立失敗');const p={uid,name,code,faith:0,tickets:0,inventory:starterInventory,island:null,revision:0,friendIds:[],incoming:[],outgoing:[],visits:[],session:null,ritual:null,rewardDay:'',earnedToday:0,selfPrayed:false,visitedToday:[],lastAction:0};tx.create(codes.doc(code),{uid});tx.create(players.doc(uid),p);return state(p)})}
 if(action==='friends'){const p=(await players.doc(uid).get()).data();C.ensure(p,'請先登入');const ids=[...new Set([...p.friendIds,...p.incoming,...p.outgoing])];const docs=await Promise.all(ids.map(x=>players.doc(x).get()));return {player:publicPlayer(p),people:docs.filter(x=>x.exists).map(x=>{const a=x.data();return {uid:a.uid,name:a.name,generated:!!a.island}})}}
 return await db.runTransaction(async tx=>{const p=await read(tx,uid);let other=null;
 if(action==='request'){const code=String(d.code||'').trim().toUpperCase();C.ensure(/^[A-F0-9]{12}$/.test(code),'好友代碼錯誤');const c=await tx.get(codes.doc(code));C.ensure(c.exists,'找不到好友');other=await read(tx,c.data().uid)}
 else if(['accept','decline','visit'].includes(action)){other=await read(tx,d.uid)}
 else if(action==='finish'&&p.ritual?.owner&&p.ritual.owner!==uid){other=await read(tx,p.ritual.owner)}
 else if(action==='begin'&&p.session?.owner){other=await read(tx,p.session.owner)}
 C.ensure(now-p.lastAction>=180,'操作過快，請稍候');p.lastAction=now;
 let result={};
 switch(action){
 case 'generate': C.ensure(!p.island,'每個帳號僅可免費生成一次');p.island=C.makeIsland(seed(),d.theme);p.revision++;break;
 case 'draw': C.ensure(p.island&&p.faith>=C.COST_DRAW,'需要 30 信仰值');{const x=C.draw(p.inventory,()=>randomInt(0,1000000)/1000000);p.faith-=C.COST_DRAW;p.inventory=x.inventory;result.draw={item:x.item,quantity:x.quantity,rarity:x.rarity};break}
 case 'buyTicket': C.ensure(p.island&&p.faith>=C.COST_GENERATE,'需要 120 信仰值');p.faith-=C.COST_GENERATE;p.tickets++;break;
 case 'expand': C.ensure(p.island&&p.tickets>0,'需要神社生成券');{const x=C.expandIsland(p.island,seed());p.island=x.island;p.tickets--;p.revision++;result.shrine=x.shrine;invalidateSession(p);break}
 case 'place': C.ensure(p.island,'請先生成島嶼');{const x=C.place(p.island,p.inventory,d.tool,d.i);p.island=x.island;p.inventory=x.inventory;p.revision++;invalidateSession(p);break}
 case 'request': C.ensure(other.uid!==uid,'不能加入自己');C.ensure(p.friendIds.length<40&&other.friendIds.length<40&&p.outgoing.length<40&&other.incoming.length<40,'好友名額已滿');C.ensure(!p.friendIds.includes(other.uid)&&!p.outgoing.includes(other.uid)&&!p.incoming.includes(other.uid),'已有好友關係或申請');p.outgoing.push(other.uid);other.incoming.push(uid);write(tx,other);break;
 case 'accept': case 'decline': C.ensure(p.incoming.includes(other.uid)&&other.outgoing.includes(uid),'沒有此好友申請');p.incoming=p.incoming.filter(x=>x!==other.uid);other.outgoing=other.outgoing.filter(x=>x!==uid);if(action==='accept'){C.ensure(p.friendIds.length<40&&other.friendIds.length<40,'好友名額已滿');p.friendIds.push(other.uid);other.friendIds.push(uid)}write(tx,other);break;
 case 'visit': C.ensure(p.friendIds.includes(other.uid)&&other.friendIds.includes(uid)&&other.island,'好友尚未生成島嶼或未接受邀請');{const at=C.spawn(other.island.tiles);C.ensure(at>=0,'好友島嶼沒有可通行的參道');p.session={id:id(),owner:other.uid,revision:other.revision,at,entered:now};p.ritual=null;result.visit={uid:other.uid,name:other.name,island:other.island,at,session:p.session.id};break}
 case 'home': invalidateSession(p);break;
 case 'begin': {const guest=!!p.session;const host=guest?other:p;C.ensure(host?.island,'沒有神社');const i=d.i,a=host.island.tiles[i];C.ensure(Number.isInteger(i)&&a?.o==='shrine','無效神社');if(guest){C.ensure(p.friendIds.includes(host.uid)&&p.session.revision===host.revision,'好友島嶼已更新，請重新拜訪');C.ensure(d.session===p.session.id&&Number.isInteger(d.at),'無效拜訪工作階段');const gr=C.graph(host.island.tiles),dist=C.distances(gr,p.session.at).get(d.at);C.ensure(C.entrances(host.island.tiles,gr,i).includes(d.at)&&Number.isInteger(dist)&&dist>0,'請先走到神社入口');C.ensure(now-p.session.entered>=dist*350,'移動時間不足')}p.ritual={id:id(),owner:host.uid,revision:host.revision,i,seed:a.lore.seed,started:now,session:guest?p.session.id:null};result.ritual=p.ritual.id;break}
 case 'finish': {const w=p.ritual,host=w?.owner===uid?p:other;C.ensure(w&&w.id===d.ritual&&host?.island&&host.revision===w.revision&&host.island.tiles[w.i]?.lore?.seed===w.seed,'參拜已失效，請重新開始');C.ensure(now-w.started>=4000&&now-w.started<600000,'參拜時間不足或已逾時');if(host!==p)C.ensure(p.session?.id===w.session&&p.friendIds.includes(host.uid),'拜訪已失效');let reward={visitor:0,owner:0},notice='';try{reward=C.rewards(p,host,host===p,now)}catch(e){notice=e.message}p.ritual=null;p.visits=[{owner:host.uid,name:host.name,shrine:host.island.tiles[w.i].lore.name,at:now,faith:reward.visitor},...(p.visits||[])].slice(0,80);if(host!==p)write(tx,host);result.reward={...reward,notice};break}
 default: throw new HttpsError('invalid-argument','未知操作')
 }
 write(tx,p);return {...state(p),...result}
 })
 }catch(e){if(e instanceof HttpsError)throw e;if(e.code==='failed-precondition')throw new HttpsError('failed-precondition',e.message);console.error('game action failed',action,e.code||'unknown');throw new HttpsError('internal','伺服器暫時無法處理，請稍後重試')}
});
