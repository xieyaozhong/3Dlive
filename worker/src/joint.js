// v337 聯合儀式: several islands hold one rite together. The shrine island, the player's own 離島 and the islands of linked
// friends each send a few people; they meet in one place, and everybody who took part has something from it.
//
// One record per player, p.joint: { id, k, v, at: [uid, side], parts: [[uid, side, name, belief, god]], t, until, by, win }.
// It begins by itself every other day, on the first visit of that day, and once a day the player may call one. A linked friend
// who takes part gets the same record, so both see the same rite. How it looks is left to the page.
import * as C from './core.js';
import * as I2 from './isle2.js';

const MIN = 60000, LASTS = 90 * MIN, PARTS = 6, GUESTS = 4, SHARE = 5, JOIN = 10;
export const JOINTS = {
  fire: { name: '聚火', desc: '每座島帶一把火來，合成一堆大火。', v: ['同心火', '七彩火'] },
  dance: { name: '大圓舞', desc: '全部的人圍成裡外兩圈，反方向轉。', v: ['大圓舞', '千扇舞', '百花舞'] },
  tug: { name: '跨島拔河', desc: '分成兩隊拔河，贏的島可以吹噓一整年。', v: ['草繩大賽', '彩繩大賽'] },
  drums: { name: '群鼓', desc: '每座島帶自己的鼓來，輪流敲給對方聽。', v: ['群鼓', '竹筒合奏'] },
  table: { name: '百家宴', desc: '每座島端一道菜，大家坐在一起吃。', v: ['百家飯', '百家茶', '月見宴'] },
  gods: { name: '神轎會', desc: '各島扛著自己的神明來作客，在廣場上繞圈。', v: ['神轎會', '花轎會'] },
  sky: { name: '千燈願', desc: '大家一起放天燈，每座島一種顏色。', v: ['千燈願', '風箏願'] },
  pole: { name: '連島彩竿', desc: '每座島一種顏色的帶子，編在同一根竿子上。', v: ['連島彩竿', '花藤彩竿'] },
};
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const able = I => (I.people || []).filter(x => x.st === 'ok').length >= 2;
const sideOf = I => I.side || 'E';
// The islands of one player that can send somebody: the shrine island first, then those one can walk to.
const own = p => p.island ? [[p.uid, 'main', '', '', ''], ...I2.isles(p).filter(I => able(I) && I2.linked(I)).map(I => [p.uid, sideOf(I), I2.islandName(I), I.folk?.k || '', I.folk?.name || ''])] : [];
const linked = (p, o) => !!o?.island && (p.links || []).some(l => l.uid === o.uid) && (o.links || []).some(l => l.uid === p.uid);
const live = (p, now) => p.joint && p.joint.until > now ? p.joint : null;

// Who would come, if it were held at `at`. Everybody is on foot, so a friend's friend is not asked.
function guests(p, friends, at) {
  const far = at[0] !== p.uid ? friends.filter(o => o.uid === at[0]) : friends, mine = own(p), theirs = far.flatMap(o => own(o).slice(0, 2));
  const all = [...mine.slice(0, PARTS - Math.min(theirs.length, 3)), ...theirs].slice(0, PARTS);
  if (!all.some(q => q[0] === at[0] && q[1] === at[1])) { const q = [...mine, ...far.flatMap(own)].find(q => q[0] === at[0] && q[1] === at[1]); if (q) all[all.length - 1] = q; }
  return all.sort((a, b) => (b[0] === at[0] && b[1] === at[1]) - (a[0] === at[0] && a[1] === at[1]));
}
function share(p, J, now) {
  const D = JOINTS[J.k], names = J.parts.map(q => q[1] === 'main' ? (q[0] === p.uid ? '神社島' : (J.who[q[0]] || '好友') + ' 的神社島') : q[2]), text = '聯合儀式「' + D.v[J.v] + '」辦得很熱鬧，來的有' + names.slice(0, 4).join('、') + (J.k === 'tug' ? '。贏的是' + names[J.win] : '') + '。';  for (const I of I2.isles(p)) if (J.parts.some(q => q[0] === p.uid && q[1] === sideOf(I))) I2.together(I, now, text);
  const n = J.parts.length * SHARE; p.faith = Math.min(C.MAX_FAITH ?? 1000000, p.faith + n); p.joint = J; p.jointN = (p.jointN || 0) + 1; return n;
}
function begin(p, friends, k, v, at, by, now, rnd) {
  const parts = guests(p, friends, at); if (parts.length < 2) return null;
  const D = JOINTS[k], who = { [p.uid]: p.name }; for (const o of friends) if (parts.some(q => q[0] === o.uid)) who[o.uid] = o.name;
  const J = { id: rnd.hex(6), k, v: Number.isInteger(v) && v >= 0 && v < D.v.length ? v : rnd.int(0, D.v.length), at, parts, who, t: now, until: now + LASTS, by, win: k === 'tug' ? rnd.int(0, parts.length) : 0 };
  const faith = share(p, J, now), told = []; for (const o of friends) if (who[o.uid] && !live(o, now)) { share(o, { ...J, by: by === 'me' ? p.uid : by }, now); told.push(o); }
  return { J, faith, told };
}
const friendsOf = (p, db) => (p.links || []).map(l => db.get(l.uid)).filter(o => linked(p, o)).slice(0, GUESTS);

