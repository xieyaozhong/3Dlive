// Bag returns (v152): recycling blocks for faith, taking placed blocks back into the bag, and storing added shrines.
//
// Every placement from the bag records the cell before and after it; any later change to that cell (erase, another block
// on top, a district) drops the record. Shrines come back only when they were added with a ticket; the first one never does.
// v365: every block on the island can be taken up, also what grew there by itself. Those are kept count of in p.freeStock:
// they can be put down again, given away or offered, but not turned into faith, so a new island is no gold mine.
import * as C from './core.js';

const LEN = C.N * C.N, LAYERS = 8, STORE_CAP = 40, RECEIPTS = 40;
export const RECYCLE_RATES = Object.freeze({
  tulipBed: 1, azalea: 1, morningGlory: 2, mossStone: 1, stepStones: 1, bambooFence: 1, pampas: 1, mushroomRing: 2, appleTree: 2, orangeTree: 2, palmTree: 2, cactus: 1, pumpkinPatch: 2, teaBush: 1, yukimi: 3, hokora: 3, sakeBarrels: 3, shishiodoshi: 3, sweetsShop: 3, lighthouse: 3, gazebo: 3, fountain: 3, swing: 3, cafe: 3, flowerShop: 3, bookshop: 3, beehive: 3, clockTower: 5, greenhouse: 5, carousel: 5, ferrisWheel: 5, hotAirBalloon: 5, treehouse: 5, goldenPavilion: 15, dragonGate: 15, moonGate: 15, cloudTorii: 15, sakuraGiant: 15, crystalShrine: 15, dragonPillar: 15, armillary: 15,
  shimekazari: 2, hagoita: 3, takoage: 3, etoGoat: 5,
  swingPlank: 2, swingTyre: 2, swingBamboo: 2, swingVine: 2, swingDuo: 2, swingNest: 2, swingPaw: 5, swingSakura: 5, swingTorii: 5, swingShip: 5, swingMoon: 20, swingCloud: 20, swingGalaxy: 20,
  sharkJaw: 5, whaleFount: 5, mermaidHarp: 5, octoPots: 1, netRack: 1, gyotaku: 3, fishTank: 3, livePond: 5, tairyo: 5,
  brickPath: 1, boardwalk: 1, tilePath: 2, whiteSand: 1, mossCarpet: 1, petalPath: 2, starPath: 5, banana: 1, peonyBed: 2, spiderLily: 2, osmanthus: 2, melonPatch: 2, strawberryBed: 2, cabbagePatch: 1, lotusJar: 2, grapeArbor: 3, roseArch: 3, bougainWall: 3, bonsaiStand: 3, tungTree: 3, haystack: 1, bicycle: 2, picnicSpread: 2, hammock: 2, dogHouse: 2, sandbox: 2, umbrellaYard: 2, persimmonRack: 2, weathercock: 2, easel: 2, laundry: 2, campTent: 3, catCastle: 3, seesaw: 3, slidePark: 3, phoneBooth: 3, streetPiano: 3, gramophone: 3, archeryRange: 3, nobori: 2, powerStone: 2, chinowa: 3, moonRabbits: 3, threeCrow: 3, suikinkutsu: 3, whiteSnake: 5, goldMikoshi: 5, granary: 2, dyeHouse: 3, pottKiln: 3, tofuShop: 3, bakery: 3, iceParlor: 3, barberShop: 3, cableCar: 5, oldCinema: 5, worldTree: 15, timeGlass: 15, floatFalls: 15, moonPalace: 15,
  otoshidama: 2, nyKoma: 2, fukuwarai: 2, mochiBana: 2, nyChochin: 2, osechi: 2, hamaya: 2, zoni: 2, karuta: 2, fukuBag: 2, nandina: 1, usuKine: 3, shishimai: 3, amazakeCart: 3, omikujiRack: 3, kamakura: 3, kakizome: 3, iwaiFan: 3, kotatsu: 3, yukiUsagi: 3, kobanChest: 3, takarabune: 5, hatsuhi: 5, joyaBell: 5, fujiDream: 5, goldGoat: 5, hanabiStage: 5, asahiTorii: 15, senbazuru: 15, narcissus: 1, snowCrocus: 1, woodPile: 1, birdHouse: 2, clayPots: 1, bunting: 2, pinwheelRow: 2, flowerBarrow: 2, odenCart: 3, rickshaw: 3, sundial: 3, iceFishing: 3, musicBox: 3, observatory: 5, steamLoco: 5, chimeArch: 5, auroraLake: 15, starWhale: 15,
  sausageCart: 5, marbleBoard: 3, balloonBunch: 2, fairBear: 3,
  goshuinDesk: 3, vowLanterns: 5, pilgrimStone: 6, seijinArch: 4, cloudHorse: 5, risshunFuda: 3, umeTree: 4, heartEma: 3, skyAltar: 5, hinaStand: 6, hanamiMat: 4, songkranBowl: 5, sandPagoda: 4, mermaidPearl: 4, kite: 2, zongzi: 1, dragonBoat: 4, magpieLamp: 3, waterLantern: 2, mooncake: 1, pomelo: 1, jadeRabbit: 3,
  redLantern: 2, springCouplet: 2, firecracker: 2, tangerine: 2, rabbitLantern: 3, skyLantern: 3, lionStatue: 5, oniMask: 3, fukumame: 2,
  harbor: 5, skyport: 5, raise: 1, path: 1, grass: 1, water: 1, rice: 1, tree: 1, bamboo: 1, flower: 1, lamp: 2, rock: 1, stonewall: 1, torii: 2,
  basin: 2, jizo: 2, fox: 2, firefly: 2, pier: 2, city: 3, cybercity: 5, shop: 3, cybershop: 5, saisen: 3,
  sakura: 2, maple: 2, hydrangea: 1, bench: 2, ema: 2, well: 2, chochin: 2, bell: 2, stall: 3, pagoda: 5, teahouse: 5,
  xmastree: 5, snowman: 2, giftbox: 1, candycane: 1, reindeer: 3,
  pine: 1, iris: 1, camellia: 1, komainu: 2, daruma: 2, tanuki: 2, maneki: 2, bonfire: 2, scarecrow: 2, wisteria: 2, zen: 2, windbell: 2,
  castle: 5, waterwheel: 5, kagura: 5,
  xtree_snow: 5, xtree_pink: 5, xtree_gold: 5, xtree_shrine: 5, xtree_giant: 5, xwreath: 1, xsleigh: 5, xgingerbread: 3, xarch: 3,
  xglobe: 3, xcandle: 1, xsanta: 5, xpenguin: 3, jfhouse: 3, jflantern: 2, jfstall: 2, kappaSpring: 5, tenguFan: 5, onsen: 3, yuya: 5, ashiyu: 2, holotree: 2, holoflower: 2, holosign: 4, ginkgo: 2, willow: 1, sunflower: 1, lavender: 1, reeds: 1, cosmos: 1, lotus: 2, shimenawa: 2, omamori: 3, ryubasin: 2, taiko: 2, postbox: 2, vending: 2, ramen: 3, busstop: 2, koinobori: 2, takeakari: 2, kadomatsu: 2, kagamimochi: 2, senbon: 5, shinme: 5, windmill: 5, kamiSapling: 5, kamiLantern: 5, kamiGohei: 5, kamiOrb: 5, kamiIwakura: 5, kamiFox: 5, kamiHalo: 5, kareeda: 1, yabureChochin: 1, kamiDeer: 5, kamiToriiLight: 5, kamiKoi: 5, kamiTree: 5, kamiPhoenix: 5, kamiCloud: 5,
  kingyoBells: 2, kingyoStand: 3, kingyoGate: 5, kingyoMoon: 15, inariEma: 2, inariLamp: 3, inariBasin: 5, inariNine: 15, novaGarden: 2, novaGlass: 3, novaArch: 5, novaOrrery: 15, taleRyomon: 30, taleKitsune: 30, taleTanabata: 30, taleRyugu: 30,
  taleMomo: 30, taleTake: 30, taleTama: 30, taleTsuru: 30, taleChagama: 30, taleIssun: 30, taleHana: 30, taleJizo: 30, // v368 (the holy beasts cannot be turned into faith at all)
});

