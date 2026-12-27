// v334 花牌: a card game of forty-eight cards, four for each month, played at the 牌樓 (hanaro) for faith. The rules are those of
// koi-koi: match a card of the same month, take both, and put together sets worth so many 文. Whoever has a set may stop and be
// paid, or call 「再來」 and play on for more. The server shuffles, deals, watches the rules and plays the hands of the four
// regulars of the house; a page only ever sees its own cards.
//
// A table lives in meta under 'hana:' + the uid of whoever opened it, so there is at most one a player. Stakes are kept small:
// so many faith a 文, never more than CAP 文 a game, and never more than DAILY won or lost by one player in a day.
import * as C from './core.js';
import { publicLook } from './wardrobe.js';

export const STAKES = [0, 1, 2, 5, 10], CAP = 12, DAILY = 300, TURN_MS = 45000, OPEN_MS = 10 * 60000, STALE_MS = 6 * 3600000, WIN_AT = 7, LEARN = 20;
// L 光 · T 種 · R 短 · K 花. The month is c >> 2.
export const KIND = ['LRKK', 'TRKK', 'LRKK', 'TRKK', 'TRKK', 'TRKK', 'TRKK', 'LTKK', 'TRKK', 'TRKK', 'LTRK', 'LKKK'].join('');
export const month = c => c >> 2, kind = c => KIND[c];
const at = (m, k) => { for (let c = m * 4; c < m * 4 + 4; c++) if (KIND[c] === k) return c; return -1; };
const RAIN = at(10, 'L'), FLOWER = at(2, 'L'), MOON = at(7, 'L'), CUP = at(8, 'T'), BAND = [at(5, 'T'), at(6, 'T'), at(9, 'T')], RED = [at(0, 'R'), at(1, 'R'), at(2, 'R')], BLUE = [at(5, 'R'), at(8, 'R'), at(9, 'R')];
export const YAKU = { five: '五光', four: '四光', rain: '雨四光', three: '三光', band: '祭囃子', flower: '花見酒', moon: '月見酒', red: '赤短', blue: '青短', tane: '種牌', tan: '短冊', kasu: '素牌' };

export function yaku(cards) {
  const has = c => cards.includes(c), n = k => cards.reduce((s, c) => s + (KIND[c] === k), 0), out = [], l = n('L');
  if (l === 5) out.push(['five', 10]); else if (l === 4) out.push(has(RAIN) ? ['rain', 7] : ['four', 8]); else if (l === 3 && !has(RAIN)) out.push(['three', 5]);
  if (BAND.every(has)) out.push(['band', 5]);
  if (has(CUP) && has(FLOWER)) out.push(['flower', 3]); if (has(CUP) && has(MOON)) out.push(['moon', 3]);
  if (RED.every(has)) out.push(['red', 5]); if (BLUE.every(has)) out.push(['blue', 5]);
  const t = n('T'), r = n('R'), k = n('K'); if (t >= 5) out.push(['tane', t - 4]); if (r >= 5) out.push(['tan', r - 4]); if (k >= 10) out.push(['kasu', k - 9]);
  return out;
}
export const points = cards => yaku(cards).reduce((s, [, n]) => s + n, 0);
// What a win is worth: the sets, twice for seven or more, twice again if the other one had called 「再來」 first.
export function worth(t, w) { let n = points(t.took[w]); const by = []; if (n >= WIN_AT) { n *= 2; by.push('big'); } if (t.koi[1 - w]) { n *= 2; by.push('koi'); } return { n: Math.min(CAP, n), by, raw: n }; }

