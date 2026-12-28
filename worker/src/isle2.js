// 衛星島嶼 (v205 第二島嶼, v206 up to four islands with cores).
//
// Each island sits off one side of the shrine island (東 E, 西 W, 南 S, 北 N) around a core device that grows the land
// a little every day. The island's core (cores.js) decides what grows on new land, and the blocks that appear decide
// which islanders move in. A new core can also be installed into an existing island: the old core returns to the bag
// and the island slowly turns into the new kind, outward from its core. The player never places blocks there; they
// build a bridge or a land causeway to the shrine island. Once joined, islanders walk over to worship and sometimes
// carry a block home from the player's bag. Islanders run into trouble: pay faith to help, or let it be.
//
// Every island is laid out in its own frame, as if it lay east of the shrine island; SIDES turns that frame into
// shrine-island grid coordinates. Everything advances in one-hour steps, at most seven days at a time.
import * as C from './core.js';
import * as FK from './folk.js';
import * as BD from './bonds.js';
import * as NM from './names.js';
import { CORES, NATURAL, take as takeCore, give as giveCore } from './cores.js';

export const M = 15, MID = 7, GAP = 3, LAND_R = 7.2, MAX_ISLES = 4;
const HOUR = 3600000, DAY = 24 * HOUR, CATCH_UP = 7 * DAY, LOG = 40, MEMORIAL = 16, STOCK = 20;
export const BRIDGE_COST = 20, LAND_COST = 50, POP_CAP = 12, FAITH_DAILY = 60, FAITH_EXTRA = 30, TAKE_CHANCE = 30, GROW_PER_DAY = 3, OPEN_INCIDENTS = 2, SHIFT_PER_HOUR = 2;
export const SIDE_NAMES = { E: '東', W: '西', S: '南', N: '北' };
// v207: link styles. Wood and rope bridges can be broken by storms (and islanders can fall off them); the rest never break.
export const LINKS = {
  p: { name: '繩索吊橋', cost: 12, breaks: true, blurb: '最便宜，晃得厲害，颳暴風時容易斷，也比較容易有人落海' },
  b: { name: '木橋', cost: 20, breaks: true, blurb: '便宜耐用，颳暴風時可能被吹斷' },
  s: { name: '石橋', cost: 40, blurb: '厚實的石板橋，永遠不會壞' },
  r: { name: '朱紅太鼓橋', cost: 45, blurb: '神社風格的朱紅拱橋，永遠不會壞' },
  g: { name: '玻璃光橋', cost: 60, blurb: '夜裡會發光的玻璃橋，永遠不會壞' },
  l: { name: '陸地', cost: 50, raise: true, blurb: '用升地方塊填出的陸路（沒有時付信仰值），永遠不會壞' },
};
const BUILT = new Set(Object.keys(LINKS)), breaks = s => !!LINKS[s]?.breaks;
const N = C.N;
export const SIDES = { E: (x, z) => [x, z], W: (x, z) => [N - 1 - x, N - 1 - z], S: (x, z) => [N - 1 - z, x], N: (x, z) => [z, N - 1 - x] };
const at = (u, v) => v * M + u, inside = (u, v) => u >= 0 && v >= 0 && u < M && v < M;
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const dist = i => Math.hypot(i % M - MID, Math.floor(i / M) - MID);

// Which blocks draw which islanders. Terrain counts with a '*': rice paddies and ponds.
export const KINDS = {
  farmer: { name: '農夫', like: ['rice*', 'scarecrow', 'waterwheel', 'well', 'windmill', 'palm', 'cactus'], gift: 2, names: ['阿稻', '田吉', '秋穗', '米助', '禾子', '豐作'] },
  fisher: { name: '漁夫', like: ['pier', 'water*', 'waterwheel', 'reeds', 'lotus', 'fishRack', 'coral', 'shell', 'starfish', 'seaGrass'], gift: 2, names: ['阿海', '浪助', '潮音', '漁太', '小鰹', '汐見'] },
  woodcutter: { name: '樵夫', like: ['tree', 'pine', 'bamboo', 'maple', 'ginkgo', 'willow', 'deadTree', 'palm'], gift: 2, names: ['阿松', '木助', '竹丸', '杉作', '樵吉', '楓太'] },
  gardener: { name: '花匠', like: ['flower', 'sakura', 'hydrangea', 'iris', 'camellia', 'wisteria', 'sunflower', 'lavender', 'cosmos', 'shroomCluster', 'fairyRing', 'candyTree', 'cloudPuff', 'seaGrass', 'cactus'], gift: 3, names: ['花子', '小菊', '櫻音', '藤乃', '蘭丸', '椿'] },
  mason: { name: '石匠', like: ['rock', 'stonewall', 'lamp', 'jizo', 'zen', 'crystal', 'geode', 'crystalSpire', 'hokora', 'moonStone'], gift: 3, names: ['石松', '岩吉', '砂丸', '石子', '磐太', '玉石'] },
  merchant: { name: '商人', like: ['shop', 'stall', 'jfstall', 'chochin', 'maneki', 'jflantern', 'ramen', 'vending', 'tent', 'jars', 'lollipop', 'cupcake'], gift: 4, names: ['金助', '錢丸', '商吉', '福太', '阿市', '千兩'] },
  teamaster: { name: '茶師', like: ['teahouse', 'bench', 'windbell', 'takeakari', 'cupcake', 'tent'], gift: 4, names: ['茶々', '抹茶丸', '煎助', '露子', '玉露', '若葉'] },
  yumori: { name: '湯守', like: ['onsen', 'yuya', 'ashiyu', 'shell', 'coral'], gift: 4, names: ['湯太', '泉子', '溫吉', '阿湯', '霧丸', '白湯'] },
  apprentice: { name: '見習巫女', like: ['torii', 'ema', 'saisen', 'komainu', 'fox', 'basin', 'bell', 'omamori', 'shimenawa', 'ryubasin', 'senbon', 'starLamp', 'hokora', 'wisp', 'fairyRing'], gift: 5, names: ['小鈴', '御幸', '千早', '神樂', '鈴音', '巫子'] },
  monk: { name: '修行僧', like: ['pagoda', 'kagura', 'bell', 'zen', 'jizo', 'taiko', 'hokora', 'wisp', 'ghostLantern', 'moonStone', 'telescope'], gift: 5, names: ['了然', '慧心', '覺明', '靜心', '空雲', '圓海'] },
  child: { name: '孩童', like: ['daruma', 'tanuki', 'snowman', 'giftbox', 'candycane', 'maneki', 'bonfire', 'koinobori', 'kagamimochi', 'catTower', 'lollipop', 'gumdrops', 'cupcake', 'shroomHouse', 'shroomGiant', 'starfish', 'ghostLantern'], gift: 1, names: ['小丸', '阿福', '豆太', '小梅', '團子', '小桃'] },
  engineer: { name: '機工', like: ['holotree', 'holoflower', 'holosign', 'cybercity', 'cybershop', 'vending', 'busstop', 'postbox', 'crystalSpire', 'telescope', 'starLamp'], gift: 4, names: ['零號', '電助', '光子', '晶太', '阿光', '迴路'] },
};
const BIG = new Set(['waterwheel', 'teahouse', 'pagoda', 'kagura', 'yuya', 'onsen', 'shop', 'stall', 'cybercity', 'cybershop', 'windmill', 'senbon', 'shinme', 'ramen', 'shroomGiant', 'shroomHouse', 'tent', 'crystalSpire', 'telescope']);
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
  homesick: { name: '想離開島嶼', who: true, cost: 20, hours: 12, help: '陪著聊了一整夜，', ignore: [['stay', 45], ['leave', 55]] },
  famine: { name: '糧食短缺', who: false, cost: 50, hours: 16, help: '送去了米糧，', ignore: [['endure', 55], ['leave', 30], ['die', 15]] },
  storm: { name: '暴風吹壞橋', who: false, cost: 30, hours: 6, help: '連夜加固了橋，', ignore: [['broken', 100]] },
  // v221: a shark closes in on someone at the water's edge.
  shark: { name: '鯊魚逼近', who: true, cost: 35, hours: 2, help: '敲響警鐘把人叫回岸上，', ignore: [['back', 50], ['weak', 15], ['eaten', 35]] },
  // v228: a visiting deity, angered by a failed parley, strikes an islander down. It never happens by itself.
  wrath: { name: '神怒降災', who: true, cost: 45, hours: 6, help: '主神出面賠罪、獻上供品，', ignore: [['recover', 40], ['weak', 30], ['die', 30]] },
};
// v325 親自幫忙: the player's avatar can see to every one of these in person. It costs no faith, pays a little, and is remembered more
// fondly than help that was paid for. Setting out keeps the matter open while one is on the way.
export const HAND = {
  sick: [12, '你採來藥草，一口一口餵了下去，'], hurt: [10, '你包好了傷口，一路扶著回家，'], lost: [12, '你在霧裡找到了人，一起走了回來，'], sea: [14, '你拋出繩子，把人從海裡拉了上來，'],
  fire: [14, '你提著水桶來回跑，把火撲滅了，'], tengu: [16, '你端著供品上去，向天狗把人要了回來，'], kappa: [12, '你和河童比相撲，把牠推進了水裡，'], quarrel: [8, '你聽兩個人把話說完，讓他們握了手，'],
  homesick: [10, '你陪著看了好久的海，'], famine: [16, '你一袋一袋把米扛來，煮了一大鍋粥，'], storm: [16, '你頂著風雨，把橋板一塊塊釘牢，'], shark: [14, '你敲響警鐘，把人叫回了岸上，'], wrath: [18, '你求來御札，貼在了床邊，'],
};
const HAND_TIME = 15 * 60000, HAND_MIN = 5000;
export const SHARKS = { goblin: '哥布林鯊', megalodon: '巨齒鯊' }, SHARK_BIG = 35, BLOOD_DAYS = 2;

// v210 島民生活: every islander has a mood, grows from child to adult to elder, makes friends and may marry, gets
// better at their trade the more they worship, and now and then wishes for a block from the player's bag.
export const GROW_UP = 3 * DAY, ELDER_DAYS = 12, WISH_HOURS = 24, WISH_OPEN = 2, WISH_FAITH = 10, MASTER_FAITH = 4, MASTER_MAX = 6, FEST_HOURS = 6, FEST_EVERY = 4 * DAY;
export const RANKS = [{ n: 0, name: '新手', gift: 0 }, { n: 10, name: '熟練', gift: 1 }, { n: 30, name: '名人', gift: 2 }];
export const STAGES = { child: '孩童', adult: '壯年', elder: '長老' };
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export function rank(x) { let r = 0; if (x.kind !== 'child') RANKS.forEach((k, i) => { if ((x.visits || 0) >= k.n) r = i; }); return r; }
function lived(x, t) { return (t - (x.adult || x.since || t)) / DAY; }
export function stage(x, t) { return x.kind === 'child' ? 'child' : Number.isFinite(x.span) && lived(x, t) >= x.span - ELDER_DAYS ? 'elder' : 'adult'; }
export function moodName(m) { return m >= 80 ? '開心' : m >= 45 ? '平穩' : m >= 25 ? '悶悶不樂' : '想離開'; }
function cheer(x, n) { if (x && x.st !== 'gone') x.mood = clamp((Number.isFinite(x.mood) ? x.mood : 60) + n, 0, 100); }
// Islanders from before v210 get a mood and a lifespan the first time they are looked at.
function life(x, t, rnd) {
  if (!Number.isFinite(x.mood)) x.mood = 60;
  if (x.kind !== 'child' && !Number.isFinite(x.span)) x.span = Math.floor(lived(x, t)) + 30 + rnd.int(0, 31);
}
const tieKey = (a, b) => a < b ? a + '|' + b : b + '|' + a;
function tie(I, a, b) { return (I.ties || {})[tieKey(a, b)] || 0; }
function strain(I, a, b, n) { if (!a || !b || a === b) return 0; const T = I.ties ||= {}, k = tieKey(a, b); return T[k] = clamp((T[k] || 0) + n, -50, 100); }
const kin = (a, b) => (a.parents || []).includes(b.id) || (b.parents || []).includes(a.id) || (!!a.parents && !!b.parents && a.parents.some(i => b.parents.includes(i)));

