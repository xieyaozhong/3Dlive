// 第二島嶼 (v205). A second, smaller island east of the shrine island.
//
// A core device sits at its centre and grows the land a little every day. The blocks that appear on the new land
// decide which islanders move in. The player never places blocks there; they can only build a bridge or a land
// causeway to the shrine island. Once the two are joined, islanders walk over to worship (faith for the player) and
// sometimes carry a block from the player's bag home to build with. Islanders also run into trouble: the player can
// pay faith to help, or let it be and live with what happens, including an islander's death.
//
// Everything advances in one-hour steps from the last settled hour, at most seven days at a time.
import * as C from './core.js';

export const M = 15, MID = 7, GAP = 3, LAND_R = 7.2;
const HOUR = 3600000, DAY = 24 * HOUR, CATCH_UP = 7 * DAY, LOG = 40, MEMORIAL = 16, STOCK = 20;
export const BRIDGE_COST = 20, LAND_COST = 50, POP_CAP = 12, FAITH_DAILY = 60, TAKE_CHANCE = 30, GROW_PER_DAY = 3, OPEN_INCIDENTS = 2;
const at = (u, v) => v * M + u, inside = (u, v) => u >= 0 && v >= 0 && u < M && v < M;
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const dist = i => Math.hypot(i % M - MID, Math.floor(i / M) - MID);

// Which blocks draw which islanders. Terrain counts with a '*': rice paddies and ponds.
export const KINDS = {
  farmer: { name: '農夫', like: ['rice*', 'scarecrow', 'waterwheel', 'well'], gift: 2, names: ['阿稻', '田吉', '秋穗', '米助', '禾子', '豐作'] },
  fisher: { name: '漁夫', like: ['pier', 'water*', 'waterwheel'], gift: 2, names: ['阿海', '浪助', '潮音', '漁太', '小鰹', '汐見'] },
  woodcutter: { name: '樵夫', like: ['tree', 'pine', 'bamboo', 'maple'], gift: 2, names: ['阿松', '木助', '竹丸', '杉作', '樵吉', '楓太'] },
  gardener: { name: '花匠', like: ['flower', 'sakura', 'hydrangea', 'iris', 'camellia', 'wisteria'], gift: 3, names: ['花子', '小菊', '櫻音', '藤乃', '蘭丸', '椿'] },
  mason: { name: '石匠', like: ['rock', 'stonewall', 'lamp', 'jizo', 'zen'], gift: 3, names: ['石松', '岩吉', '砂丸', '石子', '磐太', '玉石'] },
  merchant: { name: '商人', like: ['shop', 'stall', 'chochin', 'maneki', 'jflantern'], gift: 4, names: ['金助', '錢丸', '商吉', '福太', '阿市', '千兩'] },
  teamaster: { name: '茶師', like: ['teahouse', 'bench', 'windbell'], gift: 4, names: ['茶々', '抹茶丸', '煎助', '露子', '玉露', '若葉'] },
  yumori: { name: '湯守', like: ['onsen', 'yuya', 'ashiyu'], gift: 4, names: ['湯太', '泉子', '溫吉', '阿湯', '霧丸', '白湯'] },
  apprentice: { name: '見習巫女', like: ['torii', 'ema', 'saisen', 'komainu', 'fox', 'basin', 'bell'], gift: 5, names: ['小鈴', '御幸', '千早', '神樂', '鈴音', '巫子'] },
  monk: { name: '修行僧', like: ['pagoda', 'kagura', 'bell', 'zen', 'jizo'], gift: 5, names: ['了然', '慧心', '覺明', '靜心', '空雲', '圓海'] },
  child: { name: '孩童', like: ['daruma', 'tanuki', 'snowman', 'giftbox', 'candycane', 'maneki'], gift: 1, names: ['小丸', '阿福', '豆太', '小梅', '團子', '小桃'] },
  engineer: { name: '機工', like: ['holotree', 'holoflower', 'holosign', 'cybercity', 'cybershop'], gift: 4, names: ['零號', '電助', '光子', '晶太', '阿光', '迴路'] },
};
const BIG = new Set(['waterwheel', 'teahouse', 'pagoda', 'kagura', 'yuya', 'onsen', 'shop', 'stall', 'cybercity', 'cybershop']);