// ---- the regulars of the house
export const NPCS = {
  tea: { name: '茶師', art: 'isle/teamaster', level: 0, word: '初級' },
  shop: { name: '商人', art: 'isle/merchant', level: 1, word: '中級' },
  fox: { name: '狐巫女', art: 'kitsune-2-ink', level: 2, word: '高級' },
  tengu: { name: '天狗', art: 'tengu', level: 3, word: '達人' },
};
const GOALS = [[BAND, 5], [[CUP, FLOWER], 3], [[CUP, MOON], 3], [RED, 5], [BLUE, 5]];
// How promising a pile is, given what the other one holds already.
function hope(mine, theirs) {
  const A = new Set(mine), B = new Set(theirs); let s = points(mine) * 1.6;
  for (const [g, v] of GOALS) { if (g.some(c => B.has(c))) continue; const h = g.filter(c => A.has(c)).length; s += v * [0, .22, .55, 1][Math.min(3, h + (g.length === 2 && h ? 1 : 0))] * .8; }
  const n = (S, k) => [...S].reduce((x, c) => x + (KIND[c] === k), 0), l = n(A, 'L'), lb = n(B, 'L'); if (lb < 3) s += [0, 1.1, 2.6, 4.4, 6, 8][l];
  return s + Math.min(1.6, n(A, 'T') * .28) + Math.min(1.5, n(A, 'R') * .27) + Math.min(1.8, n(A, 'K') * .14);
}
function gain(t, w, got) { const me = t.took[w], ot = t.took[1 - w]; return hope([...me, ...got], ot) - hope(me, ot) + .55 * (hope([...ot, ...got], me) - hope(ot, me)); }
// The best card of the hand, and what to take with it when there are two to choose from.
function think(t, w, level, rnd) {
  const seen = new Set([...t.field, ...t.took[0], ...t.took[1], ...t.hands[w]]), noise = [9, 3.2, .9, .1][level]; let best = null;
  for (const c of t.hands[w]) {
    const m = t.field.filter(f => month(f) === month(c)); let v, take = null;
    if (m.length === 2) for (const f of m) { const q = gain(t, w, [c, f]); if (v === undefined || q > v) { v = q; take = f; } }
    else if (m.length) v = gain(t, w, [c, ...m]);
    else { const out = [0, 1, 2, 3].map(i => month(c) * 4 + i).filter(x => !seen.has(x)).length; v = -.35 - gain(t, 1 - w, [c]) * (out ? .3 + .12 * out : .04) + (level > 1 && t.hands[w].filter(x => month(x) === month(c)).length > 1 ? .4 : 0); }
    v += (rnd.int(0, 1000) / 1000 - .5) * 2 * noise; if (!best || v > best.v) best = { v, c, take };
  }
  return best;
}
const pickBest = (t, w, card, opts) => opts.map(f => [gain(t, w, [card, f]), f]).sort((a, b) => b[0] - a[0])[0][1];
// Call for more, or take what there is?
function braver(t, w, level, rnd) {
  const n = worth(t, w).n, left = t.hands[w].length; if (n >= CAP || left < 2) return false;
  const threat = hope(t.took[1 - w], t.took[w]) - points(t.took[1 - w]) * 1.6, r = rnd.int(0, 1000) / 1000;
  if (level === 0) return left > 3 && r < .4; if (level === 1) return left > 3 && n < 6 && r < .45;
  return left >= (level === 3 ? 3 : 4) && n <= (level === 3 ? 6 : 5) && threat < (level === 3 ? 3.4 : 3) && r < .85;
}

