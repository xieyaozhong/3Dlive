// v239 friends together: the ema wall, voting for friends' stand pieces, and worshipping side by side.
import * as C from './core.js';

// 繪馬牆: wishes written on wooden plaques. The owner hangs one a day on their own wall, a visiting friend one a day on theirs.
// Friends add their prayers to a wish; five prayers and the wish comes true.
export const EMA_MAX = 24, EMA_LEN = 30, EMA_WISH = 5, EMA_LIKE_FAITH = 2, EMA_LIKE_DAILY = 6, EMA_AUTHOR_FAITH = 3;
export function cleanText(text) { return String(text ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, EMA_LEN); }
function today(p, key, now) { const d = C.day(now); p[key] = p[key]?.day === d ? p[key] : { day: d, n: 0, at: [] }; return p[key]; }
export function wall(host, viewer, now) {
  const w = today(viewer, 'emaDay', now);
  return { owner: host.name, own: host.uid === viewer.uid, canWrite: !w.at.includes(host.uid), wish: EMA_WISH, list: (host.emas || []).map(e => ({ id: e.id, name: e.name, text: e.text, at: e.at, design: e.design, prayers: e.likes.length, prayed: e.likes.includes(viewer.uid), mine: e.uid === viewer.uid, granted: !!e.granted })) };
}
export function write(host, writer, text, now, rnd) {
  const t = cleanText(text); C.ensure(t.length >= 1, '請先寫下願望');
  const w = today(writer, 'emaDay', now); C.ensure(!w.at.includes(host.uid), '今天已經在這面繪馬牆掛過繪馬了，明天再來');
  w.at.push(host.uid);
  const e = { id: now.toString(36) + rnd.int(0, 1e6).toString(36), uid: writer.uid, name: writer.name, text: t, at: now, likes: [], granted: false, design: rnd.int(0, 4) };
  host.emas = [e, ...(host.emas || [])].slice(0, EMA_MAX);
  return { id: e.id, text: t };
}
// Returns what the author earns; the caller credits the author, who may be a third player.
export function pray(host, viewer, id, now) {
  const e = (host.emas || []).find(x => x.id === id); C.ensure(e, '找不到這塊繪馬');
  C.ensure(e.uid !== viewer.uid, '自己的願望要等朋友來祈願'); C.ensure(!e.likes.includes(viewer.uid), '已經為這個願望祈願過了');
  e.likes.push(viewer.uid);
  const w = today(viewer, 'emaPrayDay', now), faith = w.n < EMA_LIKE_DAILY ? EMA_LIKE_FAITH : 0; w.n++;
  viewer.faith = Math.min(1000000, (viewer.faith || 0) + faith);
  const granted = !e.granted && e.likes.length >= EMA_WISH; if (granted) e.granted = true;
  return { id, faith, prayers: e.likes.length, granted, author: e.uid, authorName: e.name, text: e.text, authorFaith: EMA_AUTHOR_FAITH };
}
// What a granted wish brings its writer: faith and a rare block.
export function grantWish(author, rnd) {
  const pool = C.pools[1].items.filter(k => k !== 'raise'), item = pool[rnd.int(0, pool.length)];
  author.inventory = { ...author.inventory, [item]: (author.inventory?.[item] || 0) + 1 };
  return { faith: 30, item };
}

// 供台奉納: each player's best stand piece of the week can be voted for by friends, once each.
export const VOTE_FAITH = 5, AUTHOR_FAITH = 8, AUTHOR_PAID = 10;
export function weekKey(now) { return Math.floor((Math.floor((now + 8 * 3600000) / 86400000) + 3) / 7); }
export function recordWork(p, work, now) {
  if (!work?.plot) return false;
  const wk = weekKey(now); let w = p.weekWork;
  if (w && w.week !== wk) { p.prevWork = w; w = null; }
  if (w && work.score < w.score) return false;
  p.weekWork = { week: wk, plot: work.plot, score: work.score, grade: work.grade, theme: work.theme || '', deity: work.deity || '', at: now, votes: w?.votes || [], paid: false };
  return true;
}
function entry(a, wk) { return a?.weekWork?.week === wk ? a.weekWork : a?.prevWork?.week === wk ? a.prevWork : null; }
export function board(p, friends, now) {
  const wk = weekKey(now), list = [];
  for (const a of [p, ...friends]) { const e = entry(a, wk); if (e) list.push({ uid: a.uid, name: a.name, me: a.uid === p.uid, plot: e.plot, score: e.score, grade: e.grade, theme: e.theme, deity: e.deity, votes: e.votes.length, voted: e.votes.includes(p.uid) }); }
  list.sort((x, y) => y.votes - x.votes || y.score - x.score);
  const days = 7 - ((Math.floor((now + 8 * 3600000) / 86400000) + 3) % 7);
  return { list, days, mine: !!entry(p, wk) };
}
export function vote(p, other, now) {
  C.ensure(other && other.uid !== p.uid, '不能奉納給自己的作品');
  C.ensure(p.friendIds.includes(other.uid) && other.friendIds.includes(p.uid), '只能奉納給好友');
  const e = other.weekWork; C.ensure(e && e.week === weekKey(now), '這位好友本週還沒有供台作品');
  C.ensure(!e.votes.includes(p.uid), '本週已經奉納過這件作品了');
  e.votes.push(p.uid);
  p.faith = Math.min(1000000, (p.faith || 0) + VOTE_FAITH);
  const paid = e.votes.length <= AUTHOR_PAID ? AUTHOR_FAITH : 0;
  other.faith = Math.min(1000000, (other.faith || 0) + paid);
  return { uid: other.uid, name: other.name, votes: e.votes.length, faith: VOTE_FAITH, authorFaith: paid };
}
// After a week ends, its piece pays out once: a ticket from three votes, a rare block from six,
// and the week's crown for the top piece among the player and their friends.
export function settleWeek(p, friends, now, rnd) {
  const wk = weekKey(now), w = [p.weekWork, p.prevWork].find(x => x && x.week < wk && !x.paid);
  if (!w) return null;
  w.paid = true;
  const n = w.votes.length, out = { votes: n, faith: 0, tickets: 0, items: [], crown: false, rivals: 0, grade: w.grade, score: w.score, plot: w.plot };
  const field = friends.map(a => entry(a, w.week)).filter(Boolean);
  out.rivals = field.length;
  if (field.length && field.every(e => n > e.votes.length || n === e.votes.length && w.score > e.score) && n > 0) { out.crown = true; out.faith += 100; p.crowns = (p.crowns || 0) + 1; }
  if (n >= 3) { out.tickets = 1; p.tickets = (p.tickets || 0) + 1; }
  if (n >= 6) { const pool = C.pools[1].items.filter(k => k !== 'raise'), item = pool[rnd.int(0, pool.length)]; p.inventory = { ...p.inventory, [item]: (p.inventory?.[item] || 0) + 1 }; out.items.push({ item, quantity: 1 }); }
  p.faith = Math.min(1000000, (p.faith || 0) + out.faith);
  return n || out.crown ? out : null;
}

