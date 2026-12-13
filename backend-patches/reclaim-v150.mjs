// Integrated in v152: see worker/src/ledger.js (reclaim / placeStored). Kept for reference only; not deployed.
// v150: authoritative reclaim helper. Integrate into existing authenticated Worker.
// All functions are pure except the server-provided validate hook. Persist the returned player,
// island, private provenance ledger, staff changes and idempotency receipt in ONE transaction.
// Never accept snapshots, provenance, inventory, flags or shrine payloads from a client.
const N=21, LEN=N*N;
export const RECLAIM_ITEMS=Object.freeze(['raise','path','grass','water','rice','tree','bamboo','flower','lamp','rock','torii','basin','jizo','fox','firefly','pier','city','cybercity','shop','cybershop']);
const clone=x=>JSON.parse(JSON.stringify(x));
const equal=(a,b)=>stable(a)===stable(b);
function stable(x){if(x===null||typeof x!=='object')return JSON.stringify(x);if(Array.isArray(x))return '['+x.map(stable).join(',')+']';return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}'}
const index=i=>Number.isInteger(i)&&i>=0&&i<LEN;
function grid(island){if(!Array.isArray(island?.tiles)||island.tiles.length!==LEN)throw Error('島嶼資料不符');return island.tiles}
function owner(g,i){if(!index(i))throw Error('地格不符');const a=g[i];return a.o==='shrine'?i:a.o==='shrine_part'&&index(a.owner)&&g[a.owner].o==='shrine'?a.owner:-1}
function shrineCells(g,i){const a=g[i],c=a?.complex;if(a?.o!=='shrine')throw Error('神社不存在');const size=c?.size??1,x=c?.x??i%N,z=c?.z??Math.floor(i/N);if(!Number.isInteger(size)||size<1||size>4||!Number.isInteger(x)||!Number.isInteger(z)||x<0||z<0||x+size>N||z+size>N)throw Error('神社範圍不符');const ids=[];for(let dz=0;dz<size;dz++)for(let dx=0;dx<size;dx++)ids.push((z+dz)*N+x+dx);if(!ids.includes(i)||ids.some(j=>owner(g,j)!==i))throw Error('神社範圍不完整');return {ids,size,x,z}}
function cleanCell(a){const b=clone(a);for(const k of ['o','owner','complex','lore','visits','residents','v'])delete b[k];b.o='';return b}
function signature(a){return a.lore&&Number.isInteger(a.lore.seed)?String(a.lore.seed):null}
function reqId(id){if(typeof id!=='string'||!/^[A-Za-z0-9-]{12,80}$/.test(id))throw Error('交易識別碼不符');return id}
function validateHook(validate,ctx){if(typeof validate!=='function'||validate(ctx)!==true)throw Error('地形、參道或神職配置不允許此操作')}
export function emptyProvenance(island){grid(island);return {version:1,paid:{},shrines:{}}}
function ledger(l){if(l?.version!==1||!l.paid||!l.shrines)throw Error('物塊來源尚未建立');return clone(l)}
// Call on every authoritative island mutation, including free generation, clear, expand and
// replacement, BEFORE any recording for that transaction. Changed cells invalidate prior
// recoverability rather than minting items. A paid placement's previous layers are restored only
// if still present and verified. For paid shrine footprints, any topology change invalidates entry.
export function invalidateChanged(provenance,before,after){const l=ledger(provenance),a=grid(before),b=grid(after);for(let i=0;i<LEN;i++){if(!equal(a[i],b[i]))delete l.paid[i]}for(const [k,r] of Object.entries(l.shrines)){const i=Number(k);if(!index(i)||b[i].o!=='shrine'||signature(b[i])!==r.seed||!equal(a[i].complex,b[i].complex)||r.ids.some(j=>a[j].h!==b[j].h||a[j].t!==b[j].t||a[j].o!==b[j].o||a[j].owner!==b[j].owner))delete l.shrines[k]}return l}
// Call exclusively for a server-confirmed successful placement, after verifying inventory debit
// equals the number of recorded cells. AutoPlace must provide actual applied indices, not requested count.
export function recordPaidPlacements(provenance,before,after,tool,indices,debited){const l=invalidateChanged(provenance,before,after),a=grid(before),b=grid(after);if(!RECLAIM_ITEMS.includes(tool)||!Array.isArray(indices)||!Number.isSafeInteger(debited)||debited!==indices.length||new Set(indices).size!==indices.length)throw Error('建造來源不符');for(const i of indices){if(!index(i)||owner(a,i)>=0||owner(b,i)>=0||equal(a[i],b[i]))throw Error('無法記錄物塊來源');const prior=provenance.paid[i];const stack=prior&&equal(prior.after,a[i])?[...(prior.stack||[]),{tool:prior.tool,before:prior.before,after:prior.after}]:[];l.paid[i]={tool,before:clone(a[i]),after:clone(b[i]),stack:stack.slice(-32)}}return l}
// Call only when a paid generation ticket was actually consumed and a NEW shrine was created.
// Free initial generation never calls this. Legacy unproven shrines are protected.
export function recordPaidShrine(provenance,before,after,i,debited){const l=invalidateChanged(provenance,before,after),a=grid(before),b=grid(after);if(debited!==1||!index(i)||a[i].o==='shrine'||signature(b[i])===null)throw Error('神社來源不符');const f=shrineCells(b,i);if(f.ids.some(j=>owner(a,j)>=0))throw Error('不可覆蓋既有神社');l.shrines[i]={seed:signature(b[i]),ids:f.ids};return l}
export function reclaimProjection(player,island,provenance){const l=ledger(provenance),g=grid(island);return {reclaimVersion:1,reclaimableCells:Object.keys(l.paid).filter(k=>index(Number(k))&&equal(g[Number(k)],l.paid[k].after)).map(Number),reclaimableShrines:Object.keys(l.shrines).filter(k=>index(Number(k))&&g[Number(k)].o==='shrine'&&signature(g[Number(k)])===l.shrines[k].seed).map(Number),storedShrines:(player.storedShrines||[]).map(s=>({id:s.id,name:s.root.lore?.name||'神社',family:s.root.complex?.family||'classic',size:s.size}))}}
export function reclaimPlaced(player,island,provenance,body,{validate,receipt=null}={}){
 if(!player?.generated)throw Error('請先生成神社');const id=reqId(body?.requestId),i=body?.i;if(!index(i))throw Error('地格不符');
 if(receipt){if(receipt.requestId!==id||receipt.i!==i||receipt.action!=='reclaim')throw Error('交易識別碼已使用');return {player,island,provenance,receipt,replayed:true}}
 const p=clone(player),next=clone(island),g=grid(next),l=ledger(provenance),root=owner(g,i);let result;
 if(root>=0){const r=l.shrines[root],f=shrineCells(g,root);if(!r||r.seed!==signature(g[root])||!equal(r.ids,f.ids))throw Error('初始或來源未確認的神社不可收回');const a=clone(g[root]);p.storedShrines=Array.isArray(p.storedShrines)?p.storedShrines:[];if(p.storedShrines.length>=40)throw Error('收納神社已達上限');if(p.storedShrines.some(s=>s.id===id))throw Error('收納識別碼重複');p.storedShrines.push({id,root:a,size:f.size,offsetX:root%N-f.x,offsetZ:Math.floor(root/N)-f.z,water:a.h===0||a.t==='water'});for(const j of f.ids){g[j]=cleanCell(g[j]);delete l.paid[j]}delete l.shrines[root];result={kind:'shrine',name:a.lore?.name||'神社',quantity:1,storedId:id}}
 else{const r=l.paid[i];if(!r||!RECLAIM_ITEMS.includes(r.tool)||!equal(g[i],r.after))throw Error('初始生成或來源未確認的物塊不可收回，請使用清除');const n=p.inventory?.[r.tool]??0;if(!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger(n+1))throw Error('物塊庫存不符');p.inventory={...p.inventory,[r.tool]:n+1};g[i]=clone(r.before);const stack=r.stack||[],prior=stack[stack.length-1];if(prior&&equal(prior.after,g[i]))l.paid[i]={...clone(prior),stack:clone(stack.slice(0,-1))};else delete l.paid[i];result={kind:'item',tool:r.tool,quantity:1}}
 validateHook(validate,{action:'reclaim',beforePlayer:player,beforeIsland:island,player:p,island:next,root,result});
 return {player:p,island:next,provenance:l,receipt:{action:'reclaim',requestId:id,i,...result},replayed:false}
}
export function placeStoredShrine(player,island,provenance,body,{validate,receipt=null}={}){
 if(!player?.generated)throw Error('請先生成神社');const id=reqId(body?.requestId),i=body?.i,storedId=reqId(body?.storedId);if(!index(i))throw Error('地格不符');
 if(receipt){if(receipt.requestId!==id||receipt.i!==i||receipt.storedId!==storedId||receipt.action!=='placeStoredShrine')throw Error('交易識別碼已使用');return {player,island,provenance,receipt,replayed:true}}
 const p=clone(player),next=clone(island),g=grid(next),l=ledger(provenance),j=(p.storedShrines||[]).findIndex(s=>s.id===storedId);if(j<0)throw Error('背包沒有此神社');const stored=p.storedShrines[j],size=stored.size,x=i%N,z=Math.floor(i/N);if(!Number.isInteger(size)||size<1||size>4||x+size>N||z+size>N)throw Error('空間不足');const root=(z+stored.offsetZ)*N+x+stored.offsetX,ids=[];for(let dz=0;dz<size;dz++)for(let dx=0;dx<size;dx++)ids.push((z+dz)*N+x+dx);const a=g[i];if(ids.some(k=>g[k].o||g[k].t==='path'||g[k].t==='rice'||g[k].h!==a.h||(g[k].h===0||g[k].t==='water')!==stored.water))throw Error('需要相同類型、同高度的空地，不可覆蓋其他建築或參道');if(!ids.includes(root))throw Error('神社位置不符');
 const aRoot=clone(stored.root);for(const k of ids){const cell=cleanCell(g[k]);if(k===root){g[k]={...aRoot,h:cell.h,t:cell.t,o:'shrine',complex:{...aRoot.complex,size,x,z}};delete g[k].owner}else g[k]={...cell,o:'shrine_part',owner:root};delete l.paid[k]}
 l.shrines[root]={seed:signature(g[root]),ids};p.storedShrines.splice(j,1);const result={kind:'shrine',name:aRoot.lore?.name||'神社',storedId,quantity:1};
 validateHook(validate,{action:'placeStoredShrine',beforePlayer:player,beforeIsland:island,player:p,island:next,root,result,stored});
 return {player:p,island:next,provenance:l,receipt:{action:'placeStoredShrine',requestId:id,i,...result},replayed:false}
}