const stable = x => x === null || typeof x !== 'object' ? JSON.stringify(x)
  : Array.isArray(x) ? '[' + x.map(stable).join(',') + ']'
    : '{' + Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stable(x[k])).join(',') + '}';
const same = (a, b) => stable(a) === stable(b);
// Temporary fire does not destroy a paid placement's provenance until it actually burns.
const noFire = a => { if (!a || !Object.hasOwn(a,'fireUntil')) return a; const {fireUntil,...rest}=a; return rest; };
const sameTile = (a,b) => same(noFire(a),noFire(b));
const copy = x => JSON.parse(JSON.stringify(x));
const cellIndex = i => Number.isInteger(i) && i >= 0 && i < LEN;
const capacity = a => Math.min(5, (a.complex?.size || 1) + 1);
const isStaff = r => Number.isFinite(r?.since);

export function ledger(p) {
  if (!p.prov || p.prov.v !== 1) p.prov = { v: 1, paid: {}, shrines: {} };
  return p.prov;
}
export function resetLedger(p) { p.prov = { v: 1, paid: {}, shrines: {} }; }

// Forget every record the island no longer matches. Only recorded cells are compared, so this is cheap.
export const freeOf = (p, k) => Math.min(p.freeStock?.[k] || 0, p.inventory?.[k] || 0);
function freeAdd(p, k, n) { const v = Math.max(0, (p.freeStock?.[k] || 0) + n), f = { ...(p.freeStock || {}) }; if (v) f[k] = v; else delete f[k]; p.freeStock = f; }
export function syncLedger(p) {
  for (const k of Object.keys(p.freeStock || {})) if (p.freeStock[k] > (p.inventory?.[k] || 0)) freeAdd(p, k, (p.inventory?.[k] || 0) - p.freeStock[k]);
  if (!p.island) { if (p.prov) resetLedger(p); return; }
  const l = ledger(p), t = p.island.tiles;
  for (const k of Object.keys(l.paid)) {
    const s = l.paid[k];
    if (!Array.isArray(s) || !s.length || !sameTile(s[s.length - 1].after, t[k])) delete l.paid[k];
  }
  for (const k of Object.keys(l.shrines)) {
    const r = l.shrines[k], i = Number(k), a = t[i];
    if (a?.o !== 'shrine' || a.lore?.seed !== r.seed || !same(a.complex, r.complex) ||
      r.ids.some(j => j !== i && (t[j]?.o !== 'shrine_part' || t[j].owner !== i))) delete l.shrines[k];
  }
}