// What the core grows on new land: mostly nature, sometimes a find.
const NATURE = [['tree', 14], ['pine', 8], ['bamboo', 7], ['flower', 12], ['rock', 8], ['sakura', 4], ['maple', 4], ['hydrangea', 3], ['camellia', 3], ['iris', 2]];
const FINDS = [['well', 3], ['lamp', 3], ['jizo', 2], ['scarecrow', 2], ['bench', 2], ['stall', 1], ['torii', 1], ['ema', 1], ['rice*', 4], ['water*', 3], ['pier', 3]];
const TERRAIN = new Set(['grass', 'path', 'water', 'rice']);
// Islanders only carry ordinary blocks home: common and rare draws, never limited, deity or extremely rare ones.
export const TAKEABLE = new Set([...C.pools[0].items, ...C.pools[1].items]);

export const INCIDENTS = {
  sick: { name: '染上風寒', who: true, cost: 30, hours: 10, help: '請來醫師、熬了藥，', ignore: [['recover', 60], ['worse', 25], ['die', 15]] },
  hurt: { name: '工作受傷', who: true, cost: 25, hours: 8, help: '幫忙包紮、送了補品，', ignore: [['recover', 65], ['weak', 25], ['die', 10]] },
  lost: { name: '霧中迷路', who: true, cost: 20, hours: 6, help: '點起燈火引路，', ignore: [['back', 65], ['weak', 20], ['missing', 15]] },
  sea: { name: '從橋上落海', who: true, cost: 40, hours: 3, help: '派船把人撈了上來，', ignore: [['back', 45], ['weak', 20], ['die', 35]] },
  fire: { name: '小屋失火', who: true, cost: 30, hours: 4, help: '及時把火撲滅，', ignore: [['burned', 60], ['weak', 25], ['die', 15]] },
  tengu: { name: '被天狗帶走', who: true, cost: 45, hours: 12, help: '向天狗獻上供品，', ignore: [['gift', 40], ['back', 30], ['missing', 30]] },
  kappa: { name: '河童惡作劇', who: true, cost: 15, hours: 6, help: '用小黃瓜換回了人，', ignore: [['back', 60], ['gift', 25], ['weak', 15]] },
  quarrel: { name: '島民爭吵', who: true, cost: 15, hours: 8, help: '出面調解，', ignore: [['calm', 60], ['leave', 40]] },
  famine: { name: '糧食短缺', who: false, cost: 50, hours: 16, help: '送去了米糧，', ignore: [['endure', 55], ['leave', 30], ['die', 15]] },
  storm: { name: '暴風吹壞橋', who: false, cost: 30, hours: 6, help: '連夜加固了橋，', ignore: [['broken', 100]] },
};

function R(rnd) { return rnd.int(0, 1000000) / 1000000; }
function pickW(list, r) { let x = r * list.reduce((n, [, w]) => n + w, 0); for (const [k, w] of list) { x -= w; if (x < 0) return k; } return list[0][0]; }
function land(I) { let n = 0; for (const a of I.cells) if (a) n++; return n; }
function alive(I) { return I.people.filter(x => x.st !== 'gone'); }
function shore(I, i) { const u = i % M, v = Math.floor(i / M); return NB.some(([du, dv]) => !inside(u + du, v + dv) || !I.cells[at(u + du, v + dv)]); }
function free(I, i) { const a = I.cells[i]; return !!a && !a.o && (a.t === 'grass' || a.t === 'path'); }
function log(I, t, k, text) { if (I._said) I._said.push(text); I.log.push({ t, k, text }); if (I.log.length > LOG) I.log.splice(0, I.log.length - LOG); }
export function cap(I) { return Math.min(POP_CAP, 1 + Math.floor(land(I) / 7)); }
export function addFaith(p, n) { p.faith = Math.min(C.MAX_FAITH ?? 1000000, p.faith + n); }

