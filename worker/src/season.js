// v235 季節活動: Santa's sleigh on Christmas Eve and Christmas Day, and 初詣 at New Year with its own omikuji.
// Times are Taiwan time, like the rest of the game's days.
import * as C from './core.js';

export const SANTA = { from: Date.UTC(2026, 11, 23, 16), to: Date.UTC(2026, 11, 25, 16) }; // 12/24 00:00 – 12/26 00:00
export const HATSUMODE = { from: Date.UTC(2026, 11, 31, 10), to: Date.UTC(2027, 0, 3, 16) }; // 12/31 18:00 – 1/4 00:00
const SANTA_FAITH = 25;
const SANTA_GIFTS = [['giftbox', 8], ['candycane', 8], ['snowman', 5], ['reindeer', 5], ['xglobe', 4], ['xgingerbread', 4], ['xtree_snow', 3], ['xtree_pink', 3], ['xtree_gold', 2], ['xtree_shrine', 2], ['xsleigh', 2], ['xsanta', 1]];
// [grade, weight, faith, block pool, lines]
export const NY_FORTUNES = [
  ['大吉', 14, 30, ['hagoita', 'takoage', 'daruma', 'maneki', 'etoGoat', 'takarabune', 'goldGoat', 'fujiDream', 'iwaiFan', 'kobanChest'], ['新的一年萬事順遂，心裡想的事會一一成真。', '福氣滿門，今年是開花結果的一年。']],
  ['中吉', 20, 20, ['kadomatsu', 'kagamimochi', 'shimekazari', 'omamori', 'hamaya', 'otoshidama', 'mochiBana', 'nandina', 'fukuBag'], ['努力會慢慢累積成好運，持之以恆。', '貴人就在身邊，多和朋友往來。']],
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
  return { santa: santaOn(now) ? { given: p.santaDay === d, until: SANTA.to } : null, hatsumode: hatsumodeOn(now) ? { until: HATSUMODE.to, drawn: p.nyFortuneDay === d } : null, ...lunarView(p, now) };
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

// v240 農曆新年 2027 (丁未 · 羊年): 節分 2/3, 除夕 2/5, 初一 2/6, 元宵 2/20. Taiwan time.
const TW = (m, d, h = 0) => Date.UTC(2027, m - 1, d, h - 8);
export const SETSUBUN = { from: TW(2, 3), to: TW(2, 4) };
export const REDENV = { from: TW(2, 5), to: TW(2, 11) };   // 除夕 – 初五
export const SPRING = { from: TW(2, 6), to: TW(2, 11) };   // 初一 – 初五
export const YUANXIAO = { from: TW(2, 20), to: TW(2, 21) }; // 元宵
const on = (w, now) => now >= w.from && now < w.to;
export const setsubunOn = now => on(SETSUBUN, now), redOn = now => on(REDENV, now), springOn = now => on(SPRING, now), yuanxiaoOn = now => on(YUANXIAO, now);
export const LUNAR_BLOCKS = ['redLantern', 'springCouplet', 'firecracker', 'tangerine', 'rabbitLantern', 'skyLantern', 'lionStatue'];

// 節分: oni come to the island; beans drive them away. Three a day.
export const ONI_DAILY = 3, ONI_FAITH = 15, ONI_GAP = 12000;
export function setsubun(p, now) {
  C.ensure(setsubunOn(now), '節分已經過了，鬼也回山裡去了');
  C.ensure(p.island, '請先生成島嶼');
  const d = C.day(now); p.oni = p.oni?.day === d ? p.oni : { day: d, n: 0, at: 0 };
  C.ensure(p.oni.n < ONI_DAILY, '今天的鬼都被趕走了，福氣已經進門');
  C.ensure(now - p.oni.at >= ONI_GAP, '下一隻鬼還沒出現');
  p.oni.n++; p.oni.at = now; addFaith(p, ONI_FAITH);
  const item = p.oni.n === 1 ? 'fukumame' : p.oni.n === ONI_DAILY ? 'oniMask' : null; if (item) give(p, item);
  return { faith: ONI_FAITH, item, n: p.oni.n, left: ONI_DAILY - p.oni.n };
}

// 紅包: one from the deity each day from 除夕 to 初五, and up to three to give to friends.
export const RED_AMOUNTS = [[66, 40], [88, 30], [168, 18], [666, 9], [888, 3]], GIVE_AMOUNTS = [6, 66, 88], GIVE_DAILY = 3;
export function redOpen(p, now, rnd) {
  C.ensure(redOn(now), '現在不是過年，紅包要等除夕');
  C.ensure(p.island, '請先生成島嶼');
  const d = C.day(now); C.ensure(p.redDay !== d, '今天的紅包已經拆過了，明天還有');
  p.redDay = d; const faith = pickW(RED_AMOUNTS, rnd)[0]; addFaith(p, faith);
  return { faith };
}
export function redGive(p, other, amount, now) {
  C.ensure(redOn(now), '現在不是過年，紅包要等除夕');
  C.ensure(other && other.uid !== p.uid && p.friendIds.includes(other.uid) && other.friendIds.includes(p.uid), '只能發紅包給好友');
  C.ensure(GIVE_AMOUNTS.includes(amount), '紅包金額不對');
  C.ensure((p.faith || 0) >= amount, '信仰值不夠包這個紅包');
  const d = C.day(now); p.redGiven = p.redGiven?.day === d ? p.redGiven : { day: d, to: [] };
  C.ensure(p.redGiven.to.length < GIVE_DAILY, '今天已經發了 ' + GIVE_DAILY + ' 個紅包');
  C.ensure(!p.redGiven.to.includes(other.uid), '今天已經給過這位朋友紅包了');
  p.redGiven.to.push(other.uid); addFaith(p, -amount);
  return { uid: other.uid, name: other.name, amount, left: GIVE_DAILY - p.redGiven.to.length };
}

// 舞獅: a lion dances on the island each day from 初一 to 初五; 採青 brings its blessing.
export const LION_FAITH = 30;
export function lion(p, now, rnd) {
  C.ensure(springOn(now), '舞獅隊只在初一到初五來');
  C.ensure(p.island, '請先生成島嶼');
  const d = C.day(now); C.ensure(p.lionDay !== d, '舞獅隊今天已經來過了');
  p.lionDay = d; addFaith(p, LION_FAITH);
  const item = rnd.int(0, 100) < 40 ? LUNAR_BLOCKS[rnd.int(0, 5)] : null; if (item) give(p, item);
  return { faith: LION_FAITH, item };
}

// 春節祈福: from 初一 to 初五 worship brings half again, and the first worship each day draws a 籤.
export const LUNAR_FORTUNES = [
  ['上上籤', 10, 30, ['lionStatue', 'rabbitLantern', 'skyLantern'], ['羊年大吉，所求皆如願，出門處處遇貴人。', '春風得意，今年種下的心願都會開花。']],
  ['上吉', 22, 20, ['redLantern', 'springCouplet', 'firecracker', 'tangerine'], ['家和萬事興，身邊的人就是最大的福氣。', '一步一腳印，年中會有好消息。']],
  ['中吉', 28, 15, null, ['平安順遂，多和老朋友聯絡。', '小財不斷，記得留一點給自己。']],
  ['中平', 25, 10, null, ['凡事從容，慢慢來反而比較快。', '先把手邊的事做好，福氣自然來。']],
  ['下籤', 15, 5, null, ['先苦後甘，把壞運氣留在廟裡，回家就是好年。']],
];
export function spring(p, reward, now, rnd) {
  if (!springOn(now)) return null;
  const out = { bonus: Math.round(Math.max(0, reward?.visitor || 0) * .5), fortune: null };
  addFaith(p, out.bonus);
  const d = C.day(now);
  if (p.lunarFortuneDay !== d) {
    p.lunarFortuneDay = d; const [grade, , faith, pool, lines] = pickW(LUNAR_FORTUNES, rnd), item = pool ? pool[rnd.int(0, pool.length)] : null;
    addFaith(p, faith); if (item) give(p, item);
    out.fortune = { grade, text: lines[rnd.int(0, lines.length)], faith, item };
  }
  return out;
}

// 元宵: sky lanterns carry a wish up and drift over friends' islands; friends can bless them.
export const LANTERN_DAILY = 3, LANTERN_FAITH = 10, LANTERN_LEN = 20, BLESS_FAITH = 3, BLESS_PAID = 10;
const clean = (t, n) => String(t ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export function lanternRelease(p, text, now, rnd) {
  C.ensure(yuanxiaoOn(now), '天燈要等元宵節才能放');
  C.ensure(p.island, '請先生成島嶼');
  const t = clean(text, LANTERN_LEN); C.ensure(t.length >= 1, '在天燈上寫下願望吧');
  const d = C.day(now); p.skyLanterns = (p.skyLanterns || []).filter(l => l.day === d);
  C.ensure(p.skyLanterns.length < LANTERN_DAILY, '今天已經放了 ' + LANTERN_DAILY + ' 盞天燈');
  const l = { id: now.toString(36) + rnd.int(0, 1e6).toString(36), day: d, text: t, at: now, blessed: [] };
  p.skyLanterns.push(l); addFaith(p, LANTERN_FAITH);
  const item = p.skyLanterns.length === 1 ? 'skyLantern' : null; if (item) give(p, item);
  return { id: l.id, text: t, faith: LANTERN_FAITH, item, left: LANTERN_DAILY - p.skyLanterns.length };
}
export function lanternSky(p, friends, now) {
  const d = C.day(now), list = [];
  for (const a of [p, ...friends]) for (const l of a?.skyLanterns || []) if (l.day === d) list.push({ uid: a.uid, name: a.name, id: l.id, text: l.text, at: l.at, mine: a.uid === p.uid, blessed: l.blessed.includes(p.uid), blessings: l.blessed.length });
  return list.sort((x, y) => y.at - x.at).slice(0, 16);
}
export function lanternBless(p, other, id, now) {
  C.ensure(yuanxiaoOn(now), '元宵節已經過了');
  C.ensure(other && other.uid !== p.uid && p.friendIds.includes(other.uid), '只能祝福好友的天燈');
  const l = (other.skyLanterns || []).find(x => x.id === id && x.day === C.day(now)); C.ensure(l, '這盞天燈已經飛遠了');
  C.ensure(!l.blessed.includes(p.uid), '已經祝福過這盞天燈了');
  l.blessed.push(p.uid); addFaith(p, BLESS_FAITH);
  const paid = l.blessed.length <= BLESS_PAID ? BLESS_FAITH : 0; addFaith(other, paid);
  return { uid: other.uid, name: other.name, id, faith: BLESS_FAITH, blessings: l.blessed.length };
}
// 猜燈謎: five folk riddles a day, one try each.
export const RIDDLES = [
  ['一口咬掉牛尾巴（猜一字）', ['告', '吉', '午', '舌'], 0],
  ['十張口，一顆心（猜一字）', ['思', '恩', '田', '古'], 0],
  ['半個月亮（猜一字）', ['胖', '朋', '肚', '明'], 0],
  ['一加一，不是二（猜一字）', ['王', '土', '十', '三'], 0],
  ['畫時圓，寫時方，冬天短，夏天長（猜一字）', ['日', '月', '口', '田'], 0],
  ['早上開門，晚上關門，走近一看，裡面有人（猜一字）', ['閃', '問', '間', '閂'], 0],
  ['千條線，萬條線，掉進水裡看不見（猜一自然現象）', ['雨', '雪', '風', '霧'], 0],
  ['有時掛在樹梢，有時落在山腰，有時像個圓盤，有時像把鐮刀（猜一自然物）', ['月亮', '太陽', '星星', '雲朵'], 0],
  ['小小諸葛亮，獨坐中軍帳，擺下八卦陣，專捉飛來將（猜一動物）', ['蜘蛛', '螞蟻', '蜜蜂', '青蛙'], 0],
  ['頭戴紅帽子，身穿白袍子，走路搖搖擺擺，說話伸長脖子（猜一動物）', ['鵝', '雞', '鴨', '鶴'], 0],
  ['肚皮下面長口袋，孩子袋裡吃和睡，跑得不快跳得快（猜一動物）', ['袋鼠', '兔子', '青蛙', '無尾熊'], 0],
  ['紅口袋，綠口袋，有人怕，有人愛（猜一蔬菜）', ['辣椒', '番茄', '茄子', '苦瓜'], 0],
  ['兄弟七八個，圍著柱子坐，大家一分手，衣服就扯破（猜一食物）', ['大蒜', '橘子', '玉米', '洋蔥'], 0],
  ['身穿綠衣裳，肚裡水汪汪，生的子兒多，個個黑臉膛（猜一水果）', ['西瓜', '葡萄', '芭樂', '木瓜'], 0],
  ['有面沒有口，有腳沒有手，雖然不吃飯，百味全都有（猜一家具）', ['桌子', '鏡子', '椅子', '櫃子'], 0],
];
export const RIDDLE_DAILY = 5, RIDDLE_FAITH = 8;
function dayPick(d) { let h = 7; for (const ch of d) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const idx = RIDDLES.map((_, k) => k); for (let k = idx.length - 1; k > 0; k--) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const j = h % (k + 1); [idx[k], idx[j]] = [idx[j], idx[k]]; } return idx.slice(0, RIDDLE_DAILY); }
// The options are shown in a daily order, so the answer is not always first.
function order(d, k) { let h = k * 97 + 13; for (const ch of d) h = (h * 33 + ch.charCodeAt(0)) >>> 0; const o = [0, 1, 2, 3]; for (let j = 3; j > 0; j--) { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; const r = h % (j + 1); [o[j], o[r]] = [o[r], o[j]]; } return o; }
export function riddles(p, now) {
  const d = C.day(now), st = p.riddle?.day === d ? p.riddle.done : {};
  return dayPick(d).map(k => { const [q, opts, a] = RIDDLES[k], o = order(d, k); return { k, q, o: o.map(j => opts[j]), done: st[k] ?? null, right: st[k] == null ? null : st[k] === o.indexOf(a), answer: st[k] == null ? null : o.indexOf(a) }; });
}
export function riddleAnswer(p, k, choice, now) {
  C.ensure(yuanxiaoOn(now), '燈謎只在元宵節掛出來');
  const d = C.day(now); C.ensure(dayPick(d).includes(k), '今天沒有這道燈謎');
  C.ensure(Number.isInteger(choice) && choice >= 0 && choice < 4, '請選一個答案');
  p.riddle = p.riddle?.day === d ? p.riddle : { day: d, done: {} };
  C.ensure(p.riddle.done[k] == null, '這道燈謎已經猜過了');
  p.riddle.done[k] = choice;
  const o = order(d, k), answer = o.indexOf(RIDDLES[k][2]), right = choice === answer;
  if (right) addFaith(p, RIDDLE_FAITH);
  return { k, right, answer, faith: right ? RIDDLE_FAITH : 0 };
}
export function lunarView(p, now) {
  const d = C.day(now);
  return {
    setsubun: setsubunOn(now) ? { left: ONI_DAILY - (p.oni?.day === d ? p.oni.n : 0), until: SETSUBUN.to } : null,
    red: redOn(now) ? { opened: p.redDay === d, given: p.redGiven?.day === d ? p.redGiven.to.length : 0, daily: GIVE_DAILY, amounts: GIVE_AMOUNTS, until: REDENV.to } : null,
    spring: springOn(now) ? { lion: p.lionDay === d, drawn: p.lunarFortuneDay === d, until: SPRING.to } : null,
    yuanxiao: yuanxiaoOn(now) ? { left: LANTERN_DAILY - (p.skyLanterns || []).filter(l => l.day === d).length, riddles: Object.keys(p.riddle?.day === d ? p.riddle.done : {}).length, daily: RIDDLE_DAILY, until: YUANXIAO.to } : null,
  };
}