// ---- a game
function fresh(rnd) { const d = Array.from({ length: 48 }, (_, i) => i); for (let i = 47; i > 0; i--) { const j = rnd.int(0, i + 1); [d[i], d[j]] = [d[j], d[i]]; } return d; }
function deal(t, now, rnd, dealer) {
  for (let tries = 0; tries < 200; tries++) { // four of a month on the table, or in one hand, or four pairs: shuffle again
    const d = fresh(rnd), a = d.splice(0, 8), b = d.splice(0, 8), f = d.splice(0, 8), n = l => { const m = Array(12).fill(0); for (const c of l) m[month(c)]++; return m; };
    if (n(f).some(x => x === 4) || [a, b].some(h => n(h).some(x => x === 4) || n(h).every(x => x % 2 === 0))) continue;
    Object.assign(t, { deck: d, field: f, hands: [a, b], took: [[], []], koi: [0, 0], said: [0, 0], idle: [0, 0] }); break;
  }
  Object.assign(t, { st: 'play', ph: 'play', pick: null, turn: dealer, dealer, at: now, until: now + TURN_MS + 6000, res: null, ev: [] }); say(t, { k: 'deal', w: dealer, f: [...t.field] });
}
function say(t, e) { t.seq = (t.seq || 0) + 1; t.ev.push({ n: t.seq, ...e }); if (t.ev.length > 80) t.ev.splice(0, t.ev.length - 80); }
// A card comes to the table, from the hand or from the pile. true when it is dealt with, false when somebody has to choose first.
function lay(t, w, card, from, take) {
  const m = t.field.filter(f => month(f) === month(card));
  if (m.length === 2 && !m.includes(take)) { t.pick = { card, from, opts: m }; t.ph = 'pick'; say(t, { k: 'show', w, c: card, from }); return false; }
  const got = m.length === 2 ? [take] : m; if (got.length) { t.field = t.field.filter(f => !got.includes(f)); t.took[w].push(card, ...got); } else t.field.push(card);
  say(t, { k: 'lay', w, c: card, from, got }); t.pick = null; return true;
}
function drawOne(t, w) { return lay(t, w, t.deck.shift(), 'deck'); }
function after(t, w, now, rnd) { // the turn is complete: a new set?
  const n = points(t.took[w]); t.ph = 'play';
  if (n > t.said[w]) { say(t, { k: 'yaku', w, y: yaku(t.took[w]) }); if (!t.hands[w].length) return finish(t, w, now); t.ph = 'koi'; t.until = now + TURN_MS; return; }
  pass(t, w, now);
}
function pass(t, w, now) { if (!t.hands[0].length && !t.hands[1].length) return finish(t, -1, now); t.turn = 1 - w; t.ph = 'play'; t.until = now + TURN_MS; }
function finish(t, w, now, why = '') { t.st = 'over'; t.ph = 'over'; t.endAt = now; const v = w < 0 ? { n: 0, by: [] } : why ? { n: Math.min(CAP, Math.max(3, points(t.took[w]))), by: [why] } : worth(t, w); t.res = { w, n: v.n, by: v.by, why, y: w < 0 ? [] : yaku(t.took[w]), paid: 0 }; say(t, { k: 'over', w }); }
// One step of whoever's turn it is. d: {c, f} play · {f} choose · {koi} go on or stop.
function step(t, w, d, now, rnd) {
  C.ensure(t.st === 'play' && t.turn === w, '還沒輪到你');
  if (t.ph === 'koi') { if (d.koi) { t.koi[w]++; t.said[w] = points(t.took[w]); say(t, { k: 'koi', w }); pass(t, w, now); } else finish(t, w, now); return; }
  if (t.ph === 'pick') { const { card, from, opts } = t.pick; C.ensure(opts.includes(d.f), '請選一張同月份的牌'); lay(t, w, card, from, d.f); if (from === 'hand' && !drawOne(t, w)) { t.until = now + TURN_MS; return; } return after(t, w, now, rnd); }
  C.ensure(t.hands[w].includes(d.c), '這張牌不在你手上'); t.hands[w] = t.hands[w].filter(x => x !== d.c);
  if (!lay(t, w, d.c, 'hand', d.f)) { t.until = now + TURN_MS; return; }
  if (!drawOne(t, w)) { t.until = now + TURN_MS; return; } after(t, w, now, rnd);
}
function auto(t, level, now, rnd) { const w = t.turn; if (t.ph === 'koi') return step(t, w, { koi: braver(t, w, level, rnd) ? 1 : 0 }, now, rnd); if (t.ph === 'pick') return step(t, w, { f: pickBest(t, w, t.pick.card, t.pick.opts) }, now, rnd); const b = think(t, w, level, rnd); step(t, w, { c: b.c, f: b.take }, now, rnd); }
function npcs(t, now, rnd) { for (let k = 0; t.npc && t.st === 'play' && t.turn === 1 && k < 60; k++) auto(t, NPCS[t.npc].level, now, rnd); }