// The link runs along one row of the shrine island, from its eastmost land, across the gap, to the second island's
// land on its core row. The second island is drawn so that its core row lines up with that row.
function mainEast(island, row) { const t = island?.tiles || []; let ex = -1; for (let x = 0; x < C.N; x++) { const a = t[row * C.N + x]; if (a && a.h > 0 && !a.u) ex = x; } return ex; }
function plainSea(a) { return a && !a.h && !a.o && !a.r && !a.ur && !a.u && !a.b && !a.c && !a.l && !a.f; }
function pickRow(island) {
  let best = 10, score = -Infinity;
  for (let z = 6; z <= 14; z++) {
    const ex = mainEast(island, z); if (ex < 0) continue;
    let clean = true; for (let x = ex + 1; x < C.N; x++) if (!plainSea(island.tiles[z * C.N + x])) clean = false;
    const s = ex * 2 + (clean ? 20 : 0) - Math.abs(z - 10) * 1.5;
    if (s > score) { score = s; best = z; }
  }
  return best;
}
function westLand(I) { let u = MID; for (let k = 1; k <= MID; k++) { if (I.cells[at(MID - k, MID)]) u = MID - k; else break; } return u; }
function syncLink(p) {
  const I = p.isle2, L = I.link, ex = Math.max(0, mainEast(p.island, I.row)), uw = westLand(I);
  if (!Number.isInteger(L.ex)) { L.ex = ex; L.uw = uw; L.seg = Array((C.N - 1 - ex) + GAP + uw).fill(''); return; }
  if (ex > L.ex) L.seg.splice(0, Math.min(L.seg.length, ex - L.ex)); else if (ex < L.ex) L.seg.unshift(...Array(L.ex - ex).fill(''));
  if (uw < L.uw) L.seg.splice(Math.max(0, L.seg.length - (L.uw - uw))); else if (uw > L.uw) L.seg.push(...Array(uw - L.uw).fill(''));
  L.ex = ex; L.uw = uw;
}
export function linked(I) { return I.link.seg.every(s => s === 'b' || s === 'l'); }

function growOne(I, rnd, t, why = 'core') {
  let best = -1, score = Infinity;
  for (let i = 0; i < M * M; i++) {
    if (I.cells[i]) continue; const u = i % M, v = Math.floor(i / M); if (dist(i) > LAND_R) continue;
    let nb = 0; for (const [du, dv] of NB) if (inside(u + du, v + dv) && I.cells[at(u + du, v + dv)]) nb++;
    if (!nb) continue;
    const s = dist(i) - nb * .45 + R(rnd) * 1.7;
    if (s < score) { score = s; best = i; }
  }
  if (best < 0) return -1;
  const u = best % M, v = Math.floor(best / M), hs = NB.map(([du, dv]) => inside(u + du, v + dv) && I.cells[at(u + du, v + dv)]?.h).filter(Boolean);
  const lo = Math.max(...hs) - 1, hi = Math.min(...hs) + 1, want = Math.round(2.4 - dist(best) * .22 + (R(rnd) - .5) * 1.4);
  const h = Math.max(1, Math.min(3, Math.max(lo, Math.min(hi, want))));
  I.cells[best] = { h, t: dist(best) <= 1.01 ? 'path' : 'grass' };
  if (why === 'core') seed(I, best, rnd); I.born = (I.born || 0) + 1;
  return best;
}
function seed(I, i, rnd) {
  const r = R(rnd); if (r < .42) return;
  let k = pickW(r < .88 ? NATURE : FINDS, R(rnd));
  if (k === 'pier' && !shore(I, i)) k = pickW(NATURE, R(rnd));
  const a = I.cells[i];
  if (k.endsWith('*')) a.t = k.slice(0, -1); else a.o = k;
}
// Put a carried block on the island. Returns true when it found a place.
function placeBlock(I, item, near, rnd, t) {
  if (item === 'raise') return growOne(I, rnd, t, 'raise') >= 0;
  const cells = I.cells.map((a, i) => i).filter(i => I.cells[i] && I.cells[i].o !== 'core');
  const d = i => near >= 0 ? Math.hypot(i % M - near % M, Math.floor(i / M) - Math.floor(near / M)) : dist(i);
  const order = cells.sort((a, b) => d(a) - d(b) + (R(rnd) - .5) * 1.5);
  if (TERRAIN.has(item)) { const i = order.find(i => !I.cells[i].o && I.cells[i].t !== item && dist(i) > 1.01); if (i === undefined) return false; I.cells[i].t = item; return true; }
  const i = order.find(i => free(I, i) && dist(i) > 1.01 && (item !== 'pier' || shore(I, i)));
  if (i === undefined) return false;
  I.cells[i].o = item; return true;
}

