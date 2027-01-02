// v377: friends who look on are told that somebody was hit by a train, and nothing else gets through with it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/roam.js';

const player = (uid, friend) => ({ uid, name: uid, links: [{ uid: friend }], friendIds: [friend], avatar: {}, fish: {} });
const seen = d => {
  const db = { players: {} }, a = player('aaaa', 'bbbb'), b = player('bbbb', 'aaaa'), now = 1e6;
  R.say(db, a, d, now); return R.around(db, b, now + 2000)[0];
};

test('a hit is passed on to linked friends', () => {
  const e = seen({ o: 'aaaa', k: 'sE4', hit: { n: 'k3x9', b: 'car', a: 1.57, v: 1.42 } });
  assert.deepEqual(e.hit, { n: 'k3x9', b: 'car', a: 1.57, v: 1.42 }); assert.equal(e.k, 'sE4');
});
test('what it says is kept within bounds', () => {
  assert.deepEqual(seen({ o: 'aaaa', k: 'm20', hit: { n: 'x', b: '<b>', a: 99, v: 1e9 } }).hit, { n: 'x', b: 'car', a: 3.15, v: 3 });
  assert.deepEqual(seen({ o: 'aaaa', k: 'm20', hit: { n: 'x', b: 'sea', a: 'no', v: null } }).hit, { n: 'x', b: 'sea', a: 0, v: 1 });
  for (const hit of [null, 7, 'yes', {}, { n: '<script>' }, { n: '' }, { n: 'waytoolongname' }]) assert.equal(seen({ o: 'aaaa', k: 'm20', hit }).hit, undefined);
});
test('not while on board of something', () => {
  const e = seen({ o: 'aaaa', k: 'm20', ride: { n: '1', kind: 'train', a: ['aaaa', ''], b: ['aaaa', 'E'], u: .5, d: 9 }, hit: { n: 'x', b: 'car', a: 0, v: 1 } });
  assert.ok(e.ride); assert.equal(e.hit, undefined);
});