// A successful place / autoPlace from the bag. `before` is the tile list from before the action.
export function recordPlacement(p, before, tool, indices) {
  const l = ledger(p), t = p.island.tiles, count = new Map();
  for (const i of indices) count.set(i, (count.get(i) || 0) + 1);
  for (const [i, n] of count) {
    let cur = copy(before[i]);
    const old = l.paid[i], stack = Array.isArray(old) && old.length && same(old[old.length - 1].after, cur) ? old : [];
    // autoPlace may raise the same cell more than once; every raise is its own layer. Other tools touch a cell once.
    const steps = tool === 'raise' ? n : 1;
    for (let k = 0; k < steps; k++) {
      const next = k === steps - 1 ? copy(t[i]) : { ...cur, h: cur.h + 1 };
      const free = (p.freeStock?.[tool] || 0) > 0; if (free) freeAdd(p, tool, -1); // (what cost nothing goes first)
      stack.push({ tool, before: cur, after: next, ...(free ? { free: 1 } : {}) }); cur = next;
    }
    l.paid[i] = stack.slice(-LAYERS);
  }
}

// A shrine created by spending a generation ticket.
export function recordShrine(p, root) {
  const a = p.island.tiles[root], c = a?.complex;
  if (a?.o !== 'shrine' || !c) return;
  const ids = [];
  for (let dz = 0; dz < c.size; dz++) for (let dx = 0; dx < c.size; dx++) ids.push(C.key(c.x + dx, c.z + dz));
  ledger(p).shrines[root] = { seed: a.lore?.seed, complex: copy(c), ids };
}