function score(I, kind) {
  let s = 0;
  for (const a of I.cells) { if (!a) continue; for (const l of KINDS[kind].like) { if (l.endsWith('*') ? a.t === l.slice(0, -1) : a.o === l) s += BIG.has(a.o) ? 2 : 1; } }
  return s;
}
function hutSpot(I, rnd) {
  const list = I.cells.map((a, i) => i).filter(i => free(I, i) && dist(i) > 1.01).sort((a, b) => dist(a) - dist(b) + (R(rnd) - .5) * 2.2);
  return list.length ? list[0] : -1;
}
function nameFor(I, kind, rnd) {
  const used = new Set(I.people.filter(x => x.st !== 'gone').map(x => x.name)), pool = KINDS[kind].names.filter(n => !used.has(n));
  return pool.length ? pool[rnd.int(0, pool.length)] : KINDS[kind].names[rnd.int(0, KINDS[kind].names.length)] + (I.people.length + 1);
}
function arrive(I, kind, t, rnd, why) {
  const empty = I.cells.findIndex(a => a && a.o === 'hut' && !a.home), home = empty >= 0 ? empty : hutSpot(I, rnd);
  if (home < 0) return null;
  const x = { id: 'n' + (I.next = (I.next || 0) + 1), kind, name: nameFor(I, kind, rnd), st: 'ok', home, since: t, next: t + (2 + rnd.int(0, 5)) * HOUR, visits: 0, faith: 0 };
  I.cells[home].o = 'hut'; I.cells[home].home = x.id;
  I.people.push(x); I.lastArrive = t;
  log(I, t, 'arrive', x.name + '（' + KINDS[kind].name + '）搬到了第二島嶼' + (why ? '，因為島上有' + why : '') + '。');
  return x;
}
const WHY = { farmer: '稻田', fisher: '碼頭和水邊', woodcutter: '樹林', gardener: '花木', mason: '石材', merchant: '攤販', teamaster: '茶屋', yumori: '溫泉', apprentice: '鳥居和神具', monk: '寺院景物', child: '玩具擺飾', engineer: '投影裝置' };
function recruit(I, t, rnd, force = false) {
  if (!force && t - (I.lastArrive || 0) < 6 * HOUR) return null;
  if (alive(I).length >= cap(I)) return null;
  const counts = {}; for (const x of alive(I)) counts[x.kind] = (counts[x.kind] || 0) + 1;
  let best = null, top = 0;
  for (const k of Object.keys(KINDS)) { const s = score(I, k) - (2 + 3 * (counts[k] || 0)) + R(rnd) * .5; if (s > top) { top = s; best = k; } }
  if (!best && force) { const s = Object.keys(KINDS).map(k => [k, score(I, k)]).sort((a, b) => b[1] - a[1]); best = s[0][1] > 0 ? s[0][0] : 'woodcutter'; }
  return best ? arrive(I, best, t, rnd, WHY[best]) : null;
}

export function create(p, now, rnd) {
  const I = { v: 1, at: now, made: now, row: pickRow(p.island), cells: Array(M * M).fill(0), people: [], incidents: [], log: [], memorial: [], stock: [], take: true, grow: 0, next: 0, link: { seg: [] }, rev: 1, seen: now };
  for (let v = 0; v < M; v++) for (let u = 0; u < M; u++) { const d = Math.abs(u - MID) + Math.abs(v - MID); if (d <= 2) I.cells[at(u, v)] = { h: d === 0 ? 2 : d === 1 ? 2 : 1, t: d <= 1 ? 'path' : 'grass' }; }
  I.cells[at(MID, MID)].o = 'core';
  for (let k = 0; k < 3; k++) growOne(I, rnd, now, 'raise');
  const spots = I.cells.map((a, i) => i).filter(i => free(I, i) && dist(i) > 1.01).sort(() => R(rnd) - .5).slice(0, 4);
  for (const i of spots) I.cells[i].o = pickW(NATURE, R(rnd));
  p.isle2 = I; syncLink(p);
  log(I, now, 'core', '核心裝置啟動了。第二島嶼每天都會往外長大一點。');
  recruit(I, now, rnd, true);
  return I;
}

function islander(I, id) { return I.people.find(x => x.id === id && x.st !== 'gone'); }
function farewell(I, x, t, why) {
  const a = I.cells[x.home]; if (a && a.home === x.id) delete a.home;
  x.st = 'gone'; x.gone = t; x.why = why;
  I.memorial.push({ name: x.name, kind: x.kind, why, t }); if (I.memorial.length > MEMORIAL) I.memorial.splice(0, I.memorial.length - MEMORIAL);
  if (why === 'died') { const i = I.cells.map((a, j) => j).filter(j => free(I, j) && shore(I, j)).sort((a, b) => dist(b) - dist(a))[0]; if (i !== undefined) { I.cells[i].o = 'grave'; I.cells[i].name = x.name; } }
  I.people = I.people.filter(y => y.st !== 'gone' || t - (y.gone || 0) < DAY); // keep the departed one day for the client
  for (const n of I.incidents) if (n.who === x.id) n.done = true;
  I.incidents = I.incidents.filter(n => !n.done);
}
function thank(p, I, x, t, rnd, chance = 35) {
  if (!x || rnd.int(0, 100) >= chance) return null;
  const likes = KINDS[x.kind].like.filter(k => !k.endsWith('*') && Object.hasOwn(C.items, k)), item = likes.length ? likes[rnd.int(0, likes.length)] : 'flower';
  p.inventory = { ...p.inventory, [item]: (p.inventory[item] || 0) + 1 };
  log(I, t, 'thanks', x.name + ' 為了答謝，送你一個「' + C.items[item] + '」，已放進背包。');
  return item;
}

