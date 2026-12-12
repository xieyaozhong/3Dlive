// Game rules shared by the server. Pure functions, no I/O.
const N=21,key=(x,z)=>z*N+x,valid=(x,z)=>Number.isInteger(x)&&Number.isInteger(z)&&x>=0&&z>=0&&x<N&&z<N;
const items={raise:'升地',path:'石板路',grass:'草地',water:'水池',rice:'稻田',tree:'樹木',bamboo:'竹林',flower:'花叢',lamp:'石燈籠',rock:'岩石',torii:'鳥居',basin:'手水舍',jizo:'地藏',fox:'石狐',firefly:'螢火蟲',pier:'碼頭',city:'都市樓房',cybercity:'霓虹樓房',shop:'商店',cybershop:'霓虹商店',saisen:'賽錢箱'};
const pools=[{weight:70,items:['raise','path','grass','flower','tree','rock','lamp','water','rice','bamboo']},{weight:25,items:['torii','basin','jizo','fox','firefly','pier','shop','saisen']},{weight:5,items:['city','cybercity','cybershop']}];
const COST_DRAW=30,COST_GENERATE=120,MAX_FAITH=1000000;
function ensure(ok,msg){if(!ok){const e=Error(msg);e.code='failed-precondition';throw e}}
function seedRandom(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
const clone=v=>JSON.parse(JSON.stringify(v));
const cell=(h=0,t='grass',o='')=>({h,t,o});
function shrine(grid,x,z,size,family,seed){const i=key(x+Math.floor(size/2),z+Math.floor(size/2)),h=grid[i].h;for(let dz=0;dz<size;dz++)for(let dx=0;dx<size;dx++){const j=key(x+dx,z+dz);grid[j]=j===i?cell(h,'grass','shrine'):{...cell(h,'grass','shrine_part'),owner:i}}const names={classic:'森守神社',forest:'青葉神社',urban:'天都大神社',cyber:'星環神宮',royal:'白鷺皇城御社',inari:'稻月神社',mountain:'雲峰神社',water:'水鏡神社',mirror:'水鏡神社',bamboo:'竹影神社',snow:'雪見神社',ruin:'苔生古祠',gongen:'金彩權現社',phantom:'幻光神社'};const types={forest:'forest',bamboo:'forest',ruin:'forest',inari:'rice',mountain:'mountain',snow:'mountain',water:'water',mirror:'water'};const styles={cyber:'sacred',phantom:'sacred',royal:'ornate',urban:'ornate',gongen:'ornate',forest:'aged',ruin:'ruin'};const a=grid[i];a.complex={size,x,z,style:styles[family]||'simple',family};a.lore={type:types[family]||'plain',seed,name:(names[family]||'月庭神社')+'・'+String(seed%10000).padStart(4,'0')};a.residents=[];return i}
// Starting islands are nature only. Royal, city and future-city shrines appear later and rarely (generation tickets).
// Every island also gets its own coastline, terrain style and season, so no two starts look alike.
const START_THEMES=['forest','mountain','rice'];
const TERRAINS=[['gentle',1.5],['hills',3],['mesa',2.5],['ridge',2],['lake',2],['cliffs',1.5]];
const weighted=(list,R)=>{let r=R()*list.reduce((n,[,w])=>n+w,0);for(const [k,w] of list){r-=w;if(r<0)return k}return list[0][0]};
function makeIsland(seed,theme='random'){
  for(let k=0;k<6;k++){const isl=buildIsland(seed+k*7919,theme,false);if(isl)return isl}
  return buildIsland(seed,theme,true);
}
// Gold generation ticket: richer terrain, a 4x4 shrine from the rare families, and a fully dressed island.
const GOLD_FAMILIES=[['royal',2],['urban',1.5],['cyber',1.5],['gongen',2],['phantom',1.5],['mirror',1.5],['mountain',1],['inari',1]];
const GOLD_DRESSING={forest:{bamboo:4,flower:4},mountain:{rock:4,bamboo:3},rice:{rice:6,water:3}};
function makeGoldIsland(seed,theme='random'){
  let isl=null;for(let k=0;k<6&&!isl;k++)isl=buildIsland(seed+k*7919,theme,false,true);
  if(!isl)isl=buildIsland(seed,theme,true,true);
  const R=seedRandom(seed^0x5bd1e995),anchor=isl.tiles.findIndex(a=>a.o==='shrine'),c=isl.tiles[anchor].complex;
  district(isl.tiles,{x:c.x,z:c.z,size:c.size},c.family,R);
  isl.gold=true;return isl;
}
// Decoration for a gold island, applied a few kinds at a time (see goldDress) so each request stays light.
function goldDressPlan(isl){return Object.entries({lamp:6,saisen:1,basin:1,tree:6,flower:6,jizo:2,fox:2,firefly:3,...(GOLD_DRESSING[isl.theme]||{})})}
function goldDress(isl,steps,seed){const shared={};for(const [tool,n] of steps){try{autoPlace(isl,{[tool]:n},tool,n,seed+tool.length*131,{batch:true,inPlace:true,ctx:shared.ctx,ctxOut:shared})}catch(e){}}return isl}
function buildIsland(seed,theme,plain,gold=false){
  const R=seedRandom(seed);
  if(!START_THEMES.includes(theme))theme=START_THEMES[Math.floor(R()*START_THEMES.length)];
  const terrain=plain?'gentle':weighted(gold?TERRAINS.filter(([k])=>k!=='gentle'):TERRAINS,R),sx=8,zz=gold?6:7,sz=gold?4:3;
  const core=(x,z)=>(x>=sx&&x<sx+sz&&z>=zz&&z<zz+sz)||(x>=5&&x<=15&&z>=12&&z<=17)||((x===9||x===10)&&z>=zz+sz&&z<=18);
  const road=(x,z)=>x===7||x===12||z===6||z===11||z===18||x===4||x===16;
  // Coastline: a wobbly radius with optional coves.
  const base=plain?9.5:8.1+R()*1.7,waves=plain?[]:[2,3,4,5].map(k=>({k,a:R()*(k===2?1.3:.8),ph:R()*6.283}));
  const coves=plain?[]:Array.from({length:Math.floor(R()*3)},()=>({ang:R()*6.283,depth:1.5+R()*2.5,width:.3+R()*.4}));
  const radius=th=>{let r=base+waves.reduce((n,w)=>n+w.a*Math.sin(w.k*th+w.ph),0);for(const c of coves){const d=Math.abs(Math.atan2(Math.sin(th-c.ang),Math.cos(th-c.ang)));if(d<c.width)r-=c.depth*(1-d/c.width)}return r};
  const isLand=(x,z)=>x>=2&&x<=18&&z>=2&&z<=18&&(core(x,z)||Math.hypot(x-10,z-10)<=radius(Math.atan2(z-10,x-10)));
  // Height field: smooth bumps, flat-topped mesas, stepped cliffs.
  const bumps=[],mesas=[],away=()=>{for(let k=0;k<20;k++){const x=2+R()*16,z=2+R()*16;if(!(x>4&&x<16&&z>6&&z<18))return {x,z}}return {x:3,z:3}};
  if(terrain==='hills')for(let j=0,n=2+Math.floor(R()*3);j<n;j++)bumps.push({...away(),a:1.4+R()*2.1,s:5+R()*6});
  if(terrain==='ridge'){const z0=2.5+R()*2.5,x0=2.5+R()*3,x1=14.5+R()*3;for(let t=0;t<=1.001;t+=.2)bumps.push({x:x0+(x1-x0)*t,z:z0+R()*1.6,a:2.4+R()*1.6,s:3.5+R()*2})}
  if(theme==='mountain')for(let j=0;j<2;j++)bumps.push({x:j?11+R()*6:3+R()*6,z:2.5+R()*3,a:2.6+R()*1.2,s:9});
  if(terrain==='mesa')for(let j=0,n=1+Math.floor(R()*2);j<n;j++)mesas.push({...away(),r:1.8+R()*2,top:3+Math.floor(R()*2)});
  const cliff=terrain==='cliffs'?(()=>{const side=Math.floor(R()*3);return side===0?{test:(x,z)=>x<=3+Math.floor(R()*2),h:2}:side===1?{test:(x,z)=>x>=16-Math.floor(R()*2),h:2}:{test:(x,z)=>z<=4+Math.floor(R()*2),h:1+Math.floor(R()*2)}})():null;
  const H=(x,z)=>{if(core(x,z))return 2;let h=2+bumps.reduce((n,b)=>n+b.a*Math.exp(-((x-b.x)**2+(z-b.z)**2)/b.s),0);for(const m of mesas)if(Math.hypot(x-m.x,z-m.z)<=m.r)h=Math.max(h,m.top);if(cliff&&cliff.test(x,z))h+=cliff.h;return Math.max(2,Math.min(7,Math.round(h)))};
  const g=Array.from({length:441},()=>cell());
  for(let z=2;z<=18;z++)for(let x=2;x<=18;x++)if(isLand(x,z))g[key(x,z)]=cell(H(x,z),road(x,z)&&!core(x,z)?'path':'grass');
  // Roads follow the land but never step more than one level, so every route stays walkable.
  const walk=i=>g[i].h>0&&(g[i].t==='path'||core(i%N,Math.floor(i/N)));
  for(let pass=0,changed=true;changed&&pass<60;pass++){changed=false;for(let i=0;i<g.length;i++){if(!walk(i)||core(i%N,Math.floor(i/N)))continue;const x=i%N,z=Math.floor(i/N);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){if(!valid(x+dx,z+dz))continue;const j=key(x+dx,z+dz);if(walk(j)&&g[i].h>g[j].h+1){g[i].h=g[j].h+1;changed=true}}}}
  for(let z=zz+sz;z<=18;z++)for(const x of [9,10])if(g[key(x,z)].h)g[key(x,z)]=cell(2,'path');
  // Lake: centred on open land away from the shrine and plaza; roads crossing it become causeways.
  let lake=null;if(terrain==='lake'){const cand=[];for(let i=0;i<g.length;i++){const x=i%N,z=Math.floor(i/N);if(g[i].h&&g[i].t==='grass'&&!core(x,z)&&Math.abs(x-9.5)+Math.abs(z-12)>5)cand.push({x,z})}if(cand.length){const c=cand[Math.floor(R()*cand.length)];lake={x:c.x,z:c.z,r:1.6+R()*1.4}}}
  // Water, fields and plants.
  const density=theme==='forest'?.3+R()*.2:theme==='mountain'?.38+R()*.15:.12+R()*.1;
  for(let z=2;z<=18;z++)for(let x=2;x<=18;x++){
    const a=g[key(x,z)];if(!a.h||core(x,z)||a.t==='path')continue;
    if(lake&&Math.hypot(x-lake.x,z-lake.z)<=lake.r){a.t='water';continue}
    const r=R();
    if(theme==='rice'){if(r<.36)a.t='rice';else if(r<.46&&a.h===2)a.t='water';else if(r<.46+density)a.o=['tree','flower','bamboo'][Math.floor(R()*3)]}
    else if(theme==='mountain'){if(r<density+(a.h>2?.22:0))a.o=['tree','tree','rock','bamboo'][Math.floor(R()*4)]}
    else if(r<density+(a.h>3?.12:0))a.o=a.h>3?['tree','rock','tree','bamboo'][Math.floor(R()*4)]:['tree','flower','bamboo','rock'][Math.floor(R()*4)];
  }
  shrine(g,sx,zz,sz,gold?weighted(GOLD_FAMILIES,R):{forest:'classic',mountain:'mountain',rice:'inari'}[theme],seed);
  const season=weighted(theme==='mountain'?[['autumn',6],['winter',1.5],['summer',2.5]]:theme==='rice'?[['spring',3],['summer',5],['autumn',2]]:[['spring',3.5],['summer',4],['autumn',2.5]],R);
  const island={tiles:g,bridges:[],season,timeOfDay:'day',weatherMode:'auto',weatherKind:'clear',fireflyEnabled:true,pilgrimageSlots:[],terrain,theme};
  if(!plain&&(spawn(g)<0||!allShrinesReachable(g)))return null;
  return island;
}
function graph(g){const nodes=new Set(),edges=new Map();for(let i=0;i<g.length;i++){const a=g[i];if(a.h>0&&['grass','path'].includes(a.t)&&['','flower','firefly','torii','pier'].includes(a.o))nodes.add(i)}for(const i of nodes){const a=g[i],list=[];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=i%N+dx,z=Math.floor(i/N)+dz;if(!valid(x,z))continue;const j=key(x,z),b=g[j];if(nodes.has(j)&&(a.h===b.h||Math.abs(a.h-b.h)===1&&(a.t==='path'&&b.t==='path'||['torii','pier'].includes(a.o)||['torii','pier'].includes(b.o))))list.push(j)}edges.set(i,list)}return {nodes,edges}}
function entrances(g,gr,i){const a=g[i];if(a?.o!=='shrine')return [];const c=a.complex,arr=[],add=(x,z)=>{if(valid(x,z)){const j=key(x,z);if(gr.nodes.has(j)&&Math.abs(g[j].h-a.h)<=1)arr.push(j)}};for(let x=c.x;x<c.x+c.size;x++)add(x,c.z+c.size);if(arr.length||c.family==='royal')return arr;for(let z=c.z;z<c.z+c.size;z++){add(c.x-1,z);add(c.x+c.size,z)}for(let x=c.x;x<c.x+c.size;x++)add(x,c.z-1);return arr}
function distances(gr,start){const d=new Map([[start,0]]),q=[start];for(let k=0;k<q.length;k++)for(const j of gr.edges.get(q[k])||[])if(!d.has(j)){d.set(j,d.get(q[k])+1);q.push(j)}return d}
function spawn(g){const gr=graph(g),targets=g.flatMap((a,i)=>a.o==='shrine'?entrances(g,gr,i):[]);let best=-1,score=-Infinity;const seen=new Set();for(const t of targets){if(seen.has(t))continue;const d=distances(gr,t);for(const i of d.keys())seen.add(i);const count=targets.filter(i=>d.has(i)).length;for(const [i,n] of d){if(d.size<2)continue;const v=count*1000+d.size*2+n*3+(g[i].t==='path'?1:0)-(targets.includes(i)?100:0);if(v>score){score=v;best=i}}}return best}
function allShrinesReachable(g){const start=spawn(g);if(start<0)return false;const gr=graph(g),d=distances(gr,start);return g.every((a,i)=>a.o!=='shrine'||entrances(g,gr,i).some(j=>d.has(j)))}
// Generation-ticket shrines. City families are rare and each brings its own surroundings:
// 王都 royal = paved court, stone lanterns, pines and flowers (no buildings); 都市 urban = office blocks and shops; 未來都市 cyber = neon towers and neon shops.
const EXPAND_FAMILIES={
  4:[['classic',3],['forest',3],['inari',3],['mountain',2],['gongen',1.5],['mirror',1.5],['urban',1.1],['royal',1.1],['cyber',1.1]],
  3:[['classic',3],['forest',3],['inari',3],['mountain',2],['bamboo',2],['mirror',1.5],['snow',1],['ruin',1],['phantom',.5],['cyber',1]],
  2:[['classic',3],['forest',3],['inari',3],['bamboo',2],['ruin',1]],
};
const DISTRICTS={royal:['lamp','tree','lamp','flower','tree','rock'],urban:['city','city','shop'],cyber:['cybercity','cybercity','cybershop']};
function pickFamily(size,R){const list=EXPAND_FAMILIES[size];let r=R()*list.reduce((n,[,w])=>n+w,0);for(const [k,w] of list){r-=w;if(r<0)return k}return list[0][0]}
function district(tiles,p,family,R){
  const outer=DISTRICTS[family];if(!outer)return false;
  const backup=clone(tiles),ring1=[],ring2=[],paved=[];
  for(let tz=p.z-2;tz<=p.z+p.size+1;tz++)for(let tx=p.x-2;tx<=p.x+p.size+1;tx++){
    if(!valid(tx,tz))continue;
    if(tx>=p.x&&tx<p.x+p.size&&tz>=p.z&&tz<p.z+p.size)continue;
    if(tz>=p.z+p.size&&tx>=p.x-1&&tx<=p.x+p.size)continue; // keep the front approach clear
    const a=tiles[key(tx,tz)];if(!a.h)continue;
    const ring=Math.max(tx<p.x?p.x-tx:tx>=p.x+p.size?tx-p.x-p.size+1:0,tz<p.z?p.z-tz:tz>=p.z+p.size?tz-p.z-p.size+1:0);
    if(a.t==='path'&&!a.o){if(ring===2)paved.push(key(tx,tz));continue}
    if(a.t!=='grass'||!['','tree','flower','bamboo','rock'].includes(a.o))continue;
    (ring===1?ring1:ring2).push(key(tx,tz));
  }
  for(const k of ring1){tiles[k].t='path';tiles[k].o='';delete tiles[k].v} // paving never blocks walking
  const pick=k=>{const a=tiles[k];a.o=outer[Math.floor(R()*outer.length)];if(a.o.endsWith('shop'))a.v=Math.floor(R()*14);else delete a.v};
  const chosen=ring2.filter(()=>R()<.85);
  for(const k of chosen)pick(k);
  let placed=chosen.length;
  if(!allShrinesReachable(tiles)){
  // Something blocked a path: rebuild the outer ring piece by piece, skipping pieces that would cut a route.
    for(const k of chosen){tiles[k]={...backup[k]}}
    placed=0;for(const k of chosen){const old={...tiles[k]};pick(k);if(allShrinesReachable(tiles))placed++;else tiles[k]=old}
  }
  // Shrines dropped into the paved plaza: build on some paving too, one piece at a time so no route is cut.
  for(let n=0;placed<6&&n<paved.length&&n<12;n++){const k=paved[(n*7)%paved.length],old={...tiles[k]};if(tiles[k].o)continue;tiles[k].t='grass';pick(k);if(allShrinesReachable(tiles))placed++;else tiles[k]=old}
  return ring1.length+placed>0;
}
function expandIsland(island,seed){const g=clone(island),R=seedRandom(seed),choices=[];for(const size of [4,3,2])for(let z=2;z<=18-size;z++)for(let x=2;x<=18-size;x++){const h=g.tiles[key(x,z)].h;if(!h)continue;let ok=true;for(let dz=0;dz<size;dz++)for(let dx=0;dx<size;dx++){const a=g.tiles[key(x+dx,z+dz)];if(a.h!==h||a.t!=='grass'||a.o)ok=false}if(ok&&Array.from({length:size},(_,j)=>g.tiles[key(x+j,z+size)]).some(a=>a.h===h&&['','flower','torii'].includes(a.o)&&['grass','path'].includes(a.t)))choices.push({x,z,size})}ensure(choices.length,'沒有足夠連續空地；請先清理空間');const sizes=[4,3,2].filter(n=>choices.some(c=>c.size===n)),sw={4:.45,3:.35,2:.2};let roll=R()*sizes.reduce((n,k)=>n+sw[k],0),first=sizes[sizes.length-1];for(const k of sizes){roll-=sw[k];if(roll<0){first=k;break}}const ordered=[first,...sizes.filter(k=>k!==first)].flatMap(k=>{const list=choices.filter(c=>c.size===k),o=Math.floor(R()*list.length);return list.map((_,j)=>list[(o+j)%list.length])});for(const p of ordered){const family=pickFamily(p.size,R);const candidate=clone(g),i=shrine(candidate.tiles,p.x,p.z,p.size,family,seed);if(allShrinesReachable(candidate.tiles)){district(candidate.tiles,p,family,R);return {island:candidate,shrine:i,family}}}ensure(false,'找不到連通既有參道的神社空地')}
function place(island,inventory,tool,i){ensure(Number.isInteger(i)&&i>=0&&i<441,'無效地格');ensure(tool==='erase'||Object.hasOwn(items,tool),'此工具未在雲端版開放');const g=clone(island),inv={...inventory},a=g.tiles[i];ensure(!['shrine','shrine_part'].includes(a.o),'神社為永久建築，不能拆除或直接改建');if(tool==='erase'){ensure(a.o!==''||a.t!=='grass','此處已清空');a.o='';a.t='grass';delete a.v;return {island:g,inventory:inv}}ensure((inv[tool]||0)>0,'物塊不足，請至信仰商店抽取');if(tool==='raise'){ensure(!a.o&&a.h<8,'只能升高空地');a.h++}else if(['grass','water','path','rice'].includes(tool)){ensure(a.h>0&&!a.o,'請先準備空地');a.t=tool}else{ensure(a.h>0&&!a.o&&['grass','path'].includes(a.t),'需要乾燥空地');a.o=tool;if(tool.endsWith('shop'))a.v=i%14}inv[tool]--;ensure(allShrinesReachable(g.tiles),'此操作會封閉既有神社參道');return {island:g,inventory:inv}}
// One draw: 普通 60% blocks ×3 · 稀有 22% blocks ×2 · 生靈碎片 10% · 神職碎片 5% · 極稀有 3% block ×1
function draw(inv,random,shards={staff:0,pet:0}){
  const r=random()*100,pickFrom=list=>list[Math.floor(random()*list.length)];
  if(r>=82&&r<92)return {inventory:{...inv},shards:{...shards,pet:(shards.pet||0)+1},kind:'petShard',item:'petShard',quantity:1,rarity:'稀有'};
  if(r>=92&&r<97)return {inventory:{...inv},shards:{...shards,staff:(shards.staff||0)+1},kind:'staffShard',item:'staffShard',quantity:1,rarity:'極稀有'};
  const tier=r<60?0:r<82?1:2,item=pickFrom(pools[tier].items),quantity=[3,2,1][tier];
  return {inventory:{...inv,[item]:(inv[item]||0)+quantity},shards:{...shards},kind:'item',item,quantity,rarity:['普通','稀有','極稀有'][tier]};
}

