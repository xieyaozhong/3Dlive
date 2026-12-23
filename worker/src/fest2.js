// v248 歲時: the 24 solar terms and the year's festivals after the new year — 清明, 端午, 七夕, 中元, 中秋.
// Times are Taiwan time (UTC+8). Solar terms: 中央氣象署 / 臺北市立天文館 2026 and 2027 曆象表.
// v305 fills January to April: 成人の日 (1/11, the second Monday), 送神 (臘月廿四, 1/31) and 接神 (正月初四, 2/9), 立春 (2/4), the plum
// season, 情人節 and 天公生 (正月初九), which fall on the same 2/14, 雛祭 (3/3), the cherry season and Songkran (4/13–15).
// Festival days: 香港天文台 2027 公曆與農曆對照表 (端午 6/9, 七夕 8/8, 中元 8/16, 中秋 9/15) and 清明 4/5.
import * as C from './core.js';

const TW = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h - 8, mi);
// [name, Taiwan time it begins]
export const TERMS = [
  ['大雪', TW(2026, 12, 7, 10, 53)], ['冬至', TW(2026, 12, 22, 4, 50)],
  ['小寒', TW(2027, 1, 5, 22, 10)], ['大寒', TW(2027, 1, 20, 15, 30)], ['立春', TW(2027, 2, 4, 9, 46)], ['雨水', TW(2027, 2, 19, 5, 33)],
  ['驚蟄', TW(2027, 3, 6, 3, 40)], ['春分', TW(2027, 3, 21, 4, 25)], ['清明', TW(2027, 4, 5, 8, 17)], ['穀雨', TW(2027, 4, 20, 15, 18)],
  ['立夏', TW(2027, 5, 6, 1, 25)], ['小滿', TW(2027, 5, 21, 14, 18)], ['芒種', TW(2027, 6, 6, 5, 26)], ['夏至', TW(2027, 6, 21, 22, 11)],
  ['小暑', TW(2027, 7, 7, 15, 37)], ['大暑', TW(2027, 7, 23, 9, 5)], ['立秋', TW(2027, 8, 8, 1, 27)], ['處暑', TW(2027, 8, 23, 16, 14)],
  ['白露', TW(2027, 9, 8, 4, 28)], ['秋分', TW(2027, 9, 23, 14, 2)], ['寒露', TW(2027, 10, 8, 20, 17)], ['霜降', TW(2027, 10, 23, 23, 33)],
  ['立冬', TW(2027, 11, 7, 23, 39)], ['小雪', TW(2027, 11, 22, 21, 16)], ['大雪', TW(2027, 12, 7, 16, 38)], ['冬至', TW(2027, 12, 22, 10, 42)],
];
export const TERM_FAITH = 30;
export function termAt(now) {
  let k = -1; for (let i = 0; i < TERMS.length; i++) if (now >= TERMS[i][1]) k = i;
  if (k < 0) return null;
  return { name: TERMS[k][0], key: TERMS[k][0] + '@' + TERMS[k][1], from: TERMS[k][1], next: TERMS[k + 1] ? { name: TERMS[k + 1][0], at: TERMS[k + 1][1] } : null };
}
// Festival windows: a day or two either side of the day itself.
export const FESTS = {
  seijin: { name: '成人之日', from: TW(2027, 1, 9), to: TW(2027, 1, 12) },
  songshen: { name: '送神', from: TW(2027, 1, 31), to: TW(2027, 2, 1) },
  plum: { name: '梅花季', from: TW(2027, 2, 1), to: TW(2027, 3, 11) },
  risshun: { name: '立春', from: TW(2027, 2, 4), to: TW(2027, 2, 5) },
  jieshen: { name: '接神', from: TW(2027, 2, 9), to: TW(2027, 2, 10) },
  valentine: { name: '情人節', from: TW(2027, 2, 13), to: TW(2027, 2, 15) },
  tiangong: { name: '天公生', from: TW(2027, 2, 14), to: TW(2027, 2, 15) },
  hina: { name: '雛祭', from: TW(2027, 2, 27), to: TW(2027, 3, 4) },
  hanami: { name: '賞櫻', from: TW(2027, 3, 20), to: TW(2027, 4, 3) },
  qingming: { name: '清明', from: TW(2027, 4, 3), to: TW(2027, 4, 7) },
  songkran: { name: '潑水節', from: TW(2027, 4, 13), to: TW(2027, 4, 16) },
  duanwu: { name: '端午', from: TW(2027, 6, 7), to: TW(2027, 6, 10), egg: [TW(2027, 6, 9, 11), TW(2027, 6, 9, 13)] },
  qixi: { name: '七夕', from: TW(2027, 8, 7), to: TW(2027, 8, 9) },
  zhongyuan: { name: '中元', from: TW(2027, 8, 14), to: TW(2027, 8, 18) },
  zhongqiu: { name: '中秋', from: TW(2027, 9, 13), to: TW(2027, 9, 17) },
};
export const festOn = (k, now) => now >= FESTS[k].from && now < FESTS[k].to;
// What can be done: [festival, daily count, faith, block (first of the day), true when the block comes once a festival]
export const ACTS = {
  bow: ['seijin', 1, 20, 'seijinArch', true], sendoff: ['songshen', 1, 30, 'cloudHorse'], welcome: ['jieshen', 1, 50, null],
  fuda: ['risshun', 1, 20, 'risshunFuda'], plum: ['plum', 1, 8, 'umeTree', true],
  heart: ['valentine', 3, 10, 'heartEma', true], sky: ['tiangong', 1, 40, 'skyAltar'],
  doll: ['hina', 1, 15, 'hinaStand', true], petal: ['hanami', 3, 6, 'hanamiMat', true],
  splash: ['songkran', 3, 10, 'songkranBowl', true], sand: ['songkran', 1, 20, 'sandPagoda', true], bathe: ['songkran', 1, 20, null],
  kite: ['qingming', 3, 10, 'kite'], sweep: ['qingming', 1, 20, null],
  boat: ['duanwu', 3, 12, 'dragonBoat'], zongzi: ['duanwu', 1, 15, 'zongzi'], egg: ['duanwu', 1, 50, null],
  bridge: ['qixi', 1, 30, 'magpieLamp'],
  lantern: ['zhongyuan', 1, 20, 'waterLantern'], pudu: ['zhongyuan', 1, 25, null],
  bbq: ['zhongqiu', 3, 12, 'pomelo'], moon: ['zhongqiu', 1, 30, 'jadeRabbit'],
};
export const QIXI_SEND = 10, QIXI_GIFT = 20;
export const BLOCKS = ['kite', 'zongzi', 'dragonBoat', 'magpieLamp', 'waterLantern', 'mooncake', 'pomelo', 'jadeRabbit', 'seijinArch', 'cloudHorse', 'risshunFuda', 'umeTree', 'heartEma', 'skyAltar', 'hinaStand', 'hanamiMat', 'songkranBowl', 'sandPagoda'];
const DID = { bow: '祝賀', sendoff: '送神', welcome: '接神', fuda: '門札', plum: '賞梅', heart: '心願繪馬', sky: '拜天公', doll: '看雛人形', petal: '接花瓣', splash: '潑水', sand: '堆沙塔', bathe: '淨水' };
const addFaith = (p, n) => { p.faith = Math.min(1000000, Math.max(0, (p.faith || 0) + n)); };
const give = (p, k) => { p.inventory = { ...(p.inventory || {}), [k]: (p.inventory?.[k] || 0) + 1 }; };
const today = (p, now) => { const d = C.day(now); if (p.fest2?.day !== d) p.fest2 = { day: d, n: {} }; return p.fest2; };
export function act(p, k, now) {
  const a = ACTS[k]; C.ensure(a, '沒有這個節慶活動');
  const [fest, daily, faith, block, once] = a;
  C.ensure(festOn(fest, now), FESTS[fest].name + '還沒到，或已經過了');
  if (k === 'egg') { const [s, e] = FESTS.duanwu.egg; C.ensure(now >= s && now < e, '立蛋要在端午正午（11 點到 13 點）'); }
  const t = today(p, now), n = t.n[k] || 0;
  C.ensure(n < daily, '今天的' + (DID[k] || { kite: '風箏', sweep: '掃墓', boat: '龍舟加油', zongzi: '粽子', egg: '立蛋', bridge: '鵲橋祈願', lantern: '水燈', pudu: '普渡', bbq: '烤肉', moon: '賞月' }[k]) + '已經做過了');
  t.n[k] = n + 1; addFaith(p, faith);
  const items = [];
  const year = new Date(FESTS[fest].from + 8 * 3600000).getUTCFullYear();
  if (block && n === 0 && !(once && p.festGot?.[k] === year)) { give(p, block); items.push(block); if (once) p.festGot = { ...(p.festGot || {}), [k]: year }; }
  if (k === 'sendoff') p.sentOff = year;
  if (k === 'moon') { give(p, 'mooncake'); items.push('mooncake'); }
  return { k, fest, faith, items, left: daily - n - 1 };
}
// 接神: the main deity comes back from its report in heaven with a letter — a warmer one for players who saw it off.
export function homecoming(p, now) {
  const year = 2027; if (!p.island || p.godBack === year || now < FESTS.jieshen.from || now >= FESTS.jieshen.from + 5 * 86400000) return null;
  p.godBack = year; const seen = p.sentOff === year;
  return { title: '主神從天上回來了', body: seen ? '祂把你這一年的用心一件一件說給天上聽，回程還帶了一點伴手禮。' : '祂報告完這一年的事，平平安安回到神社了。新的一年，也請多多指教。', gift: seen ? { faith: 80, tickets: 1 } : { faith: 40 } };
}
// 七夕卡: one a day to a friend, who gets faith with it.
export function qixiCard(p, other, now) {
  C.ensure(festOn('qixi', now), '七夕還沒到，或已經過了');
  C.ensure(other && p.friendIds.includes(other.uid) && other.friendIds.includes(p.uid), '只能寄給好友');
  const t = today(p, now); C.ensure(!t.card, '今天的七夕卡已經寄出了');
  t.card = other.uid; addFaith(p, QIXI_SEND);
  return { to: other.name, faith: QIXI_SEND, gift: QIXI_GIFT };
}
// 節氣禮: once each solar term.
export function term(p, now, rnd) {
  const t = termAt(now); C.ensure(t, '節氣還沒開始');
  C.ensure(p.termKey !== t.key, '這個節氣的禮已經收下了，下一個節氣是' + (t.next?.name || '明年'));
  p.termKey = t.key; addFaith(p, TERM_FAITH);
  const pool = C.pools[0].items.filter(k => !['raise', 'grass', 'path', 'water', 'rice'].includes(k)), item = pool[rnd.int(0, pool.length)]; give(p, item);
  return { name: t.name, faith: TERM_FAITH, item };
}
export function view(p, now) {
  const t = termAt(now), d = C.day(now), done = p.fest2?.day === d ? p.fest2.n : {};
  const fests = {};
  for (const k of Object.keys(FESTS)) if (festOn(k, now)) fests[k] = { until: FESTS[k].to, acts: Object.fromEntries(Object.entries(ACTS).filter(([, a]) => a[0] === k).map(([a, v]) => [a, v[1] - (done[a] || 0)])), ...(k === 'qixi' ? { card: !!(p.fest2?.day === d && p.fest2.card) } : {}), ...(k === 'duanwu' ? { egg: FESTS.duanwu.egg } : {}) };
  return { term: t ? { ...t, claimed: p.termKey === t.key } : null, fests };
}
