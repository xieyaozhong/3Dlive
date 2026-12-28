// Mailbox (v159). Letters from the admins, to one player or to everyone, optionally with faith or generation tickets attached.
// Since v162 attachments are credited the moment the admin sends them ("granted"); the letter just tells the player.
// Letters to one player live on the player. Letters to everyone are stored once (meta "broadcasts") and reach every
// player who already had an account when the letter was sent; p.mailState remembers which of those were read or claimed.
export const GIFT_LIMITS = { faith: 1000000, tickets: 100, silver: 100, gold: 100 };
export const GIFT_NAMES = { faith: '信仰值', tickets: '生成券', silver: '白銀生成券', gold: '黃金生成券' };
const KEEP = 40, HARD_KEEP = 80, BROADCAST_KEEP = 40, TITLE_MAX = 40, BODY_MAX = 800;
const fail = msg => { throw Object.assign(new Error(msg), { code: 'failed-precondition' }); };

export function cleanGift(g) {
  const out = {};
  for (const [k, max] of Object.entries(GIFT_LIMITS)) {
    const n = Number(g?.[k] || 0);
    if (!Number.isInteger(n) || n < 0 || n > max) fail(GIFT_NAMES[k] + '必須是 0 到 ' + max + ' 的整數');
    if (n) out[k] = n;
  }
  return out;
}
export function cleanLetter(d) {
  const body = String(d?.body || '').replace(/\r\n?/g, '\n').trim(), gift = cleanGift(d?.gift);
  // A grant with no title is still sent (v163): it gets a default title instead of being refused.
  const title = String(d?.title || '').trim() || (Object.keys(gift).length ? '森庭管理員送來的禮物' : body ? '森庭管理員的來信' : '');
  if (!title) fail('請輸入標題、內文或附件');
  if ([...title].length > TITLE_MAX) fail('標題最多 ' + TITLE_MAX + ' 個字');
  if ([...body].length > BODY_MAX) fail('內文最多 ' + BODY_MAX + ' 個字');
  return { title, body, gift };
}

export const broadcasts = db => (db.getMeta ? db.getMeta('broadcasts') : null) || [];
const eligible = (p, b) => (p.joined || 0) <= b.t;

// Every letter this player can see, newest first, with its read/claimed state.
export function letters(p, db) {
  const st = p.mailState || {};
  const all = [
    ...(p.mail || []).map(m => ({ ...m, all: false })),
    ...broadcasts(db).filter(b => eligible(p, b) && st[b.id] !== 3).map(b => ({ ...b, all: true, read: st[b.id] >= 1, claimed: !!b.granted || st[b.id] >= 2 })),
  ];
  return all.sort((a, b) => b.t - a.t).slice(0, HARD_KEEP);
}
const hasGift = m => Object.keys(m.gift || {}).length > 0;
export const unread = (p, db) => letters(p, db).filter(m => !m.read || (hasGift(m) && !m.claimed)).length;
export const view = m => ({ id: m.id, t: m.t, from: m.from, kind: m.kind || 'admin', fromUid: m.fromUid || null, title: m.title, body: m.body, gift: m.gift || {}, read: !!m.read, claimed: !!m.claimed, granted: !!m.granted, all: !!m.all, ...(m.pigeon ? { pigeon: 1, paper: m.paper || 'washi' } : {}) });
function addGift(p, g) {
  p.faith = Math.min(1000000, (p.faith || 0) + (g.faith || 0));
  p.tickets = (p.tickets || 0) + (g.tickets || 0);
  p.silver = (p.silver || 0) + (g.silver || 0);
  p.gold = (p.gold || 0) + (g.gold || 0);
  for (const [k, n] of Object.entries(g.items || {})) p.inventory = { ...(p.inventory || {}), [k]: (p.inventory?.[k] || 0) + n };
}

function find(p, db, id) {
  const m = letters(p, db).find(x => x.id === id);
  if (!m) fail('找不到這封信');
  return m;
}
function mark(p, db, m, level) { // 1 read, 2 claimed, 3 deleted
  if (m.all) {
    const keep = new Set(broadcasts(db).map(b => b.id)), st = {};
    for (const [k, v] of Object.entries(p.mailState || {})) if (keep.has(k)) st[k] = v;
    st[m.id] = Math.max(st[m.id] || 0, level); p.mailState = st;
  } else if (level === 3) p.mail = (p.mail || []).filter(x => x.id !== m.id);
  else p.mail = (p.mail || []).map(x => x.id === m.id ? { ...x, read: true, claimed: x.claimed || level >= 2 } : x);
}
export function read(p, db, id) { const m = find(p, db, id); mark(p, db, m, 1); }
export function claim(p, db, id) {
  const m = find(p, db, id);
  if (!hasGift(m)) fail('這封信沒有附件');
  if (m.claimed) fail('已經領取過了');
  addGift(p, m.gift);
  mark(p, db, m, 2);
  return m.gift;
}
export function claimAll(p, db) {
  const total = {}; let n = 0;
  for (const m of letters(p, db)) {
    if (!hasGift(m) || m.claimed) continue;
    for (const [k, v] of Object.entries(claim(p, db, m.id))) total[k] = (total[k] || 0) + v;
    n++;
  }
  if (!n) fail('沒有可以領取的附件');
  for (const m of letters(p, db)) if (!m.read) mark(p, db, m, 1);
  return { letters: n, gift: total };
}
export function remove(p, db, id) {
  const m = find(p, db, id);
  if (hasGift(m) && !m.claimed) fail('請先領取附件再刪除');
  mark(p, db, m, 3);
}

// Admin side
export function deliver(target, letter, from, id, now, extra = {}) {
  const granted = hasGift(letter);
  if (granted) addGift(target, letter.gift); // credited right away
  const m = { id, t: now, from, ...letter, ...extra, read: false, claimed: granted, granted };
  let list = [m, ...(target.mail || [])];
  while (list.length > KEEP) { // drop the oldest finished letters first; letters with unclaimed gifts stay
    const j = list.findLastIndex(x => x.read && (!hasGift(x) || x.claimed));
    if (j < 0) break;
    list.splice(j, 1);
  }
  target.mail = list.slice(0, HARD_KEEP);
  return m;
}
export function broadcast(db, letter, from, id, now) {
  const granted = hasGift(letter);
  if (granted) db.grantAll(letter.gift, now); // every player who already has an account, in one SQL update
  const b = { id, t: now, from, ...letter, granted };
  db.putMeta('broadcasts', [b, ...broadcasts(db)].slice(0, BROADCAST_KEEP));
  return b;
}

// One-time (v162): attachments sent before v162 waited for the player to press 領取. Credit every one still waiting,
// keep the letters unread so players notice them, and mark old letters to everyone as granted.
export function grantPending(db) {
  if (db.getMeta('grant162')) return null;
  const list = broadcasts(db);
  let players = 0, letters = 0;
  for (const uid of db.uids()) {
    const p = db.get(uid); if (!p) continue;
    const st = p.mailState || {}; let n = 0;
    for (const b of list) if (hasGift(b) && !b.granted && eligible(p, b) && !(st[b.id] >= 2)) { addGift(p, b.gift); n++; }
    p.mail = (p.mail || []).map(m => hasGift(m) && !m.claimed ? (addGift(p, m.gift), n++, { ...m, claimed: true, granted: true }) : m);
    if (n) { db.put(p); players++; letters += n; }
  }
  db.putMeta('broadcasts', list.map(b => hasGift(b) ? { ...b, granted: true } : b));
  const done = { players, letters };
  db.putMeta('grant162', done);
  return done;
}
