// v286 本島核心: a core installed on the shrine island itself grows its coast out into the sea, one cell every
// eight hours (three a day). What grows on the new land follows the core, like on the satellite islands; blocks that
// only exist on satellite islands become their nearest shrine-island cousins. The core sits on a coastal cell of its
// own choosing, never blocks a shrine approach, and keeps clear of sea works, bridge lanes and the edge of the map.
import * as C from './core.js';
import { CORES, take as takeCore, give as giveCore } from './cores.js';
import * as I2 from './isle2.js';

const HOUR = 3600000, N = C.N, NB = [[1, 0], [-1, 0], [0, 1], [0, -1]], NB8 = [...NB, [1, 1], [1, -1], [-1, 1], [-1, -1]];
export const EVERY = 8 * HOUR, CATCH_UP = 9, MARGIN = 1, OBJECT = 'homecore';
// The sea of a sky, cosmos or alien island is not water to grow land into.
const NO_CORE = new Set(['sky', 'cosmos', 'alien']);
const SUB = {
  shroomCluster: 'mushroomRing', shroomGiant: 'mushroomRing', fairyRing: 'mushroomRing', shroomHouse: 'mushroomRing',
  candyTree: 'sakura', gumdrops: 'flower', lollipop: 'candycane', cupcake: 'sweetsShop',
  crystal: 'mossStone', crystalSpire: 'mossStone', geode: 'rock',
  cloudPuff: 'kamiCloud', starLamp: 'lamp', moonStone: 'mossStone', telescope: 'bench',
  deadTree: 'kareeda', wisp: 'yabureChochin', ghostLantern: 'yabureChochin',
  palm: 'palmTree', tent: 'stall', jars: 'sakeBarrels',
  coral: 'reeds', seaGrass: 'reeds', shell: 'rock', starfish: 'rock',
  catTower: 'maneki', fishRack: 'stall',
};
const R = rnd => rnd.int(0, 1000000) / 1000000;
const pickW = (list, r) => { let t = r * list.reduce((n, [, w]) => n + w, 0); for (const [k, w] of list) { t -= w; if (t < 0) return k; } return list[list.length - 1][0]; };
const xy = i => [i % N, Math.floor(i / N)];
const tileAt = (tiles, x, z) => C.valid(x, z) ? tiles[C.key(x, z)] : null;
const seaWork = a => a && !a.h && (a.o || a.u || a.ur || a.r || a.b || a.c || a.l || a.f);
const plainSea = a => a && !a.h && !a.o && !a.r && !a.ur && !a.u && !a.b && !a.c && !a.l && !a.f;
const land = a => a && a.h > 0 && !a.u;

export function blocked(island) { return !island ? '請先生成島嶼' : NO_CORE.has(island.terrain) ? '這座島四周不是海面，本島核心沒有地方可以長出陸地。' : ''; }

// Sea cells that lie on a satellite island's bridge lane, from the shrine island's coast outwards.
function lanes(p) {
  const out = new Set(), tiles = p.island.tiles;
  for (const I of I2.isles(p)) {
    const to = (lx) => { const [x, z] = I2.SIDES[I.side](lx, I.row); return C.valid(x, z) ? C.key(x, z) : -1; };
    let ex = -1; for (let lx = 0; lx < N; lx++) { const j = to(lx); if (j >= 0 && land(tiles[j])) ex = lx; }
    for (let lx = Math.max(0, ex + 1); lx < N; lx++) { const j = to(lx); if (j >= 0) out.add(j); }
  }
  return out;
}
function growable(p, i, lane) {
  const tiles = p.island.tiles, a = tiles[i], [x, z] = xy(i);
  if (!plainSea(a) || x < MARGIN || z < MARGIN || x > N - 1 - MARGIN || z > N - 1 - MARGIN || lane.has(i)) return false;
  if (NB8.some(([dx, dz]) => seaWork(tileAt(tiles, x + dx, z + dz)))) return false;
  return NB.some(([dx, dz]) => land(tileAt(tiles, x + dx, z + dz)));
}
export function room(p) { if (!p.island || blocked(p.island)) return 0; const lane = lanes(p); let n = 0; for (let i = 0; i < N * N; i++) if (growable(p, i, lane)) n++; return n; }

function seed(core, tiles, i, rnd) {
  const r = R(rnd); if (r < core.empty) return;
  let k = pickW(r < core.empty + (1 - core.empty) * (1 - core.find) ? core.nature : core.finds, R(rnd));
  k = SUB[k] || k;
  const a = tiles[i], [x, z] = xy(i), shore = NB.some(([dx, dz]) => plainSea(tileAt(tiles, x + dx, z + dz)));
  if (k === 'pier' && !shore) return;
  if (k.endsWith('*')) { a.t = k.slice(0, -1); return; }
  if (Object.hasOwn(C.items, k)) a.o = k;
}
function growOne(p, rnd) {
  const hc = p.homeCore, tiles = p.island.tiles, lane = lanes(p), [cx, cz] = xy(hc.i);
  let best = -1, score = Infinity;
  for (let i = 0; i < N * N; i++) {
    if (!growable(p, i, lane)) continue;
    const [x, z] = xy(i), nb = NB.filter(([dx, dz]) => land(tileAt(tiles, x + dx, z + dz))).length;
    const s = Math.hypot(x - cx, z - cz) - nb * .45 + R(rnd) * 1.7;
    if (s < score) { score = s; best = i; }
  }
  if (best < 0) return -1;
  tiles[best] = { h: 1, t: 'grass', o: '' };
  seed(CORES[hc.type] || CORES.meadow, tiles, best, rnd);
  hc.grown = (hc.grown || 0) + 1;
  return best;
}

