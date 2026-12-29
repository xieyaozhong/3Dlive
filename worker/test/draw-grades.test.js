// v368: seven grades in the draw, and what the tales and the holy beasts are.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as C from '../src/core.js';
import * as D from '../src/deity.js';
import * as G from '../src/kguest.js';
import * as L from '../src/ledger.js';
import * as MY from '../src/myth.js';
import { handle } from '../src/game.js';

const html = readFileSync(new URL('../../island.html', import.meta.url), 'utf8'), [TALES, BEASTS] = [C.pools[4].items, C.pools[5].items];
const seeded = s => { const r = C.seedRandom(s); for (let i = 0; i < 9; i++) r(); return r; };
const dice = r => ({ int: (a, b) => a + Math.floor(r() * (b - a)), hex: n => randomBytes(n).toString('hex') });
function world(seed = 5) {
  const P = new Map(), M = new Map(), codes = new Map(), rnd = dice(seeded(seed)); let now = Date.UTC(2027, 1, 24, 3);
  const db = { get: u => { const s = P.get(u); return s ? JSON.parse(s) : null; }, put: p => P.set(p.uid, JSON.stringify(p)), getCode: c => codes.get(c) || null, putCode: (c, u) => codes.set(c, u), getMeta: k => M.get(k) ?? null, putMeta: (k, v) => M.set(k, v), roster: () => [], uids: () => [...P.keys()], pushers: () => [] };
  const auth = { uid: 'tester-0001', provider: 'google.com', name: '測試' }, run = (action, d = {}) => handle(db, auth, { action, ...d }, now += 400, rnd);
  run('bootstrap'); run('generate', { theme: 'forest' });
  return { run, me: () => db.get(auth.uid), set: f => { const p = db.get(auth.uid); f(p); db.put(p); } };
}

