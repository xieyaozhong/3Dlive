// Avatar wardrobe (v158). Clothes and props come out of the same draws as blocks; a duplicate turns into faith.
// Wearing every piece of a set switches on that set's effect. Effects are only ever applied here on the server.
export const WEAR = {
  // v187: independent face accessories.
  w_face_kitsune: { slot: 'face', name: '月白稻荷狐面', tier: 2 },
  w_face_oni: { slot: 'face', name: '朱漆鬼神面', tier: 2 },
  w_face_butterfly: { slot: 'face', name: '靜水修行狐面', tier: 1 },
  w_face_crow: { slot: 'face', name: '玄羽天狗面', tier: 2 },
  w_face_sakura: { slot: 'face', name: '赤岳山伏天狗面', tier: 1 },
  w_face_fox_flame: { slot: 'face', name: '朱焰修行狐面', tier: 1 },
  w_face_tengu_storm: { slot: 'face', name: '蒼嵐山伏天狗面', tier: 2 },
  w_face_fox_flower: { slot: 'face', name: '山櫻守護狐面', tier: 2 },
  // v185: Skyfox celestial messenger, cosmetic only.
  w_hat_skyfox: { slot: 'head', name: '蒼月天狐面', tier: 2 },
  w_body_skyfox: { slot: 'body', name: '蒼羽星紋羽織', tier: 2 },
  w_hand_skyfox: { slot: 'hand', name: '狐火琉璃提燈', tier: 2 },
  // v184: Crimson Sakura Kagura, cosmetic only.
  w_hat_sakurakagura: { slot: 'head', name: '緋櫻流蘇花冠', tier: 1 },
  w_body_sakurakagura: { slot: 'body', name: '緋櫻神樂華裳', tier: 2 },
  w_hand_sakurakagura: { slot: 'hand', name: '金霞櫻舞扇', tier: 1 },
  // v183: Moonforest ceremonial set, cosmetic only.
  w_hat_moonforest: { slot: 'head', name: '月桂靈冠', tier: 2 },
  w_body_moonforest: { slot: 'body', name: '月華森靈羽衣', tier: 2 },
  w_hand_moonforest: { slot: 'hand', name: '月露靈杖', tier: 2 },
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
  // v161: hairstyles (new slot) and more outfits
  w_hair_long: { slot: 'hair', name: '黑長直', tier: 0 },
  w_hair_twin: { slot: 'hair', name: '雙馬尾', tier: 0 },
  w_hair_pony: { slot: 'hair', name: '高馬尾', tier: 0 },
  w_hair_bob: { slot: 'hair', name: '鮑伯頭', tier: 0 },
  w_hair_spiky: { slot: 'hair', name: '刺蝟頭', tier: 0 },
  w_hair_bun: { slot: 'hair', name: '丸子頭', tier: 1 },
  w_hair_hime: { slot: 'hair', name: '公主切', tier: 1 },
  w_hair_curly: { slot: 'hair', name: '栗色捲髮', tier: 1 },
  w_hair_topknot: { slot: 'hair', name: '武士髻', tier: 1 },
  w_hair_pinktwin: { slot: 'hair', name: '粉紅雙馬尾', tier: 1 },
  w_hair_drill: { slot: 'hair', name: '金色螺旋捲', tier: 2 },
  w_hair_silver: { slot: 'hair', name: '銀白長髮', tier: 2 },
  w_hat_ribbon: { slot: 'head', name: '大蝴蝶結', tier: 0 },
  w_hat_beret: { slot: 'head', name: '貝雷帽', tier: 0 },
  w_hat_cap: { slot: 'head', name: '學生帽', tier: 0 },
  w_hat_catears: { slot: 'head', name: '貓耳', tier: 1 },
  w_hat_maid: { slot: 'head', name: '女僕頭飾', tier: 1 },
  w_hat_star: { slot: 'head', name: '星星髮夾', tier: 1 },
  w_hat_witch: { slot: 'head', name: '魔女帽', tier: 1 },
  w_hat_tiara: { slot: 'head', name: '公主頭冠', tier: 2 },
  w_body_sailor: { slot: 'body', name: '水手服', tier: 0 },
  w_body_gakuran: { slot: 'body', name: '學蘭制服', tier: 0 },
  w_body_hoodie: { slot: 'body', name: '連帽衫', tier: 0 },
  w_body_dress: { slot: 'body', name: '夏日洋裝', tier: 0 },
  w_body_blazer: { slot: 'body', name: '西裝外套制服', tier: 1 },
  w_body_maid: { slot: 'body', name: '女僕裝', tier: 1 },
  w_body_qipao: { slot: 'body', name: '旗袍', tier: 1 },
  w_body_suit: { slot: 'body', name: '西裝', tier: 1 },
  w_body_hakama: { slot: 'body', name: '大正袴', tier: 1 },
  w_body_witch: { slot: 'body', name: '魔女洋裝', tier: 1 },
  w_body_princess: { slot: 'body', name: '公主禮服', tier: 2 },
  w_body_idol: { slot: 'body', name: '偶像打歌服', tier: 2 },
  w_hand_bag: { slot: 'hand', name: '書包', tier: 0 },
  w_hand_bouquet: { slot: 'hand', name: '花束', tier: 0 },
  w_hand_tray: { slot: 'hand', name: '紅茶托盤', tier: 1 },
  w_hand_mic: { slot: 'hand', name: '麥克風', tier: 1 },
  w_hand_broom: { slot: 'hand', name: '魔法掃帚', tier: 1 },
  w_hand_scepter: { slot: 'hand', name: '公主權杖', tier: 1 },
  // Christmas 2026: only from the Christmas draw
  w_hat_santa: { slot: 'head', name: '聖誕帽', tier: 1, event: true },
  w_body_xsweater: { slot: 'body', name: '聖誕毛衣', tier: 1, event: true },
  w_hand_candycane: { slot: 'hand', name: '拐杖糖手杖', tier: 1, event: true },
};
export const SLOTS = ['hair', 'head', 'face', 'body', 'hand'];
export const SETS = [
  { id: 'skyfox', name: '蒼羽天狐套裝', items: ['w_hat_skyfox', 'w_body_skyfox', 'w_hand_skyfox'], effect: {}, desc: '守護星夜的天狐使者・純外觀收藏，無數值加成' },
  { id: 'sakurakagura', name: '緋櫻神樂套裝', items: ['w_hat_sakurakagura','w_body_sakurakagura','w_hand_sakurakagura'], effect: {}, desc: '春櫻祭舞・純外觀收藏，無數值加成' },
  { id: 'moonforest', name: '月華森靈套裝', items: ['w_hat_moonforest', 'w_body_moonforest', 'w_hand_moonforest'], effect: {}, desc: '森庭限定風格・純外觀收藏，無數值加成' },
  { id: 'traveler', name: '旅人套裝', items: ['w_hat_straw', 'w_body_yukata', 'w_hand_umbrella'], effect: { speed: 1.4 }, desc: '拜訪好友時分身走得更快' },
  { id: 'festival', name: '祭典套裝', items: ['w_hat_fox', 'w_body_happi', 'w_hand_lantern'], effect: { visit: 5 }, desc: '在好友的神社參拜時信仰值 +5' },
  { id: 'miko', name: '巫女套裝', items: ['w_hat_flower', 'w_body_miko', 'w_hand_suzu'], effect: { observe: 4 }, desc: '觀察神明顯現時信仰值 +4' },
  { id: 'priest', name: '神職套裝', items: ['w_hat_eboshi', 'w_body_kariginu', 'w_hand_gohei'], effect: { worship: 5 }, desc: '每次參拜（自己或好友的神社）信仰值 +5' },
  { id: 'samurai', name: '武士套裝', items: ['w_hat_kabuto', 'w_body_samurai', 'w_hand_katana'], effect: { cap: 20 }, desc: '每日參拜信仰上限 +20（100 → 120）' },
  { id: 'gold', name: '金襴套裝', items: ['w_hat_crown', 'w_body_gold', 'w_hand_fan'], effect: { staff: 0.15 }, desc: '收取神職信仰時多 15%' },
  { id: 'princess', name: '公主套裝', items: ['w_hat_tiara', 'w_body_princess', 'w_hand_scepter'], effect: { drawDiscount: 0.1 }, desc: '抽取御神籤便宜 10%（30 → 27，十連 300 → 270）' },
  { id: 'student', name: '學生套裝', items: ['w_hat_ribbon', 'w_body_sailor', 'w_hand_bag'], effect: { self: 8 }, desc: '參拜自己的神社信仰值 +8' },
  { id: 'maid', name: '女僕套裝', items: ['w_hat_maid', 'w_body_maid', 'w_hand_tray'], effect: { recycle: 0.25 }, desc: '回收物塊多得 25% 信仰值' },
  { id: 'witch', name: '魔女套裝', items: ['w_hat_witch', 'w_body_witch', 'w_hand_broom'], effect: { omen: 1.5 }, desc: '神明顯現的機率提高 50%' },
  { id: 'idol', name: '偶像套裝', items: ['w_hat_star', 'w_body_idol', 'w_hand_mic'], effect: { visit: 3, host: 3 }, desc: '在好友神社參拜 +3；好友來你的神社參拜時你也 +3' },
  { id: 'xmas', name: '聖誕套裝', items: ['w_hat_santa', 'w_body_xsweater', 'w_hand_candycane'], effect: { host: 5 }, desc: '好友來你的神社參拜時，你多得 5 信仰值' },
];
// Share of each draw tier that is clothing instead of a block, and the faith a duplicate turns into.
export const WEAR_CHANCE = [0.2, 0.28, 0.36];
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