export function reclaimView(p) {
  const l = ledger(p);
  return {
    reclaimVersion: 1, takeAll: 1, freeStock: p.freeStock || {},
    reclaimableCells: Object.keys(l.paid).map(Number).filter(i=>!C.fireBurning(p.island?.tiles?.[i])&&p.island?.tiles?.[i]?.o!=='charred'),
    reclaimableShrines: Object.keys(l.shrines).map(Number),
    storedShrines: (p.storedShrines || []).map(s => ({ id: s.id, name: s.root.lore?.name || '神社', family: s.root.complex?.family || 'classic', size: s.size })),
  };
}

// Each request carries a one-time id. A retry of the same request gets the first answer back instead of a second payout.
function previous(p, id, action, matches) {
  C.ensure(typeof id === 'string' && /^[A-Za-z0-9-]{12,80}$/.test(id), '交易識別碼不符');
  const r = (p.receipts || []).find(x => x.requestId === id);
  if (!r) return null;
  C.ensure(r.action === action && matches(r), '交易識別碼已使用');
  return r;
}
const keep = (p, r) => { p.receipts = [r, ...(p.receipts || [])].slice(0, RECEIPTS); return r; };

export function recycle(p, d) {
  C.ensure(p.island, '請先生成神社');
  const tool = String(d.tool || ''), count = d.count;
  C.ensure(Object.hasOwn(RECYCLE_RATES, tool) && Number.isSafeInteger(count) && count > 0 && count <= 100000, '回收參數不符');
  const old = previous(p, d.requestId, 'recycle', r => r.tool === tool && r.count === count);
  if (old) return { recycle: old, replayed: true };
  const have = p.inventory?.[tool] || 0;
  C.ensure(have >= count, '背包數量不足');
  C.ensure(have - freeOf(p, tool) >= count, '島上原有的物塊只能再放回島上，不能換成信仰值');
  const faith = count * RECYCLE_RATES[tool];
  p.inventory = { ...p.inventory, [tool]: have - count }; p.faith += faith;
  return { recycle: keep(p, { action: 'recycle', requestId: d.requestId, tool, count, faith }) };
}

// v272 一鍵回收多餘物塊: keeps `keep` of every common (scope 0) or common-and-rare (scope 1) block and turns the rest into faith.
// Building materials for the ground are never touched, and neither are 極稀有, 超級稀有 or event blocks.
export const BULK_KEEP = [5, 10, 20, 50], BULK_SKIP = new Set(['raise', 'path', 'grass', 'water', 'rice']);
export function bulkPlan(p, keepN, scope) {
  const out = [], seen = new Set(); let faith = 0, count = 0;
  for (let t = 0; t <= scope; t++) for (const k of C.pools[t].items) {
    if (seen.has(k) || BULK_SKIP.has(k) || !Object.hasOwn(RECYCLE_RATES, k)) continue;
    seen.add(k);
    const have = p.inventory?.[k] || 0, n = have - Math.max(keepN, freeOf(p, k));
    if (Number.isSafeInteger(have) && n > 0) { out.push([k, n]); faith += n * RECYCLE_RATES[k]; count += n; }
  }
  return { items: out, faith, count };
}
export function recycleBulk(p, d) {
  C.ensure(p.island, '請先生成神社');
  const keepN = d.keep, scope = d.scope === 1 ? 1 : 0;
  C.ensure(BULK_KEEP.includes(keepN), '回收參數不符');
  const old = previous(p, d.requestId, 'recycleBulk', r => r.keep === keepN && r.scope === scope);
  if (old) return { recycle: old, replayed: true };
  const plan = bulkPlan(p, keepN, scope);
  C.ensure(plan.count > 0, '沒有超過保留數量的物塊');
  const inv = { ...p.inventory }; for (const [k, n] of plan.items) inv[k] -= n;
  p.inventory = inv; p.faith = Math.min(1000000, p.faith + plan.faith);
  return { recycle: keep(p, { action: 'recycleBulk', requestId: d.requestId, keep: keepN, scope, count: plan.count, kinds: plan.items.length, faith: plan.faith }) };
}

