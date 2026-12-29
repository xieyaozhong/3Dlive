// v365: every block comes back into the bag, and a block can face any of four ways.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core.js';
import * as L from '../src/ledger.js';

const id = n => 'test-request-' + String(n).padStart(4, '0');
const player = (seed, theme) => { const p = { island: C.makeIsland(seed, theme), inventory: {}, faith: 0 }; L.resetLedger(p); return p; };
const free = p => p.island.tiles.findIndex(a => a.h > 0 && !a.o && a.t === 'grass' && !a.b && !a.u && !a.c && !a.l && !a.r);
const put = (p, tool, i, dir) => { const before = p.island.tiles, x = C.place(p.island, p.inventory, tool, i, dir); p.island = x.island; p.inventory = x.inventory; L.recordPlacement(p, before, tool, [i]); };

test('everything that grew on an island can be taken up, and only its ground is left', () => {
  let n = 0;
  for (const theme of ['forest', 'mountain', 'rice', 'jiufen', 'city', 'peaks', 'volcano', 'exotic']) for (const seed of [11, 907]) {
    const p = player(seed, theme), all = p.island.tiles.map((a, i) => i).filter(i => p.island.tiles[i].o && !['shrine', 'shrine_part'].includes(p.island.tiles[i].o)), kinds = {};
    for (const i of all) kinds[p.island.tiles[i].o] = (kinds[p.island.tiles[i].o] || 0) + 1;
    for (let k = 0; k < all.length; k += 40) { const r = L.reclaim(p, { cells: all.slice(k, k + 40), requestId: id(++n) }); assert.equal(r.reclaim.left, 0, theme + ' ' + r.reclaim.why); }
    assert.deepEqual(Object.fromEntries(Object.entries(p.inventory).sort()), Object.fromEntries(Object.entries(kinds).sort()));
    assert.ok(p.island.tiles.every(a => !a.o || ['shrine', 'shrine_part'].includes(a.o))); assert.ok(C.allShrinesReachable(p.island.tiles));
  }
});
test('what grew there can be put down again but not sold; what was paid for can', () => {
  const p = player(11, 'forest'), i = p.island.tiles.findIndex(a => a.o === 'tree'); L.reclaim(p, { i, requestId: id(1) });
  assert.equal(p.inventory.tree, 1); assert.equal(p.freeStock.tree, 1); assert.throws(() => L.recycle(p, { tool: 'tree', count: 1, requestId: id(2) }), /只能再放回島上/);
  p.inventory.tree = 3; const at = free(p); put(p, 'tree', at); assert.equal(p.freeStock.tree, undefined); L.recycle(p, { tool: 'tree', count: 2, requestId: id(3) }); assert.equal(p.faith, 2);
  L.reclaim(p, { i: at, requestId: id(4) }); assert.equal(p.inventory.tree, 1); assert.throws(() => L.recycle(p, { tool: 'tree', count: 1, requestId: id(5) }));
  p.inventory.tree = 0; L.syncLedger(p); assert.equal(p.freeStock.tree, undefined);
});
test('the same request twice takes a block once', () => {
  const p = player(907, 'forest'), i = p.island.tiles.findIndex(a => a.o === 'tree'); L.reclaim(p, { cells: [i], requestId: id(1) }); const r = L.reclaim(p, { cells: [i], requestId: id(1) });
  assert.ok(r.replayed); assert.equal(p.inventory.tree, 1); assert.throws(() => L.reclaim(p, { cells: [p.island.tiles.findIndex(a => a.o === 'shrine')], requestId: id(2) }), /神社/);
});
test('a path comes up, natural ground stays, and a raised cell goes down again', () => {
  const p = player(11, 'forest'), path = p.island.tiles.findIndex((a, i) => a.t === 'path' && !a.o && !a.b && !a.u && !a.c);
  try { L.reclaim(p, { i: path, requestId: id(1) }); assert.equal(p.inventory.path, 1); assert.equal(p.island.tiles[path].t, 'grass'); } catch (e) { assert.match(e.message, /參道/); }
  const at = free(p); assert.throws(() => L.reclaim(p, { i: at, requestId: id(2) }), /原本的地面/);
  p.inventory.raise = 1; const h = p.island.tiles[at].h; if (h < 8) { put(p, 'raise', at); assert.equal(p.island.tiles[at].h, h + 1); L.reclaim(p, { i: at, requestId: id(3) }); assert.equal(p.island.tiles[at].h, h); assert.equal(p.inventory.raise, 1); }
});
test('a block faces four ways, is still the player\'s own, and the ground does not turn', () => {
  const p = player(11, 'forest'), at = free(p); p.inventory = { bench: 1, path: 1 }; put(p, 'bench', at, 3); assert.equal(p.island.tiles[at].d, 3);
  p.island = L.turn(p, at, 1); L.syncLedger(p); assert.equal(p.island.tiles[at].d, 1); p.island = L.turn(p, at, 0); assert.ok(!('d' in p.island.tiles[at]));
  p.island = L.turn(p, at, 2); L.syncLedger(p); L.reclaim(p, { i: at, requestId: id(1) }); assert.equal(p.inventory.bench, 1); assert.equal(p.freeStock, undefined); assert.ok(!('d' in p.island.tiles[at]));
  put(p, 'path', at, 2); assert.ok(!('d' in p.island.tiles[at])); assert.throws(() => L.turn(p, at, 1), /不能換方向/); assert.throws(() => L.turn(p, at, 7));
});
