import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/game.js';
import { addStaff, makeIsland, shrineAnchors, STAFF_SHARDS } from '../src/core.js';

const now = Date.UTC(2026, 9, 1);
const auth = { uid: 'test-shrine', provider: 'google.com' };
const home = makeIsland(8271, 'forest');
// v268 added five roles and shortened the interval between wanderer checks.
const weights = {
  normal: { miko: 28, negi: 17, monk: 12, kagura: 11, gagaku: 9, yamabushi: 9, onmyoji: 7, guji: 4, kitsune: 2, saio: 1 },
  silver: { miko: 24, negi: 18, monk: 9, kagura: 12, gagaku: 10, yamabushi: 9, onmyoji: 10, guji: 5, kitsune: 2, saio: 1 },
  gold: { miko: 18, negi: 15, monk: 6, kagura: 12, gagaku: 11, yamabushi: 9, onmyoji: 14, guji: 9, kitsune: 4, saio: 2 },
};

// Use in-memory accounts and scripted server dice. No live accounts or tickets.
function fixture(roles = null, extra = {}) {
  let p = { uid: auth.uid, island: roles ? structuredClone(home) : null, inventory: {}, friendIds: [],
    tickets: 4, silver: 4, gold: 4, revision: 1, faith: 70, lastAction: 0, terrainGift: 1, premiumGift: 1,
    grant153: 1, shards: { staff: 0, pet: 0 }, ...extra };
  let seed = 821;
  for (const role of roles || []) addStaff(p.island, role, ++seed, now - 72000000);
  const db = { get: () => structuredClone(p), put: v => { p = structuredClone(v); } };
  return (action, rolls = [], args = {}, time = now) => {
    const pending = [...rolls];
    const rnd = {
      int(lo, hi) {
        if (lo === 1 && hi === 1e9) return ++seed;
        const v = pending.shift();
        assert.ok(Number.isInteger(v) && lo <= v && v < hi, 'unexpected roll ' + v + ' in ' + lo + '..' + hi);
        return v;
      },
      hex: () => String(++seed),
    };
    const out = handle(db, auth, { action, ...args }, time, rnd);
    assert.deepEqual(pending, []);
    return out;
  };
}

function tally(n, run) {
  const counts = {};
  for (let i = 0; i < n; i++) {
    const { bonusStaff, player, island } = run(i);
    const { id, role } = bonusStaff;
    assert.equal(player.staff.find(r => r.id === id)?.role, role);
    assert.ok(shrineAnchors(island).some(j => island.tiles[j].residents.some(r => r.id === id && r.role === role)));
    counts[role] = (counts[role] || 0) + 1;
  }
  return counts;
}

test('first island keeps the 55% gate and rolls all ten roles by weight', () => {
  const create = rolls => fixture()('generate', rolls, { theme: 'forest', role: 'monk', kind: 'gold' });
  assert.equal(create([55, 99]).bonusStaff, undefined);
  assert.equal(create([99, 99]).player.staff.length, 0);
  assert.deepEqual(tally(100, i => create([54, i, 99])), weights.normal);
  const preview = fixture()('bootstrap').player.staffPreview;
  assert.equal(preview.chance, 55);
  assert.deepEqual(Object.fromEntries(preview.pools.normal), weights.normal);
});

for (const [kind, pool] of Object.entries(weights)) {
  test(kind + ' uses ticket odds for an empty island and never repeats a lone monk', () => {
    const args = { kind, theme: 'rice', role: 'monk' };
    assert.deepEqual(tally(100, i => fixture([])('regen', [i], args)), pool);
    const { monk, ...other } = pool;
    const preview = fixture(['monk'])('bootstrap').player.staffPreview;
    assert.deepEqual(Object.fromEntries(preview.pools[kind]), other);
    assert.deepEqual(tally(100 - monk, i => {
      const out = fixture(['monk'])('regen', [i], args);
      assert.equal(out.regen.moved, 1);
      assert.equal(out.regen.refunded, 0);
      assert.equal(out.player.staff.length, 2);
      assert.equal(out.player.staffPreview, null);
      assert.equal(out.player[kind === 'normal' ? 'tickets' : kind], 3);
      assert.equal(out.player.staff[0].role, 'monk');
      assert.equal(out.player.staff[0].hours, 20);
      assert.equal(out.player.shards.staff, 0);
      return out;
    }), other);
  });
}

