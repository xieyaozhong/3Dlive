import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/game.js';
import { makeIsland, items, allShrinesReachable } from '../src/core.js';

const now = Date.UTC(2026, 9, 1);
const auth = { uid: 'test-islander', provider: 'google.com' };
const island = makeIsland(8271, 'forest');
// Start with the player's 牌樓 so keepHouse does not issue a separate gift during a greeting.
const startingInventory = { tree: 1, hanaro: 1, tackleShop: 1, fishShop: 1, postOffice: 1 };

function fixture(kind, roll = 0, extra = {}) {
  let p = { uid: auth.uid, faith: 37, tickets: 0, lastAction: 0, friendIds: [], inventory: { ...startingInventory },
    revision: 1, island, terrainGift: 1, premiumGift: 1, grant153: 1, hanaGift: 1,
    yokai: { kind, id: 'visit', until: now + 3000 }, ...extra };
  const db = { get: () => structuredClone(p), put: value => { p = value; } };
  const random = { int: (lo, hi) => hi === 100 ? roll : lo };
  return (data = {}, time = now) => handle(db, auth, { action: 'yokaiGreet', id: 'visit', ...data }, time, random);
}

for (const [kind, special] of [['kappa', 'kappaSpring'], ['tengu', 'tenguFan']]) {
  test(kind + ' has exclusive, common and genuinely empty outcomes', () => {
    const tally = { exclusive: 0, common: 0, none: 0 };
    for (let roll = 0; roll < 100; roll++) {
      const call = fixture(kind, roll);
      const { player, yokaiGift: gift } = call({ outcome: 'exclusive', count: 99 });
      tally[gift.outcome]++;
      assert.equal(player.faith, 37);
      assert.equal(player.yokai, null);
      assert.equal(gift.met, 1);
      const expected = { ...startingInventory };
      if (roll < 15) assert.equal(gift.item, special);
      else if (roll < 65) assert.ok(items[gift.item] && !['kappaSpring', 'tenguFan'].includes(gift.item));
      else assert.equal(gift.item, null);
      if (gift.item) expected[gift.item] = (expected[gift.item] || 0) + 1;
      assert.equal(gift.count, gift.item ? 1 : 0);
      assert.deepEqual(player.inventory, expected);
      // A retried greeting (a dropped reply) gets the same gift back instead of an error, and nothing is given twice.
      const again = call({}, now + 250);
      assert.equal(again.yokaiGift.replayed, true);
      assert.equal(again.yokaiGift.item, gift.item);
      assert.deepEqual(again.player.inventory, expected);
    }
    assert.deepEqual(tally, { exclusive: 15, common: 50, none: 35 });
  });
  test(kind + ' requires a current visit on the home island', () => {
    assert.throws(() => fixture(kind)({ id: 'wrong' }), /離開/);
    assert.throws(() => fixture(kind)({}, now + 3000), /離開/);
    assert.throws(() => fixture(kind, 0, { session: { id: 'away' } })(), /自己/);
    assert.throws(() => fixture(kind, 0, { yokai: null })(), /離開/);
  });
  test(special + ' can be auto-placed, reclaimed and placed by hand', () => {
    const call = fixture(kind);
    call();
    const first = call({ action: 'autoPlace', tool: special, count: 1 }, now + 500);
    const i = first.auto.tiles[0];
    assert.equal(first.island.tiles[i].o, special);
    assert.equal(first.player.inventory[special], 0);
    const back = call({ action: 'reclaim', i, requestId: 'return-souvenir-1' }, now + 1000);
    assert.equal(back.player.inventory[special], 1);
    const second = call({ action: 'place', tool: special, i }, now + 1500);
    assert.equal(second.island.tiles[i].o, special);
    assert.equal(second.player.inventory[special], 0);
    assert.ok(allShrinesReachable(second.island.tiles));
  });
}
