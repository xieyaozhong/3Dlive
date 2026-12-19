import test from 'node:test';
import assert from 'node:assert/strict';
import {makeIsland, makeGoldIsland, TIERS, expandIsland, graph, distances, spawn, entrances,
  goldDressPlan, goldDress, spotSize, allShrinesReachable, key} from '../src/core.js';

// v237: wonder landscapes now come in several variants (v227), so the seeds are looked up rather than pinned,
// and every one of the eight exotic temples is covered. What must hold for every variant is checked below.
const cases=[
  ['parthenon','aegean',5],['tutPyramid','desert',4],['mayaTemple','rainforest',5],['mageTower','astral',6],
  ['moai','rapanui',4],['olympus','olympus',6],['valhalla','nordic',5],['taiwanTemple','formosa',4]
];
const make=(seed,tier)=>tier==='gold'?makeGoldIsland(seed):makeIsland(seed,'random',tier);
function seedFor(family,tier){
  for(let s=1;s<400000;s+=7){const isl=make(s,tier);if(isl.tiles.find(a=>a.o==='shrine')?.complex?.family===family)return s}
  throw Error('no '+tier+' island with '+family);
}
function checkRoutes(island,tier){
  const t=island.tiles,root=t.findIndex(a=>a.o==='shrine'),gr=graph(t);
  const fromDock=distances(gr,t.findIndex(a=>a.o==='pier'));
  assert.ok(fromDock.has(spawn(t)));
  assert.ok(t.filter(a=>a.h).length>=TIERS[tier].minLand);
  assert.ok(fromDock.size>=TIERS[tier].minWalk);
  assert.equal(entrances(t,gr,root).filter(k=>fromDock.has(k)).length,16);
  assert.equal(spotSize(t),4);
}

for(const [family,terrain,height] of cases){
  test(family+' has its own terrain, walkable circuit and expansion space at every tier',()=>{
    const shores=new Set();
    for(const [j,tier] of ['normal','silver','gold'].entries()){
      const seed=seedFor(family,tier);
      const island=make(seed,tier);
      const g=island.tiles,main=g.find(a=>a.o==='shrine');
      assert.equal(main.complex.family,family);
      assert.equal(main.complex.realm,terrain);
      assert.equal(main.complex.landform,island.feature);
      assert.equal(main.h,height);
      assert.equal(island.terrain,terrain);
      assert.ok(typeof island.feature==='string'&&island.feature.length>0);
      assert.deepEqual(g,make(seed,tier).tiles);
      shores.add(g.map(a=>Number(a.h>0)).join(''));
      assert.ok(g.some(a=>a.o==='tree'&&a.v===81));
      assert.ok(g.some(a=>a.o==='rock'&&a.v===84));
      const water=g.flatMap((a,i)=>a.t==='water'?[i]:[]);
      if(terrain==='aegean')assert.equal(water.length,0);
      if(terrain==='desert'){
        assert.ok(water.length>=8);
        for(const i of water)for(const j of [1,-1,21,-21])assert.ok(g[i+j].h>=g[i].h);
      }
      if(terrain==='rainforest'){
        assert.equal(new Set(water.map(i=>g[i].h)).size,6);
        assert.ok(water.some(i=>g[i+21].h===0));
      }
      if(terrain==='astral'){
        assert.equal(g.filter(a=>a.v===84).length,4);
        assert.ok(g.some(a=>a.h===7));
      }
      checkRoutes(island,tier);
      if(tier==='gold'){
        const plan=goldDressPlan(island);
        while(plan.length)goldDress(island,plan.splice(0,3),seed);
        checkRoutes(island,tier);
        assert.ok(island.tiles.some(a=>a.o==='lamp'));
      }
      const before=structuredClone(island);
      const added=expandIsland(island,seed,'mageTower');
      assert.deepEqual(island,before);
      assert.equal(added.island.tiles[added.shrine].complex.realm,undefined);
      assert.ok(added.island.tiles[added.shrine].complex.localRealm);
      assert.ok(added.island.tiles[added.shrine].complex.landform);
      assert.equal(added.island.tiles[key(main.complex.x+2,main.complex.z+2)].complex.realm,terrain);
      assert.ok(allShrinesReachable(added.island.tiles));
    }
    assert.equal(shores.size,3);
  });
}

test('a wonder added to a regular island leaves its original terrain in place',()=>{
  // Not every small island has a free 4×4 plot: take the first one that does.
  let original,added;
  for(let seed=16119;seed<16139&&!added;seed++){original=makeIsland(seed,'forest','normal');try{added=expandIsland(original,91,'parthenon')}catch{}}
  assert.ok(added);
  const {island,shrine}=added;
  assert.equal(island.terrain,original.terrain);
  assert.equal(island.tiles[shrine].complex.family,'parthenon');
  assert.ok(!island.tiles.some(t=>t.complex?.realm));
  assert.ok(allShrinesReachable(island.tiles));
  assert.throws(()=>expandIsland(original,91,'parthenon',new Set(original.tiles.keys())),/空地/);
});

test('a paid tree redirects both the temple footprint and its garden',()=>{
  const base=makeIsland(8271,'forest');
  for(let i=0;i<base.tiles.length;i++){
    if(!base.tiles[i].o.startsWith('shrine'))base.tiles[i]={h:2,t:'grass',o:''};
    else base.tiles[i].h=2;
  }
  const {shrine}=expandIsland(base,91,'parthenon');
  base.tiles[shrine].o='tree';
  const before=structuredClone(base);
  const next=expandIsland(base,91,'parthenon',new Set([shrine]));
  assert.notEqual(next.shrine,shrine);
  assert.deepEqual(next.island.tiles[shrine],before.tiles[shrine]);
  assert.deepEqual(base,before);
});