// A coastal cell with the most open sea around it, away from the shrines, that leaves every approach open.
function pickSite(p) {
  const tiles = p.island.tiles, lane = lanes(p), out = [];
  for (let i = 0; i < N * N; i++) {
    const a = tiles[i], [x, z] = xy(i);
    if (!land(a) || a.o || !['grass', 'path'].includes(a.t) || a.b || a.c || a.r || a.ur || a.l || a.f || a.owner !== undefined) continue;
    if (!NB.some(([dx, dz]) => plainSea(tileAt(tiles, x + dx, z + dz)))) continue;
    if (NB8.some(([dx, dz]) => ['shrine', 'shrine_part'].includes(tileAt(tiles, x + dx, z + dz)?.o))) continue;
    let open = 0; for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const j = C.valid(x + dx, z + dz) ? C.key(x + dx, z + dz) : -1; if (j >= 0 && Math.hypot(dx, dz) <= 3.2 && growable(p, j, lane)) open++; }
    if (!open) continue;
    out.push([open * 2 - (a.t === 'path' ? 3 : 0) - a.h * .3, i]);
  }
  out.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [, i] of out) {
    const g = tiles.map(a => ({ ...a })); g[i].o = OBJECT;
    if (C.allShrinesReachable(g) && C.spawn(g) >= 0) return i;
  }
  return -1;
}

// Install a core from the bag (the first one may be a free 翠綠核心), or swap the installed one; the old core goes back.
export function install(p, type, now, rnd) {
  C.ensure(p.island, '請先生成島嶼'); const why = blocked(p.island); C.ensure(!why, why);
  C.ensure(Object.hasOwn(CORES, type), '沒有這種核心');
  const hc = p.homeCore;
  if (hc) {
    C.ensure(hc.type !== type, '神社島上已經是' + CORES[type].name + '了');
    takeCore(p, type); giveCore(p, hc.type);
    const from = hc.type; hc.type = type; p.island.tiles[hc.i].ct = type; p.revision++;
    return { type, from, i: hc.i, swapped: true };
  }
  const free = !p.homeCoreUsed && type === 'meadow' && !(p.cores?.meadow > 0);
  const i = pickSite(p); C.ensure(i >= 0, '神社島的海岸沒有可以安放核心的空地（核心需要一格靠海、不擋參道的空地）。');
  if (!free) takeCore(p, type);
  p.island.tiles[i].o = OBJECT; p.island.tiles[i].ct = type;
  p.homeCore = { type, i, at: now, last: now, grown: 0 }; p.homeCoreUsed = true;
  const first = growOne(p, rnd);
  p.homeCore.fresh = { at: now, cells: first >= 0 ? [first] : [] };
  p.revision++;
  return { type, i, free, first };
}
// Put the core back in the bag. The land it grew stays.
export function remove(p) {
  const hc = p.homeCore; C.ensure(hc, '神社島上沒有本島核心');
  const a = p.island?.tiles?.[hc.i]; if (a?.o === OBJECT) { a.o = ''; delete a.ct; }
  giveCore(p, hc.type); delete p.homeCore; p.revision++;
  return { type: hc.type, grown: hc.grown || 0 };
}

// Called on every request: catch up on the cells due since the last growth (at most three days' worth at once).
// A core whose cell is gone (the island was regenerated) returns to the bag.
export function settle(p, now, rnd) {
  const hc = p.homeCore; if (!hc) return false;
  if (!p.island || p.island.tiles[hc.i]?.o !== OBJECT) { giveCore(p, hc.type); delete p.homeCore; p.homeCoreBack = { type: hc.type, at: now }; return true; }
  const due = Math.floor((now - hc.last) / EVERY); if (due <= 0) return false;
  hc.last = due > CATCH_UP ? now - (now - hc.last) % EVERY : hc.last + due * EVERY;
  const cells = [];
  for (let k = 0; k < Math.min(due, CATCH_UP); k++) { const j = growOne(p, rnd); if (j < 0) break; cells.push(j); }
  if (!cells.length) return false;
  hc.fresh = { at: now, cells }; p.revision++;
  return true;
}

export function view(p, now) {
  const hc = p.homeCore, why = blocked(p.island);
  return {
    homeCore: hc ? { type: hc.type, name: CORES[hc.type]?.name, i: hc.i, grown: hc.grown || 0, next: Math.max(0, hc.last + EVERY - now), room: room(p), fresh: hc.fresh || null, every: EVERY } : null,
    homeCoreCan: { ok: !why, reason: why, free: !p.homeCoreUsed && !hc, back: p.homeCoreBack || null },
  };
}
