// 島嶼核心 (v206). A core decides what kind of island grows around it: which blocks appear on new land (and so which
// islanders move in) and how the ground looks. Cores are bought in the shop, made from core shards found in draws, or
// hatched from an unknown core that the player's own deity raises; the deity's personality decides what hatches.
import * as C from './core.js';
import * as D from './deity.js';

const HOUR = 3600000;
// nature: what most new land grows; finds: the rarer things; find: share of finds among grown blocks; empty: bare land.
export const CORES = {
  meadow: { name: '翠綠核心', isle: '翠綠島', price: 300, blurb: '樹林、花叢與岩石的平和小島', empty: .42, find: .12,
    nature: [['tree', 14], ['pine', 8], ['bamboo', 7], ['flower', 12], ['rock', 8], ['sakura', 4], ['maple', 4], ['hydrangea', 3], ['camellia', 3], ['iris', 2], ['ginkgo', 4], ['cosmos', 4]],
    finds: [['well', 3], ['lamp', 3], ['jizo', 2], ['scarecrow', 2], ['bench', 2], ['stall', 1], ['torii', 1], ['ema', 1], ['rice*', 4], ['water*', 3], ['pier', 3]] },
  sakura: { name: '櫻花核心', isle: '櫻花島', price: 350, blurb: '滿開的櫻花、紫陽花和茶屋，會吸引花匠與茶師', empty: .36, find: .14,
    nature: [['sakura', 14], ['flower', 12], ['hydrangea', 5], ['camellia', 5], ['wisteria', 3], ['iris', 3], ['tree', 2], ['willow', 3], ['lavender', 3]],
    finds: [['bench', 3], ['ema', 2], ['windbell', 2], ['lamp', 2], ['teahouse', 1], ['water*', 3], ['pier', 1]] },
  paddy: { name: '稻穗核心', isle: '稻穗島', price: 350, blurb: '一整片梯田、稻草人與水車，農夫最愛', empty: .3, find: .16,
    nature: [['rice*', 18], ['pine', 4], ['tree', 4], ['flower', 3], ['rock', 2]],
    finds: [['scarecrow', 4], ['well', 3], ['jizo', 2], ['waterwheel', 1], ['water*', 4], ['pier', 2], ['windmill', .8], ['sunflower', 3]] },
  tide: { name: '潮汐核心', isle: '潮汐島', price: 350, blurb: '潮池、礁岩和碼頭，漁夫會搬來', empty: .38, find: .2,
    nature: [['water*', 8], ['rock', 9], ['pine', 8], ['flower', 3], ['reeds', 5]],
    finds: [['pier', 9], ['well', 2], ['lamp', 2], ['stall', 1], ['waterwheel', 1]] },
  bamboo: { name: '竹林核心', isle: '竹林島', price: 350, blurb: '幽深竹林、石燈籠與枯山水，修行僧會來', empty: .3, find: .14,
    nature: [['bamboo', 18], ['pine', 5], ['rock', 5], ['flower', 2]],
    finds: [['lamp', 4], ['jizo', 3], ['zen', 2], ['basin', 2], ['bell', 1], ['takeakari', 3]] },
  festival: { name: '祭典核心', isle: '祭典島', price: 450, blurb: '提燈、屋台與篝火，熱鬧到商人和孩子都想住', empty: .36, find: .42,
    nature: [['tree', 5], ['flower', 5], ['sakura', 3]],
    finds: [['chochin', 5], ['stall', 4], ['jflantern', 4], ['bonfire', 2], ['maneki', 2], ['daruma', 2], ['tanuki', 2], ['ramen', 3], ['koinobori', 2], ['taiko', 2], ['takeakari', 2]] },
  ember: { name: '熔岩核心', isle: '溫泉火山島', price: 500, blurb: '黑色熔岩地、礁岩與露天溫泉，湯守和石匠會來', empty: .4, find: .22,
    nature: [['rock', 14], ['pine', 5], ['camellia', 2]],
    finds: [['onsen', 4], ['ashiyu', 3], ['yuya', 1], ['lamp', 2], ['jizo', 1]] },
  snow: { name: '雪國核心', isle: '雪國島', price: 500, blurb: '終年積雪，黑松、山茶花與雪人', empty: .4, find: .18,
    nature: [['pine', 14], ['camellia', 6], ['rock', 4], ['tree', 2]],
    finds: [['snowman', 4], ['lamp', 3], ['well', 2], ['jizo', 2], ['bonfire', 2], ['kadomatsu', 2], ['kagamimochi', 1]] },
  neon: { name: '霓虹核心', isle: '霓虹島', price: 600, blurb: '金屬地板與投影植物的未來小島，機工會來', empty: .36, find: .2,
    nature: [['holotree', 10], ['holoflower', 10], ['rock', 3]],
    finds: [['holosign', 4], ['lamp', 3], ['cybershop', 1], ['cybercity', 1], ['vending', 3], ['busstop', 2]] },
  // v212 貓島: catTower and fishRack only ever grow here; isle2.js keeps the cats themselves.
  cat: { name: '貓島核心', isle: '貓島', price: 450, blurb: '漁村風的小島，到處是曬太陽的貓咪；漁夫、商人和孩子會搬來', empty: .38, find: .34,
    nature: [['flower', 7], ['tree', 5], ['reeds', 4], ['rock', 4], ['pine', 3], ['cosmos', 3], ['water*', 3]],
    finds: [['catTower', 5], ['fishRack', 5], ['pier', 5], ['maneki', 3], ['bench', 3], ['stall', 2], ['lamp', 2], ['well', 1], ['daruma', 1]] },
  // v215 主題小島. Each has scenery of its own (ISLAND_ONLY) and one small trait that isle2.js reads:
  // mood (islanders' mood), lost (how often they get lost), fest (festival chance %), pray (extra faith per worship),
  // wish (extra faith for a granted wish), yokai (tengu and kappa visit more, and bring gifts more), grow (extra land a day), nofamine.
  mushroom: { name: '蘑菇核心', isle: '蘑菇迷幻島', price: 500, blurb: '會發光的巨大蘑菇與妖精環；孢子讓島民飄飄然（心情 +8），但也更容易在霧裡迷路', empty: .3, find: .36, mood: 8, lost: 2.5,
    nature: [['shroomCluster', 14], ['flower', 4], ['tree', 3], ['rock', 3], ['reeds', 2], ['water*', 2]],
    finds: [['shroomGiant', 7], ['fairyRing', 4], ['shroomHouse', 3], ['lamp', 1], ['well', 1], ['bench', 1]] },
  candy: { name: '糖果核心', isle: '糖果島', price: 500, blurb: '棒棒糖、棉花糖樹和杯子蛋糕的甜點小島，孩子最愛，祭典也辦得特別勤', empty: .34, find: .4, fest: 12,
    nature: [['candyTree', 10], ['gumdrops', 8], ['flower', 4], ['sakura', 2]],
    finds: [['lollipop', 7], ['cupcake', 5], ['candycane', 4], ['giftbox', 3], ['stall', 2], ['daruma', 1], ['maneki', 1], ['bench', 1]] },
  crystal: { name: '水晶核心', isle: '水晶島', price: 550, blurb: '閃著微光的水晶簇與晶洞，石匠和機工會來；島民每次參拜多帶 1 點信仰值', empty: .36, find: .3, pray: 1,
    nature: [['crystal', 12], ['rock', 8], ['pine', 3], ['water*', 2]],
    finds: [['crystalSpire', 6], ['geode', 4], ['lamp', 2], ['jizo', 2], ['zen', 1]] },
  starry: { name: '星雲核心', isle: '星雲島', price: 600, blurb: '深藍夜色的小島，有星燈、月石與望遠鏡；在這裡實現的心願多回贈 5 點信仰值', empty: .38, find: .34, wish: 5,
    nature: [['cloudPuff', 8], ['pine', 5], ['flower', 4], ['rock', 3], ['lavender', 3]],
    finds: [['starLamp', 7], ['moonStone', 4], ['telescope', 3], ['ema', 2], ['bell', 1], ['bench', 1], ['torii', 1]] },
  yokai: { name: '百鬼核心', isle: '百鬼夜行島', price: 550, blurb: '枯樹、鬼火與小祠的妖怪小島；天狗與河童特別愛來，不過牠們送禮物回來的機會也高', empty: .36, find: .34, yokai: 3,
    nature: [['deadTree', 9], ['reeds', 5], ['rock', 5], ['bamboo', 4], ['camellia', 2]],
    finds: [['wisp', 7], ['hokora', 5], ['ghostLantern', 5], ['jizo', 3], ['well', 2], ['torii', 1], ['fox', 1]] },
  oasis: { name: '綠洲核心', isle: '沙漠綠洲島', price: 500, blurb: '金色沙地、仙人掌與椰子樹圍著泉水，商隊帳篷會吸引商人；島嶼每天多長 1 格', empty: .42, find: .3, grow: 1,
    nature: [['cactus', 10], ['palm', 7], ['rock', 5], ['water*', 5]],
    finds: [['tent', 6], ['jars', 5], ['well', 3], ['stall', 2], ['bench', 1], ['lamp', 1]] },
  coral: { name: '珊瑚核心', isle: '珊瑚礁島', price: 500, blurb: '白沙、珊瑚與大貝殼的淺海小島，漁夫和湯守會來；魚獲豐富，不會鬧饑荒', empty: .36, find: .3, nofamine: true,
    nature: [['coral', 11], ['water*', 8], ['seaGrass', 6], ['rock', 3], ['reeds', 2]],
    finds: [['shell', 6], ['starfish', 5], ['pier', 5], ['lamp', 1], ['bench', 1], ['well', 1]] },
  divine: { name: '神域核心', isle: '神域島', price: 0, blurb: '只有主神培養才孵得出來：鳥居、狛犬與主神限定的神物', empty: .34, find: .3,
    nature: [['tree', 6], ['sakura', 4], ['flower', 5], ['rock', 3], ['kamiSapling', 1]],
    finds: [['torii', 4], ['komainu', 3], ['fox', 3], ['basin', 2], ['saisen', 2], ['bell', 2], ['kagura', 1], ['kamiLantern', 1], ['kamiDeer', .6], ['kamiTree', .4], ['shimenawa', 2], ['omamori', 2], ['ryubasin', 2], ['shinme', .5], ['senbon', .5]] },
};
// Scenery that only ever grows on a themed island: never a block in the bag.
export const ISLAND_ONLY = new Set(['catTower', 'fishRack', 'shroomCluster', 'shroomGiant', 'fairyRing', 'shroomHouse', 'candyTree', 'gumdrops', 'lollipop', 'cupcake', 'crystal', 'crystalSpire', 'geode',
  'cloudPuff', 'starLamp', 'moonStone', 'telescope', 'deadTree', 'wisp', 'hokora', 'ghostLantern', 'cactus', 'palm', 'tent', 'jars', 'coral', 'seaGrass', 'shell', 'starfish']);
