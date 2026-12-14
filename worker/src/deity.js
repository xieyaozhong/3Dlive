// v200 主神: offerings to a shrine's enshrined deity, and island chores (draining puddles, sweeping leaves, lighting lanterns).
// The deity's personality and tastes grow out of the blocks it receives. All rewards and limits are decided here.
import * as C from './core.js';

export const TRAITS = { nature: '草木', festive: '祭典', solemn: '莊嚴', water: '清水', stone: '山石', playful: '玩心', tech: '科技' };
const TRAIT_ITEMS = {
  nature: ['tree', 'bamboo', 'flower', 'sakura', 'maple', 'hydrangea', 'pine', 'iris', 'camellia', 'wisteria', 'firefly', 'grass', 'rice', 'kamiSapling'],
  water: ['water', 'basin', 'well', 'pier', 'waterwheel', 'onsen', 'ashiyu', 'kappaSpring', 'kamiOrb'],
  stone: ['raise', 'path', 'rock', 'stonewall', 'jizo', 'komainu', 'zen', 'castle', 'kamiIwakura'],
  solemn: ['lamp', 'torii', 'saisen', 'ema', 'bell', 'pagoda', 'kagura', 'teahouse', 'kamiGohei'],
  festive: ['chochin', 'stall', 'bonfire', 'jflantern', 'jfhouse', 'yuya', 'xmastree', 'giftbox', 'candycane', 'xtree_snow', 'xtree_pink', 'xtree_gold', 'xtree_shrine', 'xtree_giant', 'xwreath', 'xsleigh', 'xgingerbread', 'xarch', 'xglobe', 'xcandle', 'xsanta', 'kamiLantern'],
  playful: ['fox', 'daruma', 'tanuki', 'maneki', 'scarecrow', 'windbell', 'bench', 'snowman', 'reindeer', 'xpenguin', 'tenguFan', 'kamiFox'],
  tech: ['city', 'cybercity', 'shop', 'cybershop', 'holotree', 'holoflower', 'holosign', 'kamiHalo'],
};
const TRAIT_OF = Object.fromEntries(Object.entries(TRAIT_ITEMS).flatMap(([t, list]) => list.map(k => [k, t])));
export const EXCLUSIVE = { nature: 'kamiSapling', festive: 'kamiLantern', solemn: 'kamiGohei', water: 'kamiOrb', stone: 'kamiIwakura', playful: 'kamiFox', tech: 'kamiHalo' };
export const BAD = ['kareeda', 'yabureChochin'];
const OPPOSITE = { nature: 'tech', tech: 'nature', festive: 'solemn', solemn: 'festive', water: 'stone', stone: 'water', playful: 'solemn' };
export const PERSONA = { nature: '溫柔的森羅之神', festive: '愛熱鬧的祭典之神', solemn: '莊嚴的古老之神', water: '沉靜的水鏡之神', stone: '固執的磐石之神', playful: '頑皮的童心之神', tech: '好奇的新時代之神' };
const TYPE_TASTE = { forest: { nature: 3 }, rice: { nature: 2, festive: 1 }, water: { water: 3 }, sea: { water: 2, playful: 1 }, mountain: { stone: 3 }, plain: { solemn: 3 } };
const FAMILY_TASTE = { cyber: { tech: 3 }, urban: { festive: 2, tech: 1 }, royal: { solemn: 2, festive: 1 }, volcano: { stone: 2, festive: 1 }, sky: { playful: 2, solemn: 1 }, jiufen: { festive: 2, stone: 1 }, inari: { playful: 2, nature: 1 }, lanternFair: { festive: 3 }, foxGates: { playful: 2, festive: 1 } };
export const OFFER_DAILY = 10;
export const CHORES = {
  drain: { name: '排水', faith: 5, cooldown: 8 * 60000, daily: 6 },
  sweep: { name: '掃落葉', faith: 4, cooldown: 6 * 60000, daily: 6 },
  light: { name: '點燈', faith: 2, cooldown: 0, daily: 24 },
};
export const LIGHTABLE = new Set(['lamp', 'chochin', 'jflantern', 'kamiLantern', 'bonfire', 'xcandle']);
const TIERS = [[90, 10, 0], [75, 22, 3], [60, 32, 8], [45, 40, 15], [30, 45, 25]];