// ---- tables
const keyOf = id => 'hana:' + id, load = (db, id) => id ? db.getMeta(keyOf(id)) : null, save = (db, t) => { const j = JSON.stringify(t); if (j !== JSON.stringify(load(db, t.id))) db.putMeta(keyOf(t.id), t); };
const seat = (t, uid) => t.host === uid ? 0 : t.guest === uid ? 1 : -1;
function day(p, now) { const d = C.day(now); if (!p.hana) p.hana = {}; if (p.hana.day !== d) Object.assign(p.hana, { day: d, net: 0 }); return p.hana; }
const room = (p, now) => { const H = day(p, now); return { lose: Math.max(0, DAILY + H.net), win: Math.max(0, DAILY - H.net) }; };
export const canStake = (p, s, now) => !s || p.faith >= s * CAP && room(p, now).lose >= s * CAP;
function count(p, k) { p.hana[k] = (p.hana[k] || 0) + 1; }
// Money changes hands once, when the game ends, and never more than the loser has or either may win or lose today.
function settle(db, t, now, own) {
  if (t.st !== 'over' || t.res.done) return; t.res.done = true; const P = [t.host, t.guest].map(u => u ? own?.uid === u ? own : db.get(u) : null), w = t.res.w;
  for (const p of P) if (p) { day(p, now); if (p.hana.table === t.id) p.hana.table = null; count(p, 'games'); }
  if (w >= 0) {
    const win = P[w], lose = P[1 - w]; let n = t.stake * t.res.n; if (win) n = Math.min(n, room(win, now).win); if (lose) n = Math.min(n, lose.faith, room(lose, now).lose); t.res.paid = n;
    if (win) { win.faith = Math.min(C.MAX_FAITH ?? 1000000, win.faith + n); win.hana.net += n; count(win, 'wins'); win.hana.best = Math.max(win.hana.best || 0, t.res.n); if (t.npc) win.hana.beat = { ...(win.hana.beat || {}), [t.npc]: (win.hana.beat?.[t.npc] || 0) + 1 }; for (const [k] of t.res.y) win.hana.y = { ...(win.hana.y || {}), [k]: (win.hana.y?.[k] || 0) + 1 }; }
    if (lose) { lose.faith -= n; lose.hana.net -= n; }
  }
  for (const p of P) if (p && p !== own) db.put(p); save(db, t);
}
// Time goes by: whoever keeps the other waiting has the house play for him, three times at most, then the game is lost.
function tick(db, t, now, rnd, own) {
  if (!t) return; if (t.st === 'play' && !t.npc) for (let k = 0; t.st === 'play' && now > t.until && k < 40; k++) { const w = t.turn, u = t.until; t.idle[w]++; if (t.idle[w] > 3) { finish(t, 1 - w, now, 'left'); break; } auto(t, 0, u, rnd); if (t.st === 'play' && t.until < u + 4000) t.until = u + TURN_MS; }
  if (t.st === 'open' && now - t.at > OPEN_MS) { t.st = 'gone'; drop(db, t, own); }
  if (t.st === 'over') settle(db, t, now, own);
}
function drop(db, t, own) { if (t.to) unask(db, t.to, t.host); const u = t.host, p = own?.uid === u ? own : db.get(u); if (p?.hana?.table === t.id) { p.hana.table = null; if (p !== own) db.put(p); } lobby(db, t.id, false); save(db, t); }
function unask(db, uid, host) { const q = db.get(uid); if (q?.hana?.ask?.uid === host) { q.hana.ask = null; db.put(q); } }
function lobby(db, id, on) { const l = (db.getMeta('hana:lobby') || []).filter(x => x !== id); if (on) l.push(id); db.putMeta('hana:lobby', l.slice(-40)); }
function mine(db, p, now, rnd) { let t = load(db, p.hana?.table); if (t && seat(t, p.uid) < 0) t = null; tick(db, t, now, rnd, p); if (t && !p.hana.table && t.st !== 'over') t = null; if (!t && p.hana?.table) p.hana.table = null; return t; }

function look(t, w, since, who, now) {
  const o = 1 - w, name = i => i && t.npc ? NPCS[t.npc].name : who(i ? t.guest : t.host, t.names?.[i]);
  return { id: t.id, game: t.game || 1, me: w, st: t.st, stake: t.stake, npc: t.npc || '', pub: !!t.pub, ...(t.st === 'open' || t.st === 'gone' ? {} : {
    names: [name(0), name(1)], looks: t.looks || [null, null], uids: [t.host, t.guest || ''], field: t.field, hand: t.hands[w], other: t.hands[o].length, took: t.took, deck: t.deck.length, turn: t.turn, dealer: t.dealer, ph: t.ph, koi: t.koi, y: [yaku(t.took[0]), yaku(t.took[1])], now: t.ph === 'koi' && t.turn === w ? worth(t, w) : null,
    pick: t.pick || null, left: t.npc ? 0 : Math.max(0, t.until - now), seq: t.seq, ev: t.ev.filter(e => e.n > since), res: t.res, again: t.again || [0, 0], gone: !!t.left }) };
}

