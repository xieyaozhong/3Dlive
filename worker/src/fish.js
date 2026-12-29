// v353 釣魚: what swims where and when, rods and bait, the basket, the book of fish, and what the fish shop pays.
// The page plays the game with the line; the server decides what bites, how big it is and what it is worth, and it only
// believes in a catch that took as long as a catch takes. p.fish = { rod, rods, bait, bag, bk, dex, day, cast, got, n }.
import * as C from './core.js';
import { livesIn } from './invite.js';

export const TIERS = ['普通', '稀有', '極稀有', '傳說'];
// key: [name, tier, where (s sea · d deep sea · p pond), when (day · night · dusk · ''), weather ('' any · wet · snow · fog),
//       season, size from, to in cm, price, island it belongs to, weight among its tier]
export const FISH = {
  aji: ['竹筴魚', 0, 'sd', '', '', '', 14, 32, 3], iwashi: ['沙丁魚', 0, 'sd', '', '', '', 10, 22, 2], saba: ['鯖魚', 0, 'sd', '', '', '', 25, 48, 4], kisu: ['沙鮻', 0, 's', 'day', '', '', 12, 28, 3],
  sanma: ['秋刀魚', 0, 'sd', '', '', 'autumn', 24, 42, 5],
  kasago: ['石狗公', 0, 's', 'night', '', '', 14, 30, 4], karei: ['比目魚', 0, 's', '', '', '', 20, 50, 5], bora: ['烏魚', 0, 's', '', '', '', 30, 65, 4], sayori: ['水針魚', 0, 's', 'day', '', '', 20, 40, 4],
  fugu: ['河豚', 0, 's', '', '', '', 12, 30, 5], tako: ['章魚', 0, 's', 'night', '', '', 25, 70, 6], ika: ['透抽', 0, 'sd', 'night', '', '', 15, 45, 6], kani: ['花蟹', 0, 's', '', '', '', 10, 24, 5],
  ebi: ['草蝦', 0, 's', '', '', '', 8, 22, 4], anago: ['星鰻', 0, 's', 'night', '', '', 35, 80, 6],
  funa: ['鯽魚', 0, 'p', '', '', '', 10, 28, 3], koi: ['鯉魚', 0, 'p', '', '', '', 30, 75, 5], medaka: ['青鱂', 0, 'p', 'day', '', '', 2, 5, 2], dojo: ['泥鰍', 0, 'p', '', '', '', 8, 18, 3],
  namazu: ['鯰魚', 0, 'p', 'night', '', '', 30, 70, 6], zarigani: ['螯蝦', 0, 'p', '', '', '', 6, 14, 3], kingyo: ['金魚', 0, 'p', 'day', '', '', 6, 20, 4], otama: ['蝌蚪', 0, 'p', '', '', 'spring', 2, 5, 2],
  tai: ['真鯛', 1, 'sd', '', '', '', 30, 85, 16], suzuki: ['鱸魚', 1, 's', 'dusk', '', '', 40, 95, 14], buri: ['青魽', 1, 'sd', '', '', 'winter', 60, 110, 20], katsuo: ['鰹魚', 1, 'sd', 'day', '', 'summer', 40, 80, 16],
  tachiuo: ['白帶魚', 1, 'sd', 'night', '', '', 70, 140, 15], kurage: ['月光水母', 1, 's', 'night', '', '', 15, 40, 14], umauo: ['海馬', 1, 's', '', '', '', 5, 12, 15], tobiuo: ['飛魚', 1, 'sd', 'day', '', '', 22, 40, 13],
  ayu: ['香魚', 1, 'p', 'day', '', 'summer', 14, 30, 13], unagi: ['鰻魚', 1, 'p', 'night', '', '', 40, 85, 16], nishiki: ['錦鯉', 1, 'p', '', '', '', 35, 80, 18], yamame: ['山女鱒', 1, 'p', '', 'wet', '', 18, 40, 15], suppon: ['鱉', 1, 'p', '', '', '', 15, 35, 17],
  maguro: ['黑鮪魚', 2, 'd', '', '', '', 120, 260, 55], kajiki: ['旗魚', 2, 'd', 'day', '', '', 150, 320, 60], manbo: ['翻車魚', 2, 'd', 'day', '', '', 120, 250, 52], ryugu: ['皇帶魚', 2, 'sd', 'night', 'fog', '', 300, 700, 70], iseebi: ['龍蝦', 2, 's', 'night', '', '', 25, 50, 42], himemasu: ['月光鱒', 2, 'p', 'night', '', '', 30, 60, 44],
  sakuradai: ['櫻鯛', 1, 's', '', '', '', 15, 35, 18, 'sakura'], inauo: ['稻花魚', 0, 'sp', '', '', '', 10, 22, 6, 'paddy'], takeuo: ['竹節魚', 1, 'sp', '', '', '', 18, 40, 17, 'bamboo'], hanauo: ['花瓣魚', 1, 'sp', '', '', '', 14, 30, 17, 'meadow'], shiomaneki: ['招潮蟹', 0, 's', '', '', '', 4, 9, 6, 'tide'],
  matsurigyo: ['獅子頭金魚', 1, 'sp', '', '', '', 10, 26, 18, 'festival'], yogan: ['熔岩鯛', 1, 's', '', '', '', 30, 70, 24, 'ember'], wakasagi: ['冰下公魚', 0, 'sp', '', '', '', 8, 16, 6, 'snow'], yukiuo: ['雪晶魚', 1, 'sp', '', '', '', 20, 45, 21, 'snow'], denki: ['電光魚', 1, 's', '', '', '', 20, 55, 22, 'neon'],
  nekouo: ['貓臉鯰', 1, 'sp', '', '', '', 20, 50, 20, 'cat'], kinoko: ['菇帽魚', 1, 'sp', '', '', '', 12, 30, 18, 'mushroom'], ame: ['糖果魚', 1, 's', '', '', '', 10, 28, 18, 'candy'], suisho: ['水晶魚', 1, 's', '', '', '', 15, 40, 24, 'crystal'], ginga: ['銀河魚', 2, 's', '', '', '', 25, 70, 48, 'starry'],
  hitodama: ['鬼火魚', 2, 's', 'night', '', '', 15, 40, 46, 'yokai'], sabaku: ['綠洲鱂', 1, 'sp', '', '', '', 6, 14, 16, 'oasis'], kumanomi: ['小丑魚', 0, 's', '', '', '', 6, 12, 7, 'coral'], ryuodai: ['龍王鯛', 2, 's', '', '', '', 80, 180, 50, 'coral'], shinshi: ['神使魚', 2, 'sp', '', '', '', 30, 60, 50, 'divine'],
  kinryu: ['金鱗龍魚', 3, 'sp', 'dusk', '', '', 80, 160, 220], tsukikoi: ['月輪錦鯉', 3, 'p', 'night', '', '', 60, 110, 200], nijihime: ['虹姬鯛', 3, 's', '', 'wet', '', 50, 95, 210], hoshikujira: ['星屑小鯨', 3, 'd', 'night', '', '', 180, 360, 260],
  // The second volume. The first 66 IDs and their order remain stable for existing albums.
  ishidai: ['石鯛', 1, 's', 'day', '', '', 25, 68, 16], kawahagi: ['剝皮魚', 0, 's', '', '', 'autumn', 12, 33, 5], konoshiro: ['斑鰶', 0, 'sd', '', '', 'spring', 14, 30, 4],
  chouchou: ['黃蝶魚', 1, 's', 'day', '', 'summer', 9, 21, 16], hotaru: ['螢火魷', 1, 'sd', 'night', '', 'spring', 5, 10, 18], akaei: ['藍點魟', 2, 's', '', '', 'summer', 35, 85, 48],
  shiira: ['鬼頭刀', 1, 'd', 'day', '', '', 55, 165, 23], jinbei: ['鯨鯊', 2, 'd', 'day', '', 'summer', 350, 950, 70], anko: ['燈籠鮟鱇', 2, 'd', 'night', '', '', 18, 62, 52],
  coel: ['腔棘魚', 2, 'd', '', 'wet', '', 95, 190, 66], tanago: ['鰟鮍', 0, 'p', '', '', 'spring', 4, 10, 4], kawamutsu: ['溪哥', 0, 'p', 'day', '', '', 9, 21, 4],
  nijimasu: ['虹鱒', 1, 'p', '', 'wet', '', 24, 76, 18], demekin: ['黑出目金', 1, 'p', 'dusk', '', '', 7, 19, 16], hasugoi: ['蓮華錦鯉', 2, 'p', '', '', 'summer', 35, 94, 49],
  momiji: ['紅葉扇魚', 1, 'sp', '', '', 'autumn', 14, 32, 19], ajisai: ['繡球花魚', 1, 'sp', '', 'wet', '', 16, 28, 20, 'sakura'], fubuki: ['吹雪冰魚', 1, 'sd', '', 'snow', '', 7, 22, 19],
  suzuran: ['鈴蘭水母', 2, 'sp', '', '', '', 10, 35, 50, 'snow'], matsuri: ['提燈鮟鱇', 2, 's', 'night', '', '', 22, 55, 52, 'festival'], shiranui: ['不知火鰻', 2, 's', '', '', '', 65, 135, 54, 'ember'],
  seiryu: ['霧海青龍', 3, 'd', '', 'fog', '', 170, 390, 250], aurora: ['極光鬼蝠魟', 3, 'sd', '', 'snow', '', 180, 420, 250], raijin: ['雷鳴錦鯉', 3, 'p', '', 'wet', '', 80, 155, 230],
};
// v367 every fish has three rarer looks: 異色 another colour · 變異 something has grown on it, or it has grown · 神佑 a god watches over it.
// In the basket and at the counter such a fish is written k~s, k~m, k~g; the book keeps them with their kind (dex[k].a).
// [name, how often in percent, worth how many times as much (by grade), faith for the first of its kind (by grade)]
export const LOOKS = { s: ['異色', 4, [5, 4, 3, 2], [30, 50, 90, 200]], m: ['變異', 2.6, [6, 5, 3.5, 2.2], [40, 70, 120, 250]], g: ['神佑', 1, [15, 10, 6, 4], [100, 150, 250, 500]] };
// Nobody waits for ever: after this many plain fish in a row the next one is something else.
const SURE = 45, HUGE = new Set(['ebi', 'koi', 'medaka', 'buri']);
// Which god watches over which fish (the ids of the page's deities). Where that god lives, its fish are blessed three times as often.
export const GOD = { aji: 'sumiyoshi', iwashi: 'munakata', saba: 'sumiyoshi', kisu: 'shiotsuchi', sanma: 'hachimanGod', kasago: 'raijin', karei: 'makemake', bora: 'mazu', sayori: 'tanabataGod', fugu: 'sukunahikona', tako: 'sukunahikona', ika: 'shirayama', kani: 'cityGuard', ebi: 'harvest', anago: 'hoshiwatari', funa: 'ubusuna', koi: 'takaokami', medaka: 'toyouke', dojo: 'uzume', namazu: 'mountain', zarigani: 'odin', kingyo: 'rice', otama: 'water', tai: 'ebisuGod', suzuki: 'tenjin', buri: 'trade', katsuo: 'hachimanGod', tachiuo: 'takeminakata', kurage: 'raihoushin', umauo: 'zeus', tobiuo: 'skyTransit', ayu: 'seoritsu', unagi: 'ukemochi', nishiki: 'benzaiten', yamame: 'tenjin', suppon: 'iwanaga', maguro: 'zeus', kajiki: 'odin', manbo: 'royalGuardian', ryugu: 'sea', iseebi: 'harvest', himemasu: 'makami', sakuradai: 'sakuya', inauo: 'toyouke', takeuo: 'tanabataGod', hanauo: 'kayano', shiomaneki: 'shiotsuchi', matsurigyo: 'cityGuard', yogan: 'sakuya', wakasagi: 'net', yukiuo: 'shirayama', denki: 'net', nekouo: 'trade', kinoko: 'forest', ame: 'ukemochi', suisho: 'omoikane', ginga: 'hoshiwatari', hitodama: 'kiritomoshi', sabaku: 'sarutahiko', kumanomi: 'uzume', ryuodai: 'sea', shinshi: 'plain', kinryu: 'royalGuardian', tsukikoi: 'makami', nijihime: 'benzaiten', hoshikujira: 'skyTransit', ishidai: 'iwanaga', kawahagi: 'itakeru', konoshiro: 'rice', chouchou: 'kayano', hotaru: 'munakata', akaei: 'raihoushin', shiira: 'makemake', jinbei: 'ebisuGod', anko: 'sarutahiko', coel: 'ubusuna', tanago: 'shirayama', kawamutsu: 'seoritsu', nijimasu: 'water', demekin: 'omoikane', hasugoi: 'benzaiten', momiji: 'mountain', ajisai: 'water', fubuki: 'seoritsu', suzuran: 'uzume', matsuri: 'mazu', shiranui: 'kiritomoshi', seiryu: 'takaokami', aurora: 'skyTransit', raijin: 'raijin' };
export const split = key => { const [k, a = ''] = String(key).split('~'); return Object.hasOwn(FISH, k) && Object.hasOwn(LOOKS, a) ? [k, a] : [String(key), '']; };
// What the fish shop gives for a certain number of these looks.
export const LOOK_GIFTS = [[5, { faith: 120 }], [15, { faith: 260, tickets: 2 }], [40, { faith: 600, tickets: 5 }], [90, { faith: 1200, tickets: 8 }], [160, { faith: 2400, tickets: 12 }], [270, { faith: 6000, tickets: 30 }]];
// What is not a fish at all.
export const ODD = { boot: ['舊靴子', 1], geta: ['單隻木屐', 1], drift: ['漂流木', 2], shell: ['貝殼', 3], bottle: ['瓶中信', 0], chest: ['小寶箱', 0] };
// v356 the giants, once in a long while, only at sea. They are not for the basket: the shark and the whale go back to the water, and the
// mermaid was never a catch. [name, chance at the shore, out at sea, size from, to in cm, faith, what the first one leaves, how it pulls]
export const GIANTS = { goblin: ['哥布林鯊', 1.1, 1.8, 280, 520, 45, 'sharkJaw', 3.4], megalodon: ['巨齒鯊', .35, .9, 1200, 1900, 90, 'sharkJaw', 4.2], humpback: ['座頭鯨', .5, 1.1, 1100, 1700, 70, 'whaleFount', 3], blue: ['藍鯨', .2, .6, 2200, 3100, 110, 'whaleFount', 3.4], mermaid: ['美人魚', .9, 1.3, 0, 0, 60, 'mermaidHarp', 1.4] };
const MAID = ['「哎呀，勾到我的頭髮了。」', '「原來是你在上面呀，我還以為是海草。」', '「今天的飯粒有點鹹，下次放甜一點的好嗎？」', '「我只是想看看，是誰每天坐在這裡。」', '「這顆給你，換你剛剛那首沒唱完的歌。」', '「不要告訴鯊魚你見過我，牠會吃醋。」'];
// [name, price, how wide the zone is, how much luck, what it says]
export const RODS = { bamboo: ['竹釣竿', 0, 1, 0, '釣具店送的第一根竿子'], kiri: ['桐木釣竿', 300, 1.14, .06, '輕，握久了也不累'], urushi: ['朱漆釣竿', 900, 1.28, .14, '彈性好，大魚也拉得住'], moon: ['月光釣竿', 2400, 1.42, .26, '夜裡會微微發亮'], dragon: ['龍鬚釣竿', 6000, 1.6, .42, '傳說裡的魚也認得它'] };
// [name, price for ten, chances added to rare · very rare · legendary, how much sooner they bite, what it says]
export const BAITS = { rice: ['飯粒', 0, [0, 0, 0], 1, '用不完'], worm: ['蚯蚓', 25, [6, .5, 0], .7, '魚很快就上鉤'], shrimp: ['蝦餌', 60, [12, 2, .1], .85, '稀有的魚愛吃'], glow: ['螢光餌', 130, [15, 5, .4], .9, '夜裡特別有用'], gold: ['黃金餌', 320, [18, 11, 1.6], .85, '大魚和傳說的魚'] };
const ORDER = Object.keys(RODS), PER = 10, STAY = 5 * 60000, BAG = 120, FULL_PRICE = 40;
// How long the fish that is on the line takes at the very least.
const QUICK = 5000, NEW_BONUS = [5, 15, 40, 120];
// What the fish shop gives for a certain number of kinds, or of points of fish handed over.
export const DEX_GIFTS = [[8, { faith: 60 }], [16, { faith: 120, item: 'gyotaku' }], [28, { faith: 200, item: 'fishTank' }], [40, { faith: 300, item: 'livePond' }], [54, { faith: 600, item: 'tairyo' }]];
export const SWAPS = { octoPots: ['章魚壺', 4, 0], netRack: ['漁網架', 8, 0], gyotaku: ['魚拓掛軸', 5, 1], fishTank: ['玻璃魚缸', 8, 1], livePond: ['活魚池', 3, 2], tairyo: ['大漁旗', 5, 2] };

