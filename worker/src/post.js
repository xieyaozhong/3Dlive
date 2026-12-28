// v354 郵局: letters to the keepers of 森庭, and letters to friends that a pigeon carries.
// A letter to the admins is kept once (meta "postbox"); the answer comes back as an ordinary letter and is also written beside
// the player's own copy (p.toAdmin). A pigeon's letter lies with the one it is for (p.pigeons) until it has arrived, and only
// then becomes a letter in the mailbox.
import * as C from './core.js';
import * as M from './mail.js';

export const PAPERS = { washi: '和紙', sakura: '櫻花', wave: '海浪', star: '星空', cat: '貓掌', maple: '紅葉' };
export const KINDS = { idea: '想法', bug: '遇到問題', thanks: '感謝', chat: '聊聊天' };
const TEXT = 200, ADMIN_TEXT = 500, PER_FRIEND = 5, PER_DAY = 20, ADMIN_DAILY = 3, BOX = 200, MINE = 12;
const NEAR = 40000, FAR = [90000, 210000];
const clean = (s, max, what) => { const t = String(s || '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); C.ensure(t, '還沒有寫字'); C.ensure([...t].length <= max, what + '最多 ' + max + ' 個字'); return t; };
const today = (p, now) => { const d = C.day(now); if (p.postDay?.d !== d) p.postDay = { d, n: 0, to: {}, a: 0 }; return p.postDay; };
export const box = db => (db.getMeta ? db.getMeta('postbox') : null) || [];
export const unread = db => box(db).filter(l => !l.read && !l.re).length;

// Those whose time has come land in the mailbox.
export function arrive(p, now) {
  const L = p.pigeons || []; if (!L.length || !L.some(l => l.due <= now)) return false;
  for (const l of L.filter(l => l.due <= now).sort((a, b) => a.due - b.due)) M.deliver(p, { title: l.from + ' 的飛鴿傳書', body: l.text, gift: l.item ? { items: { [l.item]: 1 } } : {} }, l.from, l.id, l.due, { kind: 'friend', fromUid: l.uid, paper: l.paper, pigeon: 1 });
  p.pigeons = L.filter(l => l.due > now); return true;
}
// For a page that asks every few seconds: how soon does the next one come, and is one sitting there with a letter nobody has read?
export function hint(p, now) { const L = p.pigeons || [], wait = (p.mail || []).filter(m => m.pigeon && !m.read).length; if (!L.length && !wait) return {}; return { pigeon: { wait, ...(L.length ? { in: Math.max(0, Math.min(...L.map(l => l.due)) - now) } : {}) } }; }
export function view(p, now) {
  const D = today(p, now);
  return { sent: (p.sent || []).map(l => ({ ...l, left: Math.max(0, l.due - now) })), letters: p.toAdmin || [], left: Math.max(0, PER_DAY - D.n), to: D.to, admin: Math.max(0, ADMIN_DAILY - D.a), per: PER_FRIEND, max: TEXT, adminMax: ADMIN_TEXT, papers: PAPERS, kinds: KINDS };
}
// d.do = home · pigeon · admin
export function act(db, p, d, now, rnd, read, push) {
  C.ensure(p.island, '請先生成島嶼'); const out = {}, D = today(p, now);
  if (d.do === 'pigeon') {
    const o = read(String(d.uid || '')); C.ensure(o && (p.friendIds || []).includes(o.uid) && (o.friendIds || []).includes(p.uid), '你們不是好友');
    const text = clean(d.text, TEXT, '信'), paper = Object.hasOwn(PAPERS, String(d.paper)) ? String(d.paper) : 'washi', item = String(d.item || '');
    C.ensure(D.n < PER_DAY, '今天的信鴿都飛出去了，明天再寫吧'); C.ensure((D.to[o.uid] || 0) < PER_FRIEND, '今天已經寄給這位好友 ' + PER_FRIEND + ' 封了');
    if (item) { C.ensure(Object.hasOwn(C.items, item) && (p.inventory?.[item] || 0) > 0, '背包裡沒有這樣東西'); p.inventory = { ...p.inventory, [item]: p.inventory[item] - 1 }; }
    const near = (p.links || []).some(l => l.uid === o.uid), due = now + (near ? NEAR : rnd.int(FAR[0], FAR[1])), l = { id: 'g' + rnd.hex(8), t: now, due, text, paper, ...(item ? { item } : {}) };
    o.pigeons = [...(o.pigeons || []), { ...l, from: p.name, uid: p.uid }].slice(-40); db.put(o);
    p.sent = [{ ...l, to: o.name, uid: o.uid }, ...(p.sent || [])].slice(0, MINE); D.n++; D.to[o.uid] = (D.to[o.uid] || 0) + 1; p.tally = { ...(p.tally || {}), pigeon: (p.tally?.pigeon || 0) + 1 }; out.flown = { ...l, to: o.name, uid: o.uid, near }; push?.(o, p.name + ' 的信鴿正飛往你的島', '再過一會兒就到了，打開信箱看看。', 'pigeon');
  } else if (d.do === 'admin') {
    const text = clean(d.text, ADMIN_TEXT, '信'), kind = Object.hasOwn(KINDS, String(d.kind)) ? String(d.kind) : 'chat'; C.ensure(D.a < ADMIN_DAILY, '今天已經寫了 ' + ADMIN_DAILY + ' 封給管理員，明天再寫吧');
    const l = { id: 'w' + rnd.hex(8), t: now, kind, text }; let L = [{ ...l, uid: p.uid, name: p.name, code: p.code || '', v: p.client || 0 }, ...box(db)];
    while (L.length > BOX) { const j = L.findLastIndex(x => x.re || x.read); L.splice(j < 0 ? L.length - 1 : j, 1); }
    db.putMeta('postbox', L); p.toAdmin = [l, ...(p.toAdmin || [])].slice(0, MINE); D.a++; out.posted = l;
    for (const u of db.getMeta('admins') || []) { const a = u !== p.uid && db.get(u); if (a) push?.(a, '森庭郵局有新的來信', p.name + '（' + KINDS[kind] + '）：' + [...text].slice(0, 40).join(''), 'postbox'); }
  } else C.ensure(!d.do || d.do === 'home', '未知操作');
  out.my = view(p, now); return out;
}
// ---- for the admin page
export function admin(db, d, now, rnd) {
  let L = box(db); const l = L.find(x => x.id === d.id), need = () => C.ensure(l, '找不到這封信');
  if (d.do === 'reply') {
    need(); const text = clean(d.text, ADMIN_TEXT, '回信'), gift = M.cleanGift(d.gift), t = db.get(l.uid); C.ensure(t, '這位玩家已經離開了');
    M.deliver(t, { title: '森庭管理員的回信', body: text + '\n\n你寫的是：\n' + l.text, gift }, '森庭管理員', 'm' + rnd.hex(8), now); t.toAdmin = (t.toAdmin || []).map(x => x.id === l.id ? { ...x, re: { t: now, text } } : x); db.put(t);
    L = L.map(x => x.id === l.id ? { ...x, read: true, re: { t: now, text, gift } } : x); db.putMeta('postbox', L); return { box: L, to: t };
  }
  if (d.do === 'read') { need(); L = L.map(x => x.id === l.id ? { ...x, read: true } : x); db.putMeta('postbox', L); }
  if (d.do === 'drop') { need(); L = L.filter(x => x.id !== l.id); db.putMeta('postbox', L); }
  return { box: L };
}