test('moving never rerolls trained residents, adds to a varied team or replaces animals', () => {
  const island = structuredClone(home);
  island.pets = [{ id: 'kept-pet', kind: 'fox', name: '小森', seed: 127 }];
  const run = fixture(['monk', 'miko'], { island });
  const original = run('bootstrap');
  const main = isl => isl.tiles.find(a => a.o === 'shrine' && a.complex.family !== 'seabed'); // undersea shrines (v174) can share an island
  const old = main(original.island).residents;
  for (const [i, kind] of ['normal', 'silver', 'gold'].entries()) {
    const r = run('regen', [], { theme: 'mountain', kind }, now + (i + 1) * 1000);
    assert.deepEqual(main(r.island).residents, old);
    assert.deepEqual(r.player.pets, original.player.pets);
    assert.equal(r.bonusStaff, undefined);
    assert.equal(r.player.faith, original.player.faith); // the bootstrap's daily sign-in (v238) is already counted
  }
});

test('full shrines keep capacity and shard refunds, even with only monks', () => {
  const island = structuredClone(home);
  const a = island.tiles.find(t => t.o === 'shrine');
  a.complex.size = 4;
  for (let i = 1; i <= 5; i++) addStaff(island, 'monk', i, now - 1e6);
  const r = fixture([], { island })('regen', [], { theme: 'forest', kind: 'normal' });
  assert.equal(r.bonusStaff, undefined);
  assert.equal(r.regen.moved + r.regen.refunded, 5);
  assert.equal(r.player.staffSlots, false);
  assert.equal(r.player.shards.staff, r.regen.refunded * STAFF_SHARDS);
});

test('a lone profession is excluded for all ten roles and gold dressing retains the new hire', () => {
  for (const role of Object.keys(weights.gold)) {
    const run = fixture([role]);
    const r = run('regen', [0], { kind: 'gold', theme: 'forest' });
    assert.notEqual(r.bonusStaff.role, role);
    const { player } = run('goldDress', [], {}, now + 1000);
    assert.deepEqual(player.staff.map(s => s.id), r.player.staff.map(s => s.id));
  }
});

test('wandering staff respect cooldowns, a lone profession and the previous visit', () => {
  const run = fixture(['monk']);
  // Since v228 each poll ends with one more roll, for a visiting deity; 99 means none comes.
  const a = run('wander', [0, 0, 99, 99]);
  assert.equal(a.wanderer.role, 'miko');
  run('wanderLeave', [], { id: a.wanderer.id }, now + 500);
  assert.equal(run('wander', [99, 99, 99], {}, now + 90000).wanderer, null);
  const b = run('wander', [0, 0, 99, 99], {}, now + 86400000);
  assert.equal(b.wanderer.role, 'negi');
  const c = run('recruit', [], { id: b.wanderer.id, role: 'monk' }, now + 86401000);
  assert.equal(c.hired.role, 'negi');
  const d = run('wander', [0, 0, 99, 99], {}, now + 172800000);
  assert.notEqual(d.wanderer.role, c.hired.role);
});

test('an old visit is remembered across the upgrade, and a second reset stops adding staff', () => {
  const run = fixture([], { wanderer: { id: 'previous', role: 'miko', until: now + 300 } });
  run('wanderLeave', [], { id: 'previous' });
  assert.notEqual(run('wander', [0, 0, 99, 99], {}, now + 86400000).wanderer.role, 'miko');
  const regen = fixture(['monk']);
  const first = regen('regen', [0], { kind: 'silver', theme: 'rice' });
  const second = regen('regen', [], { kind: 'gold', theme: 'rice' }, now + 500);
  assert.equal(second.bonusStaff, undefined);
  assert.deepEqual(second.player.staff.map(s => s.id), first.player.staff.map(s => s.id));
});