export function state(p) { const f = p.fish ||= {}; f.rod ||= 'bamboo'; f.rods ||= ['bamboo']; f.bait ||= { on: 'rice' }; f.bag ||= {}; f.dex ||= {}; f.got ||= []; f.n ||= 0; return f; }
const count = f => Object.values(f.bag).reduce((s, b) => s + b.n, 0);
const luckOf = f => RODS[f.rod][3];
// What may bite here and now, and how likely each grade is.
export function pool(at) {
  const L = [[], [], [], []]; for (const [k, F] of Object.entries(FISH)) { const [, tier, where, when, weather, season, , , , isle] = F; if (!where.includes(at.w)) continue; if (isle && isle !== at.isle) continue; if (when && when !== at.tod) continue; if (weather && weather !== at.wx) continue; if (season && season !== at.season) continue; L[tier].push([k, isle ? 3.5 : when || weather || season ? 1.4 : 1]); }
  return L;
}
export function chances(f, at) { const b = BAITS[f.bait.on], l = luckOf(f), night = f.bait.on === 'glow' && at.tod !== 'night' ? .4 : 1; return [22 + b[2][0] * night + l * 22, (at.w === 'd' ? 5 : 2.6) + b[2][1] * night + l * 7, .35 + b[2][2] * night + l * 1.1]; }
const clean = a => ({ w: ['s', 'd', 'p'].includes(a?.w) ? a.w : 's', tod: ['day', 'night', 'dusk'].includes(a?.tod) ? a.tod : 'day', wx: ['wet', 'snow', 'fog'].includes(a?.wx) ? a.wx : '', season: ['spring', 'summer', 'autumn', 'winter'].includes(a?.season) ? a.season : '', isle: /^[a-z]{2,12}$/.test(a?.isle || '') ? a.isle : '', o: a?.o === 2 ? 2 : a?.o === 1 ? 1 : 0, r: Number.isFinite(a?.r) ? Math.max(0, Math.min(10, Math.round(a.r))) : 5 }); // r: v360, how far the line was thrown (0 close by · 10 as far as it goes)
const pickW = (L, rnd) => { let n = rnd.int(0, 1000) / 1000 * L.reduce((s, x) => s + x[1], 0); for (const [k, w] of L) { n -= w; if (n < 0) return k; } return L[L.length - 1][0]; };
const eaten = (f, b) => { if (b && b !== 'rice' && f.bait[b] > 0) f.bait[b]--; if (f.bait.on !== 'rice' && !(f.bait[f.bait.on] > 0)) f.bait.on = 'rice'; };
// How likely each of the giants is, in percent.
export function giantChances(f, at) { if (at.w === 'p' || !at.o) return []; // (at.o: how much open water there is: 1 enough for a mermaid, 2 for all of them; a page that does not say gets none)
  const m = 1 + luckOf(f) + (f.bait.on === 'gold' ? .7 : 0); return Object.entries(GIANTS).filter(([k]) => at.o === 2 || k === 'mermaid').map(([k, G]) => [k, G[at.w === 'd' ? 2 : 1] * m * (k === 'mermaid' && at.tod !== 'day' ? 2 : 1) * (k === 'mermaid' && at.wx === 'fog' ? 1.5 : 1)]); }
