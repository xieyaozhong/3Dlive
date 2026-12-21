// v291 本島專屬核心: every shrine island is born with a core of its own kind, matched to how it was generated —
// a forest island has a 森林核心, a Jiufen hill town a 山城核心, a sky island a 雲海核心. It never goes in the bag and
// costs nothing: install it on the shrine island's coast and the new land grows the island's own scenery.
// Exotic realms grow their own trees, rocks and flowers (variants 81/82/83, as their gold dressing does).
export const HOME_CORES = {
  hForest: { name: '森林核心', isle: '神木森林', blurb: '杉木、苔石與路旁小祠，新陸地是一片幽深的森林', col: 0x6fe39a, empty: .28, find: .16,
    nature: [['tree', 14], ['pine', 8], ['mossStone', 6], ['bamboo', 4], ['flower', 4], ['maple', 3], ['ginkgo', 2], ['hydrangea', 2], ['stepStones', 2]],
    finds: [['hokora', 3], ['lamp', 3], ['jizo', 2], ['fox', 1], ['bench', 1], ['well', 1], ['kamiSapling', .4], ['pier', 2]] },
  hMountain: { name: '山岳核心', isle: '山岳靈峰', blurb: '黑松、岩塊與石階，新陸地是山腳下的岩岸', col: 0xb7c9a8, empty: .3, find: .16,
    nature: [['pine', 12], ['rock', 10], ['mossStone', 5], ['maple', 4], ['camellia', 2], ['path*', 3]],
    finds: [['lamp', 3], ['jizo', 2], ['hokora', 2], ['stepStones', 2], ['bell', .8], ['torii', .8], ['teaBush', 1], ['pier', 1]] },
  hRice: { name: '稻荷核心', isle: '稻荷田', blurb: '稻田、稻草人與狐狸，新陸地會長出金黃的稻穗', col: 0xf5c84f, empty: .26, find: .18,
    nature: [['rice*', 14], ['flower', 3], ['pine', 3], ['tree', 3], ['cosmos', 3]],
    finds: [['scarecrow', 4], ['fox', 3], ['torii', 2], ['well', 2], ['waterwheel', 1], ['jizo', 1], ['sakeBarrels', 1], ['senbon', .4], ['pier', 1]] },
  hJiufen: { name: '山城核心', isle: '九份山城', blurb: '老屋、紅燈籠與小吃攤，新陸地會長成九份的老街', col: 0xff8a5c, empty: .26, find: .46,
    nature: [['path*', 6], ['tree', 3], ['flower', 3], ['camellia', 2]],
    finds: [['jfhouse', 6], ['jflantern', 5], ['jfstall', 3], ['chochin', 3], ['teahouse', 1], ['lamp', 2]] },
  hKirizaka: { name: '霧燈核心', isle: '霧燈坂', blurb: '霧中的燈籠坂道與茶樓，夜裡會有天燈升起', col: 0xffb36b, empty: .28, find: .46,
    nature: [['path*', 6], ['pine', 2], ['tree', 2], ['flower', 2]],
    finds: [['jflantern', 7], ['jfhouse', 4], ['chochin', 3], ['teahouse', 2], ['redLantern', 2], ['skyLantern', 1.5], ['jfstall', 1.5]] },
  hUrban: { name: '都會核心', isle: '都會街區', blurb: '樓房、商店與公車站，新陸地會長成熱鬧的街區', col: 0xffd27a, empty: .22, find: .5,
    nature: [['path*', 8], ['sakura', 4], ['tree', 4], ['flower', 4]],
    finds: [['city', 4], ['shop', 3], ['vending', 3], ['lamp', 3], ['busstop', 2], ['postbox', 2], ['bench', 2], ['cafe', 1], ['flowerShop', 1], ['bookshop', .6], ['fountain', .6]] },
  hCyber: { name: '賽博核心', isle: '賽博街區', blurb: '霓虹樓房與投影植物，幾乎看不到真正的草木', col: 0xd77dff, empty: .26, find: .4,
    nature: [['holotree', 10], ['holoflower', 10], ['path*', 5]],
    finds: [['holosign', 4], ['vending', 3], ['cybercity', 2], ['cybershop', 2], ['lamp', 2], ['busstop', 1]] },
  hPeaks: { name: '群峰核心', isle: '群峰絕壁', blurb: '嶙峋的岩塊與崖松，新陸地是險峻的岩岸', col: 0x9fb8d8, empty: .3, find: .14,
    nature: [['rock', 12], ['pine', 10], ['mossStone', 4], ['path*', 2]],
    finds: [['lamp', 2], ['hokora', 2], ['stepStones', 2], ['jizo', 1], ['bell', .8], ['torii', .8]] },
  hVolcano: { name: '火山核心', isle: '火山溫泉', blurb: '熔岩石、山茶花與冒著熱氣的溫泉', col: 0xff6a3a, empty: .32, find: .24,
    nature: [['rock', 14], ['pine', 4], ['camellia', 2], ['path*', 3]],
    finds: [['onsen', 4], ['ashiyu', 3], ['bonfire', 2], ['lamp', 2], ['yuya', 1], ['jizo', 1]] },
  hSeabed: { name: '龍宮核心', isle: '龍宮外海', blurb: '礁岩、潮池與碼頭，讓龍宮上方的登陸小島長大', col: 0x5fd8ff, empty: .34, find: .2,
    nature: [['rock', 8], ['water*', 6], ['reeds', 6], ['pine', 2], ['flower', 2]],
    finds: [['pier', 6], ['lamp', 3], ['ryubasin', 1], ['lighthouse', .4], ['mermaidPearl', .4]] },
  hSky: { name: '雲海核心', isle: '雲海浮島', blurb: '雲朵、花海與小鳥居，浮島的邊緣會長出新的花地', col: 0xeaf6ff, empty: .3, find: .2,
    nature: [['flower', 8], ['sakura', 6], ['kamiCloud', 5], ['tree', 3], ['pine', 3]],
    finds: [['lamp', 3], ['torii', 2], ['windbell', 2], ['bench', 1], ['hotAirBalloon', .4]] },
  hCosmos: { name: '星海核心', isle: '星海浮岩', blurb: '星光岩塊與螢光，浮岩會慢慢往星海長出去', col: 0x8fa8ff, empty: .34, find: .2, variant: true,
    nature: [['rock', 10], ['flower', 4], ['firefly', 4]],
    finds: [['lamp', 5], ['firefly', 3], ['bench', 1]] },
  hAlien: { name: '異星核心', isle: '異星隕坑', blurb: '發光的異星植物與隕石，隕坑外會長出新的台地', col: 0x7dffb0, empty: .3, find: .2, variant: true,
    nature: [['flower', 7], ['rock', 8], ['firefly', 5]],
    finds: [['lamp', 4], ['firefly', 3]] },
  hMoai: { name: '摩艾核心', isle: '復活節島', blurb: '摩艾海岸的草坡、岩塊與篝火', col: 0xe8b07a, empty: .3, find: .16, variant: true,
    nature: [['flower', 8], ['rock', 6], ['tree', 3], ['palmTree', 3]],
    finds: [['bonfire', 2], ['pier', 3], ['lamp', 2], ['stepStones', 1]] },
  hOlympus: { name: '奧林帕斯核心', isle: '奧林帕斯山', blurb: '橄欖樹、白石與噴泉，眾神山腳下的花園', col: 0xfff0b0, empty: .28, find: .16, variant: true,
    nature: [['flower', 8], ['tree', 6], ['rock', 3]],
    finds: [['bench', 2], ['lamp', 2], ['fountain', 1], ['gazebo', .6]] },
  hNordic: { name: '北境核心', isle: '北境峽灣', blurb: '杉林、岩塊與篝火，峽灣邊的維京小村', col: 0xa8d8ff, empty: .28, find: .18, variant: true,
    nature: [['tree', 10], ['rock', 4], ['flower', 3], ['pine', 3]],
    finds: [['bonfire', 3], ['pier', 2], ['lamp', 2], ['well', 1], ['sakeBarrels', 1]] },
  hFormosa: { name: '福爾摩沙核心', isle: '福爾摩沙', blurb: '榕樹、紅燈籠與廟口小吃攤', col: 0xff7a6a, empty: .26, find: .34, variant: true,
    nature: [['tree', 7], ['flower', 8]],
    finds: [['redLantern', 3], ['chochin', 2], ['jfstall', 2], ['bench', 2], ['sausageCart', 1], ['lionStatue', .5]] },
  hAegean: { name: '愛琴核心', isle: '愛琴海', blurb: '白崖、橄欖與花叢，面向蔚藍海灣', col: 0x7fc4ff, empty: .3, find: .16, variant: true,
    nature: [['flower', 8], ['tree', 3], ['rock', 3]],
    finds: [['bench', 2], ['lamp', 2], ['pier', 2], ['fountain', .8]] },
  hDesert: { name: '金砂核心', isle: '金砂沙漠', blurb: '沙岩、仙人掌與椰棗樹圍著的小綠洲', col: 0xf2c66b, empty: .34, find: .18, variant: true,
    nature: [['flower', 6], ['rock', 5], ['cactus', 6], ['palmTree', 5], ['water*', 2]],
    finds: [['well', 2], ['lamp', 2], ['sakeBarrels', 1], ['stall', 1]] },
  hJungle: { name: '雨林核心', isle: '翡翠雨林', blurb: '茂密的雨林、花叢與溪流', col: 0x5fe07a, empty: .24, find: .14, variant: true,
    nature: [['tree', 12], ['flower', 8], ['rock', 2], ['water*', 2]],
    finds: [['lamp', 2], ['stepStones', 2], ['hokora', 1], ['waterwheel', .6], ['treehouse', .4]] },
  hAstral: { name: '星晶核心', isle: '星晶高地', blurb: '星晶岩、螢光與薰衣草的高地', col: 0xb89cff, empty: .3, find: .18, variant: true,
    nature: [['rock', 6], ['firefly', 5], ['flower', 3], ['lavender', 2]],
    finds: [['lamp', 4], ['bench', 1], ['bell', 1]] },
};
const REALM = { rapanui: 'hMoai', olympus: 'hOlympus', nordic: 'hNordic', formosa: 'hFormosa', aegean: 'hAegean', desert: 'hDesert', rainforest: 'hJungle', astral: 'hAstral',
  seabed: 'hSeabed', sky: 'hSky', cosmos: 'hCosmos', alien: 'hAlien' };
