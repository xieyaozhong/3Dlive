// v249 結社: up to four friends build one 社殿 together. Faith and blocks raise it stage by stage — 鳥居,
// 參道與石燈籠, 拜殿與鈴, 本殿與狛犬, 五重塔 — and every member is sent a gift each time it rises.
// A club lives in the meta table under "club:<id>"; each member's player record keeps its id.
import * as C from './core.js';
export const MAX = 4, NOTE_KEEP = 20, NOTE_LEN = 60, ITEM_POINTS = 5, MIN_FAITH = 10;
export const STAGES = [
  { need: 0, name: '空地', item: null },
  { need: 200, name: '鳥居', item: 'torii', gift: { faith: 50 } },
  { need: 600, name: '參道與石燈籠', item: 'lamp', gift: { tickets: 1 } },
  { need: 1500, name: '拜殿與鈴', item: 'bell', gift: { faith: 150, tickets: 1 } },
  { need: 3000, name: '本殿與狛犬', item: 'komainu', gift: { silver: 1 } },
  { need: 6000, name: '五重塔', item: 'pagoda', gift: { gold: 1 } },
];
const GROUND = new Set(['raise', 'grass', 'path', 'water', 'rice']);
const clean = (t, n) => String(t ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export const get = (db, id) => (id ? db.getMeta('club:' + id) : null);
const put = (db, c) => db.putMeta('club:' + c.id, c);
export function create(db, p, name, now, rnd) {
  C.ensure(!get(db, p.club), '你已經在一個結社裡了');
  const n = clean(name, 16) || (p.name + '的結社');
  const c = { id: rnd.hex(8), name: n, owner: p.uid, members: [p.uid], invites: [], points: 0, stage: 0, give: {}, notes: [], made: now };
  put(db, c); p.club = c.id; p.clubInvites = []; return c;
}
export function invite(db, p, other) {
  const c = get(db, p.club); C.ensure(c, '你還沒有結社');
  C.ensure(other && p.friendIds.includes(other.uid) && other.friendIds.includes(p.uid), '只能邀請好友');
  C.ensure(!get(db, other.club), other.name + ' 已經在別的結社裡了');
  C.ensure(c.members.length + c.invites.length < MAX, '結社最多四個人');
  C.ensure(!c.invites.includes(other.uid), '已經邀請過了');
  c.invites.push(other.uid); put(db, c);
  other.clubInvites = [...new Set([...(other.clubInvites || []), c.id])];
  return c;
}
export function join(db, p, id) {
  C.ensure(!get(db, p.club), '你已經在一個結社裡了');
  C.ensure((p.clubInvites || []).includes(id), '沒有收到這個結社的邀請');
  const c = get(db, id); C.ensure(c, '這個結社已經解散了');
  C.ensure(c.members.length < MAX, '結社已經滿四個人了');
  c.members.push(p.uid); c.invites = c.invites.filter(u => u !== p.uid); put(db, c);
  p.club = c.id; p.clubInvites = []; return c;
}
export function decline(db, p, id) { p.clubInvites = (p.clubInvites || []).filter(x => x !== id); const c = get(db, id); if (c) { c.invites = c.invites.filter(u => u !== p.uid); put(db, c); } }
export function leave(db, p) {
  const c = get(db, p.club); C.ensure(c, '你還沒有結社');
  c.members = c.members.filter(u => u !== p.uid); p.club = null;
  if (!c.members.length) { db.putMeta('club:' + c.id, null); return null; }
  if (c.owner === p.uid) c.owner = c.members[0];
  put(db, c); return c;
}
// Faith or blocks into the 社殿. Returns the club and the stages it rose through (for gifts to everyone).
export function give(db, p, faith, item, n) {
  const c = get(db, p.club); C.ensure(c, '你還沒有結社');
  C.ensure(c.stage < STAGES.length - 1, '社殿已經蓋好了');
  let pts = 0;
  if (faith) { faith = Math.floor(Number(faith)); C.ensure(Number.isFinite(faith) && faith >= MIN_FAITH && faith <= 5000, '一次奉納 10 到 5000 信仰值'); C.ensure((p.faith || 0) >= faith, '信仰值不夠'); p.faith -= faith; pts += faith; }
  if (item) { n = Math.floor(Number(n) || 1); C.ensure(C.items[item] && !GROUND.has(item) && n >= 1 && n <= 50, '這個物塊不能奉納'); C.ensure((p.inventory?.[item] || 0) >= n, '背包裡沒有那麼多'); p.inventory = { ...p.inventory, [item]: p.inventory[item] - n }; pts += n * ITEM_POINTS; }
  C.ensure(pts > 0, '請選擇要奉納的東西');
  c.points += pts; c.give[p.uid] = (c.give[p.uid] || 0) + pts;
  const rose = [];
  while (c.stage < STAGES.length - 1 && c.points >= STAGES[c.stage + 1].need) { c.stage++; rose.push(c.stage); }
  put(db, c); return { club: c, points: pts, rose };
}
export function note(db, p, text, now) {
  const c = get(db, p.club); C.ensure(c, '你還沒有結社');
  const t = clean(text, NOTE_LEN); C.ensure(t, '寫點什麼吧');
  c.notes = [{ uid: p.uid, name: p.name, text: t, t: now }, ...c.notes].slice(0, NOTE_KEEP); put(db, c); return c;
}
export function view(db, p, titleOf) {
  const c = get(db, p.club);
  const invites = (p.clubInvites || []).map(id => get(db, id)).filter(Boolean).map(x => ({ id: x.id, name: x.name, members: x.members.length, owner: db.get(x.owner)?.name || '' }));
  if (!c) return { club: null, invites, stages: STAGES, max: MAX };
  const people = c.members.map(u => db.get(u)).filter(Boolean).map(a => ({ uid: a.uid, name: a.name, title: titleOf(a), give: c.give[a.uid] || 0, owner: a.uid === c.owner }));
  const invited = c.invites.map(u => db.get(u)).filter(Boolean).map(a => ({ uid: a.uid, name: a.name }));
  return { club: { id: c.id, name: c.name, points: c.points, stage: c.stage, people, invited, notes: c.notes }, invites, stages: STAGES, max: MAX };
}