// ---------- Shrine staff (神職人員) and pets (小動物) ----------
// Staff live in a shrine's `residents` list (the client draws them there). Time stationed raises their level;
// each produces faith per hour, collectable, accruing up to 24 hours. Pets live in island.pets and are just cute.
const STAFF={monk:{name:'遊方和尚',price:300,rate:.5},miko:{name:'巫女',price:400,rate:.6},negi:{name:'禰宜',price:500,rate:.7},onmyoji:{name:'陰陽師',price:650,rate:.8},guji:{name:'宮司',price:800,rate:.9}};
const STAFF_LEVEL_HOURS=[0,6,24,72,168],STAFF_LEVEL_BONUS=[1,1.3,1.6,2,2.5],STAFF_ACCRUE_HOURS=24,STAFF_SHARDS=5;
const STAFF_SHARD_ROLES=[['miko',40],['negi',25],['monk',15],['onmyoji',12],['guji',8]];
const PETS={cat:'神社貓',rabbit:'野兔',fox:'白狐',deer:'小鹿',bird:'麻雀',butterfly:'蝴蝶',frog:'青蛙',koi:'錦鯉'};
const PET_PRICE=80,PET_CAP=12,PET_SHARDS=3;
const PET_NAMES={cat:['墨丸','小福','三色','炭糰','花捲'],rabbit:['糯米','月糰','小雪','栗子','麻糬'],fox:['白露','銀尾','小稻','雪丸','狐月'],deer:['小森','木葉','青苔','楓芽','鹿鳴'],bird:['小羽','栗羽','風鈴','啾丸','晨光'],butterfly:['花羽','金翅','薄霞','春光','彩翼'],frog:['青豆','雨丸','碧珠','小荷','露珠'],koi:['紅玉','金波','雪錦','丹霞','錦太']};
const SURNAMES=['月城','朝倉','藤原','水瀨','白石','神代','九條','葛城','若宮','橘','久遠','花山','篠宮','鳴海','御影','天野'];
const GIVEN={miko:['小春','紗月','千鶴','鈴音','柚葉','雪乃','琴葉','美緒','結衣','綾音'],guji:['宗一','清彥','正臣','道真','重光','義隆'],negi:['蓮','悠真','颯太','修','誠','湊'],onmyoji:['晴明','夜鷹','星司','月詠','玄真'],monk:['空海','了然','慧明','玄覺','雲水','覺遠']};
const shrineAnchors=island=>island.tiles.flatMap((a,i)=>a.o==='shrine'?[i]:[]);
const staffCapacity=a=>Math.min(5,(a.complex?.size||1)+1);
function normalizeStaff(island,now){
  if(!island)return false;let changed=false;
  if(!Array.isArray(island.pets)){island.pets=[];changed=true}
  for(const i of shrineAnchors(island)){const a=island.tiles[i];if(!Array.isArray(a.residents)){a.residents=[];changed=true}for(const r of a.residents){if(!Number.isFinite(r.since)){r.since=now;r.xp=0;r.lastCollect=now;r.carry=0;changed=true}}}
  return changed;
}
function staffNames(island){return new Set(shrineAnchors(island).flatMap(i=>island.tiles[i].residents||[]).map(r=>r.name))}
function freeShrine(island){let best=-1,room=0;for(const i of shrineAnchors(island)){const a=island.tiles[i],free=staffCapacity(a)-(a.residents||[]).length;if(free>room){room=free;best=i}}return best}
function addStaff(island,role,seed,now){
  ensure(Object.hasOwn(STAFF,role),'沒有這種神職');
  const at=freeShrine(island);ensure(at>=0,'神社人手已滿；用生成券增建神社可容納更多神職');
  const used=staffNames(island),R=seedRandom(seed);let name='';
  for(let k=0;k<40&&(!name||used.has(name));k++){const g=GIVEN[role][Math.floor(R()*GIVEN[role].length)];name=role==='monk'?g:SURNAMES[Math.floor(R()*SURNAMES.length)]+g}
  if(used.has(name))name+='・'+(used.size+1);
  const r={id:'st-'+seed.toString(36),seed,role,name,since:now,xp:0,lastCollect:now,carry:0};
  island.tiles[at].residents.push(r);
  return {...r,shrine:island.tiles[at].lore?.name||'神社'};
}
function addPet(island,kind,seed){
  ensure(Object.hasOwn(PETS,kind),'沒有這種小動物');
  ensure(island.pets.length<PET_CAP,'島上的小動物已滿 '+PET_CAP+' 隻');
  const names=PET_NAMES[kind],used=new Set(island.pets.map(p=>p.name));let name=names[seed%names.length];
  for(let k=1;used.has(name)&&k<names.length;k++)name=names[(seed+k)%names.length];
  if(used.has(name))name+='・'+(island.pets.length+1);
  const pet={id:'pet-'+seed.toString(36),kind,name,seed};island.pets.push(pet);return pet;
}
function staffLevel(r,now){const h=Math.max(0,(r.xp||0)+(now-r.since))/3600000;let level=1;for(let k=1;k<STAFF_LEVEL_HOURS.length;k++)if(h>=STAFF_LEVEL_HOURS[k])level=k+1;return {level,hours:h,next:STAFF_LEVEL_HOURS[level]??null}}
function staffRate(r,now){return STAFF[r.role].rate*STAFF_LEVEL_BONUS[staffLevel(r,now).level-1]}
function staffPending(r,now){const h=Math.min(STAFF_ACCRUE_HOURS,Math.max(0,(now-r.lastCollect)/3600000));return (r.carry||0)+h*staffRate(r,now)}
function staffView(island,now){
  if(!island)return [];
  return shrineAnchors(island).flatMap(i=>(island.tiles[i].residents||[]).filter(r=>Number.isFinite(r.since)).map(r=>{const lv=staffLevel(r,now);return {id:r.id,name:r.name,role:r.role,roleName:STAFF[r.role]?.name||r.role,shrine:island.tiles[i].lore?.name||'神社',level:lv.level,hours:Math.round(lv.hours*10)/10,nextLevelHours:lv.next,perHour:Math.round(staffRate(r,now)*100)/100,pending:Math.floor(staffPending(r,now)),full:(now-r.lastCollect)>=STAFF_ACCRUE_HOURS*3600000}}));
}
function collectStaff(island,now){let total=0;for(const i of shrineAnchors(island))for(const r of island.tiles[i].residents||[]){if(!Number.isFinite(r.since))continue;const v=staffPending(r,now),n=Math.floor(v);total+=n;r.carry=v-n;r.lastCollect=now}return total}
function pickWeighted(list,random){let r=random()*list.reduce((n,[,w])=>n+w,0);for(const [k,w] of list){r-=w;if(r<0)return k}return list[0][0]}