function newIncident(p, I, t, rnd) {
  const ok = alive(I).filter(x => x.st === 'ok' && !I.incidents.some(n => n.who === x.id));
  const bridge = I.link.seg.some(s => s === 'b'), huts = ok.filter(x => I.cells[x.home]?.o === 'hut');
  const farms = alive(I).filter(x => x.kind === 'farmer' || x.kind === 'fisher').length;
  const list = [];
  if (ok.length) list.push(['sick', 4], ['hurt', 3], ['lost', 2], ['tengu', 1.2], ['kappa', 1.5]);
  if (ok.length && bridge && linked(I)) list.push(['sea', 2.5]);
  if (huts.length) list.push(['fire', 2]);
  if (ok.length >= 2) list.push(['quarrel', 2]);
  if (alive(I).length >= 3 && farms < 2 && !I.incidents.some(n => n.k === 'famine')) list.push(['famine', 1.5]);
  if (bridge && !I.incidents.some(n => n.k === 'storm')) list.push(['storm', 1.8]);
  // Good news needs no decision.
  if (ok.length) list.push(['found', 1.5]);
  if (alive(I).some(x => x.kind === 'farmer')) list.push(['harvest', 1.2]);
  if (alive(I).length >= 2 && alive(I).length < cap(I)) list.push(['baby', .8]);
  if (!list.length) return;
  const k = pickW(list, R(rnd));
  if (k === 'found') {
    const x = ok[rnd.int(0, ok.length)], pool = [...TAKEABLE].filter(i => Object.hasOwn(C.items, i)), item = pool[rnd.int(0, pool.length)];
    p.inventory = { ...p.inventory, [item]: (p.inventory[item] || 0) + 1 };
    log(I, t, 'good', x.name + ' 在海邊撿到「' + C.items[item] + '」，送到了你的背包。'); return;
  }
  if (k === 'harvest') { const n = 6 + rnd.int(0, 7); addFaith(p, n); log(I, t, 'good', '第二島嶼豐收了！島民獻上 ' + n + ' 信仰值。'); return; }
  if (k === 'baby') { const x = arrive(I, 'child', t, rnd, ''); if (x) log(I, t, 'good', '島上有新生命誕生了，大家都很開心。'); return; }
  const def = INCIDENTS[k], who = def.who ? (k === 'fire' ? huts : ok)[rnd.int(0, (k === 'fire' ? huts : ok).length)] : null;
  if (def.who && !who) return;
  const n = { id: 'i' + (I.next = (I.next || 0) + 1), k, who: who?.id || null, at: t, until: t + def.hours * HOUR, cost: def.cost, sev: 0 };
  if (k === 'quarrel') { const other = ok.filter(x => x !== who); n.with = other[rnd.int(0, other.length)].id; }
  if (k === 'storm') n.cost = BRIDGE_COST + I.link.seg.filter(s => s === 'b').length * 2;
  if (who && ['lost', 'tengu', 'kappa', 'sea'].includes(k)) who.st = 'away';
  else if (who && ['sick', 'hurt'].includes(k)) who.st = k;
  I.incidents.push(n);
  log(I, t, 'incident', describe(I, n));
}
export function describe(I, n) {
  const x = islander(I, n.who), name = x ? x.name : '島民', w = islander(I, n.with);
  return ({
    sick: name + ' 染上了風寒，躺在小屋裡發燒。', hurt: name + ' 工作時受了傷，沒辦法出門。', lost: name + ' 在霧裡迷了路，還沒回來。',
    sea: name + ' 走在橋上時被浪打落海裡！', fire: name + ' 的小屋冒出了火光！', tengu: name + ' 被天狗帶到山裡去了。',
    kappa: name + ' 被河童拉到水邊惡作劇。', quarrel: name + ' 和 ' + (w ? w.name : '鄰居') + ' 吵得不可開交。',
    famine: '第二島嶼的存糧快吃完了，島民們餓著肚子。', storm: '暴風雨打在連接神社島的木橋上，橋快撐不住了。',
  })[n.k] + (n.sev ? '（病情加重了）' : '');
}
function settleIncident(p, I, n, helped, t, rnd) {
  const def = INCIDENTS[n.k], x = islander(I, n.who);
  I.incidents = I.incidents.filter(m => m !== n);
  if (helped) {
    if (x && x.st !== 'gone') x.st = 'ok';
    log(I, t, 'help', def.help + (x ? x.name + ' 平安無事。' : n.k === 'famine' ? '島民們撐過去了。' : '橋保住了。'));
    return { outcome: 'helped', thanks: thank(p, I, x || alive(I)[0], t, rnd) };
  }
  const table = def.ignore.map(([o, w]) => [o, o === 'die' ? w + n.sev * 15 : w]), o = pickW(table, R(rnd));
  const name = x ? x.name : '島民';
  switch (o) {
    case 'recover': case 'back': case 'calm': case 'endure': if (x) x.st = 'ok'; log(I, t, 'ignore', ({ recover: name + ' 自己慢慢好起來了。', back: name + ' 自己回到了家。', calm: '吵架的兩人自己和好了。', endure: '島民們勒緊肚子，撐過了這次。' })[o]); break;
    case 'worse': { if (x) { x.st = 'sick'; const m = { ...n, id: 'i' + (I.next = (I.next || 0) + 1), at: t, until: t + def.hours * HOUR, sev: n.sev + 1 }; I.incidents.push(m); log(I, t, 'incident', describe(I, m)); } break; }
    case 'weak': if (x) { x.st = 'hurt'; x.until = t + DAY; } log(I, t, 'ignore', name + ' 回來了，但受了傷，要休養一天。'); break;
    case 'gift': { if (x) x.st = 'ok'; const item = n.k === 'tengu' && rnd.int(0, 100) < 30 ? 'tenguFan' : n.k === 'kappa' && rnd.int(0, 100) < 30 ? 'kappaSpring' : null;
      if (item) { p.inventory = { ...p.inventory, [item]: (p.inventory[item] || 0) + 1 }; log(I, t, 'good', name + ' 平安回來了，還帶回妖怪送的「' + C.items[item] + '」！'); }
      else { log(I, t, 'ignore', name + ' 平安回來了。'); thank(p, I, x, t, rnd, 100); }
      break; }
    case 'burned': { const a = x && I.cells[x.home]; if (a) { a.o = 'ash'; delete a.home; x.home = -1; x.st = 'ok'; } log(I, t, 'ignore', name + ' 的小屋燒毀了，只能暫時借住別人家。'); break; }
    case 'broken': { const ids = I.link.seg.map((s, i) => s === 'b' ? i : -1).filter(i => i >= 0); for (let k = 0; k < Math.min(2, ids.length); k++) { const j = ids.splice(rnd.int(0, ids.length), 1)[0]; I.link.seg[j] = 'x'; } log(I, t, 'ignore', '木橋被暴風吹斷了，要修好才能再走到神社島。'); break; }
    case 'leave': { const okNow = alive(I).filter(z => z.st === 'ok'), y = n.k === 'quarrel' ? (rnd.int(0, 2) ? x : islander(I, n.with)) || x : okNow[rnd.int(0, okNow.length)]; if (y) { log(I, t, 'leave', y.name + ' 收拾行李，離開了第二島嶼。'); farewell(I, y, t, 'left'); } break; }
    case 'missing': if (x) { log(I, t, 'leave', name + ' 再也沒有回來……'); farewell(I, x, t, 'missing'); } break;
    case 'die': { const y = x || alive(I)[rnd.int(0, alive(I).length)]; if (y) { log(I, t, 'die', y.name + ' 離開了人世。島民們在海邊為他立了一座慰靈碑。'); farewell(I, y, t, 'died'); } break; }
  }
  return { outcome: o };
}