// v212 貓島: an island grown by a cat core fills up with cats. They can be petted once a day each.
export const CAT_MAX = 10, CAT_HOURS = 8, PET_FAITH_DAILY = 12, PET_GIFT_EVERY = 5;
const CAT_NAMES = ['墨丸', '小福', '三色', '炭糰', '花捲', '麻糬', '饅頭', '小虎', '阿橘', '豆腐', '雪球', '栗子', '海苔', '芝麻', '布丁', '奶茶', '年糕', '小判', '鈴鐺', '竹輪', '鰹節', '小梅', '團子', '柚子', '可樂餅', '銅鑼燒'];
const PURR = [' 呼嚕呼嚕地蹭了蹭你的手。', ' 瞇起眼睛，翻出了肚子。', ' 用頭頂了頂你，尾巴豎得高高的。', ' 喵了一聲，繞著你轉了一圈。', ' 伸了個大大的懶腰，靠在你腳邊。'];

function R(rnd) { return rnd.int(0, 1000000) / 1000000; }
function pickW(list, r) { let x = r * list.reduce((n, [, w]) => n + w, 0); for (const [k, w] of list) { x -= w; if (x < 0) return k; } return list[0][0]; }
function land(I) { let n = 0; for (const a of I.cells) if (a) n++; return n; }
function alive(I) { return I.people.filter(x => x.st !== 'gone'); }
function shore(I, i) { const u = i % M, v = Math.floor(i / M); return NB.some(([du, dv]) => !inside(u + du, v + dv) || !I.cells[at(u + du, v + dv)]); }
function free(I, i) { const a = I.cells[i]; return !!a && !a.o && (a.t === 'grass' || a.t === 'path'); }
// v323: houses stand on open ground. A cell is a pit when the land is higher on two sides or more, or on every side where there
// is land; a house that ends up in one, or already stands in one, is given higher ground.
const HOMES = new Set(['hut', 'folk', 'teahouse', 'pagoda', 'castle', 'kagura', 'shop', 'stall', 'ramen', 'cybercity', 'cybershop', 'windmill', 'tent', 'shroomHouse', 'yuya']);
function higher(I, i) { const u = i % M, v = Math.floor(i / M), h = I.cells[i].h; return NB.map(([du, dv]) => { const b = inside(u + du, v + dv) && I.cells[at(u + du, v + dv)]; return b ? (b.h > h ? 1 : 0) : -1; }); }
function pit(I, i) { const n = higher(I, i), up = n.filter(x => x > 0).length; return up > 1 || up > 0 && !n.includes(0); }
// The ground beside it comes up too where the step would be too high to walk.
function lift(I, i) {
  const a = I.cells[i], h = a.h, u = i % M, v = Math.floor(i / M); while (a.h < 3 && pit(I, i)) a.h++;
  if (a.h !== h) for (const [du, dv] of NB) { const b = inside(u + du, v + dv) && I.cells[at(u + du, v + dv)]; if (b && b.h < a.h - 1) b.h = a.h - 1; }
  return a.h !== h;
}
function liftHomes(I) { let n = 0; for (let k = 0, m = 1; m && k < 4; k++) { m = 0; for (let i = 0; i < I.cells.length; i++) if (HOMES.has(I.cells[i]?.o) && lift(I, i)) m++; n += m; } return n; }
function log(I, t, k, text) { if (I._said) I._said.push(text); I.log.push({ t, k, text }); while (I.log.length > LOG) { const v = I.log.filter(e => e.k === 'visit').length > LOG / 3 ? I.log.findIndex(e => e.k === 'visit') : 0; I.log.splice(v, 1); } } // everyday visits make way first, so the bigger events stay readable
export function cap(I) { return Math.min(POP_CAP, 1 + Math.floor(land(I) / 7)); }
export function addFaith(p, n) { p.faith = Math.min(C.MAX_FAITH ?? 1000000, p.faith + n); }
function core(I) { return CORES[I.type] || CORES.meadow; }
// v207 泡湯: a hot spring on the island itself, or on the shrine island once the two are joined.
const BATHS = new Set(['onsen', 'yuya', 'ashiyu']);
export function hasBath(p, I) { return I.cells.some(a => a && BATHS.has(a.o)) || (!!travelMode(p, I) && (p.island?.tiles || []).some(a => a && (BATHS.has(a.o) || (a.hs && a.t === 'water')))); }
const bathed = (x, t) => !!x && Number.isFinite(x.bath) && t - x.bath < DAY;
export function catCap(I) { return I.type === 'cat' ? Math.min(CAT_MAX, 2 + Math.floor(land(I) / 6)) : 0; }
function newCat(p, I, t, rnd) {
  const used = new Set(isles(p).flatMap(J => (J.cats || []).map(c => c.name))), pool = CAT_NAMES.filter(n => !used.has(n));
  const c = { id: nextId(I, 'c'), name: pool.length ? pool[rnd.int(0, pool.length)] : CAT_NAMES[rnd.int(0, CAT_NAMES.length)] + ((I.cats || []).length + 1), seed: rnd.int(1, 999999), at: t };
  (I.cats ||= []).push(c); I.lastCat = t; return c;
}
// Cats drift in as the island grows; if the core is swapped for another kind they slowly wander off.
function catLife(p, I, t, rnd) {
  const n = I.cats?.length || 0, want = catCap(I); if (!n && !want) return;
  if (n < want && t - (I.lastCat || 0) >= CAT_HOURS * HOUR) { const c = newCat(p, I, t, rnd); log(I, t, 'cat', '一隻貓咪「' + c.name + '」在' + islandName(I) + '住了下來。'); }
  else if (n > want && t - (I.lastCat || 0) >= 12 * HOUR) { const c = I.cats.shift(); I.lastCat = t; log(I, t, 'cat', '貓咪「' + c.name + '」離開了' + islandName(I) + '。'); }
}
export function pet(p, side, id, now, rnd) {
  const I = bySide(p, side); C.ensure(I, '那裡還沒有島'); const c = (I.cats || []).find(x => x.id === id); C.ensure(c, '這隻貓咪已經不在島上了');
  const d = C.day(now); C.ensure(c.pet !== d, c.name + ' 今天已經被摸夠了，明天再來吧');
  c.pet = d; c.pets = (c.pets || 0) + 1;
  if (!p.catFaith || p.catFaith.day !== d) p.catFaith = { day: d, n: 0 };
  const faith = p.catFaith.n < PET_FAITH_DAILY ? 1 : 0; p.catFaith.n += faith; addFaith(p, faith);
  let gift = null, text = c.name + PURR[rnd.int(0, PURR.length)];
  if (c.pets % PET_GIFT_EVERY === 0) {
    const pool = C.pools[0].items.filter(k => Object.hasOwn(C.items, k)); gift = pool[rnd.int(0, pool.length)];
    p.inventory = { ...p.inventory, [gift]: (p.inventory?.[gift] || 0) + 1 }; text += '然後叼來一個「' + C.items[gift] + '」放在你面前。';
    log(I, now, 'cat', '貓咪「' + c.name + '」叼來一個「' + C.items[gift] + '」送你，已放進背包。');
  }
  I.rev++;
  return { side, id, name: c.name, faith, gift, pets: c.pets, today: p.catFaith.n, limit: PET_FAITH_DAILY, text };
}
// v333: somebody else's cats can be stroked as well. The first time with each cat on a day gives a point of faith to whoever strokes
// it (up to PET_GUEST_DAILY a day); its owner gets one for every guest who came to the cats that day.
export const PET_GUEST_DAILY = 10, PET_HOST_DAILY = 5;
export function petGuest(p, host, side, id, now) {
  let name = ''; if (side) { const I = bySide(host, side), c = (I?.cats || []).find(x => x.id === id); C.ensure(c, '這隻貓咪已經不在島上了'); name = c.name; } else C.ensure(/^[\w:.~-]{1,48}$/.test(id), '找不到這隻貓咪');
  const d = C.day(now), k = host.uid + '|' + side + '|' + id; if (!p.catOut || p.catOut.day !== d) p.catOut = { day: d, n: 0, keys: [] };
  const again = p.catOut.keys.includes(k), faith = !again && p.catOut.n < PET_GUEST_DAILY ? 1 : 0; if (!again && p.catOut.keys.length < 60) p.catOut.keys.push(k); p.catOut.n += faith; addFaith(p, faith);
  if (!host.catFans || host.catFans.day !== d) host.catFans = { day: d, who: [] };
  const first = !host.catFans.who.includes(p.uid) && host.catFans.who.length < 40; if (first) { host.catFans.who.push(p.uid); if (host.catFans.who.length <= PET_HOST_DAILY) addFaith(host, 1); }
  return { side, id, name, faith, again, first, today: p.catOut.n, limit: PET_GUEST_DAILY };
}
export function islandName(I) { return NM.shown(I.nm, core(I).isle) + '（' + SIDE_NAMES[I.side] + '）'; }
// v355 島名 (names.js): what there is to call this island after, and how much each of these says about it.
function nameCands(p, I, t) {
  const L = [], people = alive(I), n = people.length, add = (...a) => L.push(NM.cand(...a)), age = Math.floor((t - (I.made || t)) / DAY), F = I.folk, now = I.nm?.k;
  const first = people.slice().sort((a, b) => a.since - b.since)[0]; if (first) add(first.name + '的島', 'founder', 'founder', age < 6 ? 6 : 3, { a: first.name });
  const by = {}; for (const x of people) by[x.kind] = (by[x.kind] || 0) + 1; const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0]; if (top && top[1] >= 2 && NM.KIND[top[0]]) add(NM.KIND[top[0]], 'kind:' + top[0], 'kind', 4.5 + top[1] / n * 6, { a: KINDS[top[0]].name });
  if (F?.k && NM.BELIEF[F.k]) { const s = F.stage || 0, tier = s >= 4 ? 2 : s >= 2 ? 1 : 0; add(NM.BELIEF[F.k][tier], 'belief:' + F.k, 'belief' + tier, 7 + s * 1.8 + (now === 'belief:' + F.k ? 4 : 0), { a: F.name }); }
  for (const [i, r] of (F?.rites || []).entries()) if ((F.held || 0) >= 8 && NM.RITE[r]) add(NM.RITE[r], 'rite:' + r, 'rite', 8 - i + Math.min(4, F.held / 15), { a: FK.RITES[r].name });
  for (const e of F?.recent || []) { const E = NM.EVENT[e.ev]; if (E && t - e.t < 3 * DAY) add(E[0], 'ev:' + e.ev, 'ev:' + e.ev, E[2] + 1.5 - (t - e.t) / DAY * 1.6, e.who ? { a: e.who } : {}); }
  if ((I.cats || []).length >= Math.max(4, n * .7)) add(NM.MISC.cats, 'cats', 'cats', 8.5);
  const a = people.find(x => x.mate && islander(I, x.mate)); if (a) add(NM.MISC.love, 'love', 'love', 6.5, { a: a.name, b: islander(I, a.mate).name });
  if (people.filter(x => stage(x, t) === 'elder').length >= 3) add(NM.MISC.elder, 'elder', 'elder', 7.5); if (land(I) >= 75) add(NM.MISC.big, 'big', 'big', 7.5); if (I.cells.some(c => c && BATHS.has(c.o))) add(NM.MISC.bath, 'bath', 'bath', 6);
  if (age >= 7 && age < 9) add(NM.MISC.week, 'age', 'age', 8, { c: 7 }); if (age >= 30 && age < 34) add(NM.MISC.month, 'age', 'age', 12, { c: 30 }); if (age >= 100 && age < 106) add(NM.MISC.hundred, 'age', 'age', 15, { c: 100 });
  return L;
}
const nameEnv = (p, I, t, o = {}) => ({ base: core(I).isle, side: I.side, since: I.made || t, folk: alive(I).filter(x => x.st === 'ok').length >= 2, cands: () => nameCands(p, I, t), used: NM.usedBy(p, I), log: s => log(I, t, 'name', s), named: n => FK.note(I, t, 'name', n), ...o });
function nameFirst(p, I, t) { // an island from before v355 has been called other things already
  const o = nameEnv(p, I, t), L = nameCands(p, I, t), pick = k => L.find(x => x.k.startsWith(k)); I.nm = { hist: [], at0: o.since }; if (!o.folk) return;
  NM.backfill(I, t, o, [pick('founder'), pick('kind'), pick('belief')].filter(Boolean)); NM.tick(I, t, { ...o, direct: true });
}
export function nameIsle(p, side, d, now) { const I = bySide(p, side); C.ensure(I, '那裡還沒有島'); const r = NM.answer(I, d, now, nameEnv(p, I, now)); if (d.do !== 'free') for (const x of alive(I)) cheer(x, d.do === 'ok' ? 3 : 1); I.rev++; return { side, ...r }; }

