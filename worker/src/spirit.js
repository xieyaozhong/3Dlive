// v247 島嶼守護者: every kind of island has its own visitor that wanders, flies or sails past now and then —
// 木靈 in the forest, a 山伏 on the mountain, a fox wedding over the rice fields, a longship off the northern
// coast. Tapping one gives its blessing, once a day for each kind, on your own island or a friend's.
// (The 台灣廟宇 island has its 遶境 procession instead.)
import * as C from './core.js';

export const NAMES = {
  forest: '木靈', mountain: '山伏', rice: '狐狸娶親', jiufen: '點燈人', city: '神輿隊', future: '全像錦鯉',
  peaks: '白鷹', volcano: '火蜥蜴', sky: '天鯨', seabed: '龍宮海龜', alien: '飛碟', stellar: '星座精靈',
  aegean: '白鴿群', desert: '駱駝商隊', rainforest: '金剛鸚鵡', astral: '飛翔的魔法書', rapanui: '走路的摩艾',
  olympus: '天馬', nordic: '維京長船',
};
export const TOTAL = Object.keys(NAMES).length;
export const FAITH = 20, ITEM_CHANCE = 25;
const WONDER = new Set(['aegean', 'desert', 'rainforest', 'astral', 'rapanui', 'olympus', 'nordic', 'formosa']);
const NATURE = new Set(['forest', 'mountain', 'rice', 'jiufen', 'peaks', 'volcano']);
// Which visitor an island has, from how it was made. The page works this out the same way.
export function kindOf(isl) {
  if (!isl) return '';
  if (WONDER.has(isl.terrain)) return isl.terrain;
  if (['sky', 'seabed', 'alien', 'stellar'].includes(isl.theme)) return isl.theme;
  if (isl.theme === 'city') return (isl.tiles || []).some(a => a?.cy) ? 'future' : 'city';
  return NATURE.has(isl.theme) ? isl.theme : 'forest';
}
const COMMON = () => C.pools[0].items.filter(k => !['raise', 'grass', 'path', 'water', 'rice'].includes(k));
export function bless(p, host, now, rnd) {
  const kind = kindOf(host?.island);
  C.ensure(kind && NAMES[kind], '這座島沒有守護者出沒');
  const d = C.day(now); p.spirits ||= {};
  C.ensure(p.spirits[kind] !== d, '今天已經接過' + NAMES[kind] + '的祝福了');
  for (const k of Object.keys(p.spirits)) if (p.spirits[k] !== d) delete p.spirits[k];
  p.spirits[kind] = d;
  const seen = new Set(p.spiritSeen || []); seen.add(kind); p.spiritSeen = [...seen];
  p.faith = Math.min(1000000, (p.faith || 0) + FAITH);
  let item = null;
  if (rnd.int(0, 100) < ITEM_CHANCE) { const pool = COMMON(); item = pool[rnd.int(0, pool.length)]; p.inventory = { ...p.inventory, [item]: (p.inventory?.[item] || 0) + 1 }; }
  return { kind, name: NAMES[kind], faith: FAITH, item, seen: seen.size, total: TOTAL };
}
export function view(p, now) {
  const d = C.day(now);
  return { today: Object.keys(p.spirits || {}).filter(k => p.spirits[k] === d), seen: (p.spiritSeen || []).length, total: TOTAL };
}
// v251 人魚: now and then a mermaid swims in, sits on a rock off the shore and sings. Tap her once a day for her song.
export const MERMAID_FAITH = 25, PEARL_CHANCE = 40;
export function mermaid(p, now, rnd) {
  const d = C.day(now);
  C.ensure(p.mermaidDay !== d, '人魚今天已經為你唱過歌了，明天再來海邊看看。');
  p.mermaidDay = d; p.mermaidSongs = (p.mermaidSongs || 0) + 1;
  p.faith = Math.min(1000000, (p.faith || 0) + MERMAID_FAITH);
  let item = null;
  if (rnd.int(0, 100) < PEARL_CHANCE) { item = 'mermaidPearl'; p.inventory = { ...p.inventory, mermaidPearl: (p.inventory?.mermaidPearl || 0) + 1 }; }
  return { faith: MERMAID_FAITH, item, songs: p.mermaidSongs };
}