// v216: only these four are sold in the shop. Every other core has to be raised from an unknown core by a deity.
export const SHOP_CORES = ['meadow', 'sakura', 'paddy', 'tide'];
// Every block a core grows by itself: what a new core may clear away when it reshapes an island.
export const NATURAL = new Set(Object.values(CORES).flatMap(c => [...c.nature, ...c.finds].map(([k]) => k).filter(k => !k.endsWith('*'))));
export const UNKNOWN_PRICE = 200, SHARDS_PER_CORE = 10, EGG_SLOTS = 3, EGG_HOURS = 20, CARE_PER_BLOCK = .04;
// Which cores each side of a deity's personality tends to hatch.
const HATCH = {
  nature: { meadow: 1, sakura: 1, bamboo: 3, mushroom: 3 }, festive: { festival: 4, candy: 3, sakura: 1 }, solemn: { bamboo: 2, snow: 2, starry: 2, yokai: 2, divine: 1 },
  water: { tide: 1, paddy: 1, cat: 2, coral: 3, oasis: 2 }, stone: { ember: 3, snow: 2, crystal: 3, oasis: 1 }, playful: { festival: 2, cat: 3, candy: 2, mushroom: 2, yokai: 2 }, tech: { neon: 4, crystal: 2, starry: 2 },
};
const DIVINE_EGG = [3, 5, 9, 14, 20];

