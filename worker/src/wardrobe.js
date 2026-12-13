// Avatar wardrobe (v158). Clothes and props come out of the same draws as blocks; a duplicate turns into faith.
// Wearing every piece of a set switches on that set's effect. Effects are only ever applied here on the server.
export const WEAR = {
  w_hat_straw: { slot: 'head', name: '斗笠', tier: 0 },
  w_hat_flower: { slot: 'head', name: '花簪', tier: 0 },
  w_hat_fox: { slot: 'head', name: '狐面', tier: 1 },
  w_hat_eboshi: { slot: 'head', name: '烏帽子', tier: 1 },
  w_hat_kabuto: { slot: 'head', name: '武士頭盔', tier: 2 },
  w_hat_crown: { slot: 'head', name: '金冠', tier: 2 },
  w_body_yukata: { slot: 'body', name: '浴衣', tier: 0 },
  w_body_happi: { slot: 'body', name: '法被', tier: 0 },
  w_body_miko: { slot: 'body', name: '巫女服', tier: 1 },
  w_body_kariginu: { slot: 'body', name: '狩衣', tier: 1 },
  w_body_samurai: { slot: 'body', name: '武士甲冑', tier: 2 },
  w_body_gold: { slot: 'body', name: '金襴和服', tier: 2 },
  w_hand_fan: { slot: 'hand', name: '扇子', tier: 0 },
  w_hand_umbrella: { slot: 'hand', name: '和傘', tier: 0 },
  w_hand_gohei: { slot: 'hand', name: '御幣', tier: 1 },
  w_hand_suzu: { slot: 'hand', name: '神樂鈴', tier: 1 },
  w_hand_lantern: { slot: 'hand', name: '提燈', tier: 1 },
  w_hand_katana: { slot: 'hand', name: '武士刀', tier: 2 },
  // Christmas 2026: only from the Christmas draw
  w_hat_santa: { slot: 'head', name: '聖誕帽', tier: 1, event: true },
  w_body_xsweater: { slot: 'body', name: '聖誕毛衣', tier: 1, event: true },
  w_hand_candycane: { slot: 'hand', name: '拐杖糖手杖', tier: 1, event: true },
};
export const SLOTS = ['head', 'body', 'hand'];
export const SETS = [
  { id: 'traveler', name: '旅人套裝', items: ['w_hat_straw', 'w_body_yukata', 'w_hand_umbrella'], effect: { speed: 1.4 }, desc: '拜訪好友時分身走得更快' },
  { id: 'festival', name: '祭典套裝', items: ['w_hat_fox', 'w_body_happi', 'w_hand_lantern'], effect: { visit: 5 }, desc: '在好友的神社參拜時信仰值 +5' },
  { id: 'miko', name: '巫女套裝', items: ['w_hat_flower', 'w_body_miko', 'w_hand_suzu'], effect: { observe: 4 }, desc: '觀察神明顯現時信仰值 +4' },
  { id: 'priest', name: '神職套裝', items: ['w_hat_eboshi', 'w_body_kariginu', 'w_hand_gohei'], effect: { worship: 5 }, desc: '每次參拜（自己或好友的神社）信仰值 +5' },
  { id: 'samurai', name: '武士套裝', items: ['w_hat_kabuto', 'w_body_samurai', 'w_hand_katana'], effect: { cap: 20 }, desc: '每日參拜信仰上限 +20（100 → 120）' },
  { id: 'gold', name: '金襴套裝', items: ['w_hat_crown', 'w_body_gold', 'w_hand_fan'], effect: { staff: 0.15 }, desc: '收取神職信仰時多 15%' },
  { id: 'xmas', name: '聖誕套裝', items: ['w_hat_santa', 'w_body_xsweater', 'w_hand_candycane'], effect: { host: 5 }, desc: '好友來你的神社參拜時，你多得 5 信仰值' },
];
// Share of each draw tier that is clothing instead of a block, and the faith a duplicate turns into.
export const WEAR_CHANCE = [0.14, 0.22, 0.3];
export const DUP_REFUND = [3, 8, 20];
const POOLS = [0, 1, 2].map(t => Object.keys(WEAR).filter(k => WEAR[k].tier === t && !WEAR[k].event));
export const isWear = k => Object.hasOwn(WEAR, k);
export function rollWear(tier, random) { const list = POOLS[tier]; return list[Math.floor(random() * list.length)]; }

export function activeSet(p) {
  const look = Object.values(p?.look || {});
  return SETS.find(s => s.items.every(k => p.wardrobe?.[k] && look.includes(k))) || null;
}
export const effects = p => activeSet(p)?.effect || {};

// A drawn piece: new ones go to the wardrobe, duplicates become faith.
export function gain(p, item) {
  if (p.wardrobe?.[item]) { const refund = DUP_REFUND[WEAR[item].tier] || 3; p.faith = Math.min(1000000, p.faith + refund); return { dup: true, refund }; }
  p.wardrobe = { ...(p.wardrobe || {}), [item]: 1 };
  return { dup: false, refund: 0 };
}

export function wear(p, slot, item) {
  if (!SLOTS.includes(slot)) throw Object.assign(new Error('沒有這個裝扮位置'), { code: 'failed-precondition' });
  const look = { ...(p.look || {}) };
  if (item) {
    if (!isWear(item) || WEAR[item].slot !== slot) throw Object.assign(new Error('這件不能穿在這裡'), { code: 'failed-precondition' });
    if (!p.wardrobe?.[item]) throw Object.assign(new Error('還沒有這件衣物'), { code: 'failed-precondition' });
    look[slot] = item;
  } else delete look[slot];
  p.look = look;
  return activeSet(p)?.id || null;
}

// What friends see of someone's avatar.
export const publicLook = p => { const out = {}; for (const s of SLOTS) if (isWear(p?.look?.[s])) out[s] = p.look[s]; return out; };
export const wardrobeView = p => ({ wardrobe: Object.keys(p.wardrobe || {}).filter(isWear), look: publicLook(p), set: activeSet(p)?.id || null });
