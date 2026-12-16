import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core.js';
import { handle } from '../src/game.js';

const families = {fujiCourt:'藤霞神社',starTower:'星巡神宮',crane:'白鶴水宮',windChime:'風鈴神社'};

test('all new shrines can be drawn and added using a generation ticket', () => {
  const base = C.makeIsland(8271,'forest');
  for (const [name,label] of Object.entries(families)) {
    for (const table of [C.SILVER_FAMILIES,C.GOLD_FAMILIES,C.EXPAND_FAMILIES[3],C.EXPAND_FAMILIES[4]]) {
      assert.ok(table.some(([family,weight])=>family===name && weight>0));
    }
    const expanded = C.expandIsland(base,4231,name);
    const g = expanded.island.tiles;
    const a = g.find(a=>a.o==='shrine' && a.complex.family===name);
    assert.ok(a.lore.name.startsWith(label+'・'));
    assert.ok(C.allShrinesReachable(g));
  }
  assert.equal(base.tiles.filter(a=>a.o==='shrine').length,1);
});

test('a walkable front does not hide side or rear approaches, royal keeps its front gate', () => {
  const g = Array.from({length:C.N*C.N},()=>({h:1,t:'path',o:''}));
  const i = C.key(10,10);
  g[i] = {h:1,o:'shrine',complex:{x:10,z:10,size:1,family:'phantom'}};
  const gr = C.graph(g);
  assert.deepEqual(C.entrances(g,gr,i),[i+C.N,i-1,i+1,i-C.N]);
  g[i].complex.family='royal';
  assert.deepEqual(C.entrances(g,gr,i),[i+C.N]);
  g[i].u=1;
  g[i].complex.family='seabed';
  g[i-1].u=1;
  assert.deepEqual(C.entrances(g,gr,i),[i-1]);
});

// v237: since v197 the seabed has landing islets joined by tunnel loops, so there can be more than two lifts, and only
// the one by the shore is reached on foot. Each lift stands on its own bank and leads through the tunnels to the shrine.
test('each tier has at least two independently usable lifts and distinct faces of the underwater shrine', () => {
  const faces = new Set();
  for (const tier of ['normal','silver','gold']) for (let k=1;k<=12;k++) {
    const island = C.buildSeabedIsland(k*6731+123,tier);
    const g = island.tiles;
    assert.equal(g.filter(a=>a.o==='shrine').length,1);
    const at = g.findIndex(a=>a.o==='shrine'), c=g[at].complex;
    assert.equal(c.family,'seabed');
    assert.equal(g.filter(a=>a.u&&a.o.startsWith('shrine')).length,c.size*c.size);
    assert.ok(!g.some(a=>a.u&&(a.r||a.f||a.b)));
    const gr = C.graph(g), sp=C.spawn(g), reach=C.distances(gr,sp);
    assert.ok(sp>=0 && !g[sp].u);
    const ends = C.entrances(g,gr,at);
    assert.ok(ends.every(i=>g[i].u&&g[i].t==='path'&&reach.has(i)));
    const sides = new Set(ends.map(i=>i%C.N<c.x?'west':i%C.N>=c.x+c.size?'east':Math.floor(i/C.N)<c.z?'north':'south'));
    assert.ok(sides.size>=2);
    for (const side of sides) faces.add(side);
    const lifts = [...gr.nodes].filter(i=>g[i].u && gr.edges.get(i).some(j=>!g[j].u));
    assert.ok(lifts.length>=2);
    const banks = new Set();
    for (const lift of lifts) {
      const bank = gr.edges.get(lift).filter(j=>!g[j].u);
      assert.equal(bank.length,1);
      banks.add(bank[0]);
      // Every lift leads through the tunnels to the shrine: none is a dead end.
      const fromLift=C.distances(gr,lift);
      assert.ok(C.entrances(g,gr,at).some(i=>fromLift.has(i)));
    }
    assert.equal(banks.size,lifts.length);
  }
  assert.equal(faces.size,4);
});

test('a failed seabed placement leaves existing tiles intact',()=>{
  const g=Array.from({length:C.N*C.N},()=>({h:1,t:'path',o:''}));
  g[40]={h:1,o:'shrine',complex:{x:19,z:1,size:1,family:'classic'}};
  const original=structuredClone(g);
  assert.equal(C.seabedShrine(g,C.seedRandom(1),1),-1);
  assert.deepEqual(g,original);
});

test('guest can complete worship at either end, but cannot start at the shore',()=>{
  const island=C.buildSeabedIsland(47240,'silver'),g=island.tiles,at=g.findIndex(a=>a.o==='shrine');
  const ends=C.entrances(g,C.graph(g),at);
  assert.ok(ends.length>=2);
  for (const end of ends) {
    const make=(uid,friend,home)=>({uid,name:uid,island:home,friendIds:[friend],inventory:{},revision:1,
      lastAction:0,faith:10,grant153:1,terrainGift:1,premiumGift:1,shards:{staff:0,pet:0}});
    const players={host:make('host','guest',island),guest:make('guest','host',C.makeIsland(8271,'forest'))};
    const db={get:uid=>structuredClone(players[uid]),put:p=>{players[p.uid]=structuredClone(p)}};
    const auth={uid:'guest',provider:'google.com'},rnd={int:(lo,hi)=>hi-1,hex:n=>'7'.repeat(n*2)};
    const act=(t,data)=>handle(db,auth,data,Date.UTC(2026,9,1)+t,rnd);
    const {visit}=act(0,{action:'visit',uid:'host'});
    const begin={action:'begin',session:visit.session,i:at};
    assert.throws(()=>act(60000,{...begin,at:visit.at}),/入口/);
    const {ritual}=act(61000,{...begin,at:end});
    const finished=act(66000,{action:'finish',ritual});
    assert.ok(finished.reward);
    assert.equal(players.guest.visits[0].shrine,g[at].lore.name);
  }
});
