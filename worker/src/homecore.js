// v286 本島核心: a core installed on the shrine island itself grows its coast out into the sea, one cell every
// eight hours (three a day). What grows on the new land follows the core, like on the satellite islands; blocks that
// only exist on satellite islands become their nearest shrine-island cousins. The core sits on a coastal cell of its
// own choosing, never blocks a shrine approach, and keeps clear of sea works, bridge lanes and the edge of the map.
import * as C from './core.js';
import { CORES, take as takeCore, give as giveCore } from './cores.js';
import * as I2 from './isle2.js';
import { HOME_CORES, homeKind, isHome, homeNames } from './homecores.js';

const HOUR = 3600000, N = C.N, NB = [[1, 0], [-1, 0], [0, 1], [0, -1]], NB8 = [...NB, [1, 1], [1, -1], [-1, 1], [-1, -1]];
export const EVERY = 8 * HOUR, CATCH_UP = 9, MARGIN = 1, OBJECT = 'homecore';
// v291: every shrine island has a core of its own kind (homecores.js); the old block on sky, cosmos and alien seas is gone.
const NO_CORE = new Set();
const spec = k => CORES[k] || HOME_CORES[k];
export const own = p => homeKind(p.island);
const VARIANT = { tree: 81, rock: 82, flower: 83 }, STYLES = { jfhouse: C.JF_HOUSE_STYLES || 8, jfstall: (C.JF_STALLS || []).length || 9 };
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
// v338: land may grow over the rails of the sea train (they run on through a tunnel), only not by its station.
const overRail = (tiles, i) => { const a = tiles[i]; return a?.r === 1 && !a.h && !a.o && !a.u && !a.ur && !C.railStop(tiles, i); };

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
// v291 sky and star-sea islands float: new land joins one islet at its own height, keeps clear of the rope
// bridges and never touches a second islet.
const floating = p => (p.island?.tiles || []).some(a => a.f && a.h > 0 && !a.b);
const fland = a => a && a.h > 0 && a.f && !a.b;
function floatH(tiles, i) {
  const [x, z] = xy(i); let h = 0;
  for (const [dx, dz] of NB8) { const b = tileAt(tiles, x + dx, z + dz); if (!b) continue; if (b.b) return 0; if (b.h > 0 && !fland(b)) return 0; if (fland(b)) { if (h && b.h !== h) return 0; h = b.h; } }
  return NB.some(([dx, dz]) => fland(tileAt(tiles, x + dx, z + dz))) ? h : 0;
}
function growable(p, i, lane, fl = floating(p)) {
  const tiles = p.island.tiles, a = tiles[i], [x, z] = xy(i);
  if (!plainSea(a) && !(overRail(tiles, i) && !fl) || x < MARGIN || z < MARGIN || x > N - 1 - MARGIN || z > N - 1 - MARGIN || lane.has(i)) return false;
  if (NB8.some(([dx, dz]) => { const b = tileAt(tiles, x + dx, z + dz); return seaWork(b) && (fl || !overRail(tiles, C.key(x + dx, z + dz))); })) return false;
  if (fl) return floatH(tiles, i) > 0;
  return NB.some(([dx, dz]) => land(tileAt(tiles, x + dx, z + dz)));
}
export function room(p) { if (!p.island || blocked(p.island)) return 0; const lane = lanes(p), fl = floating(p); let n = 0; for (let i = 0; i < N * N; i++) if (growable(p, i, lane, fl)) n++; return n; }

function seed(core, tiles, i, rnd) {
  const r = R(rnd); if (r < core.empty) return;
  let k = pickW(r < core.empty + (1 - core.empty) * (1 - core.find) ? core.nature : core.finds, R(rnd));
  k = SUB[k] || k;
  const a = tiles[i], [x, z] = xy(i), shore = NB.some(([dx, dz]) => plainSea(tileAt(tiles, x + dx, z + dz)));
  if (k === 'pier' && !shore) return;
  if (k.endsWith('*')) { a.t = k.slice(0, -1); return; }
  if (!Object.hasOwn(C.items, k)) return;
  a.o = k;
  if (core.variant && VARIANT[k]) a.v = VARIANT[k];
  else if (STYLES[k]) a.v = rnd.int(0, STYLES[k]);
}
function growOne(p, rnd) {
  const hc = p.homeCore, tiles = p.island.tiles, lane = lanes(p), [cx, cz] = xy(hc.i), fl = floating(p);
  let best = -1, score = Infinity;
  for (let i = 0; i < N * N; i++) {
    if (!growable(p, i, lane, fl)) continue;
    const [x, z] = xy(i), nb = NB.filter(([dx, dz]) => land(tileAt(tiles, x + dx, z + dz))).length;
    const s = Math.hypot(x - cx, z - cz) - nb * .45 + R(rnd) * 1.7;
    if (s < score) { score = s; best = i; }
  }
  if (best < 0) return -1;
  const rail = tiles[best].r;
  tiles[best] = fl ? { h: floatH(tiles, best), t: 'grass', o: '', f: 1 } : { h: 1, t: 'grass', o: '' };
  if (rail) tiles[best].r = rail;
  seed(spec(hc.type) || CORES.meadow, tiles, best, rnd);
  hc.grown = (hc.grown || 0) + 1;
  return best;
}

