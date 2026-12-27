// v239 島民委託: each day up to three people ask for help. Islanders ask for what their trade likes;
// with no islanders yet, the shrine's own staff or villagers on the approach do the asking.
import * as C from './core.js';
import * as I2 from './isle2.js';

export const BOARD = 3, EVERY = 10; // every tenth commission brings a ticket
export const KINDS = {
  worship: { need: [2, 3], faith: 25, text: n => '去參拜 ' + n + ' 次' },
  friend: { need: [1, 2], faith: 40, text: n => '到 ' + n + ' 位好友的神社參拜' },
  offer: { need: [1, 1], faith: 35, text: () => '向主神供奉一次' },
  chore: { need: [2, 4], faith: 25, text: n => '幫忙排水、掃葉或點燈 ' + n + ' 次' },
  bring: { need: [1, 3], faith: 35, text: (n, k) => '交給我 ' + n + ' 個「' + C.items[k] + '」' },
  place: { need: [1, 2], faith: 35, text: (n, k) => '在神社島擺 ' + n + ' 個「' + C.items[k] + '」' },
  draw: { need: [1, 1], faith: 20, text: () => '到商店抽一次' },
  photo: { need: [1, 1], faith: 15, text: () => '幫島上拍一張照片' },
  // v325: favours the player's avatar does in person, on the island itself
  letter: { need: [1, 1], faith: 35, hand: true, text: (n, k, c) => '幫我把一封信送給「' + c.to.name + '」' },
  gather: { need: [3, 4], faith: 25, hand: true, text: (n, k, c) => '幫我找 ' + n + THINGS[c.thing] },
  stray: { need: [1, 1], faith: 40, hand: true, text: (n, k, c) => PETS[c.thing] },
  outing: { need: [1, 1], faith: 30, hand: true, text: () => '陪我走到海邊坐一會兒' },
  mend: { need: [1, 1], faith: 35, hand: true, text: () => '幫我把小屋的屋頂釘牢' },
};
export const THINGS = { shell: ' 個貝殼', cone: ' 顆松果', shroom: ' 朵蘑菇', wood: ' 根枯枝', herb: ' 株藥草' }, PETS = { cat: '把走丟的小貓帶回來給我', rabbit: '把走丟的小兔子帶回來給我', fox: '把走丟的小白狐帶回來給我' };
const IN_PERSON = 2; // so many of the three each day are favours done in person
const VILLAGERS = [['茶屋的阿婆', 'teamaster'], ['參道的小販', 'merchant'], ['路過的俳人', 'monk'], ['村裡的孩子', 'child'], ['山腳的樵夫', 'woodcutter'], ['見習巫女', 'apprentice']];
const PLEAS = {
  worship: ['最近心裡不太踏實，能替我多拜拜嗎？', '聽說誠心參拜，願望就會被聽見。'],
  friend: ['想知道別的神社是什麼樣子，回來說給我聽好嗎？', '朋友的神社也要常去走走呀。'],
  offer: ['主神大人最近好像有點寂寞。', '能幫我向主神獻上一份心意嗎？'],
  chore: ['島上有點亂，幫個忙好嗎？', '燈暗了、葉子也落了一地呢。'],
  bring: ['手邊剛好缺這個，拜託了！', '有了這個，工作會順利很多。'],
  place: ['想在島上看到這個，一定很美。', '擺上這個，大家都會很開心的。'],
  draw: ['聽說商店進了新貨，幫我看看嘛。'],
  photo: ['想把現在的島留下來做紀念。'],
  letter: ['信寫好了，可是我走不開。', '有些話當面說不出口，就寫在信裡了。'],
  gather: ['腰不太好，彎不下去了。', '想做點東西，還缺一些材料。'],
  stray: ['早上還在門口曬太陽的，一轉眼就不見了！', '牠膽子小，一定躲在哪裡發抖。'],
  outing: ['好久沒有看海了，一個人又懶得走。', '今天的海應該很漂亮。'],
  mend: ['昨晚的風好大，屋頂一直喀啦喀啦響。', '下雨會漏水，睡覺都要撐傘。'],
};
const THANKS = {
  worship: ['心裡踏實多了，謝謝你替我去。', '剛才風鈴響了一聲，一定是傳到了。', '你拜得那麼認真，我都看見了。'],
  friend: ['原來別的島長那樣啊，下次也帶我去！', '朋友收到你的心意，一定很高興。', '聽你說著，好像我也去了一趟。'],
  offer: ['主神大人剛剛笑了，你有看到嗎？', '供品的香味，連我這裡都聞得到。', '有你惦記著，祂就不寂寞了。'],
  bring: ['就是這個！晚上就能派上用場。', '你怎麼知道我想要這個顏色？', '我會好好用的，改天請你喝茶。'],
  place: ['擺在那裡剛剛好，像本來就在一樣。', '孩子們一看到就圍過去了。', '島上又好看了一點。'],
  draw: ['讓我也沾沾手氣！', '聽到籤筒的聲音，心情就好起來了。', '不管抽到什麼，都是緣分。'],
  letter: ['收到了？那就好，那就好……', '謝謝你，心裡輕鬆多了。', '下次換我請你喝茶。'],
  gather: ['每一個都挑得好漂亮！', '這樣就夠了，馬上來動手。', '你的手氣真好，都是好的。'],
  stray: ['回來就好，回來就好！', '牠好像很喜歡你呢。', '以後門要關好才行。'],
  outing: ['海還是一樣，看了就安心。', '謝謝你陪我走這一趟。', '下次再一起來吧。'],
  mend: ['今晚可以好好睡了！', '釘得比原來還牢呢。', '再大的風也不怕了。'],
  photo: ['這張我要貼在牆上。', '把今天留下來了，真好。', '原來從那裡看過來，島這麼漂亮。'],
};
const pick = (a, rnd) => a[rnd.int(0, a.length)];
const usable = k => Object.hasOwn(C.items, k) && I2.TAKEABLE.has(k) && !['grass', 'path', 'water', 'rice', 'raise'].includes(k);

