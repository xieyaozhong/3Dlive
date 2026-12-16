// v235 季節活動: Santa's sleigh on Christmas Eve and Christmas Day, and 初詣 at New Year with its own omikuji.
// Times are Taiwan time, like the rest of the game's days.
import * as C from './core.js';

export const SANTA = { from: Date.UTC(2026, 11, 23, 16), to: Date.UTC(2026, 11, 25, 16) }; // 12/24 00:00 – 12/26 00:00
export const HATSUMODE = { from: Date.UTC(2026, 11, 31, 10), to: Date.UTC(2027, 0, 3, 16) }; // 12/31 18:00 – 1/4 00:00
const SANTA_FAITH = 25;
const SANTA_GIFTS = [['giftbox', 8], ['candycane', 8], ['snowman', 5], ['reindeer', 5], ['xglobe', 4], ['xgingerbread', 4], ['xtree_snow', 3], ['xtree_pink', 3], ['xtree_gold', 2], ['xtree_shrine', 2], ['xsleigh', 2], ['xsanta', 1]];
// [grade, weight, faith, block pool, lines]
export const NY_FORTUNES = [
  ['大吉', 14, 30, ['hagoita', 'takoage', 'daruma', 'maneki', 'etoGoat'], ['新的一年萬事順遂，心裡想的事會一一成真。', '福氣滿門，今年是開花結果的一年。']],
  ['中吉', 20, 20, ['kadomatsu', 'kagamimochi', 'shimekazari', 'omamori'], ['努力會慢慢累積成好運，持之以恆。', '貴人就在身邊，多和朋友往來。']],
  ['吉', 26, 15, null, ['平穩踏實的一年，記得照顧好身體。', '小小的好事會一件接一件發生。']],
  ['小吉', 20, 10, null, ['不必心急，春天來時自然有轉機。', '把房間整理乾淨，運氣也會跟著進門。']],
  ['末吉', 15, 5, null, ['先苦後甘，年末會有好消息。', '多一點耐心，願望會晚一點實現。']],
  ['凶', 5, 0, null, ['把籤綁在神社，壞運氣就留在這裡吧；今年反而會越來越好。']],
];
const pickW = (list, rnd) => { let r = rnd.int(0, list.reduce((n, x) => n + x[1], 0)); for (const x of list) { r -= x[1]; if (r < 0) return x; } return list[list.length - 1]; };
const addFaith = (p, n) => { p.faith = Math.min(1000000, Math.max(0, (p.faith || 0) + n)); };
const give = (p, item) => { p.inventory = { ...(p.inventory || {}), [item]: (p.inventory?.[item] || 0) + 1 }; };
export const santaOn = now => now >= SANTA.from && now < SANTA.to;
export const hatsumodeOn = now => now >= HATSUMODE.from && now < HATSUMODE.to;
export function view(p, now) {
  const d = C.day(now);
  return { santa: santaOn(now) ? { given: p.santaDay === d, until: SANTA.to } : null, hatsumode: hatsumodeOn(now) ? { until: HATSUMODE.to, drawn: p.nyFortuneDay === d } : null };
}
// Tapping the sleigh: one gift a day while it flies.
export function santa(p, now, rnd) {
  C.ensure(santaOn(now), '聖誕老人已經回北方了，明年見');
  C.ensure(p.island, '請先生成島嶼');
  const d = C.day(now); C.ensure(p.santaDay !== d, '聖誕老人今天已經送過禮物了，明天再來看看');
  p.santaDay = d; const item = pickW(SANTA_GIFTS, rnd)[0]; give(p, item); addFaith(p, SANTA_FAITH);
  return { item, faith: SANTA_FAITH };
}
// 初詣: worship faith is doubled, and the first worship each day draws a New Year omikuji.
export function hatsumode(p, reward, now, rnd) {
  if (!hatsumodeOn(now)) return null;
  const out = { bonus: Math.max(0, reward?.visitor || 0), fortune: null };
  addFaith(p, out.bonus);
  const d = C.day(now);
  if (p.nyFortuneDay !== d) {
    p.nyFortuneDay = d; const [grade, , faith, pool, lines] = pickW(NY_FORTUNES, rnd), item = pool ? pool[rnd.int(0, pool.length)] : null;
    addFaith(p, faith); if (item) give(p, item);
    out.fortune = { grade, text: lines[rnd.int(0, lines.length)], faith, item };
  }
  return out;
}