// How likely each of the looks is for this kind, in percent.
export function lookChances(p, f, k) {
  const m = 1 + luckOf(f) * 1.1 + ({ shrimp: .15, glow: .25, gold: .5 }[f.bait.on] || 0), home = !!p.island?.tiles?.some(a => a?.o === 'shrine' && livesIn(a, GOD[k]));
  return { g: LOOKS.g[1] * m * (home ? 3 : 1), m: LOOKS.m[1] * m, s: LOOKS.s[1] * m };
}
export const looksOf = f => { const n = { s: 0, m: 0, g: 0 }; for (const d of Object.values(f.dex)) for (const a in d.a || {}) if (a in n) n[a]++; return n; };
const weight = (k, cm) => FISH[k] && cm ? Math.min(130, Math.round(100 * (cm - FISH[k][6]) / (FISH[k][7] - FISH[k][6]))) : 0;
function bite(p, f, at, now, rnd, force) { // (force: emulator tests only)
  if (f.bait.on !== 'rice' && !(f.bait[f.bait.on] > 0)) f.bait.on = 'rice';
  const L = pool(at), [r, e, g] = chances(f, at), n = rnd.int(0, 10000) / 100, odd = rnd.int(0, 1000);
  let huge = ''; { let x = rnd.int(0, 100000) / 1000; for (const [k, c] of giantChances(f, at)) { x -= c; if (x < 0) { huge = k; break; } } }
  if (GIANTS[force]) huge = force;
  let tier = n < g ? 3 : n < g + e ? 2 : n < g + e + r ? 1 : 0; while (tier && !L[tier].length) tier--;
  let k, cm = 0; if (huge) { k = huge; const G = GIANTS[k]; cm = G[4] ? Math.round(G[3] + (G[4] - G[3]) * (rnd.int(0, 1000) + rnd.int(0, 1000)) / 2000) : 0; } else if (tier < 1 && odd < 95 || !L[tier].length) k = pickW([['boot', 3], ['geta', 2], ['drift', 3], ['shell', 4], ['bottle', 2.4], ['chest', 1.3]], rnd);
  else { k = pickW(L[tier], rnd); const F = FISH[k], u = (rnd.int(0, 1000) + rnd.int(0, 1000) + rnd.int(0, 1000)) / 3000, z = Math.max(0, Math.min(1, u * 1.02 + luckOf(f) * .12 + (at.r - 5) * .016)); // (far out they are bigger)
    cm = Math.round((F[6] + (F[7] - F[6]) * z) * 10) / 10; }
  const [fk, fa] = split(force); if (!huge && FISH[fk]) { k = fk; cm = FISH[k][7]; }
  let a = ''; if (FISH[k]) {
    const c = lookChances(p, f, k); let x = rnd.int(0, 100000) / 1000; if ((f.dry || 0) >= SURE) x *= (c.g + c.m + c.s) / 100; for (const q of ['g', 'm', 's']) { x -= c[q]; if (x < 0) { a = q; break; } } if (force) a = fa;
    const F = FISH[k], z = Math.max(0, Math.min(1, (cm - F[6]) / (F[7] - F[6]))); if (a === 'm') cm = Math.round(F[7] * (HUGE.has(k) ? 2 + .6 * z : 1.12 + .42 * z) * 10) / 10; else if (a === 'g') cm = Math.round((F[6] + (F[7] - F[6]) * (.6 + .4 * z)) * 10) / 10;
  }
  const id = (now % 1e10).toString(36) + rnd.int(0, 1296).toString(36);
  const G = GIANTS[k], wait = Math.round((2600 + rnd.int(0, 6200)) * BAITS[f.bait.on][3] * (.88 + at.r * .024)), F = FISH[k]; // (and close by they bite sooner)
  const line = { id, wait, pull: G ? G[7] : F ? F[1] + 1 : 0, big: weight(k, cm), k, cm, ...(a ? { a } : {}) }; // (k, cm, a: its shadow is seen as soon as it bites)
  f.cast = { id, k, cm, t: now, at, b: f.bait.on, wait, ...(a ? { a } : {}) }; return line;
}
// The same line again for somebody who lets go before it could have bitten: nobody can look through the sea for a better one. That holds
// for each place, whatever the distance; a line taken from the shore to deeper water (v360) finds the first one again when it comes back.
const place = at => JSON.stringify({ ...at, r: 0 }), early = (c, now) => !!c?.wait && now - c.t < STAY && now - c.t <= c.wait + 300;
const lineOf = c => { const G = GIANTS[c.k], F = FISH[c.k]; return { id: c.id, wait: c.wait, pull: G ? G[7] : F ? F[1] + 1 : 0, big: weight(c.k, c.cm), k: c.k, cm: c.cm, ...(c.a ? { a: c.a } : {}) }; };
function again(f, at, now) {
  const c = f.cast; if (!early(c, now)) return null; if (place(c.at) === place(at)) { c.t = now; return lineOf(c); }
  const { alt: a, ...rest } = c; if (!a || place(a.at) !== place(at)) return null; f.cast = { ...a, t: now, alt: rest }; return lineOf(f.cast);
}
export function worth(k, cm, a = '') {
  if (ODD[k]) return ODD[k][1]; const F = FISH[k], v = F[8] * (.7 + .75 * Math.min(1, (cm - F[6]) / (F[7] - F[6]))); return Math.max(1, Math.round(a ? v * LOOKS[a][2][F[1]] * (a === 'm' ? Math.sqrt(Math.max(1, cm / F[7])) : 1) : v));
}
const LETTERS = ['「撿到這封信的人，希望你今天吃得很飽。」', '「我住在很小的島上，晚上有很多星星。你那邊呢？」', '「如果你也在釣魚，我們就是同一片海的朋友。」', '「對不起，那天是我把你的風箏弄丟的。」', '「請替我跟海龜說生日快樂。」', '「這瓶子漂了三年。你好，三年前的我說。」'];
// d.do = home · cast · land · lose · rod · bait · wear · sell · swap · gift
export function act(p, d, now, rnd) {
  C.ensure(p.island, '請先生成島嶼'); const f = state(p), t = p.tally ||= {}, out = {}, day = C.day(now), give = (k, n = 1) => { p.inventory = { ...p.inventory, [k]: (p.inventory?.[k] || 0) + n }; }, faith = n => { p.faith = Math.min(C.MAX_FAITH ?? 1000000, (p.faith || 0) + n); };
  if (!f.day || f.day.d !== day) f.day = { d: day, sold: 0, want: null };
  switch (d.do) {
    case 'home': break;
    case 'cast': case 'land': {
      if (d.do === 'land') {
        const c = f.cast; C.ensure(c && c.id === d.id, '魚線斷了，再拋一次吧'); C.ensure(now - c.t >= QUICK, '收得太快了，魚還沒咬穩'); C.ensure(now - c.t < STAY, '等太久，魚已經游走了'); f.cast = null; f.n++; t.fish = (t.fish || 0) + 1; eaten(f, c.b); const k = c.k, a = c.a || '', key = a ? k + '~' + a : k, G = GIANTS[k], v = G ? 0 : worth(k, c.cm, a), r = out.got = { k, cm: c.cm, v, ...(a ? { a } : {}) };
        if (G) {
          const g = f.giant ||= {}, x = g[k], y = g[k] ||= { n: 0, max: 0, t: now }; y.n++; if (x && c.cm > y.max && c.cm) r.best = true; y.max = Math.max(y.max, c.cm || 0); r.giant = true; r.faith = G[5] + rnd.int(0, 21); faith(r.faith); t.giants = Object.keys(g).length;
          if (!x) { r.new = true; r.bonus = 100; faith(100); } if (!(f.keep ||= []).includes(G[6])) { f.keep.push(G[6]); r.item = G[6]; give(G[6]); } else if (rnd.int(0, 100) < 22) { p.tickets = (p.tickets || 0) + 1; r.ticket = 1; }
          if (k === 'mermaid') { r.text = MAID[rnd.int(0, MAID.length)]; if (!r.item && rnd.int(0, 100) < 25) { r.item = 'mermaidPearl'; give('mermaidPearl'); } }
        }
        else if (k === 'bottle') { r.text = LETTERS[rnd.int(0, LETTERS.length)]; r.faith = 5 + rnd.int(0, 11); faith(r.faith); }
        else if (k === 'chest') { if (rnd.int(0, 100) < 55) { r.faith = 25 + rnd.int(0, 46); faith(r.faith); } else { const L = C.pools[rnd.int(0, 100) < 70 ? 0 : 1].items.filter(q => Object.hasOwn(C.items, q) && !['raise', 'path', 'grass', 'water'].includes(q)); r.item = L[rnd.int(0, L.length)]; give(r.item); } }
        else { if (count(f) >= BAG) { r.full = true; faith(v); r.faith = v; } else { const b = f.bag[key] ||= { n: 0, v: 0 }; b.n++; b.v += v; } if (FISH[k]) { f.dry = a ? 0 : (f.dry || 0) + 1; const x = f.dex[k], y = f.dex[k] ||= { n: 0, max: 0, t: now }; y.n++; if (!x) { r.new = true; r.bonus = NEW_BONUS[FISH[k][1]]; faith(r.bonus); if (FISH[k][1] === 3) t.fishKing = (t.fishKing || 0) + 1; t.fishKinds = Object.keys(f.dex).length; } else if (!a && c.cm > y.max && y.n > 2) r.best = true; if (a !== 'm') y.max = Math.max(y.max, c.cm);
          if (a) { const L = y.a ||= {}, w = L[a], q = L[a] ||= { n: 0, max: 0, t: now }; q.n++; if (!w) { r.look = LOOKS[a][3][FISH[k][1]]; faith(r.look); const n = looksOf(f); t.lookS = n.s; t.lookM = n.m; t.lookG = n.g; } else if (c.cm > q.max) r.best = true; q.max = Math.max(q.max, c.cm); } } }
        if (!d.more) break;
      }
      const at = clean(d.at), same = d.do === 'cast' ? again(f, at, now) : null; const was = f.cast, soon = d.do === 'cast' && !same && early(was, now); if (d.do === 'cast' && !same && !soon && was && now - was.t < STAY) eaten(f, was.b); // (whatever has had time to bite has eaten the bait)
      out.line = (d._testFish ? null : same) || bite(p, f, at, now, rnd, d._testFish); if (soon) { const { alt, ...rest } = was; f.cast.alt = rest; } break;
    }
    case 'lose': if (f.cast) eaten(f, f.cast.b); f.cast = null; break;
    case 'rod': { const R = RODS[d.k]; C.ensure(R && Object.hasOwn(RODS, d.k), '沒有這根釣竿'); if (!f.rods.includes(d.k)) { C.ensure(p.faith >= R[1], '信仰值不足'); p.faith -= R[1]; f.rods.push(d.k); out.bought = d.k; } f.rod = d.k; f.cast = null; break; }
    case 'bait': { const B = BAITS[d.k]; C.ensure(B && Object.hasOwn(BAITS, d.k) && B[1], '沒有這種魚餌'); const n = Math.max(1, Math.min(5, d.n | 0 || 1)); C.ensure(p.faith >= B[1] * n, '信仰值不足'); C.ensure((f.bait[d.k] || 0) + PER * n <= 200, '魚餌盒放不下了'); p.faith -= B[1] * n; f.bait[d.k] = (f.bait[d.k] || 0) + PER * n; f.bait.on = d.k; f.cast = null; out.bought = d.k; break; }
    case 'wear': { C.ensure(d.k === 'rice' || Object.hasOwn(BAITS, d.k) && f.bait[d.k] > 0, '這種魚餌用完了'); f.bait.on = d.k; f.cast = null; break; }
    case 'sell': {
      const L = d.k ? [String(d.k)] : Object.keys(f.bag).filter(k => !k.includes('~')); let n = 0, v = 0; // (whoever sells everything keeps the rare looks)
      const want = wanted(p, day);
      for (const k of L) { const b = Object.hasOwn(f.bag, k) ? f.bag[k] : null; if (!b) continue; for (let i = 0; i < b.n; i++) { const one = b.v / b.n; v += one * (f.day.sold < FULL_PRICE ? 1 : .5) * (split(k)[0] === want ? 3 : 1); f.day.sold++; n++; } delete f.bag[k]; }
      C.ensure(n, '魚簍是空的'); v = Math.round(v); faith(v); out.sold = { n, v }; break;
    }
    case 'swap': { // fish of one grade (or better) for something the shop has made
      const S = SWAPS[d.k]; C.ensure(S && Object.hasOwn(SWAPS, d.k) && Object.hasOwn(C.items, d.k), '魚屋沒有這樣東西'); let need = S[1]; const L = Object.keys(f.bag).filter(k => FISH[k] && FISH[k][1] >= S[2]).sort((a, b) => FISH[a][1] - FISH[b][1] || f.bag[a].v / f.bag[a].n - f.bag[b].v / f.bag[b].n); C.ensure(L.reduce((s, k) => s + f.bag[k].n, 0) >= need, '魚還不夠換這樣東西');
      for (const k of L) { const b = f.bag[k], n = Math.min(need, b.n); b.v = Math.round(b.v * (b.n - n) / b.n); b.n -= n; need -= n; if (!b.n) delete f.bag[k]; if (!need) break; } give(d.k); out.swapped = d.k; break;
    }
    case 'gift': if (d.w === 'look') { const i = d.i | 0, G = LOOK_GIFTS[i], n = looksOf(f), got = f.gotL ||= []; C.ensure(G && n.s + n.m + n.g >= G[0], '還沒有收集到那麼多種'); C.ensure(!got.includes(i), '這份謝禮已經領過了'); got.push(i); faith(G[1].faith); if (G[1].tickets) p.tickets = (p.tickets || 0) + G[1].tickets; out.gift = G[1]; break; }
    { const i = d.i | 0, G = DEX_GIFTS[i]; C.ensure(G && Object.keys(f.dex).length >= G[0], '還沒有收集到那麼多種'); C.ensure(!f.got.includes(i), '這份謝禮已經領過了'); f.got.push(i); faith(G[1].faith); if (G[1].item) give(G[1].item); out.gift = G[1]; break; }
    default: C.ensure(false, '未知操作');
  }
  out.my = view(p, now); return out;
}
// The fish the shop is short of today: the same all day, a different one for everybody.
export function wanted(p, day) { const L = Object.keys(FISH).filter(k => FISH[k][1] < 2 && !FISH[k][9] && !FISH[k][5]); let h = 7; for (const c of p.uid + day) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0; return L[h % L.length]; }
export function view(p, now) { const f = state(p), day = C.day(now), bag = {}, alt = {}; for (const [k, b] of Object.entries(f.bag)) (k.includes('~') ? alt : bag)[k] = b; // (a page from before v367 knows nothing of the looks)
  return { faith: p.faith || 0, rod: f.rod, rods: f.rods, bait: f.bait, bag, alt, gotL: f.gotL || [], dry: f.dry || 0, count: count(f), cap: BAG, dex: f.dex, giant: f.giant || {}, got: f.got, n: f.n, want: wanted(p, day), sold: f.day?.d === day ? f.day.sold : 0, full: FULL_PRICE }; }
// What somebody on the same island may see: which way the line goes, and the fish that is being held up.
export const seen = d => d && typeof d === 'object' && Number.isFinite(d.a) ? { a: Math.round(Math.max(-7, Math.min(7, d.a)) * 100) / 100, w: ['s', 'd', 'p'].includes(d.w) ? d.w : 's', r: Object.hasOwn(RODS, String(d.r)) ? String(d.r) : 'bamboo', k: [FISH, ODD, GIANTS].some(T => Object.hasOwn(T, String(d.k))) ? String(d.k) : '', ...(Object.hasOwn(FISH, String(d.k)) && Object.hasOwn(LOOKS, String(d.l)) ? { l: String(d.l) } : {}), ...(Number.isFinite(d.d) ? { d: Math.round(Math.max(-.6, Math.min(3, d.d)) * 10) / 10 } : {}) } : null; // d: v360, how far out the float lies
export const rules = { FISH, ODD, RODS, BAITS, SWAPS, DEX_GIFTS, TIERS, LOOKS, LOOK_GIFTS, GOD };