// The one action of the page: d.do = home · npc · open · close · join · play · again · leave
export function act(db, p, d, now, rnd, notify) {
  C.ensure(p.island, '請先生成島嶼'); const h = day(p, now), out = {}, friend = u => p.friendIds.includes(u);
  const who = (u, n) => u === p.uid ? p.name : friend(u) ? n || db.get(u)?.name || '好友' : '路過的旅人';
  let t = mine(db, p, now, rnd); const since = Number(d.since) || 0, w = () => seat(t, p.uid), stake = Number(d.stake) || 0;
  const free = () => { C.ensure(!t || t.st === 'over' || t.st === 'gone', '你還有一局沒打完'); C.ensure(STAKES.includes(stake), '沒有這種賭注'); C.ensure(canStake(p, stake, now), p.faith < stake * CAP ? '信仰值不夠：這個底注至少要有 ' + stake * CAP + ' 信仰值' : '今天輸贏的上限快到了，換小一點的底注，或打友誼局'); };
  if (h.ask && (now - h.ask.at > OPEN_MS || d.do === 'join' || d.do === 'no')) h.ask = null;
  switch (d.do) {
    case 'home': case 'sync': break;
    case 'npc': { free(); C.ensure(Object.hasOwn(NPCS, d.npc), '找不到這位對手'); t = { id: p.uid, host: p.uid, guest: null, npc: d.npc, names: [p.name, ''], looks: [publicLook(p), null], stake, game: rnd.int(1, 1e9) }; deal(t, now, rnd, rnd.int(0, 2)); npcs(t, now, rnd); h.table = t.id; break; }
    case 'open': { free(); t = { id: p.uid, host: p.uid, guest: null, npc: null, names: [p.name, ''], looks: [publicLook(p), null], stake, st: 'open', at: now, pub: !!d.pub, to: friend(d.uid) ? d.uid : '', game: rnd.int(1, 1e9) }; h.table = t.id; if (t.pub) lobby(db, t.id, true); if (t.to) { const q = db.get(t.to); if (q) { day(q, now); q.hana.ask = { uid: p.uid, name: p.name, stake, at: now }; db.put(q); } } if (t.to) notify(db.get(t.to), 'gifts', p.name + ' 在牌樓等你', stake ? '一起打一局花牌，底注 ' + stake + ' 信仰值。' : '一起打一局花牌，這局不下注。', 'hana'); break; }
    case 'no': break;
    case 'learn': { if (!h.learnt) { h.learnt = 1; p.faith = Math.min(C.MAX_FAITH ?? 1000000, p.faith + LEARN); out.learn = LEARN; } break; } // v336 the lesson, once
    case 'close': { if (t?.st === 'open') { t.st = 'gone'; drop(db, t, p); t = null; } break; }
    case 'join': {
      const u = String(d.uid || ''), T = load(db, u); C.ensure(!t || t.st === 'over' || t.st === 'gone', '你還有一局沒打完'); tick(db, T, now, rnd, p); C.ensure(T && T.st === 'open' && T.host !== p.uid && (T.pub || friend(T.host)), '這張牌桌已經散了');
      C.ensure(canStake(p, T.stake, now), '這張牌桌的底注太高了，信仰值不夠或今天的上限快到了'); const q = db.get(T.host); C.ensure(q, '這張牌桌已經散了'); if (!canStake(q, T.stake, now)) T.stake = 0;
      T.guest = p.uid; T.names[1] = p.name; T.looks[1] = publicLook(p); if (T.to && T.to !== p.uid) unask(db, T.to, T.host); T.game = rnd.int(1, 1e9); lobby(db, T.id, false); deal(T, now, rnd, rnd.int(0, 2)); h.table = T.id; t = T; if (now - (q.lastAction || 0) > 60000) notify(q, 'gifts', who(p.uid) + ' 坐到你對面了', '牌已經發好，輪到誰先出牌呢？', 'hana'); break; }
    case 'play': { C.ensure(t && t.st === 'play', '這一局已經結束了'); if (d.game && d.game !== t.game) break; t.idle[w()] = 0; step(t, w(), { c: Number.isInteger(d.c) ? d.c : -1, f: Number.isInteger(d.f) ? d.f : -1, koi: !!d.koi }, now, rnd); npcs(t, now, rnd); break; }
    case 'again': {
      const T = t || load(db, String(d.table || '')); C.ensure(T && seat(T, p.uid) >= 0 && T.st === 'over', '這張牌桌已經散了'); t = T; const s = w();
      C.ensure(canStake(p, T.stake, now), '信仰值不夠，或今天輸贏的上限快到了'); C.ensure(!h.table || h.table === T.id, '你還有一局沒打完');
      if (T.npc) { T.game = rnd.int(1, 1e9); deal(T, now, rnd, T.res.w < 0 ? 1 - T.dealer : T.res.w); npcs(T, now, rnd); h.table = T.id; }
      else { C.ensure(now - (T.endAt || 0) < OPEN_MS, '這張牌桌已經散了'); T.again = T.again || [0, 0]; T.again[s] = 1; const o = db.get(s ? T.host : T.guest); C.ensure(o && (!o.hana?.table || o.hana.table === T.id), '對方已經離開了'); if (T.again[1 - s]) { if (!canStake(o, T.stake, now)) T.stake = 0; T.again = [0, 0]; T.game = rnd.int(1, 1e9); deal(T, now, rnd, T.res.w < 0 ? 1 - T.dealer : T.res.w); h.table = T.id; day(o, now); o.hana.table = T.id; db.put(o); } }
      break; }
    case 'leave': { if (t?.st === 'play') { finish(t, 1 - w(), now, 'left'); } else if (t?.st === 'open') { t.st = 'gone'; drop(db, t, p); t = null; } else if (!t && d.table) { const T = load(db, String(d.table)); if (T && T.st === 'over' && seat(T, p.uid) >= 0) { T.again = [0, 0]; T.left = p.uid; save(db, T); } } break; }
    default: C.ensure(false, '未知操作');
  }
  // The table one has just got up from can still be looked at.
  if (!t && d.table) { const T = load(db, String(d.table)); if (T && seat(T, p.uid) >= 0 && (T.st === 'over' || T.st === 'play' && p.hana.table === T.id)) t = T; }
  if (t) { tick(db, t, now, rnd, p); if (t.st !== 'gone') save(db, t); out.table = look(t, w(), since, who, now); }
  if (d.do === 'home' || !t) {
    const ids = [...new Set([...p.friendIds, ...(db.getMeta('hana:lobby') || [])])].filter(u => u !== p.uid).slice(0, 60);
    out.open = ids.map(u => load(db, u)).filter(T => T && T.st === 'open' && now - T.at < OPEN_MS && (friend(T.host) || T.pub)).map(T => ({ uid: T.host, name: who(T.host), friend: friend(T.host), stake: T.stake, me: T.to === p.uid, can: canStake(p, T.stake, now) }));
  }
  if (d.do === 'home') out.friends = p.friendIds.slice(0, 80).map(u => db.get(u)).filter(q => q?.island).sort((a, b) => (b.lastAction || 0) - (a.lastAction || 0)).slice(0, 30).map(q => ({ uid: q.uid, name: q.name, seen: q.lastAction || 0 }));
  const R = room(p, now); out.my = { faith: p.faith, now, net: h.net, lose: R.lose, win: R.win, games: h.games || 0, wins: h.wins || 0, best: h.best || 0, beat: h.beat || {}, y: h.y || {}, learnt: !!h.learnt };
  return out;
}
export const rules = { STAKES, CAP, DAILY, NPCS, YAKU };
// Tests only.
export const _t = { deal, step, auto, npcs, fresh, think, braver, finish, worth, gain };
