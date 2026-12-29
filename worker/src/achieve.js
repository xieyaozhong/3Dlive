// v246 成就與稱號. Counts kept from this release on (p.tally), plus things a player already has (friends, the
// collection book, clothes, staff, islands, days signed in, crowns), so long-time players start with credit.
// Each achievement pays faith once when claimed, and unlocks a title the player can wear in friends' lists.
import * as C from './core.js';
import * as MY from './myth.js';

export const CATS = { worship: '參拜', friends: '交友', collect: '收藏', island: '島嶼', fair: '廟口與節慶' };
// [id, category, name, what to do, counter, need, title, faith]
const LIST = [
  ['worship10', 'worship', '初次的心願', '參拜 10 次', 'worship', 10, '參拜者', 30],
  ['worship50', 'worship', '熟面孔', '參拜 50 次', 'worship', 50, '常客', 80],
  ['worship200', 'worship', '香火不斷', '參拜 200 次', 'worship', 200, '虔誠信徒', 200],
  ['together5', 'worship', '同心', '和好友一起參拜 5 次', 'together', 5, '同心之友', 80],
  ['yokai3', 'worship', '妖怪也是客', '招呼天狗或河童 3 次', 'yokai', 3, '妖怪之友', 60],
  ['parley3', 'worship', '與神對話', '和來訪的神明交涉 3 次', 'parley', 3, '神明的談判者', 100],
  ['friends1', 'friends', '結緣', '結交第一位好友', 'friends', 1, '結緣', 30],
  ['friends5', 'friends', '廣結善緣', '有 5 位好友', 'friends', 5, '廣結善緣', 80],
  ['friends10', 'friends', '人氣島主', '有 10 位好友', 'friends', 10, '人氣島主', 150],
  ['visit10', 'friends', '旅人', '拜訪好友 10 次', 'visit', 10, '旅人', 50],
  ['visit50', 'friends', '四方行腳', '拜訪好友 50 次', 'visit', 50, '行腳旅人', 150],
  ['note10', 'friends', '留言板', '在好友神社留言 10 次', 'note', 10, '留言達人', 50],
  ['pigeon5', 'friends', '飛鴿傳書', '寄出 5 封飛鴿傳書', 'pigeon', 5, '信鴿之友', 50],
  ['vote10', 'friends', '評審', '在好友供台奉納 10 票', 'vote', 10, '供台評審', 50],
  ['emaPray10', 'friends', '替人祈願', '為朋友的繪馬祈願 10 次', 'emaPray', 10, '祈願者', 50],
  ['crown1', 'friends', '週冠', '拿下一次好友供台週冠', 'crowns', 1, '週冠得主', 150],
  ['draw10', 'collect', '試試手氣', '抽取 10 次', 'draw', 10, '試手氣', 30],
  ['draw100', 'collect', '抽獎達人', '抽取 100 次', 'draw', 100, '抽獎達人', 150],
  ['tale1', 'collect', '從前從前', '收藏一個傳說的老故事', 'tales', 1, '說書人', 120],
  ['tale8', 'collect', '說不完的故事', '八個老故事全部收集', 'tales', 8, '故事大王', 800],
  ['myth1', 'collect', '聖獸降臨', '遇見一隻神話聖獸', 'myths', 1, '聖獸之友', 300],
  ['myth5', 'collect', '五聖獸齊聚', '五聖獸全部收集', 'myths', 5, '五聖獸之主', 2000],
  ['dex100', 'collect', '收藏家', '圖鑑收集 100 項', 'dex', 100, '收藏家', 120],
  ['dex300', 'collect', '博物學者', '圖鑑收集 300 項', 'dex', 300, '博物學者', 300],
  ['wear30', 'collect', '衣櫥滿滿', '擁有 30 件衣飾', 'wear', 30, '時尚島主', 80],
  ['staff3', 'collect', '神社總管', '神社裡有 3 位神職', 'staff', 3, '神社總管', 100],
  ['offer10', 'island', '供奉者', '供奉主神 10 次', 'offer', 10, '供奉者', 50],
  ['comm30', 'island', '好幫手', '完成島民委託 30 件', 'comm', 30, '島民的好幫手', 120],
  ['hand5', 'island', '熱心腸', '用分身親自幫島民 5 次', 'hand', 5, '熱心腸', 60],
  ['hand30', 'island', '島民的靠山', '用分身親自幫島民 30 次', 'hand', 30, '島民的靠山', 200],
  ['isle1', 'island', '拓荒者', '擁有第二座島嶼', 'isles', 1, '拓荒者', 80],
  ['sign7', 'island', '每日報到', '累計簽到 7 天', 'sign', 7, '每日報到', 50],
  ['sign30', 'island', '全勤', '累計簽到 30 天', 'sign', 30, '全勤島主', 200],
  ['fish10', 'collect', '第一竿', '釣起 10 條魚', 'fish', 10, '釣魚新手', 40],
  ['fish100', 'collect', '海風老友', '釣起 100 條魚', 'fish', 100, '海風老友', 150],
  ['fishKinds30', 'collect', '魚類學家', '釣到 30 種不同的魚', 'fishKinds', 30, '魚類學家', 200],
  ['fishKing1', 'collect', '傳說的那一條', '釣到一條傳說的魚', 'fishKing', 1, '傳說的釣手', 200],
  ['lookS10', 'collect', '換了一身顏色', '釣到 10 種異色的魚', 'lookS', 10, '海裡的染坊', 200],
  ['lookM10', 'collect', '見怪不怪', '釣到 10 種變異的魚', 'lookM', 10, '怪魚獵人', 250],
  ['lookG5', 'collect', '神明的信差', '釣到 5 種神佑的魚', 'lookG', 5, '神佑的釣手', 400],
  ['giants1', 'collect', '大海的回信', '釣魚時遇見一種大傢伙', 'giants', 1, '見過世面的人', 80],
  ['giants5', 'collect', '海的老朋友', '鯊魚、鯨魚和美人魚，五種大傢伙全都遇見過', 'giants', 5, '海的老朋友', 400],
  ['swing1', 'collect', '離天空近一點', '把一種鞦韆盪到最高', 'swingKinds', 1, '愛盪鞦韆的人', 30],
  ['swing8', 'collect', '鞦韆大王', '把 8 種鞦韆都盪到最高', 'swingKinds', 8, '鞦韆大王', 200],
  ['fair20', 'fair', '廟口常客', '玩廟口小遊戲 20 局', 'fair', 20, '廟口常客', 80],
  ['dice10', 'fair', '香腸攤熟客', '在香腸攤擲骰子 10 次', 'dice', 10, '骰子王', 50],
  ['triple1', 'fair', '豹子！', '在香腸攤擲出豹子', 'triple', 1, '豹子', 100],
  ['procession3', 'fair', '隨香客', '接遶境祝福 3 次', 'procession', 3, '隨香客', 80],
  ['oni3', 'fair', '福在內', '節分趕走 3 隻鬼', 'oni', 3, '鬼見愁', 50],
  ['lantern3', 'fair', '天燈手', '放 3 盞天燈', 'lantern', 3, '天燈手', 50],
  ['riddle10', 'fair', '燈謎通', '猜 10 題燈謎', 'riddle', 10, '燈謎通', 80],
  ['redGive5', 'fair', '大方', '發 5 個紅包給好友', 'redGive', 5, '大方島主', 60],
  ['mermaid3', 'island', '人魚之歌', '聽人魚唱歌 3 次', 'mermaid', 3, '人魚的知音', 100],
  ['spirit5', 'island', '島嶼巡禮', '接受 5 種島嶼守護者的祝福', 'spirits', 5, '島嶼巡禮者', 120],
  ['spirit12', 'island', '萬島知音', '接受 12 種島嶼守護者的祝福', 'spirits', 12, '萬島知音', 300],
];
export const ACH = Object.fromEntries(LIST.map(([id, cat, name, desc, key, need, title, faith]) => [id, { id, cat, name, desc, key, need, title, faith }]));