function step(p, t, rnd) {
  const I = p.isle2, people = alive(I);
  // Growth: a few cells a day, a little faster with more hands.
  I.grow = (I.grow || 0) + (GROW_PER_DAY + Math.floor(people.length / 3)) / 24;
  while (I.grow >= 1) { I.grow -= 1; if (growOne(I, rnd, t) < 0) { I.grow = 0; break; } }
  if (I.stock.length) { const keep = []; for (const s of I.stock) if (!placeBlock(I, s, -1, rnd, t)) keep.push(s); I.stock = keep; }
  for (const x of people) {
    if (x.st === 'hurt' && x.until && x.until <= t && !I.incidents.some(n => n.who === x.id)) { x.st = 'ok'; delete x.until; }
    if (x.home < 0) { const empty = I.cells.findIndex(a => a && a.o === 'hut' && !a.home), j = empty >= 0 ? empty : hutSpot(I, rnd); if (j >= 0) { x.home = j; I.cells[j].o = 'hut'; I.cells[j].home = x.id; log(I, t, 'place', x.name + ' 有了新的小屋。'); } }
    if (x.carry && x.back <= t) {
      const item = x.carry; delete x.carry; delete x.back;
      if (placeBlock(I, item, x.home, rnd, t)) log(I, t, 'place', x.name + ' 用帶回的「' + C.items[item] + '」' + (item === 'raise' ? '把島嶼擴大了一格。' : '建設了第二島嶼。'));
      else { if (I.stock.length < STOCK) I.stock.push(item); log(I, t, 'place', x.name + ' 帶回的「' + C.items[item] + '」暫時收進倉庫，等島嶼長大再用。'); }
    }
  }
  // Worship: islanders walk across once the islands are joined.
  const d = C.day(t); if (I.fday !== d) { I.fday = d; I.ffaith = 0; }
  if (linked(I)) {
    const came = []; let total = 0;
    for (const x of people) {
      if (x.st !== 'ok' || x.next > t || x.carry) continue;
      x.next = t + (5 + rnd.int(0, 5)) * HOUR;
      const g = Math.max(0, Math.min(KINDS[x.kind].gift + (rnd.int(0, 100) < 30 ? 1 : 0), FAITH_DAILY - I.ffaith));
      I.ffaith += g; total += g; x.visits++; x.faith += g; addFaith(p, g); came.push(x.name);
      if (I.take !== false && rnd.int(0, 100) < TAKE_CHANCE) {
        const inv = p.inventory || {}, likes = new Set(KINDS[x.kind].like), list = Object.keys(inv).filter(k => inv[k] > 0 && TAKEABLE.has(k)).map(k => [k, likes.has(k) || likes.has(k + '*') ? 4 : k === 'raise' ? 2 : 1]);
        if (list.length) { const k = pickW(list, R(rnd)); p.inventory = { ...inv, [k]: inv[k] - 1 }; x.carry = k; x.back = t + HOUR; log(I, t, 'take', x.name + ' 從你的背包帶走了 1 個「' + C.items[k] + '」，要拿回第二島嶼建設。'); }
      }
    }
    if (came.length) log(I, t, 'visit', came.join('、') + ' 走過來參拜' + (total ? '，+' + total + ' 信仰值。' : '（今天的參拜信仰值已滿）。'));
  }
  for (const n of [...I.incidents]) if (n.until <= t) settleIncident(p, I, n, false, t, rnd);
  const away = t - (I.seen || 0) > 12 * HOUR;
  if (people.length && I.incidents.length < OPEN_INCIDENTS && rnd.int(0, 1000) < (away ? 12 : 30)) newIncident(p, I, t, rnd);
  recruit(I, t, rnd);
  I.people = I.people.filter(y => y.st !== 'gone' || t - (y.gone || 0) < DAY);
}

