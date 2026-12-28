// v290 連島: two friends join their shrine islands with a bridge or an undersea tunnel. One invites, the other accepts
// (or both invite each other); either can cut it at any time. Up to three links each. The linked islands are sent
// to the page small enough to draw beside your own, and islanders walk across. v295: in full, with their 離島.
import * as C from './core.js';
import * as NM from './names.js';

export const MAX = 3, KINDS = { rope: '吊橋', stone: '石橋', tunnel: '海底隧道' }, INVITE_DAYS = 7;
const DAY = 86400000;
const linked = (p, uid) => (p.links || []).some(l => l.uid === uid);
const friends = (p, o) => !!o && (p.friendIds || []).includes(o.uid) && (o.friendIds || []).includes(p.uid);
const fresh = (list, now) => (list || []).filter(x => now - x.at < INVITE_DAYS * DAY);

export function invite(p, other, kind, now) {
  C.ensure(other && other.uid !== p.uid, '找不到這位好友');
  C.ensure(friends(p, other), '只能和互相加為好友的人連島');
  C.ensure(p.island && other.island, '雙方都要先生成神社島');
  C.ensure(Object.hasOwn(KINDS, kind), '沒有這種連接方式');
  C.ensure(!linked(p, other.uid), '你們的島已經連在一起了');
  C.ensure((p.links || []).length < MAX, '最多只能和 ' + MAX + ' 位好友連島');
  p.linkInvites = fresh(p.linkInvites, now);
  // They already asked us: inviting back is a yes.
  if (p.linkInvites.some(x => x.uid === other.uid)) return { ...accept(p, other, now), mutual: true };
  other.linkInvites = fresh(other.linkInvites, now).filter(x => x.uid !== p.uid);
  C.ensure(other.linkInvites.length < 12, '對方收到的連島邀請太多了，請晚點再試');
  other.linkInvites.push({ uid: p.uid, name: p.name, kind, at: now });
  return { invited: other.uid, name: other.name, kind };
}

export function accept(p, other, now) {
  p.linkInvites = fresh(p.linkInvites, now);
  const inv = p.linkInvites.find(x => x.uid === other?.uid);
  C.ensure(inv, '這個連島邀請已經不在了');
  C.ensure(friends(p, other), '只能和互相加為好友的人連島');
  C.ensure(p.island && other.island, '雙方都要先生成神社島');
  C.ensure(linked(p, other.uid) || (p.links || []).length < MAX, '你已經和 ' + MAX + ' 位好友連島了');
  C.ensure(linked(other, p.uid) || (other.links || []).length < MAX, '對方已經和 ' + MAX + ' 位好友連島了');
  p.linkInvites = p.linkInvites.filter(x => x.uid !== other.uid);
  other.linkInvites = (other.linkInvites || []).filter(x => x.uid !== p.uid);
  if (!linked(p, other.uid)) (p.links ||= []).push({ uid: other.uid, kind: inv.kind, since: now });
  if (!linked(other, p.uid)) (other.links ||= []).push({ uid: p.uid, kind: inv.kind, since: now });
  return { linked: other.uid, name: other.name, kind: inv.kind };
}

export function decline(p, uid) {
  const before = (p.linkInvites || []).length;
  p.linkInvites = (p.linkInvites || []).filter(x => x.uid !== uid);
  C.ensure(p.linkInvites.length < before, '這個連島邀請已經不在了');
  return { declined: uid };
}

// Either side cuts; the other side's link goes too (if their save can be read).
export function cut(p, other, uid) {
  C.ensure(linked(p, uid), '你們的島沒有連在一起');
  p.links = p.links.filter(l => l.uid !== uid);
  if (other) other.links = (other.links || []).filter(l => l.uid !== p.uid);
  return { cut: uid };
}

// Change how the two islands are joined; both sides see the same.
export function restyle(p, other, kind) {
  C.ensure(Object.hasOwn(KINDS, kind), '沒有這種連接方式');
  const mine = (p.links || []).find(l => l.uid === other?.uid); C.ensure(mine, '你們的島沒有連在一起');
  mine.kind = kind; const theirs = (other.links || []).find(l => l.uid === p.uid); if (theirs) theirs.kind = kind;
  return { uid: other.uid, kind };
}

// Where your end of the bridge starts: your shrine island, or one of your 離島 (by its side). Only you see your end.
export function from(p, uid, at, sides) {
  const mine = (p.links || []).find(l => l.uid === uid); C.ensure(mine, '你們的島沒有連在一起');
  C.ensure(at === 'main' || sides.includes(at), '沒有這座離島');
  mine.at = at; return { uid, at };
}

export function view(p, now) {
  return {
    links: (p.links || []).map(l => ({ uid: l.uid, kind: l.kind, since: l.since, at: l.at || 'main' })),
    linkInvites: fresh(p.linkInvites, now).map(x => ({ uid: x.uid, name: x.name, kind: x.kind, at: x.at })),
    linkMax: MAX,
  };
}

// The linked friends' islands, packed small: each tile as [height, ground, object]. A link whose friend has
// gone (unfriended, island removed, or their side of the link cut) is left out.
export function islands(p, db, look, isleView) {
  const out = [];
  for (const l of p.links || []) {
    const o = db.get(l.uid);
    if (!o?.island || !friends(p, o) || !linked(o, p.uid)) continue;
    const t = o.island.tiles;
    out.push({
      uid: o.uid, name: o.name, kind: l.kind, look: look ? look(o) : null, theme: o.island.theme || '', terrain: o.island.terrain || '',
      tiles: t.map(a => [a.h | 0, (a.t || 'grass')[0], a.o === 'shrine_part' ? '' : (a.o || ''), a.u ? 1 : 0]),
      shrines: C.shrineAnchors(o.island).map(i => ({ i, size: t[i].complex?.size || 1, family: t[i].complex?.family || '', name: t[i].lore?.name || '神社' })),
      residents: C.shrineAnchors(o.island).reduce((n, i) => n + (t[i].residents || []).length, 0),
      // v295: the whole island as their visitors see it, their 離島, and which end of the bridge they chose, so it
      // lands where they asked.
      nm: NM.homeName(o), // v355
      island: { tiles: t, bridges: o.island.bridges || [], pets: o.island.pets || [], feature: o.island.feature || '', theme: o.island.theme || '', terrain: o.island.terrain || '' },
      isles: isleView ? isleView(o) : [], theirAt: (o.links || []).find(x => x.uid === p.uid)?.at || 'main',
    });
  }
  return out;
}
