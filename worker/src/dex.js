// v238 圖鑑 and 每日簽到. v304: shrines join the book, the deity list counts the player's own, and signing in adds up for good.
// The book records what a player has ever had or met. It is brought up to date after every action, from what the
// player holds at that moment: blocks in the bag or on the island, clothes, visiting deities, yokai, staff, islanders.
import * as C from './core.js';
import * as W from './wardrobe.js';
import * as G from './kguest.js';
import { KINDS as ISLE_KINDS } from './isle2.js';

const GROUND = new Set(['raise', 'grass', 'water', 'path', 'rice']);
export const VISITORS = { tengu: '天狗', kappa: '河童', bride: '霧中的白無垢', santa: '聖誕老人', mermaid: '人魚' };
// Every kind of shrine. The last six were made by earlier versions and can no longer appear, so they only count for
// players who have met one.
export const SHRINES = ['moai', 'olympus', 'valhalla', 'taiwanTemple', 'parthenon', 'tutPyramid', 'mayaTemple', 'mageTower', 'sunPhoenix', 'dragonFalls', 'foxGates', 'sakuraCloud', 'snowCitadel', 'lanternFair', 'thunderDrum', 'tideTurtle', 'lotusLake', 'teaSpring', 'classic', 'inari', 'mountain', 'forest', 'ruin', 'cyber', 'royal', 'urban', 'gongen', 'snow', 'bamboo', 'mirror', 'jiufen', 'kirizaka', 'phantom', 'fujiCourt', 'starTower', 'crane', 'windChime', 'taisha', 'shinmei', 'heian', 'sanzan', 'goshinboku', 'tsukimi', 'tenmangu', 'hachiman', 'onbashira', 'sengen', 'benten', 'ebisu', 'tanabata', 'ookami', 'volcano', 'peak', 'seabed', 'sky', 'alien', 'stellar'];
export const OLD_SHRINES = ['sea', 'cave', 'caveMirror', 'caveDragon', 'caveHidden', 'caveSeal'];
export const CATS = {
  shrines: { name: '神社', all: p => [...SHRINES, ...OLD_SHRINES.filter(k => p?.dex?.shrines?.includes(k))] },
  items: { name: '物塊', all: () => Object.keys(C.items).filter(k => !GROUND.has(k) && k !== 'harbor' && k !== 'skyport') },
  wear: { name: '衣飾', all: () => Object.keys(W.WEAR) },
  kami: { name: '神明', all: () => [...Object.keys(G.BASES), ...Object.keys(G.EXTRA), 'raijin'] }, // v320: the thunder god counts too
  visitors: { name: '奇遇', all: () => Object.keys(VISITORS) },
  staff: { name: '神職', all: () => Object.keys(C.STAFF) },
  isle: { name: '島民', all: () => Object.keys(ISLE_KINDS) },
};
// Rewards at a quarter, half, three quarters and all of each list.
export const STEPS = [
  { at: .25, faith: 100 },
  { at: .5, faith: 150, tickets: 1 },
  { at: .75, faith: 200, silver: 1 },
  { at: 1, faith: 500, gold: 1 },
];
const add = (p, cat, k) => { const d = p.dex[cat] ||= []; if (!d.includes(k)) { d.push(k); return true; } return false; };
// The shrines on an island: a friend's count as met, the player's own are marked as had.
export function meetShrines(p, island, own = false) {
  if (!island) return false;
  p.dex ||= {}; let changed = false;
  for (const i of C.shrineAnchors(island)) {
    const f = island.tiles[i].complex?.family || 'classic'; if (!SHRINES.includes(f) && !OLD_SHRINES.includes(f)) continue;
    changed = add(p, 'shrines', f) || changed;
    if (own && !(p.shrineOwn ||= []).includes(f)) { p.shrineOwn.push(f); changed = true; }
  }
  return changed;
}
// The main deity of the player's own shrine (the page works out which one it is, as it does for visiting deities).
export function meetOwn(p, deity) { if (!CATS.kami.all().includes(deity)) return false; p.dex ||= {}; return add(p, 'kami', deity); }
export function dexUpdate(p, now) {
  if (!p.island) return false;
  p.dex ||= {}; let changed = false;
  const items = new Set(CATS.items.all());
  changed = meetShrines(p, p.island, true) || changed;
  for (const [k, n] of Object.entries(p.inventory || {})) if (n > 0 && items.has(k)) changed = add(p, 'items', k) || changed;
  for (const a of p.island.tiles) if (a.o && items.has(a.o)) changed = add(p, 'items', a.o) || changed;
  for (const k of Object.keys(p.wardrobe || {})) if (W.WEAR[k]) changed = add(p, 'wear', k) || changed;
  if (p.kamiGuest?.deity) changed = add(p, 'kami', p.kamiGuest.deity) || changed;
  if (p.yokai?.kind && VISITORS[p.yokai.kind]) changed = add(p, 'visitors', p.yokai.kind) || changed;
  if (p.chores?.bride > 0) changed = add(p, 'visitors', 'bride') || changed;
  if (p.santaDay) changed = add(p, 'visitors', 'santa') || changed;
  if (p.mermaidSongs > 0) changed = add(p, 'visitors', 'mermaid') || changed;
  for (const i of C.shrineAnchors(p.island)) for (const r of p.island.tiles[i].residents || []) if (C.STAFF[r.role]) changed = add(p, 'staff', r.role) || changed;
  if (p.wanderer?.role && C.STAFF[p.wanderer.role]) changed = add(p, 'staff', p.wanderer.role) || changed;
  for (const I of p.isles || []) for (const x of I.people || []) if (ISLE_KINDS[x.kind]) changed = add(p, 'isle', x.kind) || changed;
  return changed;
}
function progress(p, cat) { const all = CATS[cat].all(p), have = new Set(p.dex?.[cat] || []); return { have: all.filter(k => have.has(k)).length, total: all.length }; }
export function ready(p) { let n = 0; for (const cat of Object.keys(CATS)) { const { have, total } = progress(p, cat), got = p.dexClaimed?.[cat] || []; STEPS.forEach((s, j) => { if (have >= Math.ceil(total * s.at) && !got.includes(j)) n++; }); } return n; }
export function view(p) {
  const out = {};
  for (const [cat, c] of Object.entries(CATS)) {
    const { have, total } = progress(p, cat), got = p.dexClaimed?.[cat] || [];
    out[cat] = { name: c.name, all: c.all(p), have: p.dex?.[cat] || [], total, count: have,
      steps: STEPS.map((s, j) => ({ ...s, need: Math.ceil(total * s.at), claimed: got.includes(j), ready: have >= Math.ceil(total * s.at) && !got.includes(j) })) };
  }
  out.shrines.own = p.shrineOwn || [];
  out.visitors.names = VISITORS; out.isle.names = Object.fromEntries(Object.entries(ISLE_KINDS).map(([k, v]) => [k, v.name])); out.staff.names = Object.fromEntries(Object.entries(C.STAFF).map(([k, v]) => [k, v.name]));
  out.kami.bases = Object.fromEntries(out.kami.all.map(k => [k, G.BASES[k] ? k : G.EXTRA[k] || 'mountain']));
  return out;
}
export function claim(p, cat, j) {
  C.ensure(Object.hasOwn(CATS, cat) && Number.isInteger(j) && STEPS[j], '沒有這個圖鑑獎勵');
  const { have, total } = progress(p, cat), s = STEPS[j];
  C.ensure(have >= Math.ceil(total * s.at), '還沒有收集到這個進度');
  p.dexClaimed ||= {}; const got = p.dexClaimed[cat] ||= [];
  C.ensure(!got.includes(j), '這個獎勵已經領過了');
  got.push(j);
  p.faith = Math.min(1000000, (p.faith || 0) + (s.faith || 0));
  p.tickets = (p.tickets || 0) + (s.tickets || 0); p.silver = (p.silver || 0) + (s.silver || 0); p.gold = (p.gold || 0) + (s.gold || 0);
  return { cat, step: j, ...s };
}
// 每日簽到: the first visit of a Taiwan day signs in. v304: the days add up and never start again — every seventh brings a ticket,
// every thirtieth a silver ticket — and the 7th, 30th and 100th day leave a keepsake for the island.
export const MARKS = [[7, 'goshuinDesk'], [30, 'vowLanterns'], [100, 'pilgrimStone']];
export function signIn(p, now, rnd) {
  if (!p.island) return null;
  const today = C.day(now);
  if (p.signDay === today) return null;
  // Players from before v304 go on from the run of days they had reached.
  if (p.sign7 === undefined) { p.sign7 = (p.signStreak || 0) % 7; p.sign30 = (p.signStreak || 0) % 30; }
  const away = p.signDay ? Math.round((Date.parse(today) - Date.parse(p.signDay)) / 86400000) - 1 : 0;
  p.signDay = today; p.signTotal = (p.signTotal || 0) + 1; p.signStreak = p.signTotal; p.sign7++; p.sign30++;
  const total = p.signTotal, out = { streak: total, total, step: p.sign7, to30: 30 - p.sign30, away, faith: 10 + 2 * Math.min(total - 1, 10), items: [], marks: [] };
  const give = (k, n = 1) => { p.inventory = { ...(p.inventory || {}), [k]: (p.inventory?.[k] || 0) + n }; out.items.push({ item: k, quantity: n }); };
  if (p.sign7 >= 7) { p.sign7 = 0; out.tickets = 1; p.tickets = (p.tickets || 0) + 1; const rare = C.pools[1].items; give(rare[rnd.int(0, rare.length)], 2); }
  if (p.sign30 >= 30) { p.sign30 = 0; out.silver = 1; p.silver = (p.silver || 0) + 1; const epic = C.pools[2].items; give(epic[rnd.int(0, epic.length)]); }
  for (const [days, item] of MARKS) if (total >= days && !(p.signMarks ||= []).includes(days)) { p.signMarks.push(days); give(item); out.marks.push({ days, item }); }
  p.faith = Math.min(1000000, (p.faith || 0) + out.faith);
  return out;
}
