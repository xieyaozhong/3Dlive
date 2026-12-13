// Admin tools (v159): send letters (with faith / tickets attached) to one player or everyone, look players up, manage admins.
// Admins are stored in the meta table ("admins", a list of uids). The first admin is set with the one-time claim code whose
// SHA-256 is ADMIN_CLAIM_SHA256 in wrangler.toml; index.js checks the code and passes claimOk. Once an admin exists, the
// claim code no longer works and further admins are added from the admin page.
import * as M from './mail.js';

const fail = msg => { throw Object.assign(new Error(msg), { code: 'failed-precondition' }); };
const LOG_KEEP = 60;
export const admins = db => (db.getMeta ? db.getMeta('admins') : null) || [];
export const isAdmin = (db, uid) => admins(db).includes(uid);

const who = (db, uid) => { const p = db.get(uid); return { uid, name: p?.name || '（已刪除）', code: p?.code || '' }; };
function overview(db, q) {
  return { admins: admins(db).map(u => who(db, u)), log: db.getMeta('mailLog') || [], ...players(db, q) };
}
function players(db, q) {
  const { rows, total } = db.roster(String(q || '').trim().slice(0, 40), 100);
  return { players: rows, total };
}

export function handleAdmin(db, auth, d, now, rnd, extra = {}) {
  if (!auth || auth.provider !== 'google.com') fail('請使用 Google 帳號登入');
  const uid = auth.uid, me = db.get(uid);
  if (!me) fail('請先登入遊戲');
  const action = d.action;
  if (action === 'adminClaim') {
    const list = admins(db);
    if (list.includes(uid)) return { admin: overview(db) };
    if (list.length) fail('已經設定過管理員了，請現任管理員用好友代碼把你加入');
    if (!extra.claimOk) fail('管理員代碼不正確');
    db.putMeta('admins', [uid]);
    return { admin: overview(db) };
  }
  if (!isAdmin(db, uid)) fail('你不是管理員');
  const from = '森庭管理員';
  switch (action) {
    case 'adminOverview': return { admin: overview(db, d.q) };
    case 'adminPlayers': return { admin: players(db, d.q) };
    // One player's account and their newest letters, to check that a letter arrived.
    case 'adminInspect': {
      const p = typeof d.uid === 'string' && db.get(d.uid);
      if (!p) fail('找不到這位玩家');
      return { inspect: { uid: p.uid, name: p.name, code: p.code, faith: p.faith, tickets: p.tickets || 0, silver: p.silver || 0, gold: p.gold || 0, client: p.client || 0, last: p.lastAction || 0, letters: M.letters(p, db).slice(0, 20).map(M.view) } };
    }
    case 'adminSend': {
      const letter = M.cleanLetter(d), id = 'm' + rnd.hex(8);
      let to, toName, count;
      if (d.to === 'all') {
        M.broadcast(db, letter, from, id, now); to = 'all'; toName = '全部玩家'; count = db.roster('', 1).total;
      } else {
        const code = String(d.to || '').trim().toUpperCase();
        if (!/^[A-F0-9]{12}$/.test(code)) fail('請輸入正確的好友代碼（12 碼）');
        const target = db.getCode(code) && db.get(db.getCode(code));
        if (!target) fail('找不到這個好友代碼的玩家');
        M.deliver(target, letter, from, id, now); db.put(target); to = target.uid; toName = target.name; count = 1;
      }
      const entry = { id, t: now, by: me.name, to, toName, title: letter.title, gift: letter.gift, count };
      db.putMeta('mailLog', [entry, ...(db.getMeta('mailLog') || [])].slice(0, LOG_KEEP));
      return { sent: entry, admin: overview(db) };
    }
    case 'adminAdd': {
      const code = String(d.code || '').trim().toUpperCase();
      if (!/^[A-F0-9]{12}$/.test(code)) fail('請輸入正確的好友代碼（12 碼）');
      const target = db.getCode(code);
      if (!target) fail('找不到這個好友代碼的玩家');
      const list = admins(db);
      if (list.includes(target)) fail('這位玩家已經是管理員');
      if (list.length >= 10) fail('管理員最多 10 位');
      db.putMeta('admins', [...list, target]);
      return { admin: overview(db) };
    }
    case 'adminRemove': {
      const list = admins(db);
      if (!list.includes(d.uid)) fail('這位玩家不是管理員');
      if (d.uid === uid) fail('不能移除自己');
      db.putMeta('admins', list.filter(u => u !== d.uid));
      return { admin: overview(db) };
    }
    default: fail('未知的管理操作');
  }
}