export function traitOf(item) { return BAD.includes(item) ? 'bad' : TRAIT_OF[item] || 'solemn'; }
function tierOf(item) { if (Object.values(EXCLUSIVE).includes(item)) return 3; for (let t = 2; t >= 0; t--) if (C.pools[t].items.includes(item)) return t; return BAD.includes(item) ? 0 : 1; }
// 神威: the more faith the player holds, the more and rarer the blocks a pleased deity hands back.
export function level(faith) { return faith >= 8000 ? 5 : faith >= 3000 ? 4 : faith >= 1000 ? 3 : faith >= 300 ? 2 : 1; }
function hash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const ALL = Object.keys(TRAIT_OF).filter(k => !k.startsWith('kami'));
function fresh(a) {
  const taste = Object.fromEntries(Object.keys(TRAITS).map(t => [t, 0])), seed = hash(a.lore?.name || 'shrine');
  for (const [t, v] of Object.entries(FAMILY_TASTE[a.complex?.family] || TYPE_TASTE[a.lore?.type] || TYPE_TASTE.plain)) taste[t] += v;
  taste[Object.keys(TRAITS)[seed % 7]] += 1;
  const fav = ALL[(seed >>> 3) % ALL.length]; let taboo = ALL[(seed >>> 11) % ALL.length]; if (taboo === fav) taboo = ALL[(ALL.indexOf(fav) + 7) % ALL.length];
  return { taste, mood: 0, offered: 0, fav, taboo, known: [], last: 0 };
}
function deity(p, a) { p.deities ||= {}; const k = a.lore?.name || 'shrine'; return p.deities[k] ||= fresh(a); }
function ranked(taste) { return Object.entries(taste).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).map(([t]) => t); }
// It dislikes the opposite of its main taste, unless that is still one of its two favourites; then whatever it has had least of.
function dislikeOf(r) { const o = OPPOSITE[r[0]]; return r.slice(0, 2).includes(o) ? r[r.length - 1] : o; }
function reset(p, now) { const d = C.day(now); if (p.offerDay !== d) { p.offerDay = d; p.offerCount = 0; } }
function calm(g, now) { if (g.last && now - g.last > 3600000) g.mood = Math.round(g.mood * Math.pow(.7, Math.min(24, (now - g.last) / 3600000)) * 100) / 100; }
function describe(g, faith, i) {
  const r = ranked(g.taste), dislike = dislikeOf(r), lv = level(faith), [c, rr, e] = TIERS[lv - 1];
  return { i, trait: r[0], persona: PERSONA[r[0]], likes: r.slice(0, 2), dislike, mood: g.mood, offered: g.offered,
    fav: g.known.includes('fav') ? g.fav : null, taboo: g.known.includes('taboo') ? g.taboo : null, level: lv, gift: { count: lv, rare: rr, epic: e, common: c } };
}
export function view(p, now) {
  const out = {}; reset(p, now);
  for (const i of (p.island ? C.shrineAnchors(p.island) : [])) { const a = p.island.tiles[i], g = p.deities?.[a.lore?.name || 'shrine']; out[i] = describe(g || fresh(a), p.faith || 0, i); }
  return { deities: out, offers: { today: p.offerCount || 0, limit: OFFER_DAILY }, chores: choreView(p, now) };
}
function giveBlocks(p, lv, rnd) {
  const [c, r] = TIERS[lv - 1], got = {};
  for (let k = 0; k < lv; k++) { const roll = rnd.int(0, 100), t = roll < c ? 0 : roll < c + r ? 1 : 2, list = C.pools[t].items; const it = list[rnd.int(0, list.length)]; got[it] = (got[it] || 0) + 1; }
  return Object.entries(got).map(([item, count]) => ({ item, count }));
}
export function offer(p, i, item, now, rnd) {
  C.ensure(p.island && Number.isInteger(i) && p.island.tiles[i]?.o === 'shrine', '請在自己的神社供奉');
  C.ensure(Object.hasOwn(C.items, item) && (p.inventory?.[item] || 0) > 0, '背包裡沒有這個物塊');
  reset(p, now); C.ensure(p.offerCount < OFFER_DAILY, '主神今天已經收下 ' + OFFER_DAILY + ' 份供品了，明天再來吧');
  const a = p.island.tiles[i], g = deity(p, a), trait = traitOf(item), tier = tierOf(item), lv = level(p.faith || 0); calm(g, now);
  const total = Object.values(g.taste).reduce((n, v) => n + v, 0) || 1, r = ranked(g.taste), dislike = dislikeOf(r);
  let revealed = null, like;
  if (trait === 'bad') like = -2.2 + (rnd.int(0, 201) - 100) / 100;
  else {
    like = .5 + g.taste[trait] / total * 3 + tier * .4 + g.mood * .4 + (rnd.int(0, 241) - 120) / 100 - (trait === dislike ? 1.8 : 0);
    if (item === g.fav) { like += 2.5; if (!g.known.includes('fav')) { g.known.push('fav'); revealed = 'fav'; } }
    if (item === g.taboo) { like -= 4; if (!g.known.includes('taboo')) { g.known.push('taboo'); revealed = 'taboo'; } }
  }
  p.inventory = { ...p.inventory, [item]: p.inventory[item] - 1 };
  if (trait !== 'bad') g.taste[trait] = Math.round((g.taste[trait] + 1 + tier * .5) * 10) / 10;
  g.offered++; g.last = now; p.offerCount++;
  const out = { i, item, trait, outcome: 'happy', faith: 0, items: [], revealed, level: lv };
  const add = list => { for (const { item: k, count } of list) p.inventory = { ...p.inventory, [k]: (p.inventory[k] || 0) + count }; out.items.push(...list); };
  if (like >= 3.6) { out.outcome = 'exclusive'; out.faith = 2 + lv * 2; add([{ item: EXCLUSIVE[r[0]], count: 1 }]); if (rnd.int(0, 100) < 20 * lv) add(giveBlocks(p, lv, rnd)); g.mood = Math.min(3, g.mood + 1); }
  else if (like >= 2.7) { out.outcome = 'gift'; out.faith = 1 + lv; add(giveBlocks(p, lv, rnd)); g.mood = Math.min(3, g.mood + .7); }
  else if (like >= 1.8) { out.outcome = 'faith'; out.faith = 3 + lv * 2 + tier * 2; g.mood = Math.min(3, g.mood + .5); }
  else if (like >= .9) { out.outcome = 'happy'; g.mood = Math.min(3, g.mood + .6); }
  else if (like >= -.1) { out.outcome = 'angry'; g.mood = Math.max(-3, g.mood - .8); }
  else if (like >= -1.3) { out.outcome = 'bad'; add([{ item: BAD[rnd.int(0, BAD.length)], count: 1 }]); g.mood = Math.max(-3, g.mood - 1); }
  else { out.outcome = 'wrath'; out.faith = -Math.min(p.faith || 0, 5 + lv * 3); g.mood = Math.max(-3, g.mood - 1.2); }
  g.mood = Math.round(g.mood * 100) / 100;
  p.faith = Math.min(1000000, Math.max(0, (p.faith || 0) + out.faith));
  Object.assign(out, describe(g, p.faith, i), { trait, main: ranked(g.taste)[0], today: p.offerCount, limit: OFFER_DAILY });
  return out;
}
function choreReset(p, now) { const d = C.day(now); if (p.chores?.day !== d) p.chores = { day: d, drain: { n: 0, last: 0 }, sweep: { n: 0, last: 0 }, light: { n: 0, last: 0 } }; }
export function choreView(p, now) {
  choreReset(p, now);
  return Object.fromEntries(Object.entries(CHORES).map(([k, c]) => [k, { done: p.chores[k].n, daily: c.daily, faith: c.faith, wait: Math.max(0, c.cooldown - (now - p.chores[k].last)) }]));
}
export function chore(p, kind, n, now) {
  C.ensure(Object.hasOwn(CHORES, kind), '未知的工作');
  C.ensure(p.island, '請先生成神社');
  choreReset(p, now); const c = CHORES[kind], s = p.chores[kind];
  let count = kind === 'light' ? Math.max(1, Math.min(12, Number.isInteger(n) ? n : 1)) : 1;
  if (kind === 'light') count = Math.min(count, p.island.tiles.filter(a => LIGHTABLE.has(a.o)).length);
  C.ensure(count > 0, '島上沒有可以點的燈');
  if (now - s.last < c.cooldown) return { kind, faith: 0, notice: c.name + '的獎勵還在冷卻中，稍後再來', done: s.n, daily: c.daily, wait: c.cooldown - (now - s.last) };
  count = Math.min(count, c.daily - s.n);
  if (count <= 0) return { kind, faith: 0, notice: '今日' + c.name + '的信仰獎勵已達上限', done: s.n, daily: c.daily, wait: 0 };
  s.n += count; s.last = now; const faith = count * c.faith; p.faith = Math.min(1000000, (p.faith || 0) + faith);
  // A tidy island pleases its deities a little.
  for (const g of Object.values(p.deities || {})) g.mood = Math.min(3, Math.round((g.mood + .15 * count) * 100) / 100);
  return { kind, faith, count, done: s.n, daily: c.daily, wait: c.cooldown, notice: '' };
}
