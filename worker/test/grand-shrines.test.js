import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core.js';
import * as L from '../src/ledger.js';
import { handle } from '../src/game.js';

const names = {
  parthenon:'帕德嫩神廟',tutPyramid:'圖坦卡門金字塔',mayaTemple:'瑪雅大神廟',mageTower:'法師塔',
  moai:'復活島巨石陣',olympus:'奧林帕斯山神殿',valhalla:'北歐神話神殿',taiwanTemple:'台灣廟宇',
  sunPhoenix:'日輪鳳凰大社', dragonFalls:'蒼龍瀧宮', foxGates:'千本稻荷大社', sakuraCloud:'八重櫻大社',
  snowCitadel:'白峰雪宮', lanternFair:'宵祭大神社', thunderDrum:'雷鼓神宮', tideTurtle:'玄武鎮海大社',
  lotusLake:'蓮華水社', teaSpring:'竹泉茶社'
};
const gardens = ['lotusLake','teaSpring'];
// v237: since v227's landforms, forest island 8271 has no free 4×4 plot; 8275 has room for every family.
const GRAND_BASE = 8275;

test('the grand families only occupy 4×4 sites',()=>{
  assert.deepEqual(new Set(C.GRAND_FAMILIES),new Set(Object.keys(names).filter(k=>!gardens.includes(k))));
  for (const family of Object.keys(names)) {
    const grand=C.GRAND_FAMILIES.includes(family);
    assert.ok(C.SILVER_FAMILIES.some(([k,w])=>k===family && w>0));
    assert.equal(C.GOLD_FAMILIES.some(([k,w])=>k===family && w>0),grand);
    for (const size of [2,3,4]) {
      assert.equal(C.EXPAND_FAMILIES[size].some(([k,w])=>k===family && w>0),grand===(size===4));
    }
  }
  for (const size of [2,3,4]) {
    const pool=new Set(Array.from({length:1000},(_,j)=>C.pickFamily(size,()=>(j+.5)/1000)));
    for (const k of size===4?C.GRAND_FAMILIES:gardens) assert.ok(pool.has(k));
  }
  for (let j=0;j<100;j++) assert.ok(['urban','cyber'].includes(C.pickFamily(4,()=>j/100,true)));
});

test('generation tickets preserve model, size, name and access through storage',()=>{
  const base=C.makeIsland(GRAND_BASE,'forest');
  for (const [family,name] of Object.entries(names)) {
    const {island,shrine:i}=C.expandIsland(base,4666,family);
    const a=island.tiles[i],c=a.complex;
    assert.equal(c.family,family);
    assert.ok(a.lore.name.startsWith(name+'・'));
    assert.equal(c.size,gardens.includes(family)?2:4);
    assert.ok(C.allShrinesReachable(island.tiles));
    const p={island,inventory:{},tickets:1};
    L.recordShrine(p,i);
    const topLeft=C.key(c.x,c.z),storedId='record-shrine-'+family;
    L.reclaim(p,{i:topLeft,requestId:storedId});
    const [entry]=L.reclaimView(p).storedShrines;
    assert.equal(entry.family,family);
    assert.equal(entry.size,c.size);
    L.placeStored(p,{i:topLeft,storedId,requestId:'rebuild-shrine-'+family});
    assert.equal(p.tickets,1);
    assert.deepEqual(p.island.tiles[i].lore,a.lore);
    assert.deepEqual(p.island.tiles[i].complex,c);
    assert.equal(p.island.tiles.filter(t=>t.owner===i).length,c.size**2-1);
    assert.ok(C.allShrinesReachable(p.island.tiles));
  }
  assert.equal(base.tiles.filter(a=>a.o==='shrine').length,1);
});

test('guests can walk to each new shrine and complete worship',()=>{
  const home=C.makeIsland(GRAND_BASE,'forest');
  const make=(uid,friend,island)=>({uid,name:uid,friendIds:[friend],island,inventory:{},revision:1,
    lastAction:0,faith:10,grant153:1,terrainGift:1,premiumGift:1,shards:{staff:0,pet:0}});
  for (const family of Object.keys(names)) {
    const {island,shrine:i}=C.expandIsland(home,4666,family);
    const g=island.tiles,gr=C.graph(g);
    const players={host:make('host','guest',island),guest:make('guest','host',home)};
    const db={get:k=>structuredClone(players[k]),put:p=>{players[p.uid]=structuredClone(p)}};
    const rnd={int:(lo,hi)=>hi-1,hex:n=>'a'.repeat(n*2)};
    const act=(t,d)=>handle(db,{uid:'guest',provider:'google.com'},d,Date.UTC(2026,9,1)+t,rnd);
    const {visit}=act(0,{action:'visit',uid:'host'});
    const reach=C.distances(gr,visit.at),at=C.entrances(g,gr,i).find(j=>reach.get(j)>0);
    assert.ok(Number.isInteger(at));
    const {ritual}=act(180000,{action:'begin',session:visit.session,i,at});
    assert.ok(act(185000,{action:'finish',ritual}).reward);
    assert.equal(players.guest.visits[0].shrine,g[i].lore.name);
  }
});
