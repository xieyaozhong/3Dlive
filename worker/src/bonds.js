// v352 交情: what the avatar and an islander do together on a walk. Every kind of thing counts once a day for each person, four a
// day at most; the more there has been between two people, the more they will do together, and at every step up something is given.
// It is kept with the islander (x.bd = { n, d: day, k: what was done today }), so it goes when they go.
import * as C from './core.js';
import * as I2 from './isle2.js';

export const STEPS = [[0, '初次見面'], [3, '點頭之交'], [8, '朋友'], [16, '好朋友'], [30, '摯友']];
export const KINDS = { wave: 0, chat: 0, five: 0, snack: 0, rps: 0, comfort: 0, selfie: 1, tea: 1, tall: 2, duet: 2, whisper: 2, arm: 3, pinky: 3, view: 4 };
// With children only what children do: no secrets, no promises, no dancing in pairs.
export const KID = new Set(['wave', 'chat', 'five', 'snack', 'rps', 'comfort', 'selfie', 'tall', 'arm']);
const PER_DAY = 4, FAITH = 2, FAITH_DAY = 20, GIFTS = [null, { faith: 5 }, { faith: 8, tier: [0] }, { faith: 12, tier: [1] }, { faith: 30, tier: [1, 1] }];
const GROUND = new Set(['raise', 'path', 'grass', 'water']); // (a present is something to look at)
const stepOf = n => STEPS.reduce((q, s, i) => n >= s[0] ? i : q, 0);
export function of(x, now) { const b = x.bd || { n: 0, d: '', k: [] }, lv = stepOf(b.n), today = b.d === C.day(now) ? b.k : []; return { n: b.n, lv, name: STEPS[lv][1], from: STEPS[lv][0], next: STEPS[lv + 1]?.[0] || 0, today, full: today.length >= PER_DAY }; }
export const allowed = (x, k, now) => Object.hasOwn(KINDS, k) && of(x, now).lv >= KINDS[k] && (x.kind !== 'child' || KID.has(k));

// side, id: with whom; k: what. Doing the same thing again is welcome, it just does not count twice.
export function meet(p, side, id, k, now, rnd) {
  const I = I2.bySide(p, side); C.ensure(I, '那裡還沒有島'); const x = I2.islander(I, id); C.ensure(x && x.st === 'ok', '他現在不在這裡'); C.ensure(allowed(x, k, now), '你們還沒有那麼熟');
  const d = C.day(now), lv0 = of(x, now).lv; if (!x.bd) x.bd = { n: 0, d, k: [] }; if (x.bd.d !== d) { x.bd.d = d; x.bd.k = []; }
  const out = { id, k, name: x.name, up: false, items: [], faith: 0, count: false };
  if (x.bd.k.includes(k)) { out.bond = of(x, now); return out; }
  if (x.bd.k.length < PER_DAY) { x.bd.n++; out.count = true; } if (out.count || k === 'comfort') I2.cheerUp(I, id, k === 'comfort' ? 12 : 4); x.bd.k.push(k);
  if (!p.meets || p.meets.d !== d) p.meets = { d, f: 0 };
  let f = Math.min(FAITH, FAITH_DAY - p.meets.f); p.meets.f += f; const lv = stepOf(x.bd.n);
  if (lv > lv0) { const g = GIFTS[lv]; out.up = true; f += g.faith; for (const t of g.tier || []) { const L = C.pools[t].items.filter(q => Object.hasOwn(C.items, q) && !GROUND.has(q)), q = L[rnd.int(0, L.length)]; p.inventory = { ...p.inventory, [q]: (p.inventory?.[q] || 0) + 1 }; out.items.push(q); } I2.note(I, now, 'love', x.name + ' 和你成了「' + STEPS[lv][1] + '」。'); }
  p.faith = Math.min(C.MAX_FAITH ?? 1000000, (p.faith || 0) + f); out.faith = f; out.bond = of(x, now); return out;
}