// Advance the second island to `now`. Returns true when anything changed.
export function settle(p, now, rnd, seen = false) {
  const I = p.isle2; if (!I || !p.island) return false;
  if (!Array.isArray(I.cells) || I.cells.length !== M * M) { delete p.isle2; return true; }
  if (now - I.at > CATCH_UP) I.at = now - CATCH_UP;
  const before = I.at; syncLink(p);
  while (I.at + HOUR <= now) { I.at += HOUR; step(p, I.at, rnd); }
  if (seen) I.seen = now;
  if (I.at !== before) { I.rev = (I.rev || 0) + 1; return true; }
  return false;
}

export function build(p, kind, n) {
  const I = p.isle2; C.ensure(I, '還沒有第二島嶼'); C.ensure(kind === 'b' || kind === 'l', '只能搭木橋或填陸地');
  syncLink(p);
  const todo = I.link.seg.map((s, i) => s === 'b' || s === 'l' ? -1 : i).filter(i => i >= 0);
  C.ensure(todo.length, '兩座島已經連起來了');
  n = Math.max(1, Math.min(todo.length, Number.isInteger(n) ? n : 1));
  let built = 0, faith = 0, raise = 0;
  for (const i of todo.slice(0, n)) {
    if (kind === 'b') { if (p.faith < BRIDGE_COST) break; p.faith -= BRIDGE_COST; faith += BRIDGE_COST; }
    else if ((p.inventory?.raise || 0) > 0) { p.inventory = { ...p.inventory, raise: p.inventory.raise - 1 }; raise++; }
    else { if (p.faith < LAND_COST) break; p.faith -= LAND_COST; faith += LAND_COST; }
    I.link.seg[i] = kind; built++;
  }
  C.ensure(built, kind === 'b' ? '搭一格木橋需要 ' + BRIDGE_COST + ' 信仰值' : '填一格陸地需要 1 個升地方塊或 ' + LAND_COST + ' 信仰值');
  const done = linked(I);
  if (done) { for (const x of alive(I)) if (x.next < I.at) x.next = I.at + HOUR; log(I, I.at, 'build', '第二島嶼和神社島連起來了！島民可以走過來參拜了。'); }
  I.rev++;
  return { built, faith, raise, linked: done, left: I.link.seg.filter(s => s !== 'b' && s !== 'l').length };
}
export function decide(p, id, help, now, rnd) {
  const I = p.isle2; C.ensure(I, '還沒有第二島嶼');
  const n = I.incidents.find(m => m.id === id); C.ensure(n, '這件事已經過去了');
  if (help) { C.ensure(p.faith >= n.cost, '需要 ' + n.cost + ' 信仰值'); p.faith -= n.cost; }
  I._said = []; const r = settleIncident(p, I, n, help, now, rnd), said = I._said; delete I._said; I.rev++;
  return { ...r, k: n.k, cost: help ? n.cost : 0, text: said.join('') };
}
export function setTake(p, on) { const I = p.isle2; C.ensure(I, '還沒有第二島嶼'); I.take = !!on; I.rev++; return I.take; }