// The list of islands; v205 kept a single one in p.isle2.
export function isles(p) {
  if (p.isle2) { const I = p.isle2; delete p.isle2; I.side = 'E'; I.type = 'meadow'; for (const a of I.cells) if (a) a.b = 'meadow'; p.isles = [I, ...(p.isles || [])]; }
  return p.isles ||= [];
}
export function bySide(p, side) { return isles(p).find(I => I.side === side); }

// The link runs along one row of the island's frame, from the shrine island's land, across the gap, to the island's
// land on its core row. The island is placed so that its core row lines up with that row.
function mainAt(island, side, lx, lz) { if (lx < 0 || lz < 0 || lx >= N || lz >= N) return null; const [x, z] = SIDES[side](lx, lz); return island?.tiles?.[z * N + x] || null; }
function mainEdge(island, side, row) { let ex = -1; for (let x = 0; x < N; x++) { const a = mainAt(island, side, x, row); if (a && a.h > 0 && !a.u) ex = x; } return ex; }
function plainSea(a) { return a && !a.h && !a.o && !a.r && !a.ur && !a.u && !a.b && !a.c && !a.l && !a.f; }
// v231: rows 2–18 may carry a lane (a 海底神社 island has land only near its corners), but the middle ones are preferred.
const ROWS = Array.from({ length: 17 }, (_, i) => i + 2);
// What a lane along row z would run over after leaving the shrine island: sea works it would cross, and those beside it.
function laneCost(island, side, z) {
  const ex = mainEdge(island, side, z); if (ex < 0) return null;
  let cross = 0, beside = 0;
  for (let x = ex + 1; x < N; x++) {
    if (!plainSea(mainAt(island, side, x, z))) cross++;
    for (const d of [-1, 1]) { const b = mainAt(island, side, x, z + d); if (b && !b.h && (b.u || b.ur || b.r || b.o)) beside++; }
  }
  return { ex, cross, beside };
}
function pickRow(island, side) {
  let best = 10, score = -Infinity;
  for (const z of ROWS) {
    const c = laneCost(island, side, z); if (!c) continue;
    const s = c.ex * 2 + (c.cross ? 0 : 20) - c.cross * 40 - c.beside * 6 - Math.abs(z - 10) * 1.5 - (z < 6 || z > 14 ? 30 : 0);
    if (s > score) { score = s; best = z; }
  }
  return best;
}
// An existing isle whose lane has no land to start from, or runs over sea works, moves to the clearest lane on its side.
// Bridge sections already built go with it.
function reRow(p, I) {
  const now = laneCost(p.island, I.side, I.row);
  if (now && !now.cross) return false;
  const z = pickRow(p.island, I.side), c = laneCost(p.island, I.side, z);
  if (!c || z === I.row || now && c.cross >= now.cross) return false;
  const built = (I.link?.seg || []).filter(s => BUILT.has(s));
  I.row = z; I.link = { seg: [], own: I.link?.own }; syncLink(p, I);
  for (let i = 0; i < Math.min(built.length, I.link.seg.length); i++) I.link.seg[i] = built[i];
  I.rev = (I.rev || 0) + 1;
  log(I, I.at, 'build', islandName(I) + '移到了一條開闊的水道，不再擋住海底設施；已經搭好的橋也一起搬了過來。');
  return true;
}
function westLand(I) { let u = MID; for (let k = 1; k <= MID; k++) { if (I.cells[at(MID - k, MID)]) u = MID - k; else break; } return u; }
function syncLink(p, I) {
  const L = I.link, ex = Math.max(0, mainEdge(p.island, I.side, I.row)), uw = westLand(I);
  if (!Number.isInteger(L.ex)) { L.ex = ex; L.uw = uw; L.seg = Array((N - 1 - ex) + GAP + uw).fill(''); return; }
  if (ex > L.ex) L.seg.splice(0, Math.min(L.seg.length, ex - L.ex)); else if (ex < L.ex) L.seg.unshift(...Array(L.ex - ex).fill(''));
  if (uw < L.uw) L.seg.splice(Math.max(0, L.seg.length - (L.uw - uw))); else if (uw > L.uw) L.seg.push(...Array(uw - L.uw).fill(''));
  L.ex = ex; L.uw = uw;
}
export function linked(I) { return I.link.seg.every(s => BUILT.has(s)); }
// v209 交通: with a pier or harbour on the shrine island islanders can come by boat, and with a sea train or seabed
// metro they can ride the train. Either way they no longer need a finished bridge.
const BOATS = new Set(['pier', 'harbor', 'skyport']);
// v296 搭乘: 'auto' (the default) lets islanders take turns with every way there is; a seaplane joins in as soon as the
// island can be reached at all, and needs no airfield because it lands on the sea.
export const TRAVEL = { auto: '輪流搭乘各種交通工具', walk: '步行過橋', boat: '搭船', train: '搭列車', plane: '搭飛機' };
export function transports(p, I) {
  const t = p.island?.tiles || [], boat = t.some(a => a && BOATS.has(a.o)), train = t.some(a => a && (a.r || a.ur));
  return { boat, train, plane: !!I && (boat || train || linked(I)) };
}
const travelOf = I => Object.hasOwn(TRAVEL, I.travel || '') ? I.travel : 'auto';
// Every way islanders use right now ([] when they cannot reach the shrine island at all). With a railcar on the link
// nobody walks it.
export function travelWays(p, I) {
  const T = transports(p, I), k = travelOf(I);
  if (k !== 'auto' && k !== 'walk' && T[k]) return [k];
  if (k !== 'auto') return linked(I) ? ['walk'] : [];
  return [T.train ? 'train' : linked(I) ? 'walk' : '', T.boat ? 'boat' : '', T.plane ? 'plane' : ''].filter(Boolean);
}
// The main one of them: '' when there is none.
export function travelMode(p, I) { return travelWays(p, I)[0] || ''; }
export function setTravel(p, side, mode) {
  const I = bySide(p, side); C.ensure(I, '那裡還沒有島'); C.ensure(Object.hasOwn(TRAVEL, mode), '沒有這種交通方式');
  const T = transports(p, I); C.ensure(mode !== 'boat' || T.boat, '神社島上要先有碼頭或港口'); C.ensure(mode !== 'train' || T.train, '神社島上要先有海上列車或海底列車'); C.ensure(mode !== 'plane' || T.plane, '要先蓋好橋，或神社島有碼頭、港口、列車，飛機才會開航');
  const before = travelMode(p, I); I.travel = mode; I.rev++;
  const now = travelMode(p, I);
  if (now && !before) for (const x of alive(I)) if (x.next < I.at) x.next = I.at + HOUR;
  if (mode !== 'walk') log(I, I.at, 'build', islandName(I) + '的島民開始' + TRAVEL[mode] + '往來神社島' + (before ? '。' : '，不用等橋蓋好就能來參拜了。'));
  return { side, travel: mode, mode: now };
}
// Sides whose edge of the shrine island has land to start a link from.
export function freeSides(p) { const used = new Set(isles(p).map(I => I.side)); return Object.keys(SIDES).filter(s => !used.has(s) && ROWS.some(z => mainEdge(p.island, s, z) >= 0)); }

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
  I.cells[best] = { h, t: dist(best) <= 1.01 ? 'path' : 'grass', b: I.type };
  for (const [du, dv] of NB) { const j = inside(u + du, v + dv) ? at(u + du, v + dv) : -1; if (j >= 0 && HOMES.has(I.cells[j]?.o)) lift(I, j); }
  if (why === 'core') seed(I, best, rnd); I.born = (I.born || 0) + 1; if (HOMES.has(I.cells[best].o)) lift(I, best);
  return best;
}
function seed(I, i, rnd) {
  const c = core(I), r = R(rnd); if (r < c.empty) return;
  let k = pickW(r < c.empty + (1 - c.empty) * (1 - c.find) ? c.nature : c.finds, R(rnd));
  if (k === 'pier' && !shore(I, i)) k = pickW(c.nature, R(rnd));
  if (k === 'pier' && !shore(I, i)) return;
  const a = I.cells[i];
  if (k.endsWith('*')) a.t = k.slice(0, -1); else a.o = k;
}
// A newly installed core reshapes the island a couple of cells an hour, spreading out from the core.
function reshape(I, rnd) {
  const todo = I.cells.map((a, i) => a && a.b !== I.type ? i : -1).filter(i => i >= 0).sort((a, b) => dist(a) - dist(b));
  for (const i of todo.slice(0, SHIFT_PER_HOUR)) {
    const a = I.cells[i]; a.b = I.type;
    if (a.o === 'core' || a.o === 'hut' || a.o === 'grave' || a.o === 'ash') continue;
    if (a.o && !NATURAL.has(a.o)) continue;
    delete a.o; if (a.t === 'water' || a.t === 'rice') a.t = dist(i) <= 1.01 ? 'path' : 'grass';
    if (dist(i) > 1.01) seed(I, i, rnd);
  }
  if (todo.length && todo.length <= SHIFT_PER_HOUR) log(I, I.at, 'core', islandName(I) + '完全變成了新的樣貌。');
}
// Put a carried block on the island. Returns true when it found a place.
function placeBlock(I, item, near, rnd, t) {
  if (item === 'raise') return growOne(I, rnd, t, 'raise') >= 0;
  const cells = I.cells.map((a, i) => i).filter(i => I.cells[i] && I.cells[i].o !== 'core');
  const d = i => near >= 0 ? Math.hypot(i % M - near % M, Math.floor(i / M) - Math.floor(near / M)) : dist(i);
  const order = cells.sort((a, b) => d(a) - d(b) + (R(rnd) - .5) * 1.5);
  if (TERRAIN.has(item)) { const i = order.find(i => !I.cells[i].o && I.cells[i].t !== item && dist(i) > 1.01); if (i === undefined) return false; I.cells[i].t = item; return true; }
  const fits = i => free(I, i) && dist(i) > 1.01 && (item !== 'pier' || shore(I, i)), home = HOMES.has(item), i = order.find(i => fits(i) && !byAltar(I, i) && !(home && pit(I, i))) ?? order.find(i => fits(i) && !byAltar(I, i)) ?? order.find(fits);
  if (i === undefined) return false;
  I.cells[i].o = item; if (home) lift(I, i); return true;
}

function score(I, kind) {
  let s = 0;
  for (const a of I.cells) { if (!a) continue; for (const l of KINDS[kind].like) { if (l.endsWith('*') ? a.t === l.slice(0, -1) : a.o === l) s += BIG.has(a.o) ? 2 : 1; } }
  return s;
}
function hutSpot(I, rnd) {
  // near the core, and rather on level ground than at the foot of a slope
  const list = I.cells.map((a, i) => i).filter(i => free(I, i) && dist(i) > 1.01), low = new Map(list.map(i => [i, pit(I, i) ? 9 : higher(I, i).filter(x => x > 0).length * .9]));
  list.sort((a, b) => dist(a) + low.get(a) - dist(b) - low.get(b) + (R(rnd) - .5) * 2.2);
  return list.find(i => !byAltar(I, i)) ?? list[0] ?? -1;
}
function nameFor(p, kind, rnd) {
  const used = new Set(isles(p).flatMap(I => alive(I).map(x => x.name))), pool = KINDS[kind].names.filter(n => !used.has(n));
  return pool.length ? pool[rnd.int(0, pool.length)] : KINDS[kind].names[rnd.int(0, KINDS[kind].names.length)] + (used.size + 1);
}
function nextId(I, pre) { return I.side + pre + (I.next = (I.next || 0) + 1); }
function arrive(p, I, kind, t, rnd, why) { // why === false: no arrival line (a birth writes its own)
  const empty = I.cells.findIndex(a => a && a.o === 'hut' && !a.home), home = empty >= 0 ? empty : hutSpot(I, rnd);
  if (home < 0) return null;
  const x = { id: nextId(I, 'n'), kind, name: nameFor(p, kind, rnd), st: 'ok', home, since: t, next: t + (2 + rnd.int(0, 5)) * HOUR, visits: 0, faith: 0, mood: 60 };
  life(x, t, rnd);
  I.cells[home].o = 'hut'; I.cells[home].home = x.id; lift(I, home);
  I.people.push(x); I.lastArrive = t;
  if (why !== false) log(I, t, 'arrive', x.name + '（' + KINDS[kind].name + '）搬到了' + islandName(I) + (why ? '，因為島上有' + why : '') + '。');
  return x;
}
const WHY = { farmer: '稻田', fisher: '碼頭和水邊', woodcutter: '樹林', gardener: '花木', mason: '石材', merchant: '攤販', teamaster: '茶屋', yumori: '溫泉', apprentice: '鳥居和神具', monk: '寺院景物', child: '玩具擺飾', engineer: '投影裝置' };
function recruit(p, I, t, rnd, force = false) {
  if (!force && t - (I.lastArrive || 0) < 6 * HOUR) return null;
  if (alive(I).length >= cap(I)) return null;
  const counts = {}; for (const x of alive(I)) counts[x.kind] = (counts[x.kind] || 0) + 1;
  let best = null, top = 0;
  for (const k of Object.keys(KINDS)) { const s = score(I, k) - (2 + 3 * (counts[k] || 0)) + R(rnd) * .5; if (s > top) { top = s; best = k; } }
  if (!best && force) { const s = Object.keys(KINDS).map(k => [k, score(I, k)]).sort((a, b) => b[1] - a[1]); best = s[0][1] > 0 ? s[0][0] : 'woodcutter'; }
  return best ? arrive(p, I, best, t, rnd, WHY[best]) : null;
}