export function reclaim(p, d) {
  C.ensure(p.island && !p.session, '請先回到自己的島嶼');
  if (Array.isArray(d.cells)) return takeMany(p, d);
  const i = d.i; C.ensure(cellIndex(i), '地格不符');
  const old = previous(p, d.requestId, 'reclaim', r => r.i === i);
  if (old) return { reclaim: old, replayed: true };
  const l = ledger(p), g = C.clone(p.island), t = g.tiles, a = t[i];
  const root = a.o === 'shrine' ? i : a.o === 'shrine_part' && cellIndex(a.owner) ? a.owner : -1;
  let res;
  if (root >= 0) {
    const rec = l.shrines[root];
    C.ensure(rec, '初始神社或來源未確認的神社不能收回');
    const stored = p.storedShrines || [];
    C.ensure(stored.length < STORE_CAP, '收納神社已達上限（' + STORE_CAP + ' 座）');
    const r0 = t[root], c = r0.complex, staff = (r0.residents || []).filter(isStaff);
    // Staff move to the other shrines with room (keeping their proficiency); if they don't fit, the shrine stays.
    r0.residents = [];
    for (const s of staff) {
      let best = -1, room = 0;
      for (const j of C.shrineAnchors(g)) {
        if (j === root) continue;
        const free = capacity(t[j]) - (t[j].residents || []).length;
        if (free > room) { room = free; best = j; }
      }
      C.ensure(best >= 0, '其他神社沒有空位安置這裡的神職，暫時不能收納');
      t[best].residents.push(s);
    }
    const entry = { id: d.requestId, root: { ...copy(r0), residents: [] }, size: c.size, offsetX: root % C.N - c.x, offsetZ: Math.floor(root / C.N) - c.z };
    for (const j of rec.ids) { t[j] = { h: t[j].h, t: 'grass', o: '' }; delete l.paid[j]; }
    delete l.shrines[root];
    p.storedShrines = [...stored, entry];
    res = { kind: 'shrine', name: r0.lore?.name || '神社', quantity: 1, storedId: entry.id, movedStaff: staff.length };
  } else {
    const x = takeBlock(p, t, i); res = { kind: x.tool ? 'item' : 'ash', tool: x.tool, quantity: x.tool ? 1 : 0 };
  }
  p.island = g;
  return { reclaim: keep(p, { action: 'reclaim', requestId: d.requestId, i, ...res }) };
}

