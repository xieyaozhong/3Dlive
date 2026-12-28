import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STAFF_LOOKS, addStaff, normalizeStaff, staffView } from '../src/core.js';

// Stored look numbers are indexes into these lists, including for discovered portraits.
const legacy = {
  miko: ['miko', 'miko-bright', 'miko-serene', 'miko-moon'],
  kagura: ['kagura', 'kagura-2'],
  kitsune: ['kitsune', 'kitsune-2'],
  saio: ['saio', 'saio-2'],
  negi: ['negi'],
  gagaku: ['gagaku', 'gagaku-2'],
  yamabushi: ['yamabushi', 'yamabushi-2'],
  monk: ['monk-bowl', 'monk-staff', 'monk-elder'],
  onmyoji: ['onmyoji', 'onmyoji-star', 'onmyoji-moon', 'onmyoji-five'],
  guji: ['guji', 'guji-middle', 'guji-elder'],
};

test('the client appends one bloom portrait per role and agrees with server look counts', () => {
  const html = readFileSync(new URL('../../island.html', import.meta.url), 'utf8');
  // Read only the literal table, without executing the game or booting the browser.
  const table = html.match(/\bconst\s+STAFF_PORTRAITS\s*=\s*\{([^}]+)\}/);
  assert.ok(table, 'missing STAFF_PORTRAITS');
  const portraits = Object.fromEntries(Array.from(table[1].matchAll(/(\w+)\s*:\s*\[([^\]]*)\]/g),
    ([, role, names]) => [role, Array.from(names.matchAll(/['"]([\w-]+)['"]/g), m => m[1])]));
  for (const [role, names] of Object.entries(legacy)) {
    assert.deepEqual(portraits[role], [...names, role + '-bloom'], role);
  }
  assert.deepEqual(STAFF_LOOKS, Object.fromEntries(Object.entries(portraits).map(([role, names]) => [role, names.length])));
});

test('each bloom portrait ships with a full WebP and a thumbnail', () => {
  for (const role of Object.keys(legacy)) {
    for (const size of ['ink', 'thumb']) {
      const file = role + '-bloom-' + size + '.webp';
      const bytes = readFileSync(new URL('../../portraits/' + file, import.meta.url));
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', file);
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', file);
      assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, file);
    }
  }
});

test('saved looks survive recruitment and each least-used look is picked before a repeat', () => {
  const now = Date.UTC(2026, 11, 13);
  for (const [role, names] of Object.entries(legacy)) {
    const residents = names.map((name, look) => ({
      id: name, name, role, look, seed: 100 + look, since: now, lastCollect: now,
    }));
    const island = { pets: [], tiles: [
      { o: 'shrine', complex: { size: 4 }, residents },
      { o: 'shrine', complex: { size: 4 }, residents: [] },
    ] };
    const saved = structuredClone(residents);
    normalizeStaff(island, now);
    const hire = addStaff(island, role, 500, now);
    assert.equal(hire.look, names.length, role + ' should fill the only unused look');
    const reloaded = structuredClone(island);
    normalizeStaff(reloaded, now);
    const looks = Object.fromEntries(staffView(reloaded, now).map(r => [r.id, r.look]));
    for (const r of [...saved, hire]) assert.equal(looks[r.id], r.look, r.id);

    // Each portrait is now used once across the two shrines. All should reach two before any reaches three.
    const next = Array.from({ length: names.length + 1 }, (_, i) => addStaff(reloaded, role, 600 + i, now).look);
    assert.deepEqual(next.sort((a, b) => a - b), [...names.keys(), names.length], role);
  }
});