// ---------- Auto placement (自動放置) ----------
// Places up to `count` blocks of one kind at sensible spots. Same rules as a manual placement; never blocks a
// route to any shrine or a shrine entrance, and keeps the largest free shrine spot so generation tickets still fit.
const WALKABLE_OBJECTS=new Set(['flower','firefly','torii','pier']);
function spotSize(t){for(const size of [4,3,2])for(let z=2;z<=18-size;z++)for(let x=2;x<=18-size;x++){const h=t[key(x,z)].h;if(!h)continue;let ok=true;for(let dz=0;dz<size&&ok;dz++)for(let dx=0;dx<size;dx++){const a=t[key(x+dx,z+dz)];if(a.h!==h||a.t!=='grass'||a.o){ok=false;break}}if(ok&&Array.from({length:size},(_,j)=>t[key(x+j,z+size)]).some(a=>a.h===h&&['','flower','torii'].includes(a.o)&&['grass','path'].includes(a.t)))return size}return 0}
function autoPlace(island,inventory,tool,count,seed,opts={}){
  ensure(Object.hasOwn(items,tool)&&tool!=='grass','這種物塊請手動放置');
  ensure(Number.isInteger(count)&&count>0&&(inventory[tool]||0)>=count,'物塊不足，請至信仰商店抽取');
  const g=opts.inPlace?island:clone(island),t=g.tiles,inv={...inventory},R=seedRandom(seed);
  const terrainTool=['raise','path','water','rice'].includes(tool);
  const blocking=tool==='raise'||tool==='water'||tool==='rice'||(!terrainTool&&!WALKABLE_OBJECTS.has(tool));
  const ctx=opts.ctx||(()=>{const anchors=t.flatMap((a,i)=>a.o==='shrine'?[i]:[]),gr=graph(t),entry=new Set(anchors.flatMap(i=>entrances(t,gr,i))),start=spawn(t),cheb0=(i,j)=>Math.max(Math.abs(i%N-j%N),Math.abs(Math.floor(i/N)-Math.floor(j/N)));return {anchors,entry,start,nearShrine:t.map((_,i)=>anchors.length?Math.min(...anchors.map(k=>cheb0(i,k))):99)}})();
  if(opts.ctxOut)opts.ctxOut.ctx=ctx;
  const {anchors,entry,start,nearShrine}=ctx;
  const cheb=(i,j)=>Math.max(Math.abs(i%N-j%N),Math.abs(Math.floor(i/N)-Math.floor(j/N)));
  const around=(i,r)=>{const out=[],x=i%N,z=Math.floor(i/N);for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++)if((dx||dz)&&valid(x+dx,z+dz))out.push(key(x+dx,z+dz));return out};
  const side=(i,fn)=>{const x=i%N,z=Math.floor(i/N);let n=0;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(valid(x+dx,z+dz)&&fn(t[key(x+dx,z+dz)]))n++;return n};
  const eligible=i=>{const a=t[i];if(!a.h||a.o||i===start)return false;if(tool==='torii')return a.t==='path';if(tool==='path')return a.t==='grass';if(entry.has(i))return false;if(tool==='raise')return a.t==='grass'&&a.h<8;return a.t==='grass'};
  const score=i=>{
    const a=t[i],j=R()*.6,path=side(i,b=>b.t==='path'),water=side(i,b=>b.h>0&&b.t==='water'),sea=side(i,b=>!b.h),near=nearShrine[i],count=(r,fn)=>around(i,r).filter(k=>fn(t[k])).length;
    switch(tool){
      case 'tree':case 'bamboo':return j+count(2,b=>b.o==='tree'||b.o==='bamboo')*.5+(a.h>2?.6:0)-(near<=2?3:0)-path*.3;
      case 'flower':return j+path*.8+(near<=4?1:0)+water*.3;
      case 'lamp':case 'jizo':case 'fox':case 'basin':return path?j+2+(near<=4?2:0)-(count(1,b=>b.o===tool)?1.5:0):-1;
      case 'saisen':return path&&near<=4?j+4-near*.5-(count(3,b=>b.o==='saisen')?3:0):-1;
      case 'torii':return j+(near<=5?3-near*.4:0)-(count(2,b=>b.o==='torii')?3:0);
      case 'rock':return j+count(1,b=>b.h>a.h)*.5+(a.h>2?.5:0);
      case 'firefly':return j+water+side(i,b=>b.t==='rice')*.6+count(2,b=>b.o==='tree')*.2;
      case 'pier':return sea?j+2+sea:-1;
      case 'city':case 'cybercity':case 'shop':case 'cybershop':return j+count(2,b=>['city','cybercity','shop','cybershop'].includes(b.o))*.7+path*.5-(near<=2?2:0);
      case 'path':return path?j+(path===1?2:.5)+(near<=5?.5:0):-1;
      case 'water':return j+water*1.5-(path?.5:0)-(near<=2?2:0);
      case 'rice':return j+side(i,b=>b.t==='rice')*1.2+water*.8-(near<=2?2:0);
      case 'raise':return j+count(1,b=>b.h>a.h)*.6-(path?1:0)-(near<=2?3:0)+(a.h>2?.4:0);
    }
    return j;
  };
  const apply=i=>{const a=t[i];if(tool==='raise')a.h++;else if(terrainTool)a.t=tool;else{a.o=tool;if(tool.endsWith('shop'))a.v=i%14}};
  const reach=()=>{const g2=graph(t);if(!g2.nodes.has(start))return false;const d=distances(g2,start);return anchors.every(k=>entrances(t,g2,k).some(j=>d.has(j)))};
  const keep=spotSize(t),placed=[];
  if(opts.batch){ // score once, place a whole batch, verify once; fall back to one-by-one if the batch breaks a rule
    const cand=[];for(let i=0;i<t.length;i++)if(eligible(i)){const sc=score(i);if(sc>=0)cand.push([sc,i])}
    cand.sort((a,b)=>b[0]-a[0]);const spread=!['tree','bamboo','flower','rice','water','raise','path','city','cybercity','shop','cybershop'].includes(tool),chosen=[];
    for(const [,i] of cand){if(chosen.length>=count)break;if(spread&&chosen.some(k=>cheb(i,k)<=1))continue;chosen.push(i)}
    const before=chosen.map(i=>({...t[i]}));for(const i of chosen)apply(i);
    if((!blocking||reach())&&(!keep||spotSize(t)>=keep)){inv[tool]-=chosen.length;return {island:g,inventory:inv,placed:chosen}}
    chosen.forEach((i,k)=>{t[i]=before[k]});
  }
  for(let n=0;n<count;n++){
    const cand=[];for(let i=0;i<t.length;i++)if(eligible(i)){const sc=score(i);if(sc>=0)cand.push([sc,i])}
    cand.sort((a,b)=>b[0]-a[0]);
    let done=false;
    for(const [,i] of cand.slice(0,14)){
      const before={...t[i]};apply(i);
      if((blocking&&!reach())||(keep&&spotSize(t)<keep)){t[i]=before;continue}
      placed.push(i);inv[tool]--;done=true;break;
    }
    if(!done)break;
  }
  return {island:g,inventory:inv,placed};
}

