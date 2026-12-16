import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../src/game.js';
import {makeIsland, WONDER_FAMILIES, allShrinesReachable, shrineAnchors} from '../src/core.js';

// Ordinary random seeds, with no forced family or special terrain flags. Since v227 the landscapes vary, so the seeds
// are looked up when the test runs instead of being pinned.
import {makeGoldIsland} from '../src/core.js';
const make=(seed,kind)=>kind==='gold'?makeGoldIsland(seed,'random'):makeIsland(seed,'random',kind);
function seedFor(family,kind){
  for(let s=1;s<400000;s+=7)if(make(s,kind).tiles.find(a=>a.o==='shrine')?.complex?.family===family)return s;
  throw Error('no '+kind+' island with '+family);
}
function check(island,family) {
  const roots=shrineAnchors(island);
  assert.equal(roots.length,1);
  const i=roots[0],a=island.tiles[i];
  assert.equal(a.complex.family,family);
  assert.equal(a.complex.size,4);
  assert.equal(island.tiles.filter(t=>t.o==='shrine_part'&&t.owner===i).length,15);
  assert.ok(allShrinesReachable(island.tiles));
}

test('random first islands and ticket rerolls generate each of the exotic temples',()=>{
  const auth={uid:'wonder-test',provider:'google.com'};
  for (const family of WONDER_FAMILIES) {
    let p={uid:auth.uid,island:null,inventory:{},friendIds:[],tickets:1,silver:1,gold:1,faith:70,
      lastAction:0,revision:1,terrainGift:1,premiumGift:1,grant153:1,shards:{staff:0,pet:0}};
    const db={get:()=>structuredClone(p),put:v=>{p=structuredClone(v)}};
    let now=Date.UTC(2026,11,14);
    for(const kind of ['normal','normal','silver','gold']) {
      const seed=seedFor(family,kind);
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
  for (const seed of WONDER_FAMILIES.map(f=>seedFor(f,'normal'))) {
    const forest=makeIsland(seed,'forest','normal'),city=makeIsland(seed,'city','normal');
    const main=island=>island.tiles.find(a=>a.o==='shrine').complex;
    assert.ok(!WONDER_FAMILIES.includes(main(forest).family));
    assert.equal(main(forest).size,3);
    assert.ok(['urban','cyber'].includes(main(city).family));
  }
});
