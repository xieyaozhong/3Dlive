import test from 'node:test';
import assert from 'node:assert/strict';
import {makeIsland, makeGoldIsland, TIERS, expandIsland, graph, distances, spawn, entrances,
  goldDressPlan, goldDress, spotSize, allShrinesReachable, key} from '../src/core.js';

const cases=[
  ['parthenon', 'aegean',     'oliveCliffs', 5, [656399,2321127,848483]],
  ['tutPyramid','desert',     'oasis',       4, [16119,1136609,4418044]],
  ['mayaTemple','rainforest', 'cascades',    5, [1136609,1616819,1040567]],
  ['mageTower', 'astral',     'crystalRift', 6, [288238,48133,48133]]
];

function checkRoutes(island,tier){
  const t=island.tiles,root=t.findIndex(a=>a.o==='shrine'),gr=graph(t);
  const fromDock=distances(gr,t.findIndex(a=>a.o==='pier'));
  assert.ok(fromDock.has(spawn(t)));
  assert.ok(t.filter(a=>a.h).length>=TIERS[tier].minLand);
  assert.ok(fromDock.size>=TIERS[tier].minWalk);
  assert.equal(entrances(t,gr,root).filter(k=>fromDock.has(k)).length,16);
  assert.equal(spotSize(t),4);
}

for(const [family,terrain,feature,height,seeds] of cases){
  test(family+' has its own terrain, walkable circuit and expansion space at every tier',()=>{
    const shores=new Set();
    for(const [j,tier] of ['normal','silver','gold'].entries()){
      const seed=seeds[j];
      const island=tier==='gold'?makeGoldIsland(seed):makeIsland(seed,'random',tier);
      const g=island.tiles,main=g.find(a=>a.o==='shrine');
      assert.equal(main.complex.family,family);
      assert.equal(main.complex.realm,terrain);
      assert.equal(main.h,height);
      assert.equal(island.terrain,terrain);
      assert.equal(island.feature,feature);
      assert.deepEqual(g,makeIsland(seed,'random',tier).tiles);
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
});