// v275 人氣神社: how many times friends worshipped at your shrine this week (one counted worship per friend per day,
// the same limit as the worship reward). Settled once after the week ends.
export const POP_TIERS = [{ n: 3, faith: 30, tickets: 0 }, { n: 8, faith: 80, tickets: 0 }, { n: 15, faith: 150, tickets: 1 }], POP_TOP_FAITH = 50;
export function popAdd(host, visitor, now) {
  const wk = weekKey(now);
  if (!host.pop || host.pop.week !== wk) { if (host.pop && !host.pop.paid && host.pop.n > 0) host.popPrev = host.pop; host.pop = { week: wk, n: 0, by: [] }; }
  host.pop.n++; if (!host.pop.by.includes(visitor.uid)) host.pop.by.push(visitor.uid);
  return host.pop.n;
}
const popOf = (a, wk) => [a.pop, a.popPrev].find(x => x && x.week === wk) || null;
export function popBoard(p, friends, now) {
  const wk = weekKey(now), list = [p, ...friends].map(a => { const e = popOf(a, wk); return { uid: a.uid, name: a.name, me: a.uid === p.uid, n: e ? e.n : 0, visitors: e ? e.by.length : 0 }; });
  list.sort((x, y) => y.n - x.n || y.visitors - x.visitors || (y.me ? 1 : 0) - (x.me ? 1 : 0) || String(x.name).localeCompare(String(y.name)));
  const days = 7 - ((Math.floor((now + 8 * 3600000) / 86400000) + 3) % 7), mine = list.find(e => e.me);
  return { list: list.slice(0, 30), days, mine: mine ? mine.n : 0, tiers: POP_TIERS, topFaith: POP_TOP_FAITH };
}
export function popSettle(p, friends, now) {
  const wk = weekKey(now), w = [p.pop, p.popPrev].find(x => x && x.week < wk && !x.paid);
  if (!w) return null;
  w.paid = true;
  const out = { n: w.n, visitors: w.by.length, faith: 0, tickets: 0, top: false, rivals: friends.length };
  if (!w.n) return null;
  for (const t of POP_TIERS) if (w.n >= t.n) { out.faith += t.faith; out.tickets += t.tickets; }
  if (friends.length && friends.every(a => w.n > (popOf(a, w.week)?.n || 0))) { out.top = true; out.faith += POP_TOP_FAITH; }
  p.faith = Math.min(1000000, (p.faith || 0) + out.faith); if (out.tickets) p.tickets = (p.tickets || 0) + out.tickets;
  return out;
}

// 一起參拜: two people finishing worship at the same shrine within ninety seconds both earn half again.
export const TOGETHER_MS = 90000;
export function together(host, p, i, reward, now) {
  host.prayLog = (host.prayLog || []).filter(e => now - e.at <= 5 * 60000);
  const mate = host.prayLog.find(e => e.uid !== p.uid && e.i === i && now - e.at <= TOGETHER_MS && !e.paired);
  const faith = mate ? Math.max(5, Math.round((reward?.visitor || 0) * .5)) : 0;
  host.prayLog.push({ uid: p.uid, name: p.name, i, at: now, paired: !!mate });
  if (mate) mate.paired = true;
  host.prayLog = host.prayLog.slice(-12);
  if (!mate) return null;
  p.faith = Math.min(1000000, (p.faith || 0) + faith);
  return { uid: mate.uid, name: mate.name, faith };
}