// By itself, every other day, the first time that day somebody is there to see it.
export function auto(p, db, now, rnd, force) {
  if (!p.island || live(p, now)) return null; const d = Math.floor((now + 8 * 3600000) / 86400000);
  if (!force && (p.jointDay === d || d % 2 !== hash(p.uid) % 2)) return null;
  const friends = friendsOf(p, db), mine = own(p); if (mine.length + friends.length < 2) return null; p.jointDay = d;
  const keys = Object.keys(JOINTS).filter(k => k !== p.joint?.k), k = keys[rnd.int(0, keys.length)], spots = [mine[0], mine[0], ...mine.slice(1), ...friends.map(o => [o.uid, 'main'])], at = spots[rnd.int(0, spots.length)];
  if (force && force !== '1') { const [fk, fv, fs] = String(force).split(':'), q = [...own(p), ...friends.flatMap(own)].find(q => q[1] === (fs || 'main').split('@')[0] && (q[0] === p.uid) === !String(fs).includes('@')); return begin(p, friends, has(JOINTS, fk) ? fk : k, Number(fv || 0), q ? [q[0], q[1]] : [p.uid, 'main'], 'day', now, rnd); }
  return begin(p, friends, k, -1, [at[0], at[1]], 'day', now, rnd);
}
export function call(p, db, d, now, rnd) {
  C.ensure(p.island, '請先生成島嶼'); C.ensure(!live(p, now), '聯合儀式正在進行，先去看看吧'); C.ensure(p.jointCall !== C.day(now), '今天已經邀過大家了，明天再來'); C.ensure(has(JOINTS, d.k), '沒有這種儀式');
  const friends = friendsOf(p, db), at = [String(d.at || p.uid), String(d.side || 'main')], ok = [...own(p), ...friends.flatMap(own)].some(q => q[0] === at[0] && q[1] === at[1]); C.ensure(ok, '那座島現在去不了');
  const r = begin(p, friends, d.k, Number(d.v), at, 'me', now, rnd); C.ensure(r, '至少要有兩座連起來的島，才辦得成聯合儀式'); p.jointCall = C.day(now); return r;
}
// The player's avatar took part.
export function join(p, id, now) { const J = live(p, now); C.ensure(J && J.id === id, '這場儀式已經結束了'); if (p.jointIn === id) return { faith: 0 }; p.jointIn = id; p.faith = Math.min(C.MAX_FAITH ?? 1000000, p.faith + JOIN); return { faith: JOIN }; }
export function view(p, now) {
  const J = live(p, now);
  return { joint: J ? { id: J.id, k: J.k, v: J.v, name: JOINTS[J.k].name, way: JOINTS[J.k].v[J.v], at: J.at, parts: J.parts, who: J.who, t: J.t, until: J.until, by: J.by, win: J.win, in: p.jointIn === J.id } : null, jointFree: p.jointCall !== C.day(now), jointN: p.jointN || 0,
    jointKinds: Object.entries(JOINTS).map(([k, x]) => ({ k, name: x.name, desc: x.desc, v: x.v })), jointCan: p.island ? own(p).length + (p.links || []).length >= 2 : false };
}