const THEME = { forest: 'hForest', mountain: 'hMountain', rice: 'hRice', peaks: 'hPeaks', volcano: 'hVolcano' };

function mainFamily(island) {
  let best = null, size = -1;
  for (const a of island?.tiles || []) if (a?.o === 'shrine' && a.complex?.family && (a.complex.size || 0) > size) { best = a.complex.family; size = a.complex.size || 0; }
  return best;
}
// The core that belongs to this shrine island.
export function homeKind(island) {
  if (!island) return 'hForest';
  if (REALM[island.terrain]) return REALM[island.terrain];
  if (island.theme === 'stellar') return 'hCosmos';
  if (REALM[island.theme]) return REALM[island.theme];
  const fam = mainFamily(island);
  if (island.theme === 'jiufen') return fam === 'kirizaka' ? 'hKirizaka' : 'hJiufen';
  if (island.theme === 'city') return fam === 'cyber' ? 'hCyber' : 'hUrban';
  if (THEME[island.theme]) return THEME[island.theme];
  if (fam === 'volcano') return 'hVolcano';
  return 'hForest';
}
export const isHome = k => Object.hasOwn(HOME_CORES, k);
export const homeNames = () => Object.fromEntries(Object.entries(HOME_CORES).map(([k, c]) => [k, { name: c.name, isle: c.isle }]));
