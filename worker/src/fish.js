// v353 釣魚: what swims where and when, rods and bait, the basket, the book of fish, and what the fish shop pays.
// The page plays the game with the line; the server decides what bites, how big it is and what it is worth, and it only
// believes in a catch that took as long as a catch takes. p.fish = { rod, rods, bait, bag, bk, dex, day, cast, got, n }.
import * as C from './core.js';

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
};
// What is not a fish at all.
export const ODD = { boot: ['舊靴子', 1], geta: ['單隻木屐', 1], drift: ['漂流木', 2], shell: ['貝殼', 3], bottle: ['瓶中信', 0], chest: ['小寶箱', 0] };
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
const clean = a => ({ w: ['s', 'd', 'p'].includes(a?.w) ? a.w : 's', tod: ['day', 'night', 'dusk'].includes(a?.tod) ? a.tod : 'day', wx: ['wet', 'snow', 'fog'].includes(a?.wx) ? a.wx : '', season: ['spring', 'summer', 'autumn', 'winter'].includes(a?.season) ? a.season : '', isle: /^[a-z]{2,12}$/.test(a?.isle || '') ? a.isle : '' });
const pickW = (L, rnd) => { let n = rnd.int(0, 1000) / 1000 * L.reduce((s, x) => s + x[1], 0); for (const [k, w] of L) { n -= w; if (n < 0) return k; } return L[L.length - 1][0]; };
const eaten = (f, b) => { if (b && b !== 'rice' && f.bait[b] > 0) f.bait[b]--; if (f.bait.on !== 'rice' && !(f.bait[f.bait.on] > 0)) f.bait.on = 'rice'; };
function bite(p, f, at, now, rnd) {
  if (f.bait.on !== 'rice' && !(f.bait[f.bait.on] > 0)) f.bait.on = 'rice';
  const L = pool(at), [r, e, g] = chances(f, at), n = rnd.int(0, 10000) / 100, odd = rnd.int(0, 1000);
  let tier = n < g ? 3 : n < g + e ? 2 : n < g + e + r ? 1 : 0; while (tier && !L[tier].length) tier--;
  let k, cm = 0; if (tier < 1 && odd < 95 || !L[tier].length) k = pickW([['boot', 3], ['geta', 2], ['drift', 3], ['shell', 4], ['bottle', 2.4], ['chest', 1.3]], rnd);
  else { k = pickW(L[tier], rnd); const F = FISH[k], u = (rnd.int(0, 1000) + rnd.int(0, 1000) + rnd.int(0, 1000)) / 3000, z = Math.min(1, u * 1.02 + luckOf(f) * .12); cm = Math.round((F[6] + (F[7] - F[6]) * z) * 10) / 10; }
  const id = (now % 1e10).toString(36) + rnd.int(0, 1296).toString(36);
  f.cast = { id, k, cm, t: now, at, b: f.bait.on };
  // The page is only told how it feels on the line.
  return { id, wait: Math.round((2600 + rnd.int(0, 6200)) * BAITS[f.bait.on][3]), pull: ODD[k] ? 0 : FISH[k][1] + 1, big: cm ? Math.round(100 * (cm - FISH[k][6]) / (FISH[k][7] - FISH[k][6])) : 0 };
}
export function worth(k, cm) { if (ODD[k]) return ODD[k][1]; const F = FISH[k]; return Math.max(1, Math.round(F[8] * (.7 + .75 * (cm - F[6]) / (F[7] - F[6])))); }
const LETTERS = ['「撿到這封信的人，希望你今天吃得很飽。」', '「我住在很小的島上，晚上有很多星星。你那邊呢？」', '「如果你也在釣魚，我們就是同一片海的朋友。」', '「對不起，那天是我把你的風箏弄丟的。」', '「請替我跟海龜說生日快樂。」', '「這瓶子漂了三年。你好，三年前的我說。」'];
// d.do = home · cast · land · lose · rod · bait · wear · sell · swap · gift
export function act(p, d, now, rnd) {
  C.ensure(p.island, '請先生成島嶼'); const f = state(p), t = p.tally ||= {}, out = {}, day = C.day(now), give = (k, n = 1) => { p.inventory = { ...p.inventory, [k]: (p.inventory?.[k] || 0) + n }; }, faith = n => { p.faith = Math.min(C.MAX_FAITH ?? 1000000, (p.faith || 0) + n); };
  if (!f.day || f.day.d !== day) f.day = { d: day, sold: 0, want: null };
  switch (d.do) {
    case 'home': break;
    case 'cast': case 'land': {
      if (d.do === 'land') {
        const c = f.cast; C.ensure(c && c.id === d.id, '魚線斷了，再拋一次吧'); C.ensure(now - c.t >= QUICK, '收得太快了，魚還沒咬穩'); C.ensure(now - c.t < STAY, '等太久，魚已經游走了'); f.cast = null; f.n++; t.fish = (t.fish || 0) + 1; eaten(f, c.b); const k = c.k, v = worth(k, c.cm), r = out.got = { k, cm: c.cm, v };
        if (k === 'bottle') { r.text = LETTERS[rnd.int(0, LETTERS.length)]; r.faith = 5 + rnd.int(0, 11); faith(r.faith); }
        else if (k === 'chest') { if (rnd.int(0, 100) < 55) { r.faith = 25 + rnd.int(0, 46); faith(r.faith); } else { const L = C.pools[rnd.int(0, 100) < 70 ? 0 : 1].items.filter(q => Object.hasOwn(C.items, q) && !['raise', 'path', 'grass', 'water'].includes(q)); r.item = L[rnd.int(0, L.length)]; give(r.item); } }
        else { if (count(f) >= BAG) { r.full = true; faith(v); r.faith = v; } else { const b = f.bag[k] ||= { n: 0, v: 0 }; b.n++; b.v += v; } if (FISH[k]) { const x = f.dex[k], y = f.dex[k] ||= { n: 0, max: 0, t: now }; y.n++; if (!x) { r.new = true; r.bonus = NEW_BONUS[FISH[k][1]]; faith(r.bonus); if (FISH[k][1] === 3) t.fishKing = (t.fishKing || 0) + 1; t.fishKinds = Object.keys(f.dex).length; } else if (c.cm > y.max && y.n > 2) r.best = true; y.max = Math.max(y.max, c.cm); } }
        if (!d.more) break;
      }
      if (d.do === 'cast' && d.lost && f.cast) eaten(f, f.cast.b);
      out.line = bite(p, f, clean(d.at), now, rnd); break;
    }
    case 'lose': if (f.cast) eaten(f, f.cast.b); f.cast = null; break;
    case 'rod': { const R = RODS[d.k]; C.ensure(R && Object.hasOwn(RODS, d.k), '沒有這根釣竿'); if (!f.rods.includes(d.k)) { C.ensure(p.faith >= R[1], '信仰值不足'); p.faith -= R[1]; f.rods.push(d.k); out.bought = d.k; } f.rod = d.k; f.cast = null; break; }
    case 'bait': { const B = BAITS[d.k]; C.ensure(B && Object.hasOwn(BAITS, d.k) && B[1], '沒有這種魚餌'); const n = Math.max(1, Math.min(5, d.n | 0 || 1)); C.ensure(p.faith >= B[1] * n, '信仰值不足'); C.ensure((f.bait[d.k] || 0) + PER * n <= 200, '魚餌盒放不下了'); p.faith -= B[1] * n; f.bait[d.k] = (f.bait[d.k] || 0) + PER * n; f.bait.on = d.k; f.cast = null; out.bought = d.k; break; }
    case 'wear': { C.ensure(d.k === 'rice' || Object.hasOwn(BAITS, d.k) && f.bait[d.k] > 0, '這種魚餌用完了'); f.bait.on = d.k; f.cast = null; break; }
    case 'sell': {
      const L = d.k ? [String(d.k)] : Object.keys(f.bag); let n = 0, v = 0; const want = wanted(p, day);
      for (const k of L) { const b = Object.hasOwn(f.bag, k) ? f.bag[k] : null; if (!b) continue; for (let i = 0; i < b.n; i++) { const one = b.v / b.n; v += one * (f.day.sold < FULL_PRICE ? 1 : .5) * (k === want ? 3 : 1); f.day.sold++; n++; } delete f.bag[k]; }
      C.ensure(n, '魚簍是空的'); v = Math.round(v); faith(v); out.sold = { n, v }; break;
    }
    case 'swap': { // fish of one grade (or better) for something the shop has made
      const S = SWAPS[d.k]; C.ensure(S && Object.hasOwn(SWAPS, d.k) && Object.hasOwn(C.items, d.k), '魚屋沒有這樣東西'); let need = S[1]; const L = Object.keys(f.bag).filter(k => FISH[k] && FISH[k][1] >= S[2]).sort((a, b) => FISH[a][1] - FISH[b][1] || f.bag[a].v / f.bag[a].n - f.bag[b].v / f.bag[b].n); C.ensure(L.reduce((s, k) => s + f.bag[k].n, 0) >= need, '魚還不夠換這樣東西');
      for (const k of L) { const b = f.bag[k], n = Math.min(need, b.n); b.v = Math.round(b.v * (b.n - n) / b.n); b.n -= n; need -= n; if (!b.n) delete f.bag[k]; if (!need) break; } give(d.k); out.swapped = d.k; break;
    }
    case 'gift': { const i = d.i | 0, G = DEX_GIFTS[i]; C.ensure(G && Object.keys(f.dex).length >= G[0], '還沒有收集到那麼多種'); C.ensure(!f.got.includes(i), '這份謝禮已經領過了'); f.got.push(i); faith(G[1].faith); if (G[1].item) give(G[1].item); out.gift = G[1]; break; }
    default: C.ensure(false, '未知操作');
  }
  out.my = view(p, now); return out;
}
// The fish the shop is short of today: the same all day, a different one for everybody.
export function wanted(p, day) { const L = Object.keys(FISH).filter(k => FISH[k][1] < 2 && !FISH[k][9] && !FISH[k][5]); let h = 7; for (const c of p.uid + day) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0; return L[h % L.length]; }
export function view(p, now) { const f = state(p), day = C.day(now); return { faith: p.faith || 0, rod: f.rod, rods: f.rods, bait: f.bait, bag: f.bag, count: count(f), cap: BAG, dex: f.dex, got: f.got, n: f.n, want: wanted(p, day), sold: f.day?.d === day ? f.day.sold : 0, full: FULL_PRICE }; }
// What somebody on the same island may see: which way the line goes, and the fish that is being held up.
export const seen = d => d && typeof d === 'object' && Number.isFinite(d.a) ? { a: Math.round(Math.max(-7, Math.min(7, d.a)) * 100) / 100, w: ['s', 'd', 'p'].includes(d.w) ? d.w : 's', r: Object.hasOwn(RODS, String(d.r)) ? String(d.r) : 'bamboo', k: Object.hasOwn(FISH, String(d.k)) || Object.hasOwn(ODD, String(d.k)) ? String(d.k) : '' } : null;
export const rules = { FISH, ODD, RODS, BAITS, SWAPS, DEX_GIFTS, TIERS };
