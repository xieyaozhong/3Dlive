import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STAFF_LOOKS, addStaff, normalizeStaff, staffView } from '../src/core.js';

// Stored look numbers are indexes into these lists, including for discovered portraits.
const v348 = {
  miko: ['miko', 'miko-bright', 'miko-serene', 'miko-moon', 'miko-bloom'],
  kagura: ['kagura', 'kagura-2', 'kagura-bloom'],
  kitsune: ['kitsune', 'kitsune-2', 'kitsune-bloom'],
  saio: ['saio', 'saio-2', 'saio-bloom'],
  negi: ['negi', 'negi-bloom'],
  gagaku: ['gagaku', 'gagaku-2', 'gagaku-bloom'],
  yamabushi: ['yamabushi', 'yamabushi-2', 'yamabushi-bloom'],
  monk: ['monk-bowl', 'monk-staff', 'monk-elder', 'monk-bloom'],
  onmyoji: ['onmyoji', 'onmyoji-star', 'onmyoji-moon', 'onmyoji-five', 'onmyoji-bloom'],
  guji: ['guji', 'guji-middle', 'guji-elder', 'guji-bloom'],
};

test('the client appends tide after all v348 portraits and agrees with server look counts', () => {
  const html = readFileSync(new URL('../../island.html', import.meta.url), 'utf8');
  // Read only the literal table, without executing the game or booting the browser.
  const table = html.match(/\bconst\s+STAFF_PORTRAITS\s*=\s*\{([^}]+)\}/);
  assert.ok(table, 'missing STAFF_PORTRAITS');
  const portraits = Object.fromEntries(Array.from(table[1].matchAll(/(\w+)\s*:\s*\[([^\]]*)\]/g),
    ([, role, names]) => [role, Array.from(names.matchAll(/['"]([\w-]+)['"]/g), m => m[1])]));
  for (const [role, names] of Object.entries(v348)) {
    assert.deepEqual(portraits[role], [...names, role + '-tide'], role);
  }
  assert.deepEqual(STAFF_LOOKS, Object.fromEntries(Object.entries(portraits).map(([role, names]) => [role, names.length])));
});

test('both illustrated series have a personal greeting and five distinct bond lines per look', () => {
  const html = readFileSync(new URL('../../island.html', import.meta.url), 'utf8');
  const table = html.match(/const STAFF_STORIES=\{([\s\S]+?)\n\};/);
  assert.ok(table, 'missing stories');
  const stories = new Map(Array.from(table[1].matchAll(/'([\w-]+)':\s*\{([^{}]*)\}/g), m => [m[1], m[2]]));
  const allLines = new Set();
  for (const role of Object.keys(v348)) {
    for (const series of ['bloom', 'tide']) {
      const name = role + '-' + series;
      const story = stories.get(name);
      assert.ok(story, name);
      for (const key of ['talent', 'trait', 'item', 'hobby', 'origin', 'duty', 'greeting']) {
        assert.match(story, new RegExp(key + ":\\s*'[^']+'"), name + ' ' + key);
      }
      const lines = story.match(/lines:\s*\[([^\]]*)\]/)?.[1].match(/'[^']+'/g) || [];
      assert.equal(lines.length, 5, name);
      for (const line of lines) {
        assert.ok(!allLines.has(line), name + ' repeats ' + line);
        allLines.add(line);
      }
    }
  }
});

for (const series of ['bloom', 'tide']) {
  test('each ' + series + ' portrait ships with a full WebP and a thumbnail', () => {
    for (const role of Object.keys(v348)) {
      for (const size of ['ink', 'thumb']) {
        const file = [role, series, size].join('-') + '.webp';
        const bytes = readFileSync(new URL('../../portraits/' + file, import.meta.url));
        assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', file);
        assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', file);
        assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, file);
      }
    }
  });
}

test('saved looks survive recruitment and each least-used look is picked before a repeat', () => {
  const now = Date.UTC(2026, 11, 13);
  for (const [role, names] of Object.entries(v348)) {
    const residents = names.map((name, look) => ({
      id: name, name, role, look, seed: 100 + look, since: now, lastCollect: now,
    }));
    const island = { pets: [], tiles: [
      { o: 'shrine', complex: { size: 4 }, residents },
      { o: 'shrine', complex: { size: 4 }, residents: [] },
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

    // Two rounds of six looks require up to twelve slots across three shrines.
    const next = Array.from({ length: names.length + 1 }, (_, i) => addStaff(reloaded, role, 600 + i, now).look);
    assert.deepEqual(next.sort((a, b) => a - b), [...names.keys(), names.length], role);
    for (const shrine of reloaded.tiles) assert.ok(shrine.residents.length <= 5, role + ' exceeded shrine capacity');
  }
});