test('the table adds up to a hundred, and its order keeps the promises', () => {
  const T = C.DRAW_TABLE, sum = T.reduce((n, x) => n + x[1], 0), key = T.map(x => x[0]); assert.ok(Math.abs(sum - 100) < 1e-9);
  for (const k of ['petShard', 'fine', 'common', 'link', 'core', 'faith']) assert.ok(key.indexOf(k) < key.indexOf('rare'));
  for (const k of ['staff', 'silver', 'gold', 'tale', 'myth']) assert.ok(key.indexOf(k) > key.indexOf('legend')); assert.equal(key.at(-1), 'myth');
});
test('a long run of draws gives every grade as often as it says', () => {
  const r = seeded(77), n = 240000, by = {}; let wear = 0; for (let i = 0; i < n; i++) { const x = C.draw({}, r, { staff: 0, pet: 0 }); by[x.rarity] = (by[x.rarity] || 0) + 1; if (x.kind === 'wear') wear++; if (x.kind === 'item') assert.ok(C.items[x.item] && x.quantity > 0); }
  const pct = k => by[k] / n * 100, near = (k, want, off) => assert.ok(Math.abs(pct(k) - want) < off, k + ' ' + pct(k));
  near('精良', 12.4 + 7 + 5 + 7 * .32 + 4 * .18, .35); near('神話', .1, .03); near('傳說', .5, .06); near('超級稀有', 2.9, .15); near('極稀有', 4 + 2 + 1.5 + 2.5 + 7 * .08 + 4 * .03, .25);
  assert.ok(Math.abs(wear / n * 100 - (27 * .3 + 19 * .28 + 2.5 * .36)) < .3, 'as many clothes as before: ' + wear / n * 100);
});
test('精良 blocks come from their own slot only', () => {
  const r = seeded(3); let plain = 0, fine = 0; for (let i = 0; i < 30000; i++) { const x = C.draw({}, r); if (x.kind !== 'item') continue; if (C.FINE.has(x.item)) { assert.equal(x.rarity, '精良'); fine++; } else if (x.rarity === '普通') { assert.ok(!C.FINE.has(x.item)); plain++; } }
  assert.ok(fine > 3000 && plain > 5000); for (const k of C.FINE) assert.ok(C.pools[0].items.includes(k) && L.RECYCLE_RATES[k] === 2, k);
});
test('the promises: ten at once, the 60th and the 300th', () => {
  const r = seeded(9); for (let i = 0; i < 4000; i++) { assert.ok(!C.LOW.has(C.draw({}, r, undefined, true).rarity)); assert.ok(C.TOP.has(C.draw({}, r, undefined, true, true).rarity)); assert.equal(C.draw({}, r, undefined, false, false, true).rarity, '神話'); }
  const W = world(), many = p => { p.faith = 900000; }; W.set(many); W.set(p => { p.pity = 59; }); let d = W.run('draw').draw; assert.ok(C.TOP.has(d.rarity) && d.pity); assert.equal(W.me().pity, 0);
  W.set(p => { p.mythPity = 299; p.pity = 4; }); d = W.run('draw').draw; assert.equal(d.rarity, '神話'); assert.ok(d.pity); assert.equal(W.me().mythPity, 0); assert.equal(W.me().pity, 0);
  W.set(p => { p.mythPity = 295; p.pity = 0; }); const L10 = W.run('draw', { count: 10 }).draws; assert.ok(L10.some(x => x.rarity === '神話'));
});
test('whoever drew before there were beasts starts with what they had drawn, half-way at most', () => {
  for (const [had, n] of [[0, 0], [40, 40], [9000, 150]]) assert.equal(MY.count({ drawTotal: had }), n);
  const W = world(); W.set(p => { p.faith = 5000; p.drawTotal = 700; delete p.mythPity; }); assert.equal(W.run('home').player.myth.n, 150); const r = W.run('draw'); assert.equal(W.me().mythPity, r.draw.rarity === '神話' ? 0 : 151);
});
test('no beast comes twice before all five are there, and then they go on coming', () => {
  const W = world(21), got = []; for (let i = 0; i < 7; i++) { W.set(p => { p.faith = 5000; p.mythPity = 299; }); got.push(W.run('draw').draw.item); }
  assert.equal(new Set(got.slice(0, 5)).size, 5); assert.deepEqual([...new Set(got)].sort(), [...BEASTS].sort()); assert.deepEqual([...W.run('home').player.myth.got].sort(), [...BEASTS].sort());
});
test('a beast blesses while its stone stands on the island, and all five twice as much', () => {
  const land = L0 => ({ island: { tiles: [...L0.map(o => ({ o })), { o: 'tree' }] } }), base = { worship: 5, omen: 1.5 };
  assert.deepEqual(MY.effects(land([]), base), base); assert.deepEqual(MY.effects(land(['beastDragon']), base), { worship: 8, omen: 1.5 }); assert.equal(MY.effects(land(['beastDragon', 'beastDragon']), {}).worship, 3);
  assert.ok(Math.abs(MY.effects(land(['beastBird']), base).omen - 1.95) < 1e-9); assert.deepEqual(MY.effects({ inventory: { beastTiger: 1 }, island: { tiles: [] } }, {}), {});
  assert.deepEqual(MY.effects(land(BEASTS), {}), { worship: 6, omen: 1.6, staff: .2, cap: 60, drawDiscount: .2 });
  const W = world(); W.set(p => { p.faith = 3000; const i = p.island.tiles.findIndex(a => a.h > 0 && !a.o && a.t === 'grass' && !a.b && !a.u && !a.c); p.island.tiles[i].o = 'beastKirin'; }); assert.deepEqual(W.run('home').player.drawCost, [27, 270]); const f = W.me().faith; const x = W.run('draw').draw; assert.equal(W.me().faith, f - 27 + (x.kind === 'faith' ? x.quantity : 0) + (x.refund || 0));
});
test('what is kept is never lost', () => {
  const W = world(), i = W.me().island.tiles.findIndex(a => a.h > 0 && !a.o && a.t === 'grass' && !a.b && !a.u && !a.c && !a.l && !a.r);
  W.set(p => { p.inventory = { beastTiger: 1, taleJizo: 1, tree: 1 }; p.tickets = 1; }); W.run('place', { tool: 'beastTiger', i }); assert.equal(W.me().inventory.beastTiger, 0);
  let r = W.run('place', { tool: 'erase', i }); assert.deepEqual(r.keptBack, ['beastTiger']); assert.equal(W.me().inventory.beastTiger, 1); W.run('place', { tool: 'tree', i }); r = W.run('place', { tool: 'erase', i }); assert.equal(r.keptBack, undefined); assert.equal(W.me().inventory.tree, 0);
  W.run('place', { tool: 'taleJizo', i }); r = W.run('regen', { kind: 'normal' }); assert.deepEqual(r.keptBack, ['taleJizo']); assert.equal(W.me().inventory.taleJizo, 1); assert.equal(W.me().inventory.beastTiger, 1);
  // no visiting god takes it, no god of the house is offered it, and only a tale can be turned into faith
  const g = { id: 'x', deity: 'a', base: 'trade', until: 1e15 }; for (let s = 0; s < 40; s++) { const p = { faith: 100, inventory: { beastBird: 1, taleHana: 2 }, kamiGuest: { ...g } }; G.parley(p, 'x', 5, { int: (a, b) => (b === 100 ? 99 - s % 50 : a) }, () => '', 'block'); assert.deepEqual(p.inventory, { beastBird: 1, taleHana: 2 }); }
  const p = W.me(), at = p.island.tiles.findIndex(a => a.o === 'shrine'); for (const k of ['beastTiger', 'taleJizo']) assert.throws(() => D.offer(p, at, k, Date.now(), dice(Math.random)), /自己留著/);
  L.syncLedger(p); assert.throws(() => L.recycle(p, { tool: 'beastTiger', count: 1, requestId: 'test-request-9001' })); const f = p.faith; L.recycle(p, { tool: 'taleJizo', count: 1, requestId: 'test-request-9002' }); assert.equal(p.faith, f + 30);
});
test('the page and the server know the same grades', () => {
  const row = html.slice(html.indexOf('const NB_LIST=['), html.indexOf('];', html.indexOf('const NB_LIST=['))), of = t => [...row.matchAll(/\['(\w+)','([^']+)',(\d),/g)].filter(m => +m[3] === t).map(m => [m[1], m[2]]);
  assert.deepEqual(of(4).map(x => x[0]).sort(), [...TALES].sort()); assert.deepEqual(of(5).map(x => x[0]).sort(), [...BEASTS].sort()); for (const [k, n] of [...of(4), ...of(5)]) assert.equal(C.items[k], n);
  const fine = html.match(/const NB_FINE=new Set\('([^']+)'/)[1].split(' '); assert.deepEqual(fine.sort(), [...C.FINE].sort());
  const at = html.indexOf('const DRAW_PRIZES='), part = html.slice(at, html.indexOf('\n', at)), shown = [...part.matchAll(/\['[^']+',([\d.]+),\(\)=>/g)].map(m => +m[1]).sort((a, b) => a - b); assert.deepEqual(shown, C.DRAW_TABLE.map(x => x[1]).sort((a, b) => a - b));
});