export function create(p, now, rnd, side = 'E', type = 'meadow') {
  C.ensure(SIDES[side], '沒有這個方位'); C.ensure(CORES[type], '沒有這種核心');
  C.ensure(!bySide(p, side), SIDE_NAMES[side] + '方已經有島了'); C.ensure(isles(p).length < MAX_ISLES, '最多只能有 ' + MAX_ISLES + ' 座衛星島');
  const I = { v: 2, side, type, at: now, made: now, row: pickRow(p.island, side), cells: Array(M * M).fill(0), people: [], incidents: [], log: [], memorial: [], stock: [], take: true, grow: 0, next: 0, link: { seg: [] }, rev: 1, seen: now };
  for (let v = 0; v < M; v++) for (let u = 0; u < M; u++) { const d = Math.abs(u - MID) + Math.abs(v - MID); if (d <= 2) I.cells[at(u, v)] = { h: d <= 1 ? 2 : 1, t: d <= 1 ? 'path' : 'grass', b: type }; }
  I.cells[at(MID, MID)].o = 'core';
  for (let k = 0; k < 3; k++) growOne(I, rnd, now, 'raise');
  for (const i of I.cells.map((a, j) => j).filter(j => free(I, j) && dist(j) > 1.01)) seed(I, i, rnd);
  isles(p).push(I); syncLink(p, I);
  log(I, now, 'core', CORES[type].name + '啟動了。' + islandName(I) + '每天都會往外長大一點。');
  if (type === 'cat') { const a = newCat(p, I, now, rnd), b = newCat(p, I, now, rnd); log(I, now, 'cat', '貓咪「' + a.name + '」和「' + b.name + '」已經在島上曬太陽了。'); }
  recruit(p, I, now, rnd, true);
  return I;
}
// Install another core into an existing island; the old one goes back to the bag.
export function install(p, side, type) {
  const I = bySide(p, side); C.ensure(I, '那裡還沒有島'); C.ensure(CORES[type], '沒有這種核心'); C.ensure(I.type !== type, '這座島已經是' + CORES[type].isle + '了');
  takeCore(p, type); giveCore(p, I.type);
  const old = I.type; I.type = type; I.rev++;
  log(I, I.at, 'core', '換上了' + CORES[type].name + '，' + CORES[old].isle + '正從核心開始慢慢變成' + CORES[type].isle + '。');
  return { side, from: old, to: type, cells: I.cells.filter(a => a && a.b !== type).length };
}