export function view(p, now) {
  const I = p.isle2; if (!I) return { isle2: null };
  const people = I.people.map(x => ({ id: x.id, kind: x.kind, kindName: KINDS[x.kind].name, name: x.name, st: x.st, home: x.home, visits: x.visits, faith: x.faith, carry: x.carry || null, why: x.why || null }));
  const perDay = GROW_PER_DAY + Math.floor(alive(I).length / 3);
  return {
    isle2: {
      v: 1, rev: I.rev, M, MID, GAP, row: I.row, cells: I.cells.map(a => a ? [a.h, a.t, a.o || '', a.home || a.name || ''] : 0), land: land(I), cap: cap(I),
      people, incidents: I.incidents.map(n => ({ id: n.id, k: n.k, name: INCIDENTS[n.k].name, who: n.who, with: n.with || null, text: describe(I, n), cost: n.cost, until: n.until })),
      link: { seg: I.link.seg, ex: I.link.ex, uw: I.link.uw, linked: linked(I) }, log: I.log.slice(-30), memorial: I.memorial, stock: I.stock, take: I.take !== false,
      growth: { perDay, progress: I.grow || 0, next: I.at + Math.ceil(Math.max(0, 1 - (I.grow || 0)) * 24 / perDay) * HOUR },
      today: I.fday === C.day(now) ? I.ffaith || 0 : 0, dailyFaith: FAITH_DAILY, bridgeCost: BRIDGE_COST, landCost: LAND_COST, takeChance: TAKE_CHANCE,
    },
  };
}

// Emulator tests only: index.js strips every _test field from real requests.
export function rewind(p, hours) {
  const I = p.isle2, d = Math.max(0, Math.min(24 * 30, Number(hours) || 0)) * HOUR; if (!I || !d) return;
  for (const k of ['at', 'made', 'lastArrive']) if (Number.isFinite(I[k])) I[k] -= d;
  for (const x of I.people) for (const k of ['since', 'next', 'back', 'until', 'gone']) if (Number.isFinite(x[k])) x[k] -= d;
  for (const n of I.incidents) { n.at -= d; n.until -= d; }
  for (const e of I.log) e.t -= d;
  I.fday = null;
}
export function forceIncident(p, k, now) {
  const I = p.isle2, def = INCIDENTS[k]; if (!I || !def) return;
  const ok = alive(I).filter(x => x.st === 'ok' && !I.incidents.some(n => n.who === x.id)), who = def.who ? ok[0] : null;
  if (def.who && !who) return;
  const n = { id: 'i' + (I.next = (I.next || 0) + 1), k, who: who?.id || null, at: now, until: now + def.hours * HOUR, cost: def.cost, sev: 0 };
  if (k === 'quarrel') { if (!ok[1]) return; n.with = ok[1].id; }
  if (who && ['lost', 'tengu', 'kappa', 'sea'].includes(k)) who.st = 'away'; else if (who && ['sick', 'hurt'].includes(k)) who.st = k;
  I.incidents.push(n); log(I, now, 'incident', describe(I, n)); I.rev++;
}