function requesters(p) {
  const out = [];
  for (const I of I2.isles(p)) for (const x of I.people || []) if (x.st !== 'gone') out.push({ name: x.name, kind: x.kind, side: I.side, id: x.id, ...(x.home >= 0 && I.cells[x.home]?.o === 'hut' ? { hut: 1 } : {}) });
  if (out.length) return out;
  for (const i of p.island ? C.shrineAnchors(p.island) : []) for (const r of p.island.tiles[i].residents || []) if (r.name) out.push({ name: r.name, kind: r.role === 'miko' ? 'apprentice' : 'monk', staff: r.role });
  // v332: people from the village join in, so that it is not always the same one who asks.
  return out.length > 2 ? out : [...out, ...VILLAGERS.map(([name, kind]) => ({ name, kind }))];
}
function likes(kind, rnd) {
  const list = (I2.KINDS[kind]?.like || []).filter(k => !k.endsWith('*') && usable(k));
  return list.length ? pick(list, rnd) : pick(C.pools[0].items.filter(usable), rnd);
}
function make(p, today, used, rnd) {
  const all = Object.keys(KINDS).filter(k => !used.has(k) && k !== 'chore' && (k !== 'friend' || (p.friendIds || []).length)), own = [...used].filter(k => KINDS[k]?.hand).length; // v262: no more chores to ask for
  const some = all.filter(k => !!KINDS[k].hand === own < IN_PERSON), kinds = some.length ? some : all;
  const who = requesters(p); let kind = pick(kinds, rnd), by = pick(who, rnd);
  // A roof to mend belongs to someone with a hut of their own; a letter goes to somebody else.
  if (kind === 'mend') { const roofs = who.filter(w => w.hut); if (roofs.length) by = pick(roofs, rnd); else kind = ['gather', 'stray', 'outing', 'letter'].find(k => !used.has(k)) || 'worship'; }
  const K = KINDS[kind], need = K.need[0] + rnd.int(0, K.need[1] - K.need[0] + 1), others = who.filter(w => w.name !== by.name);
  const to = kind === 'letter' ? (others.length ? pick(others, rnd) : (([name, k]) => ({ name, kind: k }))(VILLAGERS[rnd.int(0, VILLAGERS.length)])) : undefined, thing = kind === 'gather' ? pick(Object.keys(THINGS), rnd) : kind === 'stray' ? pick(Object.keys(PETS), rnd) : undefined;
  const item = kind === 'bring' || kind === 'place' ? likes(by.kind, rnd) : undefined;
  return { id: today + '-' + rnd.int(0, 1e9).toString(36), day: today, by, kind, ...(item ? { item } : {}), ...(to ? { to } : {}), ...(thing ? { thing } : {}), need, have: 0, faith: K.faith + 10 * (need - 1), plea: pick(PLEAS[kind], rnd), hosts: kind === 'friend' ? [] : undefined, done: false, claimed: false };
}
// The day's board comes from its own seed (player and date), so it never draws on an action's random rolls.
function dayRnd(p, today) { let h = 2166136261; for (const ch of String(p.uid || '') + today) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return { int: (a, b) => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return a + Math.floor(h / 4294967296 * (b - a)); } }; }
// A new board each day; anything finished but not yet thanked for stays until claimed.
export function refresh(p, now) {
  if (!p.island) return false;
  const today = C.day(now);
  p.comm ||= { day: '', list: [], total: 0, cleared: '' };
  // v262: a chore request still open from before is swapped for another kind of request.
  if (p.comm.day === today && p.comm.list.some(x => x.kind === 'chore' && !x.done)) {
    const used = new Set(p.comm.list.filter(x => x.kind !== 'chore' || x.done).map(x => x.kind)), rnd = dayRnd(p, today + 'v262');
    p.comm.list = p.comm.list.map(x => { if (x.kind !== 'chore' || x.done) return x; const n = make(p, today, used, rnd); used.add(n.kind); return n; });
    return true;
  }
  // v325: today's board from before that is given its favours done in person at once, in place of what has not been begun.
  if (p.comm.day === today && p.comm.list.length && !p.comm.hand) {
    p.comm.hand = 1; const rnd = dayRnd(p, today + 'v325'), swap = p.comm.list.filter(x => x.day === today && !x.done && !x.have && x.kind !== 'bring').slice(0, IN_PERSON), used = new Set(p.comm.list.filter(x => !swap.includes(x)).map(x => x.kind));
    p.comm.list = p.comm.list.map(x => { if (!swap.includes(x)) return x; const n = make(p, today, used, rnd); used.add(n.kind); return n; });
    return true;
  }
  if (p.comm.day === today && p.comm.list.length) return false;
  p.comm.hand = 1;
  p.comm.list = p.comm.list.filter(c => c.done && !c.claimed);
  const used = new Set(p.comm.list.map(c => c.kind)), rnd = dayRnd(p, today);
  while (p.comm.list.filter(c => c.day === today).length < BOARD) { const c = make(p, today, used, rnd); used.add(c.kind); p.comm.list.push(c); }
  p.comm.day = today;
  return true;
}
// Called by the actions that can move a commission forward.
export function progress(p, kind, n = 1, extra = {}) {
  if (!p.comm?.list) return [];
  const moved = [];
  for (const c of p.comm.list) {
    if (c.kind !== kind || c.done) continue;
    if (c.item && extra.item !== c.item) continue;
    if (kind === 'friend') { if (!extra.host || c.hosts.includes(extra.host)) continue; c.hosts.push(extra.host); }
    c.have = Math.min(c.need, c.have + n);
    if (c.have >= c.need) c.done = true;
    moved.push(c.id);
  }
  return moved;
}
export function give(p, id) {
  const c = find(p, id); C.ensure(c.kind === 'bring' && !c.done, '這個委託不用交物塊');
  const left = c.need - c.have, have = p.inventory?.[c.item] || 0, n = Math.min(left, have);
  C.ensure(n > 0, '背包裡沒有「' + C.items[c.item] + '」');
  p.inventory = { ...p.inventory, [c.item]: have - n };
  c.have += n; if (c.have >= c.need) c.done = true;
  return { id, given: n, item: c.item, done: c.done };
}
// v325: done in person by the avatar, and thanked for on the spot. (A present of blocks is handed over the same way.)
export function hand(p, id, now, rnd) {
  const c = find(p, id); C.ensure(!c.claimed, '已經道過謝了'); C.ensure(KINDS[c.kind].hand || c.kind === 'bring', '這個委託不能這樣完成');
  if (c.kind === 'bring' && !c.done) { const g = give(p, id); if (!g.done) return { partial: true, name: c.by.name, given: g.given, left: c.need - c.have, item: c.item }; }
  c.have = c.need; c.done = true; return claim(p, id, now, rnd);
}
function find(p, id) { const c = (p.comm?.list || []).find(x => x.id === id); C.ensure(c, '找不到這個委託'); return c; }
export function claim(p, id, now, rnd) {
  const c = find(p, id); C.ensure(c.done, '委託還沒完成'); C.ensure(!c.claimed, '已經道過謝了');
  c.claimed = true; p.comm.total = (p.comm.total || 0) + 1;
  const lines = THANKS[c.kind] || ['謝謝你！'], out = { id, name: c.by.name, thanks: lines[(p.comm.total + lines.length) % lines.length], faith: c.faith, items: [], tickets: 0, bonus: 0 };
  if (rnd.int(0, 100) < 30) { const item = pick(C.pools[1].items.filter(usable), rnd); p.inventory = { ...p.inventory, [item]: (p.inventory?.[item] || 0) + 1 }; out.items.push({ item, quantity: 1 }); }
  const today = C.day(now), mine = p.comm.list.filter(x => x.day === today);
  if (c.day === today && mine.length >= BOARD && mine.every(x => x.claimed) && p.comm.cleared !== today) { p.comm.cleared = today; out.bonus = 50; }
  if (p.comm.total % EVERY === 0) { p.tickets = (p.tickets || 0) + 1; out.tickets = 1; }
  p.faith = Math.min(1000000, (p.faith || 0) + out.faith + out.bonus);
  // The islander who asked is happier for it.
  if (c.by.side) { const x = I2.bySide(p, c.by.side)?.people?.find(y => y.id === c.by.id && y.st !== 'gone'); if (x) { x.mood = Math.min(100, (x.mood || 60) + 12); out.cheered = true; } }
  out.total = p.comm.total;
  return out;
}
export function view(p, now) {
  const today = C.day(now);
  return { list: (p.comm?.list || []).filter(c => c.day === today || (c.done && !c.claimed)).map(c => ({ id: c.id, by: { id: c.by.id || c.by.name, name: c.by.name, kind: c.by.kind, kindName: I2.KINDS[c.by.kind]?.name || '', side: c.by.side || null }, kind: c.kind, item: c.item || null, need: c.need, have: c.have, faith: c.faith, text: KINDS[c.kind].text(c.need, c.item, c), hand: !!KINDS[c.kind].hand || c.kind === 'bring', to: c.to ? { id: c.to.id || c.to.name, name: c.to.name, kind: c.to.kind, side: c.to.side || null } : undefined, thing: c.thing, plea: c.plea, done: c.done, claimed: c.claimed, carry: c.kind === 'bring' ? p.inventory?.[c.item] || 0 : undefined })), total: p.comm?.total || 0, next: EVERY - (p.comm?.total || 0) % EVERY, cleared: p.comm?.cleared === today };
}
export function count(p, now) { const today = C.day(now), l = (p.comm?.list || []).filter(c => c.day === today); return { done: l.filter(c => c.done).length, thanked: l.filter(c => c.claimed).length, all: BOARD }; }
export function ready(p, now) { const today = C.day(now); return (p.comm?.list || []).filter(c => (c.day === today || c.done) && c.done && !c.claimed).length; }
export function openKinds(p, now) { const today = C.day(now); return [...new Set((p.comm?.list || []).filter(c => c.day === today && !c.done).map(c => c.kind))]; }
// Emulator tests only: today's board of the given kinds, e.g. 'bring:lamp'.
export function force(p, kinds, now, rnd) { const today = C.day(now); p.comm ||= { day: today, list: [], total: 0, cleared: '' }; p.comm.day = today; p.comm.list = kinds.filter(k => KINDS[k.split(':')[0]]).slice(0, BOARD).map(k => { const [kind, item] = k.split(':'); const c = make(p, today, new Set(Object.keys(KINDS).filter(x => x !== kind)), rnd); if (item && Object.hasOwn(C.items, item)) c.item = item; return c; }); }