export function islander(I, id) { return I.people.find(x => x.id === id && x.st !== 'gone'); }
function farewell(I, x, t, why) {
  const a = I.cells[x.home]; if (a && a.home === x.id) delete a.home;
  x.st = 'gone'; x.gone = t; x.why = why; delete x.wish;
  if (x.mate) { const m = I.people.find(y => y.id === x.mate && y.st !== 'gone'); if (m) { delete m.mate; cheer(m, why === 'left' ? -15 : -25); } }
  if (why !== 'left') { I.mourn = t + (why === 'old' ? DAY : 2 * DAY); for (const y of alive(I)) cheer(y, why === 'old' ? -4 : -8); }
  if (I.ties) for (const k of Object.keys(I.ties)) if (k.split('|').includes(x.id)) delete I.ties[k];
  I.memorial.push({ name: x.name, kind: x.kind, why, t }); if (I.memorial.length > MEMORIAL) I.memorial.splice(0, I.memorial.length - MEMORIAL);
  if (why === 'died' || why === 'old') { const i = I.cells.map((a, j) => j).filter(j => free(I, j) && shore(I, j)).sort((a, b) => dist(b) - dist(a))[0]; if (i !== undefined) { I.cells[i].o = 'grave'; I.cells[i].name = x.name; } }
  I.people = I.people.filter(y => y.st !== 'gone' || t - (y.gone || 0) < DAY);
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

function openIncident(I, k, who, t, extra = {}) {
  const def = INCIDENTS[k], n = { id: nextId(I, 'i'), k, who: who?.id || null, at: t, until: t + def.hours * HOUR, cost: def.cost, sev: 0, ...extra };
  if (k === 'storm') n.cost = BRIDGE_COST + I.link.seg.filter(breaks).length * 2;
  if (who && ['lost', 'tengu', 'kappa', 'sea'].includes(k)) who.st = 'away'; else if (who && ['sick', 'hurt'].includes(k)) who.st = k; else if (who && k === 'wrath') who.st = 'sick';
  I.incidents.push(n); log(I, t, 'incident', describe(I, n));
  return n;
}
function newIncident(p, I, t, rnd) {
  const ok = alive(I).filter(x => x.st === 'ok' && !I.incidents.some(n => n.who === x.id));
  const bridge = I.link.seg.some(breaks), rope = I.link.seg.some(s => s === 'p'), huts = ok.filter(x => I.cells[x.home]?.o === 'hut');
  const farms = alive(I).filter(x => x.kind === 'farmer' || x.kind === 'fisher').length;
  const list = [];
  const yk = core(I).yokai || 1;
  if (ok.length) list.push(['sick', 4], ['hurt', 3], ['lost', 2 * (core(I).lost || 1)], ['tengu', 1.2 * yk], ['kappa', 1.5 * yk]);
  if (ok.length && bridge && travelMode(p, I) === 'walk') list.push(['sea', rope ? 4 : 2.5]);
  if (huts.length) list.push(['fire', 2]);
  if (ok.length >= 2) list.push(['quarrel', 2]);
  if (alive(I).length >= 3 && farms < 2 && !core(I).nofamine && !I.incidents.some(n => n.k === 'famine')) list.push(['famine', 1.5]);
  if (bridge && !I.incidents.some(n => n.k === 'storm')) list.push(['storm', 1.8]);
  const beach = ok.filter(x => x.kind !== 'child');
  if (beach.length) list.push(['shark', 1.2]);
  if (ok.length) list.push(['found', 1.5]);
  if (alive(I).some(x => x.kind === 'farmer')) list.push(['harvest', 1.2]);
  const couples = alive(I).filter(x => x.mate && x.id < x.mate && x.st === 'ok' && islander(I, x.mate)?.st === 'ok');
  if (couples.length && alive(I).length < cap(I)) list.push(['baby', 1.2 * couples.length]);
  if (!list.length) return;
  const k = pickW(list, R(rnd));
  if (k === 'found') {
    const x = ok[rnd.int(0, ok.length)], pool = [...TAKEABLE].filter(i => Object.hasOwn(C.items, i)), item = pool[rnd.int(0, pool.length)];
    p.inventory = { ...p.inventory, [item]: (p.inventory[item] || 0) + 1 };
    log(I, t, 'good', x.name + ' 在海邊撿到「' + C.items[item] + '」，送到了你的背包。'); return;
  }
  if (k === 'harvest') { const n = 6 + rnd.int(0, 7); addFaith(p, n); log(I, t, 'good', islandName(I) + '豐收了！島民獻上 ' + n + ' 信仰值。'); FK.note(I, t, 'harvest'); return; }
  if (k === 'baby') { birth(p, I, couples[rnd.int(0, couples.length)], t, rnd); return; }
  const pool = k === 'fire' ? huts : k === 'shark' ? beach : ok, who = INCIDENTS[k].who ? pool[rnd.int(0, pool.length)] : null;
  if (INCIDENTS[k].who && !who) return;
  const extra = {}; if (k === 'shark') extra.shark = rnd.int(0, 100) < SHARK_BIG ? 'megalodon' : 'goblin';
  if (k === 'quarrel') { const other = ok.filter(x => x !== who); extra.with = other[rnd.int(0, other.length)].id; }
  openIncident(I, k, who, t, extra);
  if (k === 'quarrel') strain(I, who.id, extra.with, -25);
}
function birth(p, I, a, t, rnd) {
  const b = islander(I, a?.mate); if (!a || !b) return null;
  const c = arrive(p, I, 'child', t, rnd, false); if (!c) return null;
  c.parents = [a.id, b.id]; c.of = a.name + '・' + b.name; c.pk = [a.kind, b.kind]; cheer(a, 15); cheer(b, 15);
  log(I, t, 'good', a.name + ' 和 ' + b.name + ' 的孩子「' + c.name + '」出生了，' + islandName(I) + '多了笑聲。'); FK.note(I, t, 'birth', c.name);
  return c;
}
export function describe(I, n) {
  const x = islander(I, n.who), name = x ? x.name : '島民', w = islander(I, n.with);
  return ({
    sick: name + ' 染上了風寒，躺在小屋裡發燒。', hurt: name + ' 工作時受了傷，沒辦法出門。', lost: name + ' 在霧裡迷了路，還沒回來。',
    sea: name + ' 走在橋上時被浪打落海裡！', fire: name + ' 的小屋冒出了火光！', tengu: name + ' 被天狗帶到山裡去了。',
    homesick: name + ' 悶悶不樂，收拾起行李想離開島嶼。', kappa: name + ' 被河童拉到水邊惡作劇。', quarrel: name + ' 和 ' + (w ? w.name : '鄰居') + ' 吵得不可開交。',
    famine: islandName(I) + '的存糧快吃完了，島民們餓著肚子。', storm: '暴風雨打在' + islandName(I) + '的木橋上，橋快撐不住了。',
    shark: name + ' 在岸邊時，海面上出現了' + (SHARKS[n.shark] || SHARKS.goblin) + '的背鰭，正朝這裡游來！',
    wrath: name + ' 被來訪神明的怒氣掃中，倒在小屋裡高燒不退。',
  })[n.k] + (n.sev ? '（病情加重了）' : '');
}
// The stain is left on the shore cell nearest the victim's home.
function stain(I, x, t) {
  const u0 = x.home >= 0 ? x.home % M : MID, v0 = x.home >= 0 ? Math.floor(x.home / M) : MID;
  const shoreCells = I.cells.map((a, i) => i).filter(i => I.cells[i] && I.cells[i].t !== 'water' && shore(I, i));
  if (!shoreCells.length) return -1;
  const i = shoreCells.sort((a, b) => Math.hypot(a % M - u0, Math.floor(a / M) - v0) - Math.hypot(b % M - u0, Math.floor(b / M) - v0))[0];
  I.cells[i].blood = t + BLOOD_DAYS * DAY; return i;
}
const FOLK_EV = { sick: 'sick', wrath: 'sick', hurt: 'hurt', lost: 'lost', sea: 'sea', fire: 'fire', tengu: 'yokai', kappa: 'yokai', quarrel: 'quarrel', famine: 'famine', storm: 'storm', shark: 'shark' };
function settleIncident(p, I, n, helped, t, rnd, force) {
  const def = INCIDENTS[n.k], x = islander(I, n.who);
  I.incidents = I.incidents.filter(m => m !== n);
  if (helped) {
    if (x && x.st !== 'gone') x.st = 'ok';
    const own = helped === 'hand';
    if (x) { cheer(x, own ? 25 : 15); if (n.k === 'homesick') x.mood = Math.max(x.mood, 60); if (n.k === 'quarrel') strain(I, x.id, n.with, 15); } else for (const y of alive(I)) cheer(y, own ? 10 : 6);
    FK.note(I, t, 'help', x?.name); if (FOLK_EV[n.k]) FK.note(I, t, FOLK_EV[n.k], x?.name);
    log(I, t, 'help', (own ? HAND[n.k][1] : def.help) + (n.k === 'homesick' && x ? x.name + ' 決定留下來。' : x ? x.name + ' 平安無事。' : n.k === 'famine' ? '島民們撐過去了。' : '橋保住了。'));
    return { outcome: 'helped', thanks: thank(p, I, x || alive(I)[0], t, rnd, own ? 50 : 35) };
  }
  const soak = bathed(x, t) && (n.k === 'sick' || n.k === 'hurt'); // a recent soak helps the body mend
  const table = def.ignore.map(([o, w]) => [o, o === 'die' ? Math.max(1, w + n.sev * 15 - (soak ? 8 : 0)) : o === 'recover' && soak ? w + 25 : o === 'gift' && core(I).yokai ? w * 2 : w]), picked = pickW(table, R(rnd)), o = force && def.ignore.some(([k]) => k === force) ? force : picked;
  const name = x ? x.name : '島民', fish = SHARKS[n.shark] || SHARKS.goblin;
  switch (o) {
    case 'recover': case 'back': case 'calm': case 'endure': if (x) x.st = 'ok'; log(I, t, 'ignore', ({ recover: name + ' 自己慢慢好起來了。', back: n.k === 'shark' ? fish + '繞了幾圈就游走了，' + name + ' 平安無事。' : name + ' 自己回到了家。', calm: '吵架的兩人自己和好了。', endure: '島民們勒緊肚子，撐過了這次。' })[o]); break;
    case 'stay': if (x) { cheer(x, 20); log(I, t, 'ignore', name + ' 想了想，還是留了下來。'); } break;
    case 'worse': { if (x) { x.st = 'sick'; openIncident(I, 'sick', x, t, { sev: n.sev + 1 }); } break; }
    case 'weak': { const spa = hasBath(p, I); if (x) { x.st = 'hurt'; x.until = t + (spa ? DAY / 2 : DAY); } log(I, t, 'ignore', name + (spa ? ' 回來了，但受了傷；泡泡溫泉，休養半天就好。' : ' 回來了，但受了傷，要休養一天。')); break; }
    case 'gift': { if (x) x.st = 'ok'; const item = n.k === 'tengu' && rnd.int(0, 100) < 30 ? 'tenguFan' : n.k === 'kappa' && rnd.int(0, 100) < 30 ? 'kappaSpring' : null;
      if (item) { p.inventory = { ...p.inventory, [item]: (p.inventory[item] || 0) + 1 }; log(I, t, 'good', name + ' 平安回來了，還帶回妖怪送的「' + C.items[item] + '」！'); }
      else { log(I, t, 'ignore', name + ' 平安回來了。'); thank(p, I, x, t, rnd, 100); }
      break; }
    case 'burned': { const a = x && I.cells[x.home]; if (a) { a.o = 'ash'; delete a.home; x.home = -1; x.st = 'ok'; } log(I, t, 'ignore', name + ' 的小屋燒毀了，只能暫時借住別人家。'); break; }
    case 'broken': { const ids = I.link.seg.map((s, i) => breaks(s) ? i : -1).filter(i => i >= 0); for (let k = 0; k < Math.min(2, ids.length); k++) { const j = ids.splice(rnd.int(0, ids.length), 1)[0]; I.link.seg[j] = 'x'; } log(I, t, 'ignore', '木橋被暴風吹斷了，要修好才能再走到神社島。'); break; }
    case 'leave': { const okNow = alive(I).filter(z => z.st === 'ok'), y = n.k === 'homesick' ? x : n.k === 'quarrel' ? (rnd.int(0, 2) ? x : islander(I, n.with)) || x : okNow[rnd.int(0, okNow.length)]; if (y) { log(I, t, 'leave', y.name + ' 收拾行李，離開了' + islandName(I) + '。'); farewell(I, y, t, 'left'); } break; }
    case 'eaten': if (x) {
      const cell = stain(I, x, t); log(I, t, 'die', name + ' 被躍出海面的' + fish + '一口吞下，岸邊只留下一灘血跡。');
      I.sharkHit = { id: nextId(I, 'k'), kind: n.shark || 'goblin', who: x.id, name: x.name, as: x.kind, cell, t };
      farewell(I, x, t, 'shark');
    } break;
    case 'missing': if (x) { log(I, t, 'leave', name + ' 再也沒有回來……'); farewell(I, x, t, 'missing'); } break;
    case 'die': { const y = x || alive(I)[rnd.int(0, alive(I).length)]; if (y) { log(I, t, 'die', y.name + ' 離開了人世。島民們在海邊為他立了一座慰靈碑。'); farewell(I, y, t, 'died'); } break; }
  }
  if (o === 'calm' && x) strain(I, x.id, n.with, 8);
  { const ev = o === 'die' ? 'death' : o === 'eaten' || o === 'missing' ? 'gone' : o === 'leave' || o === 'stay' ? '' : FOLK_EV[n.k]; if (ev) FK.note(I, t, ev, x ? x.name : ''); if (o === 'eaten' && I.folk) I.folk.ev.shark = Math.min(60, (I.folk.ev.shark || 0) + 2); }
  if (x && x.st !== 'gone' && ['weak', 'worse', 'burned'].includes(o)) cheer(x, -10);
  return { outcome: o };
}

// ---- v210 島民生活 ----
function likeItems(x) { return KINDS[x.kind].like.filter(k => !k.endsWith('*') && Object.hasOwn(C.items, k)); }
function nearLikes(I, x) {
  if (!(x.home >= 0)) return 0; const hu = x.home % M, hv = Math.floor(x.home / M), likes = KINDS[x.kind].like; let n = 0;
  for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) { const u = hu + du, v = hv + dv; if (!inside(u, v)) continue; const a = I.cells[at(u, v)]; if (a && likes.some(l => l.endsWith('*') ? a.t === l.slice(0, -1) : a.o === l)) n++; }
  return n;
}
function friendsOf(I, x) { return alive(I).filter(y => y !== x && tie(I, x.id, y.id) >= 40); }
// Where an islander's mood settles when nothing special happens.
function baseline(p, I, x, t) {
  let b = 55 + Math.min(12, nearLikes(I, x) * 4) + Math.min(9, friendsOf(I, x).length * 3);
  if (bathed(x, t)) b += 8;
  if (x.mate && islander(I, x.mate)) b += 8;
  if (I.fest && I.fest.until > t) b += 15;
  if (stage(x, t) === 'elder') b += 5;
  if (x.home < 0) b -= 15;
  if (x.st === 'sick' || x.st === 'hurt') b -= 12;
  if (I.incidents.some(n => n.k === 'famine')) b -= 15;
  if ((I.mourn || 0) > t) b -= 10;
  if ((I.cats?.length || 0) >= 2) b += 6; // cats are good company
  b += core(I).mood || 0;
  return clamp(b, 5, 95);
}
// Two islanders spend time together. Good friends at 40; at 80 two unmarried adults marry.
function bond(p, I, a, b, n, t) {
  if (!a || !b || a === b) return 0;
  const before = tie(I, a.id, b.id), now = strain(I, a.id, b.id, n);
  if (before < 40 && now >= 40) log(I, t, 'love', a.name + ' 和 ' + b.name + ' 成了好朋友。');
  if (now >= 80 && !inLove(p, a) && !inLove(p, b)) unite(p, I, a, b, t);
  return now;
}
// v345 島民的心事 (hearts.js): whoever is in the middle of a story there is not married off meanwhile.
const inLove = (p, x) => !!p.hearts?.list?.some(S => S.st === 'on' && [S.a, S.b, S.c].some(q => q && q.id === x.id && q.side));
export function unite(p, I, a, b, t) {
  if (!a || !b || a === b || a.mate || b.mate || a.kind === 'child' || b.kind === 'child' || kin(a, b)) return false; strain(I, a.id, b.id, Math.max(0, 80 - tie(I, a.id, b.id)));
  a.mate = b.id; b.mate = a.id; cheer(a, 20); cheer(b, 20); for (const x of alive(I)) cheer(x, 4); addFaith(p, 10);
  log(I, t, 'love', a.name + ' 和 ' + b.name + ' 結為連理！島民們獻上 10 信仰值一同慶祝。'); I.rev = (I.rev || 0) + 1; return true;
}
export const related = (I, a, b) => kin(a, b), fondness = (I, a, b) => tie(I, a, b);
export const note = (I, t, k, text) => log(I, t, k, text);
export function cheerUp(I, id, n) { const x = islander(I, id); if (x && x.st === 'ok') { cheer(x, n); return x; } return null; }
function growUp(I, x, t, rnd) {
  const par = x.pk || []; let best = par[0] || 'woodcutter', top = 0;
  for (const k of Object.keys(KINDS)) { if (k === 'child') continue; const s = score(I, k) + (par.includes(k) ? 1.5 : 0) + R(rnd) * .5; if (s > top) { top = s; best = k; } }
  x.kind = best; x.adult = t; delete x.span; life(x, t, rnd); cheer(x, 10);
  log(I, t, 'grow', x.name + ' 長大了，成為' + islandName(I) + '的' + KINDS[best].name + '。');
}
function passAway(p, I, x, t, rnd) {
  const days = Math.max(1, Math.round((t - x.since) / DAY)), likes = likeItems(x), item = likes.length ? likes[rnd.int(0, likes.length)] : 'flower';
  p.inventory = { ...p.inventory, [item]: (p.inventory?.[item] || 0) + 1 };
  log(I, t, 'die', x.name + ' 在島上住了 ' + days + ' 天，安詳地走完了一生，留給你一個「' + C.items[item] + '」作紀念。'); FK.note(I, t, 'death', x.name);
  farewell(I, x, t, 'old');
}
function makeWish(p, I, x, t, rnd) {
  const inv = p.inventory || {}, likes = likeItems(x).filter(k => TAKEABLE.has(k)), owned = likes.filter(k => inv[k] > 0);
  const any = [...TAKEABLE].filter(k => Object.hasOwn(C.items, k) && !TERRAIN.has(k) && k !== 'raise');
  const pool = owned.length && rnd.int(0, 100) < 60 ? owned : likes.length ? likes : any; if (!pool.length) return null;
  x.wish = { item: pool[rnd.int(0, pool.length)], at: t, until: t + WISH_HOURS * HOUR };
  log(I, t, 'wish', x.name + ' 許了個心願：想要一個「' + C.items[x.wish.item] + '」。');
  return x.wish;
}
function festival(p, I, t) {
  const who = alive(I), n = Math.min(30, who.length * 3);
  I.fest = { until: t + FEST_HOURS * HOUR }; I.lastFest = t; addFaith(p, n); for (const x of who) cheer(x, 6);
  log(I, t, 'fest', islandName(I) + '的島民辦起了祭典！燈籠點亮了整座島，獻上 ' + n + ' 信仰值。'); FK.note(I, t, 'fest');
}
// One hour of island life.
function living(p, I, t, rnd) {
  for (const a of I.cells) if (a && a.blood && a.blood <= t) delete a.blood;
  if (I.fest && I.fest.until <= t) { delete I.fest; log(I, t, 'fest', islandName(I) + '的祭典結束了，大家心滿意足地回家休息。'); }
  for (const x of alive(I)) {
    life(x, t, rnd);
    if (x.kind === 'child' && t - x.since >= GROW_UP && x.st === 'ok') growUp(I, x, t, rnd);
    x.mood = clamp(x.mood + clamp(baseline(p, I, x, t) - x.mood, -3, 3), 0, 100);
    if (x.wish && x.wish.until <= t) { log(I, t, 'wish', x.name + ' 的心願「' + C.items[x.wish.item] + '」沒有實現，有點失落。'); delete x.wish; cheer(x, -5); }
  }
  const busy = x => I.incidents.some(n => n.who === x.id || n.with === x.id);
  const old = alive(I).find(x => x.st === 'ok' && x.kind !== 'child' && lived(x, t) >= x.span && !busy(x));
  if (old) passAway(p, I, old, t, rnd);
  const ok = alive(I).filter(x => x.st === 'ok');
  for (const a of ok) {
    if (ok.length < 2 || rnd.int(0, 100) >= 12) continue;
    const b = ok.filter(y => y !== a).map(y => [y, 1 + Math.max(0, tie(I, a.id, y.id)) / 20]);
    bond(p, I, a, pickW(b, R(rnd)), 4 + rnd.int(0, 7) + (I.fest ? 4 : 0), t);
  }
  for (const x of ok) if (x.mood <= 15 && !busy(x) && I.incidents.length < OPEN_INCIDENTS && rnd.int(0, 100) < 10) { openIncident(I, 'homesick', x, t); break; }
  const here = t - (I.seen || 0) <= 12 * HOUR; // wishes only come up while the player is around to answer them
  if (here && alive(I).filter(x => x.wish).length < WISH_OPEN) for (const x of ok) if (!x.wish && rnd.int(0, 1000) < 35) { makeWish(p, I, x, t, rnd); break; }
  const who = alive(I), mean = who.length ? who.reduce((n, x) => n + x.mood, 0) / who.length : 0;
  if (!I.fest && who.length >= 4 && !I.incidents.length && mean >= 70 && t - (I.lastFest || 0) >= FEST_EVERY && rnd.int(0, 100) < (core(I).fest || (I.type === 'festival' ? 12 : 6))) festival(p, I, t);
}
// Take one block out of the bag and build it on the island, by the islander's home when there is room.
function receive(p, I, x, item, t, rnd) {
  const inv = p.inventory || {}; C.ensure((inv[item] || 0) > 0, '背包裡沒有「' + (C.items[item] || item) + '」');
  p.inventory = { ...inv, [item]: inv[item] - 1 };
  if (placeBlock(I, item, x.home, rnd, t)) return true;
  if (I.stock.length < STOCK) I.stock.push(item); return false;
}
function target(p, side, id) {
  const I = bySide(p, side); C.ensure(I, '那裡還沒有島'); const x = islander(I, id); C.ensure(x, '這位島民已經不在島上了'); C.ensure(x.st !== 'away', x.name + ' 現在不在島上');
  return [I, x];
}
// Grant an islander's wish with a block from the bag.
export function grant(p, side, id, now, rnd, hand) {
  const [I, x] = target(p, side, id); C.ensure(x.wish, x.name + ' 現在沒有心願');
  const item = x.wish.item; I._said = [];
  let placed; try { placed = receive(p, I, x, item, now, rnd); } catch (e) { delete I._said; throw e; }
  const back = WISH_FAITH + (core(I).wish || 0) + (hand ? 5 : 0);
  delete x.wish; life(x, now, rnd); cheer(x, hand ? 32 : 25); x.wishes = (x.wishes || 0) + 1; addFaith(p, back);
  log(I, now, 'wish', x.name + ' 的心願實現了！收到「' + C.items[item] + '」' + (placed ? (item === 'raise' ? '，把島嶼擴大了一格' : '，馬上擺到了家附近') : '，先收進倉庫') + '，回贈 ' + back + ' 信仰值。');
  FK.note(I, now, 'gift', x.name);
  const thanks = thank(p, I, x, now, rnd, 50), said = I._said; delete I._said; I.rev++;
  return { side, id, name: x.name, item, wish: true, liked: true, faith: back, thanks, mood: Math.round(x.mood), text: said.join('') };
}
// Give an islander any ordinary block, once a day each. A favourite cheers them up far more.
export function gift(p, side, id, item, now, rnd, hand) {
  const [I, x] = target(p, side, id); C.ensure(TAKEABLE.has(item) && Object.hasOwn(C.items, item), '這個物塊不能送給島民');
  if (x.wish?.item === item) return grant(p, side, id, now, rnd, hand);
  const d = C.day(now); C.ensure(x.gifted !== d, x.name + ' 今天已經收過禮物了，明天再送吧');
  const likes = new Set(KINDS[x.kind].like), liked = likes.has(item) || likes.has(item + '*'); I._said = [];
  try { receive(p, I, x, item, now, rnd); } catch (e) { delete I._said; throw e; }
  x.gifted = d; life(x, now, rnd); cheer(x, (liked ? 18 : 8) + (hand ? 6 : 0));
  log(I, now, 'wish', x.name + (liked ? ' 收到最喜歡的「' + C.items[item] + '」，開心得跳了起來。' : ' 收到「' + C.items[item] + '」，向你道了謝。'));
  if (liked) FK.note(I, now, 'gift', x.name);
  const thanks = liked ? thank(p, I, x, now, rnd, 25) : null, said = I._said; delete I._said; I.rev++;
  return { side, id, name: x.name, item, wish: false, liked, faith: 0, thanks, mood: Math.round(x.mood), text: said.join('') };
}
// Masters lift the daily worship limit a little.
export function dailyLimit(p) { const list = isles(p), masters = list.reduce((n, I) => n + alive(I).filter(x => rank(x) === 2).length, 0); return FAITH_DAILY + FAITH_EXTRA * Math.max(0, list.length - 1) + MASTER_FAITH * Math.min(MASTER_MAX, masters); }

