import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { FISH, GIANTS } from '../src/fish.js';

const html = readFileSync(new URL('../../island.html', import.meta.url), 'utf8');
const entries = html.match(/const CATCH_PROFILES=(\{[\s\S]*?\n\});/)[1];
const profiles = runInNewContext('(' + entries + ')');
const order = JSON.parse(html.match(/const FD_INDEX=(\[[^\]]+\])/)[1]);
const plate = runInNewContext('(' + html.match(/function catchPlate\(k\).*\}/)[0] + ')', {
  FD_ALL: [...order, ...Object.keys(GIANTS)]
});

test('every catch uses its book plate and has one distinct profile in bounds', () => {
  assert.deepEqual(Object.keys(profiles), Object.keys(FISH));
  assert.equal(new Set(Object.values(profiles)).size, order.length);
  for (const [index, k] of order.entries()) {
    const [shape, ...extras] = profiles[k].split('/');
    const [contour, eye] = shape.split('|');
    assert.ok(contour.split(' ').length >= 20, k);
    for (const line of [contour, ...extras]) {
      const points = line.split(' ').map(Number);
      assert.ok(points.length >= 4 && points.length % 2 === 0, k);
      for (let i = 0; i < points.length; i += 2) {
        assert.ok(points[i] > 0 && points[i] < 150 && points[i + 1] > 0 && points[i + 1] < 100, k);
      }
    }
    if (eye !== '0') {
      const [x, y, radius] = eye.split(' ').map(Number);
      assert.ok(x > 0 && x < 150 && y > 0 && y < 100 && radius > 0, k);
    }
    assert.equal(plate(k), './portraits/fish/plate-' + String(1 + Math.floor(index / 9)).padStart(2, '0'));
  }
  for (const k of Object.keys(GIANTS)) assert.equal(plate(k), './portraits/fish/plate-11');
});
