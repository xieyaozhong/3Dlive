// v366: the fish shop wears the pictures of the fish book. The page says where each one lies on the sheet that was cut from its plates.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { FISH } from '../src/fish.js';

const root = new URL('../../', import.meta.url), html = readFileSync(new URL('island.html', root), 'utf8');
const at = runInNewContext('(' + html.match(/const SHEET_AT=(\{.*\});/)[1] + ')');
// The size of a WebP picture, from the first bytes of the file (lossy, lossless or extended).
function size(name) {
  const b = readFileSync(new URL('portraits/fish/' + name, root));
  assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWEBP', name);
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, (n >> 14 & 0x3fff) + 1]; }
  return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
}

test('every cut-out lies on the sheet, none on top of another', () => {
  const [w, h] = size('market.webp'); assert.equal(h, 2 * w, 'colours above, outlines below');
  const L = Object.entries(at); assert.ok(L.length > 20);
  for (const [k, [x, y, a, b]] of L) {
    assert.ok(FISH[k.replace('$', '')], k + ' is in the fish book');
    assert.ok(x >= 0 && y >= 0 && a > 0 && b > 0 && x + a <= w && y + b <= h / 2, k + ' lies inside');
    for (const [q, [X, Y, A, B]] of L) assert.ok(q === k || x + a <= X || X + A <= x || y + b <= Y || Y + B <= y, k + ' and ' + q);
  }
});

test('all that is laid out in the shop, the tank and the baskets is on the sheet', () => {
  const lay = html.slice(html.indexOf('const SHOP_TRAY='), html.indexOf('CARVE.fishShop='));
  const { SHOP_LAY, SHOP_CARDS, SHOP_HANG } = runInNewContext(lay.replace('const SHOP_TRAY', 'var SHOP_TRAY') + ';({SHOP_LAY,SHOP_CARDS,SHOP_HANG})');
  for (const [k] of [...SHOP_LAY, ...SHOP_HANG]) assert.ok(at[k], k);
  for (const [k] of SHOP_CARDS) assert.ok(at['$' + k], k);
  const tank = runInNewContext('(' + html.match(/const TANK_FISH=(\[[\s\S]*?\]\]\]);/)[1] + ')');
  assert.equal(tank.length, 3);
  for (const [k, L, h, rx, rz] of tank.flat()) assert.ok(at[k] && rx + L * .3 < .28 && rz + L / 2 < .16 && h > .24 && h < .47, k + ' fits into the tank');
  assert.deepEqual(size('gyotaku.webp'), [900, 342]);
});

test('the pages of the shop take their fish from the book', () => {
  const shop = html.slice(html.indexOf('async function fishShopOpen('), html.indexOf('// ---- the two houses on the island'));
  assert.ok(shop.includes('fishArt(M.want') && shop.includes('fishArt(q,false,a)') && !shop.includes('fishPic('));
});
