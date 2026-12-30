import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as C from '../src/core.js';
import * as W from '../src/wardrobe.js';
import * as L from '../src/ledger.js';
import { handle } from '../src/game.js';

const html = readFileSync(new URL('../../island.html', import.meta.url), 'utf8'), tales = C.pools[4].items;
const seeded = s => { const r = C.seedRandom(s); for (let i = 0; i < 9; i++) r(); return r; };
const dice = r => ({ int: (a, b) => a + Math.floor(r() * (b - a)), hex: n => randomBytes(n).toString('hex') });
function world(seed = 5) {
  const P = new Map(), M = new Map(), codes = new Map(), rnd = dice(seeded(seed)); let now = Date.UTC(2027, 1, 24, 3);
  const db = { get: u => { const s = P.get(u); return s ? JSON.parse(s) : null; }, put: p => P.set(p.uid, JSON.stringify(p)), getCode: c => codes.get(c) || null, putCode: (c, u) => codes.set(c, u), getMeta: k => M.get(k) ?? null, putMeta: (k, v) => M.set(k, v), roster: () => [], uids: () => [...P.keys()], pushers: () => [] };
  const auth = { uid: 'tester-0001', provider: 'google.com', name: '測試' }, run = (action, d = {}) => handle(db, auth, { action, ...d }, now += 400, rnd);
  run('bootstrap'); run('generate', { theme: 'forest' });
  return { run, dice: fn => { const int = rnd.int; rnd.int = (a,b) => b === 1000000 ? Math.floor(fn() * b) : int(a,b); }, me: () => db.get(auth.uid), set: f => { const p = db.get(auth.uid); f(p); db.put(p); } };
}

test('each theme has four placeable grades and the new scrolls survive island renewal', () => {
  const g = world(), themes = C.THEME_KEYS, more = tales.slice(8);
  assert.equal(themes.length, 12); assert.equal(more.length, 4);
  const groups = JSON.parse(html.match(/const DRAW_THEMES=(\[[\s\S]*?\]);/)[1].replaceAll("'", '"'));
  assert.deepEqual(groups.flatMap(a => a[1]), themes);
  const p = g.me(), i = p.island.tiles.findIndex(a => a.h > 0 && !a.o && a.t === 'grass' && !a.b && !a.u && !a.c && !a.l && !a.r);
  for (const [j, k] of [...themes, ...more].entries()) {
    const tier = j < 12 ? j % 4 : 4;
    assert.ok(C.pools[tier].items.includes(k) && html.includes("['"+k+"','"+C.items[k]+"',"+tier+",") && html.includes("make('"+k+"'"), k);
    assert.equal(C.FINE.has(k), tier === 0);
    assert.equal(L.RECYCLE_RATES[k], [2,3,5,15,30][tier]);
    assert.equal(C.place(p.island, { [k]: 1 }, k, i).island.tiles[i].o, k);
    if (tier === 4) assert.ok(C.KEPT.has(k));
  }
  g.set(p => { p.inventory = { taleRyugu: 1, novaGlass: 1 }; p.tickets = 1; });
  g.run('place', { tool: 'taleRyugu', i });
  const r = g.run('regen', { kind: 'normal' });
  assert.ok(r.keptBack.includes('taleRyugu'));
  assert.ok(g.run('home').player.drawThemes.includes('novaGlass'));
});
test('the ten-draw batch updates the book after each pull and respects past discoveries', () => {
  const g = world();
  g.set(p => { p.faith = 5000; p.dex ||= {}; p.dex.items = tales.slice(0,3); p.inventory = { [tales[3]]: 1 }; });
  g.dice(() => .995);
  const { draws, player } = g.run('draw', { count: 10 });
  assert.ok(draws.every(d => d.rarity === '傳說'));
  assert.deepEqual(draws.slice(0,8).map(d => d.item).sort(), tales.slice(4).sort());
  assert.equal(new Set(draws.map(d => d.item)).size, 10);
  assert.deepEqual(player.myth.tales.sort(), [...tales].sort());
});
test('wear prefers missing pieces even in the last two slots, then pays the original refund', () => {
  for (let t = 0; t < 3; t++) {
    const keys = Object.keys(W.WEAR).filter(k => W.WEAR[k].tier === t && !W.WEAR[k].event);
    const p = { faith: 10, wardrobe: Object.fromEntries(keys.slice(2).map(k => [k,1])) }, seen = new Set();
    for (let i = 0; i < 3; i++) {
      const item = W.rollWear(t, () => .998, p.wardrobe, seen), got = W.gain(p, item);
      assert.equal(got.dup, i === 2); assert.ok(!seen.has(item)); seen.add(item);
    }
    assert.equal(p.faith, 10 + [3,8,20][t]);
  }
  const g = world(); g.set(p => { p.faith = 5000; }); g.dice(() => .05);
  const list = g.run('draw', { count: 10 }).draws.slice(0,9);
  assert.ok(list.every(d => d.kind === 'wear' && !d.dup)); assert.equal(new Set(list.map(d => d.item)).size, 9);
});
test('an owned theme redirects only to a missing theme of the same grade', () => {
  for (const [t, slot] of [.49,.7,.95,.97].entries()) {
    const list = t ? C.pools[t].items : [...C.FINE], group = C.THEME_KEYS.filter(k => list.includes(k));
    const batch = { wardrobe: {}, seen: new Set(), themes: new Set(group.slice(0,2)), tales: new Set() };
    const opts = [slot, ...(t===1 || t===2 ? [.8] : []), (list.indexOf(group[0])+.5)/list.length, .2];
    const d = C.draw({}, () => opts.shift(), undefined, false, false, false, null, batch);
    assert.equal(d.item, group[2]); assert.equal(d.quantity, [3,2,1,1][t]);
  }
  const g = world(); g.set(p => { p.faith = 5000; }); g.dice(() => .46);
  const batch = g.run('draw', { count: 10 }).draws;
  assert.equal(new Set(batch.slice(0,9).map(d => d.item)).size, 9);
  assert.ok(!C.LOW.has(batch[9].rarity));
});
