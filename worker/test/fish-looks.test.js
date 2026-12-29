import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { FISH, LOOKS, LOOK_GIFTS, GOD, act, seen, split, worth, lookChances, view, wanted } from '../src/fish.js';
import { known } from '../src/invite.js';

const DAY = 1800000000000, at = { w: 's', tod: 'day', wx: '', season: 'spring', o: 0, r: 5 };
const make = (f = {}) => ({ uid: 'looks-fixture', island: { tiles: [] }, faith: 0, fish: f });
const dice = (n = 7) => ({ int: (a, b) => { n = (Math.imul(n, 1103515245) + 12345) >>> 0; return a + Math.floor((n >>> 8) / 16777216 * (b - a)); } });
const land = (p, force, rnd = dice(), now = DAY) => { const l = act(p, { do: 'cast', at, _testFish: force }, now, rnd).line; return [l, act(p, { do: 'land', id: l.id }, now + 6000, rnd).got]; };

test('every fish has a god, and it is one the player can meet', () => {
  assert.deepEqual(Object.keys(GOD).sort(), Object.keys(FISH).sort());
  for (const [k, g] of Object.entries(GOD)) assert.ok(known(g), k + ' ' + g);
});

test('the three looks come about as often as they say, and better tackle helps', () => {
  const rate = (f, n = 40000) => { const rnd = dice(), c = { s: 0, m: 0, g: 0 }; let fish = 0; for (let i = 0; i < n; i++) { const p = make(structuredClone(f)), l = act(p, { do: 'cast', at }, DAY, rnd).line; if (FISH[l.k]) { fish++; if (l.a) c[l.a]++; } } return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v / fish * 100])); };
  const plain = rate({}); for (const a in LOOKS) assert.ok(Math.abs(plain[a] - LOOKS[a][1]) < LOOKS[a][1] * .2 + .1, a + ' ' + plain[a]);
  const fine = rate({ rod: 'dragon', rods: ['dragon'], bait: { on: 'gold', gold: 9 } }); for (const a in LOOKS) assert.ok(fine[a] > plain[a] * 1.6, a + ' ' + fine[a]);
});

test('where its god lives, a fish is blessed three times as often', () => {
  const f = { rod: 'bamboo', bait: { on: 'rice' } }, home = { island: { tiles: [{ o: 'shrine', lore: { type: 'sea', kami: 'ebisuGod' } }] } };
  assert.equal(lookChances(home, f, 'tai').g, LOOKS.g[1] * 3); assert.equal(lookChances(home, f, 'aji').g, LOOKS.g[1]); assert.equal(lookChances(home, f, 'tai').s, LOOKS.s[1]);
});

test('after forty-five plain ones the next is something else', () => {
  const rnd = dice(3); for (let i = 0; i < 200; i++) { const l = act(make({ dry: 45 }), { do: 'cast', at }, DAY + i, rnd).line; if (FISH[l.k]) assert.ok(LOOKS[l.a], l.k); }
  const p = make(); land(p, 'aji'); land(p, 'aji'); assert.equal(p.fish.dry, 2); land(p, 'aji~s'); assert.equal(p.fish.dry, 0);
});

test('a catch keeps its look: the line, the basket, the book, the price and the first reward', () => {
  const p = make(), [l, g] = land(p, 'tai~g'); assert.equal(l.a, 'g'); assert.equal(g.a, 'g'); assert.ok(g.new && g.look === LOOKS.g[3][1]);
  assert.equal(p.fish.bag['tai~g'].n, 1); assert.equal(p.fish.bag.tai, undefined); assert.equal(p.fish.dex.tai.a.g.n, 1); assert.equal(g.v, worth('tai', g.cm, 'g')); assert.ok(g.v >= worth('tai', g.cm) * 9.5);
  assert.equal(p.faith, g.bonus + g.look); const again = land(p, 'tai~g')[1]; assert.ok(!again.look && !again.new); assert.equal(p.tally.lookG, 1);
  const v = view(p, DAY); assert.equal(v.bag['tai~g'], undefined); assert.equal(v.alt['tai~g'].n, 2); assert.equal(v.count, 2);
});