// price is 0 for cores the shop does not sell; hatch lists the deity personalities that tend to raise that core.
export function catalog() { return Object.entries(CORES).map(([k, c]) => ({ k, name: c.name, isle: c.isle, price: SHOP_CORES.includes(k) ? c.price : 0, blurb: c.blurb, hatch: Object.keys(HATCH).filter(t => HATCH[t][k]) })); }
function owned(p) { return p.cores ||= {}; }
export function give(p, k, n = 1) { const o = owned(p); o[k] = (o[k] || 0) + n; }
export function take(p, k) { const o = owned(p); C.ensure((o[k] || 0) > 0, '背包裡沒有「' + (CORES[k]?.name || k) + '」'); o[k]--; if (!o[k]) delete o[k]; }

export function buy(p, k) {
  if (k === 'unknown') { C.ensure(p.faith >= UNKNOWN_PRICE, '需要 ' + UNKNOWN_PRICE + ' 信仰值'); p.faith -= UNKNOWN_PRICE; p.coreUnknown = (p.coreUnknown || 0) + 1; return { core: 'unknown', price: UNKNOWN_PRICE }; }
  C.ensure(SHOP_CORES.includes(k), '商店沒有這種核心');
  const price = CORES[k].price; C.ensure(p.faith >= price, '需要 ' + price + ' 信仰值');
  p.faith -= price; give(p, k); return { core: k, price };
}
export function redeem(p) {
  p.shards ||= { staff: 0, pet: 0 };
  C.ensure((p.shards.core || 0) >= SHARDS_PER_CORE, '核心碎片需要 ' + SHARDS_PER_CORE + ' 片');
  p.shards = { ...p.shards, core: p.shards.core - SHARDS_PER_CORE }; p.coreUnknown = (p.coreUnknown || 0) + 1;
  return { unknown: p.coreUnknown };
}