// v365: one block off the island. What was put there leaves the cell as it was before; what grew there leaves its ground, and the
// ground itself (a path, a pond, a paddy) comes up when nothing stands on it.
function takeBlock(p, t, i) {
  const l = ledger(p), a = t[i];
  C.ensure(!C.fireBurning(a), '請先撲滅火災');
  C.ensure(!['shrine', 'shrine_part'].includes(a.o), '神社要一座一座收回');
  C.ensure(a.o !== 'homecore', '本島核心要收起來，請到「島嶼」裡的本島核心。');
  const s = l.paid[i], top = Array.isArray(s) && s.length && same(s[s.length - 1].after, a) ? s[s.length - 1] : null;
  let next, tool = '', free = true;
  if (top) { next = copy(top.before); tool = top.tool; free = !!top.free; }
  else if (a.o) {
    C.ensure(a.o === 'charred' || Object.hasOwn(C.items, a.o), '這個收不起來');
    next = copy(a); next.o = ''; for (const k of ['v', 'd', 'fireUntil']) delete next[k];
    if (a.o !== 'charred') tool = a.o;
  } else {
    C.ensure(!a.b && !a.u && !a.c && !a.l, '橋、隧道、石階和熔岩是島的一部分，收不起來');
    C.ensure(a.h > 0 && ['path', 'water', 'rice'].includes(a.t), '這裡是原本的地面，沒有可以收回的物塊');
    next = { ...copy(a), t: 'grass' }; delete next.hs; tool = a.t;
  }
  t[i] = next;
  if (!C.allShrinesReachable(t)) { t[i] = a; C.ensure(false, '收回後會封閉神社參道'); }
  if (tool) { p.inventory = { ...p.inventory, [tool]: (p.inventory?.[tool] || 0) + 1 }; if (free) freeAdd(p, tool, 1); }
  if (top && s.length > 1) l.paid[i] = s.slice(0, -1); else delete l.paid[i];
  return { i, tool };
}
// Several at once: what cannot be taken stays where it is, and says why.
function takeMany(p, d) {
  const cells = [...new Set(d.cells)];
  C.ensure(cells.length > 0 && cells.length <= 40 && cells.every(cellIndex), '地格不符');
  const old = previous(p, d.requestId, 'reclaim', r => same(r.cells, cells));
  if (old) return { reclaim: old, replayed: true };
  const g = C.clone(p.island), list = []; let why = '';
  for (const i of cells) try { list.push(takeBlock(p, g.tiles, i)); } catch (e) { why = String(e?.message || e); }
  C.ensure(list.length, why || '沒有可以收回的物塊');
  p.island = g;
  return { reclaim: keep(p, { action: 'reclaim', requestId: d.requestId, cells, kind: 'items', list, left: cells.length - list.length, why }) };
}
// A block turned round is still the block that was put there.
export function turn(p, i, d) {
  const l = ledger(p), was = p.island.tiles[i], g = C.turnBlock(p.island, i, d), s = l.paid[i];
  if (Array.isArray(s) && s.length && sameTile(s[s.length - 1].after, was)) l.paid[i] = [...s.slice(0, -1), { ...s[s.length - 1], after: copy(g.tiles[i]) }];
  return g;
}

// Put a stored shrine back. `i` is the top-left cell of its footprint; no generation ticket is spent.
export function placeStored(p, d) {
  C.ensure(p.island && !p.session, '請先回到自己的島嶼');
  const i = d.i; C.ensure(cellIndex(i), '地格不符');
  const old = previous(p, d.requestId, 'placeStoredShrine', r => r.i === i && r.storedId === d.storedId);
  if (old) return { placedShrine: old, replayed: true };
  const list = p.storedShrines || [], k = list.findIndex(s => s.id === d.storedId);
  C.ensure(k >= 0, '背包裡沒有這座神社');
  const s = list[k], size = s.size, x = i % C.N, z = Math.floor(i / C.N);
  C.ensure(x >= 1 && z >= 1 && x + size <= C.N - 1 && z + size <= C.N - 1, '空間不足，請離海岸遠一點');
  const g = C.clone(p.island), t = g.tiles, h = t[i].h, ids = [];
  for (let dz = 0; dz < size; dz++) for (let dx = 0; dx < size; dx++) ids.push(C.key(x + dx, z + dz));
  C.ensure(h > 0 && ids.every(j => t[j].h === h && t[j].t === 'grass' && !t[j].o), '需要 ' + size + '×' + size + ' 同樣高度、沒有建築的草地（不能壓在參道上）');
  const root = C.key(x + s.offsetX, z + s.offsetZ);
  C.ensure(ids.includes(root), '神社位置不符');
  for (const j of ids) t[j] = j === root
    ? { ...copy(s.root), h, t: 'grass', o: 'shrine', complex: { ...s.root.complex, size, x, z }, residents: [] }
    : { h, t: 'grass', o: 'shrine_part', owner: root };
  C.ensure(C.allShrinesReachable(t), '神社要放在從登島點走得到、也不會擋住其他神社參道的位置');
  p.island = g; p.storedShrines = list.filter((_, j) => j !== k);
  const l = ledger(p);
  for (const j of ids) delete l.paid[j];
  recordShrine(p, root);
  return { placedShrine: keep(p, { action: 'placeStoredShrine', requestId: d.requestId, i, storedId: s.id, kind: 'shrine', name: s.root.lore?.name || '神社', quantity: 1 }) };
}