// ---------- Fortune slips (籤詩) written by the island owner ----------
const FORTUNE_GRADES=['大吉','吉','中吉','小吉','半吉','末吉','末小吉','凶'],FORTUNE_MAX=8,FORTUNE_TITLE=12,FORTUNE_TEXT=80;
const cleanText=(v,max)=>Array.from(String(v??'').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028\u2029\u2060\ufeff]/g,' ').replace(/\s+/g,' ').trim()).slice(0,max).join('');
function setFortunes(island,i,list){
  const a=island.tiles[i];ensure(Number.isInteger(i)&&a?.o==='shrine','無效神社');
  ensure(Array.isArray(list)&&list.length<=FORTUNE_MAX,'籤詩最多 '+FORTUNE_MAX+' 支');
  const out=list.map(f=>({grade:FORTUNE_GRADES.includes(f?.grade)?f.grade:'吉',title:cleanText(f?.title,FORTUNE_TITLE),text:cleanText(f?.text,FORTUNE_TEXT)}));
  ensure(out.every(f=>f.title&&f.text),'每支籤都需要標題和內容');
  if(out.length)a.fortunes=out;else delete a.fortunes;
  return out;
}
function addFaith(p,n){p.faith=Math.min(MAX_FAITH,p.faith+n)}
function day(now){return new Date(now+8*3600000).toISOString().slice(0,10)}
function resetDay(p,now){const d=day(now);if(p.rewardDay!==d){p.rewardDay=d;p.earnedToday=0;p.selfPrayed=false;p.visitedToday=[]}}
function rewards(player,owner,self,now){resetDay(player,now);if(self){ensure(!player.selfPrayed,'今日已領取自己神社的信仰值');ensure(player.earnedToday+10<=100,'今日獎勵已達上限');player.selfPrayed=true;addFaith(player,10);player.earnedToday+=10;return {visitor:10,owner:0}}resetDay(owner,now);ensure(!player.visitedToday.includes(owner.uid),'今日已領取這位好友的參拜獎勵');ensure(player.earnedToday+20<=100,'今日獎勵已達上限');player.visitedToday.push(owner.uid);addFaith(player,20);player.earnedToday+=20;const n=Math.min(15,Math.max(0,100-owner.earnedToday));addFaith(owner,n);owner.earnedToday+=n;return {visitor:20,owner:n}}
export {day,makeGoldIsland,goldDressPlan,goldDress,GOLD_FAMILIES,setFortunes,FORTUNE_GRADES,autoPlace,spotSize,TERRAINS,STAFF,STAFF_LEVEL_HOURS,STAFF_LEVEL_BONUS,STAFF_ACCRUE_HOURS,STAFF_SHARDS,STAFF_SHARD_ROLES,PETS,PET_PRICE,PET_CAP,PET_SHARDS,normalizeStaff,addStaff,addPet,staffLevel,staffView,collectStaff,freeShrine,shrineAnchors,pickWeighted,N,key,valid,items,COST_DRAW,COST_GENERATE,START_THEMES,EXPAND_FAMILIES,DISTRICTS,district,pickFamily,ensure,clone,seedRandom,makeIsland,expandIsland,place,draw,graph,entrances,distances,spawn,allShrinesReachable,rewards};