// Unknown cores are left with a shrine's deity. They hatch after about a day; offerings to that deity speed it up,
// and a stronger deity works faster. What hatches follows the deity's personality.
function eggProgress(e, p, now) {
  const lv = D.level(p.faith || 0), hours = EGG_HOURS * (1 - (lv - 1) * .08);
  return Math.min(1, Math.max(0, (now - e.at) / (hours * HOUR) + (e.care || 0)));
}
export function entrust(p, i, now, rnd) {
  C.ensure(p.island && Number.isInteger(i) && p.island.tiles[i]?.o === 'shrine', '請選擇自己的神社');
  C.ensure((p.coreUnknown || 0) > 0, '背包裡沒有未知核心');
  p.coreEggs ||= []; C.ensure(p.coreEggs.length < EGG_SLOTS, '主神們一次最多培養 ' + EGG_SLOTS + ' 個核心');
  const shrine = p.island.tiles[i].lore?.name || '神社';
  p.coreUnknown--; const e = { id: 'e' + rnd.hex(4), i, shrine, at: now, care: 0 }; p.coreEggs.push(e);
  return { id: e.id, shrine };
}
// Offering blocks to a deity also tends the cores it is raising.
export function care(p, i, n) { for (const e of p.coreEggs || []) if (e.i === i) e.care = Math.min(.6, (e.care || 0) + n * CARE_PER_BLOCK); }
export function hatch(p, id, now, rnd) {
  const e = (p.coreEggs || []).find(x => x.id === id); C.ensure(e, '找不到這個核心');
  C.ensure(eggProgress(e, p, now) >= 1, '主神還在培養這個核心');
  const prof = D.profile(p, e.i), w = {};
  for (const [t, v] of Object.entries(prof.taste)) for (const [k, m] of Object.entries(HATCH[t] || {})) if (k !== 'divine') w[k] = (w[k] || 0) + (Math.max(0, v) + 1) * m;
  const divineChance = DIVINE_EGG[prof.level - 1] + (prof.trait === 'solemn' ? 6 : 0) + Math.max(0, Math.round((prof.mood || 0) * 2));
  let k;
  if (rnd.int(0, 100) < divineChance) k = 'divine';
  else { const list = Object.entries(w); let x = rnd.int(0, 1000000) / 1000000 * list.reduce((n, [, v]) => n + v, 0); k = list[0][0]; for (const [kk, v] of list) { x -= v; if (x < 0) { k = kk; break; } } }
  p.coreEggs = p.coreEggs.filter(x => x !== e); give(p, k);
  return { core: k, name: CORES[k].name, shrine: e.shrine, persona: prof.persona };
}
export function view(p, now) {
  return {
    cores: { owned: { ...(p.cores || {}) }, unknown: p.coreUnknown || 0, shards: p.shards?.core || 0, shardsNeed: SHARDS_PER_CORE, unknownPrice: UNKNOWN_PRICE, slots: EGG_SLOTS,
      eggs: (p.coreEggs || []).map(e => ({ id: e.id, i: e.i, shrine: e.shrine, at: e.at, progress: Math.round(eggProgress(e, p, now) * 1000) / 1000 })), catalog: catalog() },
  };
}
