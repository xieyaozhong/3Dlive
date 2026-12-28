import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KIND, yaku } from '../src/hana.js';

const root = new URL('../../', import.meta.url);
const html = readFileSync(new URL('island.html', root), 'utf8');

test('the 12 groups of four paintings follow the server deck and its scoring sets', () => {
  assert.equal(html.match(/\bHANA_KIND='([LTRK]+)'/)[1], KIND);
  const rows = JSON.parse(html.match(/const HANA_SUBJECT\s*=\s*(\[[\s\S]*?\]);/)[1]);
  assert.equal(rows.length, 12);
  for (const row of rows) {
    assert.equal(row.length, 4);
    assert.ok(row.every(label => label.trim().length));
  }
  assert.equal(new Set(rows.flat()).size, KIND.length);
  const card = fragment => rows.flat().findIndex(name => name.includes(fragment));
  const cup = card('菊花酒盃');
  assert.equal(cup, 32);
  assert.deepEqual(yaku([card('木花之佐久夜'), cup]), [['flower', 3]]);
  assert.deepEqual(yaku([card('狐巫女'), cup]), [['moon', 3]]);
  assert.deepEqual(yaku(['神樂舞女', '雅樂師', '天狗'].map(card)), [['band', 5]]);
  assert.deepEqual(yaku([1, 5, 9]), [['red', 5]]);
  assert.deepEqual(yaku([21, 33, 37]), [['blue', 5]]);
});

// Inspect the lossy WebP frame headers without requiring a browser or native image library.
function size(path) {
  const data = readFileSync(new URL(path, root));
  assert.equal(data.toString('ascii', 8, 16), 'WEBPVP8 ', path);
  assert.equal(data.readUInt32LE(4) + 8, data.length, path);
  return [data.readUInt16LE(26) & 0x3fff, data.readUInt16LE(28) & 0x3fff];
}

test('playing cards and full paintings have the grid dimensions used by the viewer', () => {
  const deck = html.match(/\bHANA_ART='([^']+)'/)[1];
  const back = html.match(/\bHANA_BACK='([^']+)'/)[1];
  assert.deepEqual(size(deck), [12 * 210, 4 * 343]);
  assert.deepEqual(size(back), [300, 490]);
  for (let month = 1; month <= 12; month++) {
    const id = String(month).padStart(2, '0');
    assert.deepEqual(size('./portraits/hana/month-' + id + '.webp'), [2 * 512, 2 * 768]);
  }
});
