import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../src/game.js';
import {makeIsland, WONDER_FAMILIES, allShrinesReachable, shrineAnchors} from '../src/core.js';

// Ordinary random seeds, with no forced family or special terrain flags.
const samples = {
  normal:{parthenon:656399,tutPyramid:16119,mayaTemple:1136609,mageTower:288238},
  silver:{parthenon:2321127,tutPyramid:1136609,mayaTemple:1616819,mageTower:48133},
  gold:{parthenon:848483,tutPyramid:4418044,mayaTemple:1040567,mageTower:48133}
};

function check(island,family) {
  const roots=shrineAnchors(island);
  assert.equal(roots.length,1);
  const i=roots[0],a=island.tiles[i];
  assert.equal(a.complex.family,family);
  assert.equal(a.complex.size,4);
  assert.equal(island.tiles.filter(t=>t.o==='shrine_part'&&t.owner===i).length,15);
  assert.ok(allShrinesReachable(island.tiles));
}

test('random first islands and ticket rerolls generate each of the four wonders',()=>{
  const auth={uid:'wonder-test',provider:'google.com'};
  for (const family of WONDER_FAMILIES) {
    let p={uid:auth.uid,island:null,inventory:{},friendIds:[],tickets:1,silver:1,gold:1,faith:70,
      lastAction:0,revision:1,terrainGift:1,premiumGift:1,grant153:1,shards:{staff:0,pet:0}};
    const db={get:()=>structuredClone(p),put:v=>{p=structuredClone(v)}};
    let now=Date.UTC(2026,11,14);
    for(const kind of ['normal','normal','silver','gold']) {
      const seed=samples[kind][family];
      const dice={int:(lo,hi)=>hi===1e9?seed:hi-1,hex:n=>'d'.repeat(n*2)};
      const action=p.island?'regen':'generate';
      const result=handle(db,auth,{action,kind,theme:'random'},now+=1000,dice);
      check(result.island,family);
      if(action==='regen')assert.equal(result.regen.family,family);
    }
    assert.equal(p.tickets+p.silver+p.gold,0);
  }
});

test('normal wonder rolls do not override a selected starter theme',()=>{
  for (const seed of Object.values(samples.normal)) {
    const forest=makeIsland(seed,'forest','normal'),city=makeIsland(seed,'city','normal');
    const main=island=>island.tiles.find(a=>a.o==='shrine').complex;
    assert.ok(!WONDER_FAMILIES.includes(main(forest).family));
    assert.equal(main(forest).size,3);
    assert.ok(['urban','cyber'].includes(main(city).family));
  }
});