// ---- v308 島民的信仰 ---- (folk.js)
const believed = (p, I) => isles(p).filter(J => J !== I && J.folk?.k).map(J => J.folk.k);
const folkLog = (I, t) => (k, text) => log(I, t, k, text);
function folkBegin(p, I, t, rnd, head = 0, force) {
  FK.begin(I, t, rnd, folkLog(I, t), believed(p, I), head, force); (p.folkMail ||= []).push(FK.letter(I, islandName(I))); if (FK.needsAltar(I)) folkAltar(I);
}
// Open ground a little way from the core, with room around it; failing that, a plant or a rock makes way.
function folkAltar(I) {
  const room = i => NB.filter(([du, dv]) => { const u = i % M + du, v = Math.floor(i / M) + dv, b = inside(u, v) && I.cells[at(u, v)]; return b && b.h === I.cells[i].h && b.t !== 'water' && b.t !== 'rice' && !BIG.has(b.o) && b.o !== 'hut' && b.o !== 'core'; }).length;
  const list = I.cells.map((a, i) => i).filter(i => { const a = I.cells[i]; return a && dist(i) > 1.01 && a.t !== 'water' && a.t !== 'rice' && (!a.o || NATURAL.has(a.o) && !BIG.has(a.o)); });
  // Nothing tall right beside it, corners included, so that everybody can see (and be seen).
  const crowd = i => { let n = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const x = i % M + u, z = Math.floor(i / M) + v; if ((u || v) && inside(x, z)) { const b = I.cells[at(x, z)]; if (b?.o && b.o !== 'flowers') n += NATURAL.has(b.o) && !BIG.has(b.o) ? .25 : 1.6; } } return n; };
  const sc = i => room(i) * 1.6 - Math.abs(dist(i) - 2.6) * .8 + (I.cells[i].o ? 0 : 1.5) - crowd(i) - (splits(I, i) ? 9 : 0); list.sort((a, b) => sc(b) - sc(a) || a - b);
  if (!list.length) return false; const f = list[0], a = I.cells[f]; a.o = 'folk'; if (a.t !== 'path') a.t = 'path';
  // Trees and rocks right beside it are moved to open ground further off, so there is room to dance.
  for (let j = 0; j < I.cells.length; j++) {
    const b = I.cells[j]; if (!byAltar(I, j) || !b?.o || !NATURAL.has(b.o) || BIG.has(b.o) || LOW.has(b.o)) continue;
    const to = I.cells.map((c, k) => k).filter(k => (free(I, k) || LOW.has(I.cells[k]?.o) && I.cells[k].o !== 'pier') && dist(k) > 1.01 && k !== f && !byAltar(I, k) && !splits(I, k)).sort((x, y) => (free(I, y) ? 1 : 0) - (free(I, x) ? 1 : 0) || away(x, j) - away(y, j) || x - y)[0]; if (to === undefined) break;
    const was = I.cells[to].o; I.cells[to].o = b.o; if (was) b.o = was; else delete b.o; // on a full island they change places with some flowers
  }
  return true;
}
// Would something standing on this cell cut a path in two?
const WALK = new Set(['flower', 'firefly', 'torii', 'pier', 'iris', 'holoflower', ...C.FLOORS]), walkable = a => !!a && a.t !== 'water' && a.t !== 'rice' && (!a.o || WALK.has(a.o));
function splits(I, i) {
  const nb = j => NB.map(([du, dv]) => [j % M + du, Math.floor(j / M) + dv]).filter(([u, v]) => inside(u, v)).map(([u, v]) => at(u, v)).filter(k => k !== i && walkable(I.cells[k]) && Math.abs(I.cells[k].h - I.cells[j].h) <= 1);
  if (!walkable(I.cells[i])) return false; const start = nb(i); if (start.length < 2) return false;
  const seen = new Set([start[0]]), q = [start[0]]; while (q.length) for (const k of nb(q.pop())) if (!seen.has(k)) { seen.add(k); q.push(k); }
  return start.some(k => !seen.has(k));
}
export const isNatural = o => NATURAL.has(o) && !BIG.has(o);
const LOW = new Set(['flower', 'flowers', 'iris', 'firefly', 'pier']), away = (i, j) => Math.hypot(i % M - j % M, Math.floor(i / M) - Math.floor(j / M));
function byAltar(I, i) { const f = I.folk?.k ? I.cells.findIndex(a => a && a.o === 'folk') : -1; return f >= 0 && f !== i && Math.max(Math.abs(f % M - i % M), Math.abs(Math.floor(f / M) - Math.floor(i / M))) === 1; }
function folkHour(p, I, t, rnd) {
  const ok = alive(I).filter(x => x.st === 'ok');
  if (!I.folk?.k) { if (alive(I).length >= FK.FOLK_MIN && t - (I.made || t) >= DAY && rnd.int(0, 100) < 7) folkBegin(p, I, t, rnd); return; }
  FK.hour(I, t, { people: ok.length, rnd, log: folkLog(I, t), cheer: n => { for (const x of alive(I)) cheer(x, n); }, faith: n => { const g = Math.max(0, Math.min(n, faithRoom(p, t))); p.isleFaith.n += g; addFaith(p, g); return g; }, place: () => folkAltar(I), others: isles(p).filter(o => o !== I).map(o => ({ I: o, log: folkLog(o, t) })) });
}
export function folkAnswer(p, side, pick, now) { const I = bySide(p, side); C.ensure(I, '那裡還沒有島'); const text = FK.answer(I, pick, folkLog(I, now), C.ensure); I.rev++; return { side, text }; }
export function folkOffer(p, side, item, trait, now) {
  const I = bySide(p, side); C.ensure(I, '那裡還沒有島'); C.ensure(TAKEABLE.has(item) && Object.hasOwn(C.items, item), '這個物塊不能拿來供奉'); const inv = p.inventory || {}; C.ensure((inv[item] || 0) > 0, '背包裡沒有「' + C.items[item] + '」');
  const r = FK.offer(I, C.day(now), trait, C.items[item], folkLog(I, now), C.ensure); p.inventory = { ...inv, [item]: inv[item] - 1 }; for (const x of alive(I)) cheer(x, r.liked ? 3 : 1); I.rev++; return { side, item, ...r };
}
// v337 聯合儀式 (joint.js): what this island has from taking part.
export function together(I, now, text) { log(I, now, 'folk', text); FK.together(I); for (const x of alive(I)) cheer(x, 5); I.rev++; }
// v344 本島儀式 (rites.js): the shrine island has held a rite; those it was held for are glad, and the faithful have something to say.
export function shrineRite(I, now, o) {
  const r = FK.heard(I, now, o); if (o.about) { log(I, now, 'good', '神社島為大家辦了「' + o.name + '」，' + islandName(I) + '的人都覺得安心多了。'); for (const x of alive(I)) cheer(x, 8); } else for (const x of alive(I)) cheer(x, 2);
  if (r?.text) log(I, now, 'folk', r.text); if (o.about || r?.text) I.rev++; return r;
}
export function folkLetters(p) { const L = p.folkMail || []; delete p.folkMail; return L; }