// A coastal cell with the most open sea around it, away from the shrines, that leaves every approach open.
function pickSite(p) {
  const tiles = p.island.tiles, lane = lanes(p), out = [], fl = floating(p);
  for (let i = 0; i < N * N; i++) {
    const a = tiles[i], [x, z] = xy(i);
    if (!land(a) || a.o || !['grass', 'path'].includes(a.t) || a.b || a.c || a.r || a.ur || a.l || (a.f && !fl) || a.owner !== undefined) continue;
    if (!NB.some(([dx, dz]) => plainSea(tileAt(tiles, x + dx, z + dz)))) continue;
    if (NB8.some(([dx, dz]) => ['shrine', 'shrine_part'].includes(tileAt(tiles, x + dx, z + dz)?.o))) continue;
    let open = 0; for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const j = C.valid(x + dx, z + dz) ? C.key(x + dx, z + dz) : -1; if (j >= 0 && Math.hypot(dx, dz) <= 3.2 && growable(p, j, lane, fl)) open++; }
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

// Install the island's own core (free, never in the bag) or a core from the bag, or swap the installed one;
// a bag core goes back to the bag, the island's own core simply waits to be installed again.
export function install(p, type, now, rnd) {
  C.ensure(p.island, '請先生成島嶼'); const why = blocked(p.island); C.ensure(!why, why);
  if (type === 'own') type = own(p);
  C.ensure(Object.hasOwn(CORES, type) || isHome(type), '沒有這種核心');
  C.ensure(!isHome(type) || type === own(p), '這不是這座神社島的核心');
  const hc = p.homeCore;
  if (hc) {
    C.ensure(hc.type !== type, '神社島上已經是' + spec(type).name + '了');
    if (!isHome(type)) takeCore(p, type);
    if (!isHome(hc.type)) giveCore(p, hc.type);
    const from = hc.type; hc.type = type; p.island.tiles[hc.i].ct = type; p.revision++;
    return { type, from, i: hc.i, swapped: true, fromHome: isHome(from) };
  }
  const free = isHome(type);
  const i = pickSite(p); C.ensure(i >= 0, '神社島的海岸沒有可以安放核心的空地（核心需要一格靠海、不擋參道的空地）。');
  if (!free) takeCore(p, type);
  p.island.tiles[i].o = OBJECT; p.island.tiles[i].ct = type;
  p.homeCore = { type, i, at: now, last: now, grown: 0, v291: 1 }; p.homeCoreUsed = true;
  const first = growOne(p, rnd);
  p.homeCore.fresh = { at: now, cells: first >= 0 ? [first] : [] };
  p.revision++;
  return { type, i, free, first };
}
// Put the core back in the bag. The land it grew stays.
export function remove(p) {
  const hc = p.homeCore; C.ensure(hc, '神社島上沒有本島核心');
  const a = p.island?.tiles?.[hc.i]; if (a?.o === OBJECT) { a.o = ''; delete a.ct; }
  if (!isHome(hc.type)) giveCore(p, hc.type);
  delete p.homeCore; p.revision++;
  return { type: hc.type, grown: hc.grown || 0, home: isHome(hc.type) };
}

// Called on every request: catch up on the cells due since the last growth (at most three days' worth at once).
// A core whose cell is gone (the island was regenerated) returns to the bag.
export function settle(p, now, rnd) {
  const hc = p.homeCore; if (!hc) return false;
  if (!p.island || p.island.tiles[hc.i]?.o !== OBJECT) { if (!isHome(hc.type)) { giveCore(p, hc.type); p.homeCoreBack = { type: hc.type, at: now }; } delete p.homeCore; return true; }
  // v291: the free 翠綠核心 of v286 becomes the island's own core (the 翠綠核心 goes to the bag), and an own core follows
  // the island when its main shrine changes kind (都會 ↔ 賽博, 山城 ↔ 霧燈).
  let moved = false;
  if (!hc.v291) { hc.v291 = 1; moved = true; if (hc.type === 'meadow') { giveCore(p, 'meadow'); hc.type = own(p); p.homeCoreGift = { type: hc.type, at: now }; } }
  if (isHome(hc.type) && hc.type !== own(p)) { hc.type = own(p); moved = true; }
  if (moved) { p.island.tiles[hc.i].ct = hc.type; p.revision++; }
  const due = Math.floor((now - hc.last) / EVERY); if (due <= 0) return moved;
  hc.last = due > CATCH_UP ? now - (now - hc.last) % EVERY : hc.last + due * EVERY;
  const cells = [];
  for (let k = 0; k < Math.min(due, CATCH_UP); k++) { const j = growOne(p, rnd); if (j < 0) break; cells.push(j); }
  if (!cells.length) return moved;
  hc.fresh = { at: now, cells }; p.revision++;
  return true;
}

export function view(p, now) {
  const hc = p.homeCore, why = blocked(p.island);
  return {
    homeCore: hc ? { type: hc.type, name: spec(hc.type)?.name, own: isHome(hc.type), i: hc.i, grown: hc.grown || 0, next: Math.max(0, hc.last + EVERY - now), room: room(p), fresh: hc.fresh || null, every: EVERY } : null,
    homeCoreCan: { ok: !why, reason: why, free: !hc, back: p.homeCoreBack || null, gift: p.homeCoreGift || null,
      own: p.island ? (k => ({ k, name: HOME_CORES[k].name, isle: HOME_CORES[k].isle, blurb: HOME_CORES[k].blurb }))(own(p)) : null },
    homeCoreNames: homeNames(),
  };
}