// Counters kept per action (the same keys as the admin stats).
const TALLY = { finish: 'worship', visit: 'visit', draw: 'draw', eventDraw: 'draw', offer: 'offer', commClaim: 'comm', isleHand: 'hand', commHand: 'hand', emaPray: 'emaPray', stageVote: 'vote', setsubun: 'oni', lanternRelease: 'lantern', riddleAnswer: 'riddle', fairPlay: 'fair', fairDice: 'dice', procession: 'procession', friendNote: 'note', yokaiGreet: 'yokai', parley: 'parley', redGive: 'redGive' };
function have(p, key) {
  const t = p.tally || {};
  switch (key) {
    case 'friends': return (p.friendIds || []).length;
    case 'crowns': return p.crowns || 0;
    case 'dex': return Object.values(p.dex || {}).reduce((n, a) => n + (Array.isArray(a) ? a.length : 0), 0);
    case 'wear': return Object.keys(p.wardrobe || {}).length;
    case 'staff': { let n = 0; if (p.island) for (const i of C.shrineAnchors(p.island)) n += (p.island.tiles[i].residents || []).filter(r => C.STAFF[r.role]).length; return n; }
    case 'isles': return (p.isles || []).length + (p.isle2 ? 1 : 0);
    case 'sign': return Math.max(t.signBest || 0, p.signTotal || 0);
    case 'spirits': return (p.spiritSeen || []).length;
    case 'mermaid': return p.mermaidSongs || 0;
    case 'tales': return MY.owned(p, C.pools[4].items).size;
    case 'myths': return MY.owned(p).size;
    case 'swingKinds': return (p.swing?.k || []).length;
    default: return t[key] || 0;
  }
}
const done = (p, a) => have(p, a.key) >= a.need;
// After each action: count it, and report achievements reached for the first time.
export function tally(p, action, result, now) {
  const t = p.tally ||= {}, key = TALLY[action];
  if (key && !(action === 'riddleAnswer' && !result?.riddle)) t[key] = (t[key] || 0) + (action === 'eventDraw' || action === 'draw' ? Math.max(1, Number(result?.drawn?.length || result?.draws?.length || 1)) : 1);
  if (action === 'commHand' && result?.commClaim?.id) t.comm = (t.comm || 0) + 1; // v325: a favour done in person counts as both
  if (result?.together) t.together = (t.together || 0) + 1;
  if (result?.dice?.result === 'triple') t.triple = (t.triple || 0) + 1;
  const seen = new Set(p.achSeen || []), fresh = [];
  for (const a of LIST.map(x => ACH[x[0]])) if (!seen.has(a.id) && done(p, a)) { seen.add(a.id); fresh.push(a.id); }
  if (fresh.length) p.achSeen = [...seen];
  return fresh.length ? fresh.map(id => ({ id, name: ACH[id].name, title: ACH[id].title })) : null;
}
export const titleOf = p => (p?.title && ACH[p.title] ? ACH[p.title].title : '');
export const ready = p => LIST.filter(x => done(p, ACH[x[0]]) && !(p.achClaimed || []).includes(x[0])).length;
export function view(p) {
  const got = new Set(p.achClaimed || []);
  return { cats: CATS, title: p.title || '', list: LIST.map(x => { const a = ACH[x[0]], n = have(p, a.key); return { ...a, have: Math.min(n, a.need), done: n >= a.need, claimed: got.has(a.id) }; }) };
}
export function claim(p, id) {
  const a = ACH[id]; C.ensure(a, '沒有這個成就');
  C.ensure(done(p, a), '還沒有達成這個成就');
  C.ensure(!(p.achClaimed || []).includes(id), '這個成就的獎勵已經領過了');
  p.achClaimed = [...(p.achClaimed || []), id]; p.faith = Math.min(1000000, (p.faith || 0) + a.faith);
  if (!p.title) p.title = id; // the first title is worn right away
  return { id, faith: a.faith, title: a.title };
}
export function wear(p, id) {
  if (!id) { p.title = ''; return { title: '' }; }
  const a = ACH[id]; C.ensure(a && done(p, a), '還沒有解鎖這個稱號');
  p.title = id; return { title: a.title };
}

// v246 表情: a wave, a thumbs-up, a heart, joined hands or fireworks, seen by the host and everyone on the island.
export const EMOTES = { wave: '揮手', thumb: '讚', heart: '愛心', bow: '合掌', fireworks: '煙火' };
export const EMOTE_MS = 15000, EMOTE_GAP = 2000;
export function emote(p, host, k, now) {
  C.ensure(Object.hasOwn(EMOTES, k), '沒有這個表情');
  C.ensure(now - (p.emoteAt || 0) >= EMOTE_GAP, '慢一點，表情還在飄');
  p.emoteAt = now;
  const e = { k, t: now };
  if (host) { // a guest on a friend's island: the host and other guests see it through presence
    host.guestLive ||= {}; const live = host.guestLive[p.uid];
    if (live) live.emote = e; else host.guestLive[p.uid] = { tile: null, t: now, revision: host.revision, emote: e };
  } else p.hostEmote = e;
  return e;
}
export const liveEmote = (e, now) => (e && now - e.t < EMOTE_MS ? e : null);