function faithRoom(p, t) { const d = C.day(t); if (!p.isleFaith || p.isleFaith.day !== d) p.isleFaith = { day: d, n: 0 }; return dailyLimit(p) - p.isleFaith.n; }
function step(p, I, t, rnd) {
  const people = alive(I); if (I.nm) NM.tick(I, t, nameEnv(p, I, t));
  I.grow = (I.grow || 0) + (GROW_PER_DAY + (core(I).grow || 0) + Math.floor(people.length / 3)) / 24;
  while (I.grow >= 1) { I.grow -= 1; if (growOne(I, rnd, t) < 0) { I.grow = 0; break; } }
  reshape(I, rnd);
  if (I.stock.length) { const keep = []; for (const s of I.stock) if (!placeBlock(I, s, -1, rnd, t)) keep.push(s); I.stock = keep; }
  for (const x of people) {
    if (x.st === 'hurt' && x.until && x.until <= t && !I.incidents.some(n => n.who === x.id)) { x.st = 'ok'; delete x.until; }
    if (x.home < 0) { const empty = I.cells.findIndex(a => a && a.o === 'hut' && !a.home), j = empty >= 0 ? empty : hutSpot(I, rnd); if (j >= 0) { x.home = j; I.cells[j].o = 'hut'; I.cells[j].home = x.id; lift(I, j); log(I, t, 'place', x.name + ' 有了新的小屋。'); } }
    if (x.carry && x.back <= t) {
      const item = x.carry; delete x.carry; delete x.back;
      if (placeBlock(I, item, x.home, rnd, t)) log(I, t, 'place', x.name + ' 用帶回的「' + C.items[item] + '」' + (item === 'raise' ? '把島嶼擴大了一格。' : '建設了' + islandName(I) + '。'));
      else { if (I.stock.length < STOCK) I.stock.push(item); log(I, t, 'place', x.name + ' 帶回的「' + C.items[item] + '」暫時收進倉庫，等島嶼長大再用。'); }
    }
  }
  if (people.length && t - (I.lastBath || 0) >= 4 * HOUR && rnd.int(0, 100) < 22 && hasBath(p, I)) {
    const ok = people.filter(x => x.st === 'ok');
    if (ok.length) { const x = ok[rnd.int(0, ok.length)]; x.bath = t; I.lastBath = t; cheer(x, 6); if (stage(x, t) === 'elder' && (x.ext || 0) < 15) { x.ext = (x.ext || 0) + 1; x.span += 1; } log(I, t, 'bath', x.name + ' 去泡了溫泉，神清氣爽地回來了。'); FK.note(I, t, 'bath'); }
  }
  living(p, I, t, rnd); catLife(p, I, t, rnd);
  const ways = travelWays(p, I);
  if (ways.length) {
    const mode = ways[Math.floor(t / HOUR) % ways.length], came = []; let total = 0;
    for (const x of people) {
      if (x.st !== 'ok' || x.next > t || x.carry) continue;
      if (x.mood < 25) { x.next = t + 3 * HOUR; continue; } // too glum to go out
      x.next = t + ((mode === 'train' || mode === 'plane' ? 4 : mode === 'boat' ? 6 : 5) + rnd.int(0, 5)) * HOUR;
      const rk = rank(x), bonus = RANKS[rk].gift + (stage(x, t) === 'elder' ? 1 : 0) + (x.mood >= 80 ? 1 : 0) + (core(I).pray || 0);
      const g = Math.max(0, Math.min(KINDS[x.kind].gift + bonus + (rnd.int(0, 100) < 30 ? 1 : 0), faithRoom(p, t)));
      p.isleFaith.n += g; total += g; x.visits++; x.faith += g; addFaith(p, g); came.push(x.name);
      if (rank(x) > rk) log(I, t, 'grow', x.name + ' 參拜了 ' + x.visits + ' 次，成為「' + RANKS[rank(x)].name + '」的' + KINDS[x.kind].name + '，每次帶來的信仰值變多了。');
      if (rk === 2 && x.craft !== C.day(t) && rnd.int(0, 100) < 20) {
        const made = likeItems(x), item = made.length ? made[rnd.int(0, made.length)] : 'flower'; x.craft = C.day(t);
        p.inventory = { ...p.inventory, [item]: (p.inventory?.[item] || 0) + 1 }; log(I, t, 'thanks', '名人 ' + x.name + ' 帶來親手準備的「' + C.items[item] + '」，已放進背包。');
      }
      if (I.take !== false && rnd.int(0, 100) < TAKE_CHANCE) {
        const inv = p.inventory || {}, likes = new Set(KINDS[x.kind].like), list = Object.keys(inv).filter(k => inv[k] > 0 && TAKEABLE.has(k)).map(k => [k, likes.has(k) || likes.has(k + '*') ? 4 : k === 'raise' ? 2 : 1]);
        if (list.length) { const k = pickW(list, R(rnd)); p.inventory = { ...inv, [k]: inv[k] - 1 }; x.carry = k; x.back = t + HOUR; log(I, t, 'take', x.name + ' 從你的背包帶走了 1 個「' + C.items[k] + '」，要拿回' + islandName(I) + '建設。'); }
      }
    }
    if (came.length) log(I, t, 'visit', came.join('、') + ' 從' + islandName(I) + (mode === 'walk' ? '走' : TRAVEL[mode]) + '過來參拜' + (total ? '，+' + total + ' 信仰值。' : '（今天的參拜信仰值已滿）。'));
  }
  for (const n of [...I.incidents]) if (n.until <= t) settleIncident(p, I, n, false, t, rnd);
  const away = t - (I.seen || 0) > 12 * HOUR;
  if (people.length && I.incidents.length < OPEN_INCIDENTS && rnd.int(0, 1000) < (away ? 12 : 30)) newIncident(p, I, t, rnd);
  recruit(p, I, t, rnd);
  I.people = I.people.filter(y => y.st !== 'gone' || t - (y.gone || 0) < DAY);
  folkHour(p, I, t, rnd);
}

// Advance every island to `now`. Returns true when anything changed.
export function settle(p, now, rnd, seen = false) {
  const list = isles(p); if (!list.length || !p.island) return false;
  let changed = false;
  for (const I of [...list]) {
    if (!Array.isArray(I.cells) || I.cells.length !== M * M || !SIDES[I.side]) { p.isles = p.isles.filter(x => x !== I); changed = true; continue; }
    if (now - I.at > CATCH_UP) I.at = now - CATCH_UP;
    const before = I.at; reRow(p, I); syncLink(p, I);
    while (I.at + HOUR <= now) { I.at += HOUR; step(p, I, I.at, rnd); }
    if (liftHomes(I)) { I.rev = (I.rev || 0) + 1; changed = true; } // houses from before v323, or walled in since
    if (seen) I.seen = now;
    // Islands that were lived on before v308 have had their stories all along.
    if (seen && !I.folk?.k && alive(I).length >= FK.FOLK_MIN && now - (I.made || now) >= 2 * DAY) { folkBegin(p, I, now, rnd, Math.min(170, Math.floor((now - I.made) / DAY) * 7)); I.rev = (I.rev || 0) + 1; changed = true; }
    if (!I.nm) { nameFirst(p, I, I.at); I.rev = (I.rev || 0) + 1; changed = true; } // v355
    if (I.at !== before) { I.rev = (I.rev || 0) + 1; changed = true; }
  }
  return changed;
}

export function build(p, side, kind, n) {
  const I = bySide(p, side); C.ensure(I, '那裡還沒有島'); C.ensure(Object.hasOwn(LINKS, kind), '沒有這種橋');
  syncLink(p, I);
  const L = LINKS[kind], todo = I.link.seg.map((s, i) => BUILT.has(s) ? -1 : i).filter(i => i >= 0);
  C.ensure(todo.length, '兩座島已經連起來了');
  n = Math.max(1, Math.min(todo.length, Number.isInteger(n) ? n : 1));
  let built = 0, faith = 0, raise = 0, pieces = 0; const key = 'link_' + kind;
  for (const i of todo.slice(0, n)) {
    if (L.raise && (p.inventory?.raise || 0) > 0) { p.inventory = { ...p.inventory, raise: p.inventory.raise - 1 }; raise++; }
    else if ((p.shards?.[key] || 0) > 0) { p.shards = { ...p.shards, [key]: p.shards[key] - 1 }; pieces++; } // v214: segments won in draws go first
    else { if (p.faith < L.cost) break; p.faith -= L.cost; faith += L.cost; }
    I.link.seg[i] = kind; built++;
  }
  if (built) { const own = ownOf(I); own[kind] = Math.max(own[kind] || 0, I.link.seg.filter(s => s === kind).length); }
  C.ensure(built, L.raise ? '填一格陸地需要 1 個升地方塊或 ' + L.cost + ' 信仰值' : '一格' + L.name + '需要 ' + L.cost + ' 信仰值');
  const done = linked(I);
  if (done) { for (const x of alive(I)) if (x.next < I.at) x.next = I.at + HOUR; log(I, I.at, 'build', islandName(I) + '和神社島連起來了！島民可以走過來參拜了。'); }
  I.rev++;
  return { side, kind, built, faith, raise, pieces, linked: done, left: I.link.seg.filter(s => !BUILT.has(s)).length };
}
// v282 換橋: the whole bridge can be changed to any style at any time. Going to a cheaper style is free; going to a dearer
// one costs only the difference for each section, and drawn bridge sections (or 升地 blocks for land) cover a section in
// full. Every style keeps a count of how many sections have ever been paid for in it (link.own), so switching back to a
// style already paid for is free — up to that many sections. Broken or unbuilt sections are left for 蓋橋 to fill.
function ownOf(I) {
  if (!I.link.own || typeof I.link.own !== 'object') { const own = {}; for (const s of I.link.seg) if (BUILT.has(s)) own[s] = (own[s] || 0) + 1; I.link.own = own; }
  return I.link.own;
}
function restylePlan(p, I, kind) {
  const L = LINKS[kind], idx = I.link.seg.map((s, i) => BUILT.has(s) ? i : -1).filter(i => i >= 0), same = idx.filter(i => I.link.seg[i] === kind).length;
  const other = idx.filter(i => I.link.seg[i] !== kind).map(i => ({ i, diff: Math.max(0, L.cost - LINKS[I.link.seg[i]].cost) })).sort((a, b) => b.diff - a.diff);
  let free = Math.max(0, (ownOf(I)[kind] || 0) - same), pieces = 0, raise = 0, faith = 0, paid = 0;
  let pc = p.shards?.['link_' + kind] || 0, rs = L.raise ? p.inventory?.raise || 0 : 0;
  for (const x of other) {
    if (free > 0) { free--; continue; }
    if (!x.diff) continue;
    paid++;
    if (rs > 0) { rs--; raise++; } else if (pc > 0) { pc--; pieces++; } else faith += x.diff;
  }
  return { kind, total: idx.length, change: other.length, same, paid, faith, pieces, raise };
}
export function restyle(p, side, kind) {
  const I = bySide(p, side); C.ensure(I, '那裡還沒有島'); C.ensure(Object.hasOwn(LINKS, kind), '沒有這種橋');
  syncLink(p, I); ownOf(I);
  const plan = restylePlan(p, I, kind), L = LINKS[kind];
  C.ensure(plan.total, '還沒有蓋好的橋，先蓋橋才能換樣式');
  C.ensure(plan.change, '整座橋已經是' + L.name + '了');
  C.ensure(p.faith >= plan.faith, '改成' + L.name + '需要 ' + plan.faith + ' 信仰值');
  if (plan.pieces) p.shards = { ...p.shards, ['link_' + kind]: p.shards['link_' + kind] - plan.pieces };
  if (plan.raise) p.inventory = { ...p.inventory, raise: p.inventory.raise - plan.raise };
  p.faith -= plan.faith;
  for (let i = 0; i < I.link.seg.length; i++) if (BUILT.has(I.link.seg[i])) I.link.seg[i] = kind;
  I.link.own[kind] = Math.max(I.link.own[kind] || 0, plan.total);
  log(I, I.at, 'build', '通往' + islandName(I) + '的' + plan.total + ' 格橋改成了' + L.name + '。');
  I.rev++;
  return { side, kind, name: L.name, ...plan, linked: linked(I) };
}
export function decide(p, id, help, now, rnd, force) {
  const I = isles(p).find(J => J.incidents.some(m => m.id === id)); C.ensure(I, '這件事已經過去了');
  const n = I.incidents.find(m => m.id === id);
  if (help) { C.ensure(p.faith >= n.cost, '需要 ' + n.cost + ' 信仰值'); p.faith -= n.cost; }
  I._said = []; const r = settleIncident(p, I, n, help, now, rnd, force), said = I._said; delete I._said; I.rev++;
  return { ...r, side: I.side, k: n.k, cost: help ? n.cost : 0, text: said.join(''), ...(n.k === 'shark' ? { shark: n.shark || 'goblin' } : {}) };
}
// The avatar sets out: the matter stays open for a quarter of an hour more (half an hour past its time at the most).
function open(p, id) { const I = isles(p).find(J => J.incidents.some(m => m.id === id)); C.ensure(I, '這件事已經過去了'); return [I, I.incidents.find(m => m.id === id)]; }
export function setOut(p, id, now) { const [I, n] = open(p, id); n.hand ||= now; n.due ||= n.until; n.until = Math.max(n.until, Math.min(now + HAND_TIME, n.due + 2 * HAND_TIME)); return { id, side: I.side, until: n.until }; }
// … and has seen to it.
export function byHand(p, id, now, rnd) {
  const [I, n] = open(p, id); C.ensure(HAND[n.k] && n.hand && now - n.hand >= HAND_MIN, '才剛開始，再等一下');
  I._said = []; const r = settleIncident(p, I, n, 'hand', now, rnd), said = I._said; delete I._said; I.rev++; const faith = HAND[n.k][0]; addFaith(p, faith);
  return { ...r, hand: true, side: I.side, k: n.k, id, cost: 0, faith, text: said.join('') };
}
export function setTake(p, side, on) { const I = bySide(p, side); C.ensure(I, '那裡還沒有島'); I.take = !!on; I.rev++; return I.take; }