test('a changed one is larger than its kind ever gets, and does not count as the record of the plain ones', () => {
  for (const [k, F] of Object.entries(FISH)) { const p = make(), [l, g] = land(p, k + '~m'); assert.ok(g.cm > F[7], k); assert.ok(g.cm < F[7] * 2.7, k); assert.ok(l.big <= 130, k); assert.equal(p.fish.dex[k].max, 0); assert.equal(p.fish.dex[k].a.m.max, g.cm); }
  assert.ok(land(make(), 'koi~m')[1].cm > FISH.koi[7] * 1.9);
});

test('selling everything keeps the rare looks; one of them can be sold by itself, for three times as much on its day', () => {
  const p = make(); land(p, 'aji'); land(p, 'aji~s'); act(p, { do: 'sell' }, DAY, dice()); assert.equal(p.fish.bag.aji, undefined); assert.equal(p.fish.bag['aji~s'].n, 1);
  const w = wanted(p, new Date(DAY + 8 * 3600000).toISOString().slice(0, 10)), key = w + '~s'; p.fish.bag = { [key]: { n: 1, v: 40 } }; const s = act(p, { do: 'sell', k: key }, DAY, dice()).sold; assert.ok(s.v === 120 || s.v === 40); assert.equal(p.fish.bag[key], undefined);
  assert.throws(() => act(p, { do: 'sell', k: 'aji~x' }, DAY, dice()));
});

test('they are not taken for what the shop has made', () => { const p = make({ bag: { 'tai~g': { n: 9, v: 900 } } }); assert.throws(() => act(p, { do: 'swap', k: 'fishTank' }, DAY, dice()), /魚還不夠/); assert.equal(p.fish.bag['tai~g'].n, 9); });

test('gifts for the looks are given once, and only for enough of them', () => {
  const p = make(); assert.throws(() => act(p, { do: 'gift', w: 'look', i: 0 }, DAY, dice()));
  for (const k of ['aji', 'saba', 'tai', 'koi', 'ebi']) land(p, k + '~s'); const was = p.faith; act(p, { do: 'gift', w: 'look', i: 0 }, DAY, dice()); assert.equal(p.faith, was + LOOK_GIFTS[0][1].faith);
  assert.throws(() => act(p, { do: 'gift', w: 'look', i: 0 }, DAY, dice()), /領過/); assert.throws(() => act(p, { do: 'gift', w: 'look', i: 1 }, DAY, dice())); assert.equal(LOOK_GIFTS.at(-1)[0], Object.keys(FISH).length * 3);
});

test('friends see the look, and nothing else gets through', () => {
  assert.equal(seen({ a: 1, k: 'koi', l: 'g' }).l, 'g'); assert.equal(seen({ a: 1, k: 'koi', l: 'x' }).l, undefined); assert.equal(seen({ a: 1, k: 'boot', l: 's' }).l, undefined); assert.equal(seen({ a: 1, k: 'koi' }).k, 'koi');
  assert.deepEqual(split('koi~g'), ['koi', 'g']); assert.deepEqual(split('boot~g'), ['boot~g', '']); assert.deepEqual(split('koi'), ['koi', '']);
});

test('the page has the same gods, a word for every look, and a picture of each', () => {
  const html = readFileSync(new URL('../../island.html', import.meta.url), 'utf8');
  const cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a)));
  const page = new Function(cut('const FISH_LOOK=', 'const LOOK_NAME=') + cut('const LOOK_SHADE=', 'const fishSplit=') + 'return {FISH_LOOK,LOOK_SHADE,LOOK_GROWN,LOOK_PAL,GOD_PAL}')();
  assert.deepEqual(Object.keys(page.FISH_LOOK).sort(), Object.keys(FISH).sort());
  for (const [k, v] of Object.entries(page.FISH_LOOK)) {
    const [s, m, g] = v.split(' ');
    assert.ok(page.LOOK_SHADE[s] && s.split('.').every((q, i) => i === 1 ? ['leo', 'patch', 'tiger'].includes(q) : page.LOOK_PAL[q]), k + ' ' + s);
    assert.ok(page.LOOK_GROWN[m], k + ' ' + m);
    assert.equal(g, GOD[k]); assert.ok(page.GOD_PAL[g], k + ' ' + g);
    for (const a of 'smg') assert.ok(statSync(new URL(`../../portraits/fish/alt/${k}-${a}.webp`, import.meta.url)).size > 8000, k + a);
  }
  for (let i = 1; i <= 10; i++) for (const a of 'smg') assert.ok(existsSync(new URL(`../../portraits/fish/plate-${String(i).padStart(2, '0')}-${a}-small.webp`, import.meta.url)));
});
