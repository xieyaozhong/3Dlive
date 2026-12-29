import test from 'node:test';
import assert from 'node:assert/strict';
import { FISH, act, seen } from '../src/fish.js';

const make = () => ({ uid: 'cast-fixture', island: {}, faith: 100, fish: { bait: { on: 'gold', gold: 9 } } });
const dice = () => { let n = 7; return { int: (a, b) => { n = (n * 1103515245 + 12345) >>> 0; return a + n % (b - a); } }; };
const shore = r => ({ w: 's', tod: 'day', wx: '', season: 'spring', r }), deep = r => ({ ...shore(r), w: 'd' });

test('a line thrown again before a bite is the same line, near or far, and costs no bait', () => {
  const p = make(), rnd = dice(); let now = 1800000000000;
  const cast = at => act(p, { do: 'cast', at }, now, rnd).line;
  const a = cast(shore(1)); now += 700;
  assert.deepEqual(cast(shore(9)), a); now += 700;
  const b = cast(deep(9)); assert.notEqual(b.id, a.id); now += 700;
  assert.equal(cast(shore(2)).id, a.id); now += 700; // back to the shore: the first line again
  assert.equal(cast(deep(10)).id, b.id); // and out to sea: the second
  assert.equal(p.fish.bait.gold, 9);
  now += b.wait + 1000; cast(deep(10)); // it has had time to bite: the bait is gone
  assert.equal(p.fish.bait.gold, 8);
});

test('far out they are bigger and take longer; an older page that says nothing gets the middle', () => {
  const sum = r => { let cm = 0, wait = 0, n = 0; const rnd = dice(); for (let i = 0; i < 1500; i++) { const p = make(); p.fish = {}; const l = act(p, { do: 'cast', at: shore(r) }, 1800000000000, rnd).line; const F = FISH[l.k]; if (F) { cm += (l.cm - F[6]) / (F[7] - F[6]); wait += l.wait; n++; assert.ok(l.cm >= F[6] && (l.a === 'm' || l.cm <= F[7])); } } return [cm / n, wait / n]; };
  const near = sum(0), mid = sum(undefined), far = sum(10);
  assert.ok(near[0] < mid[0] && mid[0] < far[0]); assert.ok(near[1] < mid[1] && mid[1] < far[1]);
});

test('friends are told how far out the float lies, within bounds', () => {
  assert.equal(seen({ a: 1, w: 'd', r: 'bamboo', d: 1.549 }).d, 1.5);
  assert.equal(seen({ a: 1, d: 99 }).d, 3); assert.equal(seen({ a: 1, d: -99 }).d, -.6);
  assert.ok(!('d' in seen({ a: 1 }))); assert.ok(!('d' in seen({ a: 1, d: 'far' })));
});
