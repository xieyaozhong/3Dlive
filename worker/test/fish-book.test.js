import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { FISH, GIANTS, pool, giantChances, state, act, worth } from '../src/fish.js';

const root = new URL('../../', import.meta.url);
const html = readFileSync(new URL('island.html', root), 'utf8');
const order = JSON.parse(html.match(/const FD_INDEX=(\[[^\]]+\])/)[1]);
const giants = JSON.parse(html.match(/const FD_GIANTS=(\[[^\]]+\])/)[1].replaceAll("'", '"'));
const matches = runInNewContext('(' + html.match(/function fdMatches\([\s\S]*?\n\}/)[0] + ')', { FISH, FISH_GIANT: GIANTS });
const legacy = 'aji iwashi saba kisu sanma kasago karei bora sayori fugu tako ika kani ebi anago funa koi medaka dojo namazu zarigani kingyo otama tai suzuki buri katsuo tachiuo kurage umauo tobiuo ayu unagi nishiki yamame suppon maguro kajiki manbo ryugu iseebi himemasu sakuradai inauo takeuo hanauo shiomaneki matsurigyo yogan wakasagi yukiuo denki nekouo kinoko ame suisho ginga hitodama sabaku kumanomi ryuodai shinshi kinryu tsukikoi nijihime hoshikujira'.split(' ');

test('the book preserves old numbers, matches the server table and ships all plates', () => {
  const client = JSON.parse(html.match(/const FISH=(\{[^\n]+\});/)[1].replaceAll("'", '"'));
  assert.deepEqual(client, FISH);
  assert.deepEqual(order.slice(0, 66), legacy);
  assert.deepEqual(order, Object.keys(FISH));
  assert.deepEqual(giants, Object.keys(GIANTS));
  assert.equal(new Set(order.map(k => FISH[k][0])).size, 90);
  const assets = ['pier.webp'];
  for (let i = 1; i <= 11; i++) for (const suffix of ['', '-small']) assets.push('plate-' + String(i).padStart(2, '0') + suffix + '.webp');
  for (const file of assets) {
    const data = readFileSync(new URL('portraits/fish/' + file, root));
    assert.equal(data.toString('ascii', 8, 12), 'WEBP', file);
    assert.equal(data.readUInt32LE(4) + 8, data.length, file);
  }
});

test('availability, mixed habitats and island clues match the server under all fishing conditions', () => {
  const islands = new Set(order.map(k => FISH[k][9] || ''));
  const seen = new Set(), f = state({});
  for (const w of 'sdp') for (const season of ['spring', 'summer', 'autumn', 'winter'])
    for (const tod of ['day', 'dusk', 'night']) for (const wx of ['', 'snow', 'wet', 'fog']) {
      for (const isle of islands) {
        const at = { w, season, tod, wx, isle };
        const here = new Set(pool(at).flat().map(([k]) => k));
        for (const k of order) {
          assert.equal(matches(k, at, true), here.has(k), k);
          if (here.has(k)) {
            assert.ok(matches(k, at, false), k);
            seen.add(k);
          }
        }
      }
      for (const o of [0, 1, 2]) {
        const at = { w, season, tod, wx, o };
        const encounters = giantChances(f, at).map(([k]) => k);
        for (const k of giants) assert.equal(matches(k, at, true), encounters.includes(k), k);
      }
    }
  assert.equal(seen.size, 90);
});

test('landing the new fish, a repeat and a giant preserves earlier records and gifts', () => {
  const old = { n: 4, t: 1700000000000, max: 25 };
  const p = { uid: 'book-fixture', island: {}, faith: 100, fish: { dex: { aji: { ...old } }, got: [0] } };
  const rnd = { int: (a, b) => Math.floor((a + b) / 2) };
  let now = 1800000000000;
  function land(k) {
    const f = FISH[k];
    const at = f ? { w: f[2][0], tod: f[3] || 'day', wx: f[4], season: f[5], isle: f[9] } : { w: 'd', o: 2 };
    const { line } = act(p, { do: 'cast', at, _testFish: k }, now, rnd);
    now += 12000;
    return act(p, { do: 'land', id: line.id }, now, rnd);
  }
  for (const k of order.slice(66)) {
    const { got, my } = land(k);
    assert.equal(got.k, k);
    assert.ok(got.new && got.bonus > 0);
    assert.deepEqual(my.dex[k], { n: 1, t: now, max: FISH[k][7] });
    assert.equal(my.bag[k].v, worth(k, FISH[k][7]));
  }
  const first = p.fish.dex.jinbei.t;
  assert.ok(!land('jinbei').got.new);
  assert.equal(p.fish.dex.jinbei.t, first);
  assert.equal(p.fish.dex.jinbei.n, 2);
  const { my } = land('blue');
  assert.equal(my.giant.blue.n, 1);
  assert.equal(my.bag.blue, undefined);
  assert.equal(Object.keys(my.dex).length, 25);
  assert.deepEqual(my.got, [0]);
  assert.deepEqual(my.dex.aji, old);
  act(p, { do: 'sell' }, now, rnd);
  assert.equal(p.fish.dex.jinbei.n, 2);
});