function islandView(p, I, now) {
  const perDay = GROW_PER_DAY + (core(I).grow || 0) + Math.floor(alive(I).length / 3);
  return {
    v: 2, side: I.side, sideName: SIDE_NAMES[I.side], type: I.type, name: islandName(I), nm: NM.view(I, core(I).isle, now), coreName: core(I).name, rev: I.rev, M, MID, GAP, row: I.row,
    cells: I.cells.map(a => a ? a.blood > now ? [a.h, a.t, a.o || '', a.home || a.name || '', a.b || I.type, 1] : [a.h, a.t, a.o || '', a.home || a.name || '', a.b || I.type] : 0),
    sharkHit: I.sharkHit && now - I.sharkHit.t < BLOOD_DAYS * DAY ? I.sharkHit : null, land: land(I), cap: cap(I),
    shifting: I.cells.filter(a => a && a.b !== I.type).length, bath: hasBath(p, I), travel: travelOf(I), mode: travelMode(p, I), ways: travelWays(p, I), transports: transports(p, I),
    people: I.people.map(x => { const sg = stage(x, now), rk = rank(x), mood = Math.round(Number.isFinite(x.mood) ? x.mood : 60), mate = x.mate ? islander(I, x.mate) : null; return {
      id: x.id, kind: x.kind, kindName: KINDS[x.kind].name, name: x.name, st: x.st, home: x.home, visits: x.visits, faith: x.faith, carry: x.carry || null, why: x.why || null, bathed: bathed(x, now),
      stage: sg, stageName: STAGES[sg], days: Math.max(0, Math.floor((now - x.since) / DAY)), mood, moodName: moodName(mood), rank: rk, rankName: RANKS[rk].name, nextRank: RANKS[rk + 1] && x.kind !== 'child' ? RANKS[rk + 1].n : 0,
      mate: mate ? mate.name : '', of: x.of || '', friends: x.st === 'gone' ? [] : friendsOf(I, x).filter(y => y !== mate).map(y => y.name), likes: KINDS[x.kind].like.map(k => k.replace('*', '')).filter(k => TAKEABLE.has(k) && Object.hasOwn(C.items, k)),
      wish: x.wish ? { item: x.wish.item, until: x.wish.until, have: (p.inventory?.[x.wish.item] || 0) > 0 } : null, gifted: x.gifted === C.day(now), wishes: x.wishes || 0, bond: BD.of(x, now) }; }),
    cats: (I.cats || []).map(c => ({ id: c.id, name: c.name, seed: c.seed, petted: c.pet === C.day(now), pets: c.pets || 0 })), catCap: catCap(I),
    folk: FK.view(I, now, C.day(now)),
    fest: I.fest && I.fest.until > now ? I.fest.until : 0, mood: alive(I).length ? Math.round(alive(I).reduce((n, x) => n + (Number.isFinite(x.mood) ? x.mood : 60), 0) / alive(I).length) : 0,
    incidents: I.incidents.map(n => ({ id: n.id, k: n.k, name: INCIDENTS[n.k].name, who: n.who, with: n.with || null, text: describe(I, n), cost: n.cost, until: n.until, hand: HAND[n.k]?.[0] || 0, ...(n.shark ? { shark: n.shark } : {}) })),
    link: { seg: I.link.seg, ex: I.link.ex, uw: I.link.uw, linked: linked(I), own: { ...ownOf(I) }, restyle: Object.fromEntries(Object.keys(LINKS).map(k => [k, restylePlan(p, I, k)])) }, log: I.log.slice(-30), memorial: I.memorial, stock: I.stock, take: I.take !== false,
    growth: { perDay, progress: I.grow || 0, next: I.at + Math.ceil(Math.max(0, 1 - (I.grow || 0)) * 24 / perDay) * HOUR },
    bridgeCost: BRIDGE_COST, landCost: LAND_COST, takeChance: TAKE_CHANCE, links: LINKS,
  };
}
export function view(p, now) {
  const list = isles(p).map(I => islandView(p, I, now)), d = C.day(now);
  const today = p.isleFaith?.day === d ? p.isleFaith.n : 0, limit = dailyLimit(p), inv = p.inventory || {};
  for (const v of list) { v.today = today; v.dailyFaith = limit; }
  return { isles: list, isle2: list[0] || null, isleSides: p.island ? freeSides(p) : [], isleMax: MAX_ISLES, isleGifts: list.length ? Object.keys(inv).filter(k => inv[k] > 0 && TAKEABLE.has(k) && Object.hasOwn(C.items, k)) : [], wishFaith: WISH_FAITH,
    petFaith: { n: p.catFaith?.day === d ? p.catFaith.n : 0, limit: PET_FAITH_DAILY, every: PET_GIFT_EVERY },
    linkPieces: Object.fromEntries(Object.keys(LINKS).map(k => [k, p.shards?.['link_' + k] || 0])) };
}

// v295 連島全貌: a linked friend's 離島, light enough to draw beside your own (no logs, wishes or incidents).
export function linkView(p, now) {
  return isles(p).map(I => ({
    v: 2, side: I.side, type: I.type, name: islandName(I), rev: I.rev, M, MID, GAP, row: I.row,
    cells: I.cells.map(a => a ? [a.h, a.t, a.o || '', a.home || a.name || '', a.b || I.type] : 0),
    link: { seg: I.link.seg, ex: I.link.ex, uw: I.link.uw, linked: linked(I) },
    fest: I.fest && I.fest.until > now ? I.fest.until : 0, folk: FK.small(I), ...(travelWays(p, I).includes('boat') ? { boat: 1 } : {}), // (v357: there is a landing)
    people: I.people.filter(x => x.st !== 'gone' && x.st !== 'away').map(x => ({ id: x.id, kind: x.kind, st: x.st, home: x.home, stage: stage(x, now), mood: Math.round(Number.isFinite(x.mood) ? x.mood : 60) })),
    cats: (I.cats || []).map(c => ({ id: c.id, name: c.name, seed: c.seed })),
  }));
}

// Emulator tests only: index.js strips every _test field from real requests.
export function rewind(p, hours) {
  const d = Math.max(0, Math.min(24 * 30, Number(hours) || 0)) * HOUR; if (!d) return;
  for (const I of isles(p)) {
    for (const k of ['at', 'made', 'lastArrive', 'lastFest', 'mourn', 'lastCat']) if (Number.isFinite(I[k])) I[k] -= d;
    for (const c of I.cats || []) { c.at -= d; delete c.pet; }
    FK.rewind(I, d); NM.rewind(I, d);
    if (I.fest) I.fest.until -= d;
    for (const x of I.people) { for (const k of ['since', 'next', 'back', 'until', 'gone', 'adult']) if (Number.isFinite(x[k])) x[k] -= d; if (x.wish) { x.wish.at -= d; x.wish.until -= d; } delete x.gifted; delete x.craft; }
    for (const n of I.incidents) { n.at -= d; n.until -= d; }
    for (const e of I.log) e.t -= d;
  }
  if (p.isleFaith) p.isleFaith.day = null;
  if (p.catFaith) p.catFaith.day = null;
  for (const e of p.coreEggs || []) e.at -= d;
}
// A calamity sent by an angered deity: one healthy islander falls ill. Returns the victim's name, or null if no one can be struck.
export function wrath(p, now, rnd) {
  for (const I of isles(p)) {
    const ok = alive(I).filter(x => x.st === 'ok' && !I.incidents.some(n => n.who === x.id));
    if (!ok.length) continue;
    const who = ok[rnd.int(0, ok.length)]; openIncident(I, 'wrath', who, now); I.rev++; return who.name;
  }
  return null;
}
export function forceIncident(p, k, now, side) {
  const I = side ? bySide(p, side) : isles(p)[0], def = INCIDENTS[k]; if (!I || !def) return;
  const ok = alive(I).filter(x => x.st === 'ok' && !I.incidents.some(n => n.who === x.id) && (k !== 'shark' || x.kind !== 'child')), who = def.who ? ok[0] : null;
  if (def.who && !who) return;
  const extra = {}; if (k === 'quarrel') { if (!ok[1]) return; extra.with = ok[1].id; }
  if (k === 'shark') extra.shark = (I.memorial.length + (I.next || 0)) % 2 ? 'goblin' : 'megalodon';
  openIncident(I, k, who, now, extra); I.rev++;
}
export function forceLife(p, what, now, rnd, side) {
  const I = side ? bySide(p, side) : isles(p)[0]; if (!I) return;
  if (what === 'join') { recruit(p, I, now, rnd, true); I.rev++; return; }
  if (what === 'folk' || what.startsWith('folk:')) { // folk:<belief>:<devotion>:<rite now>
    const [, k, dev, rite] = what.split(':'); if (!I.folk?.k || k && I.folk.k !== k) folkBegin(p, I, now, rnd, Number(dev) || 0, k || undefined); else if (dev) I.folk.dev = Number(dev); if (rite) { if (!I.folk.rites.includes(rite)) I.folk.rites.push(rite); I.folk.now = { k: rite, at: now, until: now + 2 * HOUR, big: true }; } if (FK.needsAltar(I)) folkAltar(I); I.rev++; return; }
  const ok = alive(I).filter(x => x.st === 'ok'), x = ok[0]; if (!x) return;
  for (const y of alive(I)) life(y, now, rnd);
  if (what === 'wish') { const inv = p.inventory || {}, own = Object.keys(inv).filter(k => inv[k] > 0 && TAKEABLE.has(k) && !TERRAIN.has(k) && k !== 'raise'); x.wish = { item: own[0] || likeItems(x)[0], at: now, until: now + WISH_HOURS * HOUR }; log(I, now, 'wish', x.name + ' 許了個心願：想要一個「' + C.items[x.wish.item] + '」。'); }
  else if (what === 'pair') { const a = ok.filter(y => y.kind !== 'child'); if (a[1]) { strain(I, a[0].id, a[1].id, 79 - tie(I, a[0].id, a[1].id)); bond(p, I, a[0], a[1], 5, now); } }
  else if (what === 'baby') { const a = ok.find(y => y.mate && islander(I, y.mate)); if (a) birth(p, I, a, now, rnd); }
  else if (what === 'grow') { const c = alive(I).find(y => y.kind === 'child'); if (c) c.since = now - GROW_UP; }
  else if (what === 'elder') x.span = Math.floor(lived(x, now)) + 2;
  else if (what === 'old') x.span = Math.floor(lived(x, now));
  else if (what === 'sad') x.mood = 5;
  else if (what === 'happy') for (const y of alive(I)) y.mood = 90;
  else if (what === 'master') x.visits = Math.max(x.visits, 30);
  else if (what === 'fest') festival(p, I, now);
  I.rev++;
}
