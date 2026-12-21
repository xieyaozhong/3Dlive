// v245 廟口: the games and snacks at a Taiwan temple's stalls, the sausage stand's dice, and the procession's blessing.
// The stalls stand on islands with a 台灣廟宇; a visitor plays at the host's stalls and pays and is paid themselves.
import * as C from './core.js';

export const PLAY_COST = 5, PLAYS = 8, SNACK_COST = 8, DICE_COST = 10, DICE_DAILY = 5, PROC_FAITH = 25, PLAY_GAP = 6000;
export const SNACK_MIN = 20, SNACK_PCT = .1, SNACK_CAP = 2 * 3600000;
export const GAMES = { marble: { name: '打彈珠', max: 500, prize: 'marbleBoard' }, balloon: { name: '射氣球', max: 15, prize: 'balloonBunch' }, ring: { name: '套圈圈', max: 5, prize: 'fairBear' } };
export const SNACKS = { taro: '芋圓', fishball: '魚丸湯', kueh: '草仔粿', tanghulu: '糖葫蘆', peanut: '花生捲冰淇淋' };
export const FAIR_BLOCKS = ['sausageCart', 'marbleBoard', 'balloonBunch', 'fairBear'];
export function tier(game, score) {
  if (game === 'marble') return score >= 300 ? 3 : score >= 150 ? 2 : score >= 60 ? 1 : 0;
  if (game === 'balloon') return score >= 12 ? 3 : score >= 8 ? 2 : score >= 4 ? 1 : 0;
  return score >= 3 ? 3 : score >= 2 ? 2 : score >= 1 ? 1 : 0;
}
export const hasFair = isl => !!isl?.tiles?.some(t => t.o === 'shrine' && t.complex?.family === 'taiwanTemple');
// v287: a 九份攤販 on the island is a stall too (games, snacks and the sausage dice; the procession stays the temple's).
export const hasStalls = isl => hasFair(isl) || !!isl?.tiles?.some(t => t.o === 'jfstall');
const daily = (p, key, now) => { const d = C.day(now); p[key] = p[key]?.day === d ? p[key] : { day: d, n: 0, at: 0 }; return p[key]; };
const addFaith = (p, n) => { p.faith = Math.max(0, Math.min(1000000, (p.faith || 0) + n)); };
const give = (p, k, q = 1) => { p.inventory = { ...p.inventory, [k]: (p.inventory?.[k] || 0) + q }; };
const COMMON = () => C.pools[0].items.filter(k => !['raise', 'grass', 'path', 'water', 'rice'].includes(k));
function eat(p, n, now) {
  const from = Math.max(p.snack?.until || 0, now);
  p.snack = { until: Math.min(from + n * SNACK_MIN * 60000, now + SNACK_CAP), pct: SNACK_PCT };
  return { until: p.snack.until, pct: SNACK_PCT };
}

// A round of a game. The page runs the game; the server checks the score's range, charges, pays by tier,
// and keeps it to eight rounds a day.
export function play(p, host, game, score, now, rnd) {
  C.ensure(hasStalls(host?.island), '這座島沒有廟口攤販');
  const G = GAMES[game]; C.ensure(G, '沒有這個遊戲');
  score = Math.round(Number(score)); C.ensure(Number.isFinite(score) && score >= 0 && score <= G.max, '分數不對');
  const f = daily(p, 'fair', now);
  C.ensure(f.n < PLAYS, '今天的遊戲次數用完了，明天再來');
  C.ensure(now - f.at >= PLAY_GAP, '老闆還在準備下一局');
  C.ensure((p.faith || 0) >= PLAY_COST, '信仰值不夠付遊戲費');
  addFaith(p, -PLAY_COST); f.n++; f.at = now;
  const t = tier(game, score), out = { game, name: G.name, score, tier: t, faith: [0, 8, 15, 25][t], item: null, left: PLAYS - f.n };
  addFaith(p, out.faith);
  if (t === 3 && (!f.big || rnd.int(0, 100) < 40)) { out.item = G.prize; give(p, out.item); f.big = true; }
  else if (t === 2 && rnd.int(0, 100) < 25) { const pool = COMMON(); out.item = pool[rnd.int(0, pool.length)]; give(p, out.item); }
  return out;
}
// The sausage stand: buy a sausage and roll three dice against the boss. Win and you get two; three of a kind
// gets three, and the boss throws in a 香腸攤車 of your own.
export function dice(p, host, now, rnd) {
  C.ensure(hasStalls(host?.island), '這座島沒有香腸攤');
  const d = daily(p, 'dice', now);
  C.ensure(d.n < DICE_DAILY, '老闆說今天的香腸賣完了，明天請早');
  C.ensure((p.faith || 0) >= DICE_COST, '信仰值不夠買香腸');
  addFaith(p, -DICE_COST); d.n++;
  const roll = () => [rnd.int(1, 7), rnd.int(1, 7), rnd.int(1, 7)], me = roll(), boss = roll();
  const a = me[0] + me[1] + me[2], b = boss[0] + boss[1] + boss[2], triple = me[0] === me[1] && me[1] === me[2];
  const sausages = triple ? 3 : a > b ? 2 : 1;
  const out = { me, boss, sum: a, bossSum: b, result: triple ? 'triple' : a > b ? 'win' : a === b ? 'tie' : 'lose', sausages, item: null, left: DICE_DAILY - d.n, snack: eat(p, sausages, now) };
  if (triple) { out.item = 'sausageCart'; give(p, out.item); }
  return out;
}
// The other food stalls: one of each a day.
export function snack(p, host, kind, now) {
  C.ensure(hasStalls(host?.island), '這座島沒有小吃攤');
  C.ensure(Object.hasOwn(SNACKS, kind), '沒有這種小吃');
  const s = daily(p, 'snacks', now); s.kinds ||= [];
  C.ensure(!s.kinds.includes(kind), '今天已經吃過' + SNACKS[kind] + '了');
  C.ensure((p.faith || 0) >= SNACK_COST, '信仰值不夠買' + SNACKS[kind]);
  addFaith(p, -SNACK_COST); s.kinds.push(kind);
  return { kind, name: SNACKS[kind], snack: eat(p, 1, now) };
}
// While full, worship brings a tenth more.
export function snackBonus(p, reward, now) {
  if (!(p.snack?.until > now) || !(reward?.visitor > 0)) return null;
  const bonus = Math.max(1, Math.round(reward.visitor * p.snack.pct)); addFaith(p, bonus);
  return { bonus, until: p.snack.until };
}
// 遶境: the procession's blessing, once a day.
export function procession(p, host, now, rnd) {
  C.ensure(hasFair(host?.island), '這座島沒有遶境');
  const d = C.day(now); C.ensure(p.procDay !== d, '今天已經接過遶境的祝福了');
  p.procDay = d; addFaith(p, PROC_FAITH);
  const item = rnd.int(0, 100) < 30 ? FAIR_BLOCKS[1 + rnd.int(0, 3)] : null; if (item) give(p, item);
  return { faith: PROC_FAITH, item };
}
export function view(p, now) {
  const d = C.day(now);
  return { snack: p.snack?.until > now ? { until: p.snack.until, pct: p.snack.pct } : null, plays: PLAYS - (p.fair?.day === d ? p.fair.n : 0), dice: DICE_DAILY - (p.dice?.day === d ? p.dice.n : 0), snacks: p.snacks?.day === d ? p.snacks.kinds || [] : [], proc: p.procDay === d, cost: { play: PLAY_COST, snack: SNACK_COST, dice: DICE_COST } };
}
