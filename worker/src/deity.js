// v200 主神: offerings to a shrine's enshrined deity, and island chores (draining puddles, sweeping leaves, lighting lanterns).
// The deity's personality and tastes grow out of the blocks it receives. All rewards and limits are decided here.
import * as C from './core.js';

export const TRAITS = { nature: '草木', festive: '祭典', solemn: '莊嚴', water: '清水', stone: '山石', playful: '玩心', tech: '科技' };
const TRAIT_ITEMS = {
  nature: ['novaGarden', 'taleTake', 'taleHana', 'swingPlank', 'swingVine', 'swingNest', 'swingSakura', 'boardwalk', 'mossCarpet', 'petalPath', 'banana', 'peonyBed', 'spiderLily', 'osmanthus', 'melonPatch', 'strawberryBed', 'cabbagePatch', 'grapeArbor', 'roseArch', 'bougainWall', 'tungTree', 'haystack', 'hammock', 'persimmonRack', 'campTent', 'granary', 'worldTree', 'mochiBana', 'nandina', 'narcissus', 'snowCrocus', 'woodPile', 'birdHouse', 'flowerBarrow', 'umeTree', 'tulipBed', 'azalea', 'morningGlory', 'bambooFence', 'pampas', 'appleTree', 'orangeTree', 'palmTree', 'cactus', 'teaBush', 'flowerShop', 'beehive', 'greenhouse', 'treehouse', 'sakuraGiant', 'tree', 'bamboo', 'flower', 'sakura', 'maple', 'hydrangea', 'pine', 'iris', 'camellia', 'wisteria', 'firefly', 'grass', 'rice', 'kamiSapling', 'kamiTree', 'ginkgo', 'willow', 'sunflower', 'lavender', 'reeds', 'cosmos'],
  water: ['kingyoMoon','inariBasin','taleRyomon','taleRyugu', 'taleTama', 'taleIssun', 'beastDragon', 'swingCloud', 'whaleFount', 'mermaidHarp', 'octoPots', 'fishTank', 'livePond', 'fishShop', 'whiteSand', 'lotusJar', 'suikinkutsu', 'dyeHouse', 'floatFalls', 'kamakura', 'takarabune', 'iceFishing', 'chimeArch', 'auroraLake', 'starWhale', 'songkranBowl', 'shishiodoshi', 'lighthouse', 'fountain', 'dragonGate', 'dragonPillar', 'mermaidPearl', 'water', 'basin', 'well', 'pier', 'waterwheel', 'onsen', 'ashiyu', 'kappaSpring', 'kamiOrb', 'kamiKoi', 'lotus', 'ryubasin'],
  stone: ['taleJizo', 'beastTiger', 'beastTurtle', 'brickPath', 'tilePath', 'powerStone', 'pottKiln', 'hatsuhi', 'fujiDream', 'clayPots', 'sundial', 'sandPagoda', 'pilgrimStone', 'mossStone', 'stepStones', 'raise', 'path', 'rock', 'stonewall', 'jizo', 'komainu', 'zen', 'castle', 'kamiIwakura', 'shimenawa'],
  solemn: ['inariEma','inariLamp','inariNine','taleTanabata', 'taleTsuru', 'beastKirin', 'swingTorii', 'swingMoon', 'gyotaku', 'bonsaiStand', 'archeryRange', 'chinowa', 'moonRabbits', 'threeCrow', 'whiteSnake', 'moonPalace', 'hamaya', 'omikujiRack', 'kakizome', 'iwaiFan', 'joyaBell', 'goldGoat', 'asahiTorii', 'skyAltar', 'risshunFuda', 'goshuinDesk', 'yukimi', 'hokora', 'gazebo', 'bookshop', 'goldenPavilion', 'moonGate', 'cloudTorii', 'fukumame', 'shimekazari', 'lamp', 'torii', 'saisen', 'ema', 'bell', 'pagoda', 'kagura', 'teahouse', 'kamiGohei', 'kamiToriiLight', 'kamiCloud', 'omamori', 'senbon', 'shinme'],
  festive: ['kingyoBells','kingyoGate','taleKitsune', 'taleChagama', 'beastBird', 'swingShip', 'postOffice', 'tairyo', 'umbrellaYard', 'nobori', 'goldMikoshi', 'tofuShop', 'iceParlor', 'oldCinema', 'otoshidama', 'nyChochin', 'osechi', 'zoni', 'fukuBag', 'usuKine', 'shishimai', 'amazakeCart', 'kobanChest', 'hanabiStage', 'senbazuru', 'bunting', 'odenCart', 'hinaStand', 'cloudHorse', 'seijinArch', 'vowLanterns', 'pumpkinPatch', 'sakeBarrels', 'sweetsShop', 'kite', 'dragonBoat', 'waterLantern', 'mooncake', 'sausageCart', 'jfstall', 'balloonBunch', 'redLantern', 'springCouplet', 'firecracker', 'lionStatue', 'rabbitLantern', 'skyLantern', 'etoGoat', 'chochin', 'stall', 'bonfire', 'jflantern', 'jfhouse', 'yuya', 'xmastree', 'giftbox', 'candycane', 'xtree_snow', 'xtree_pink', 'xtree_gold', 'xtree_shrine', 'xtree_giant', 'xwreath', 'xsleigh', 'xgingerbread', 'xarch', 'xglobe', 'xcandle', 'xsanta', 'kamiLantern', 'kamiPhoenix', 'taiko', 'ramen', 'kadomatsu', 'kagamimochi', 'takeakari', 'koinobori'],
  playful: ['kingyoStand', 'taleMomo', 'swingTyre', 'swingBamboo', 'swingDuo', 'swingPaw', 'sharkJaw', 'netRack', 'tackleShop', 'bicycle', 'picnicSpread', 'dogHouse', 'sandbox', 'weathercock', 'easel', 'laundry', 'catCastle', 'seesaw', 'slidePark', 'streetPiano', 'bakery', 'nyKoma', 'fukuwarai', 'karuta', 'kotatsu', 'yukiUsagi', 'pinwheelRow', 'rickshaw', 'hanamiMat', 'heartEma', 'mushroomRing', 'swing', 'cafe', 'carousel', 'ferrisWheel', 'hotAirBalloon', 'marbleBoard', 'fairBear', 'oniMask', 'hagoita', 'takoage', 'fox', 'daruma', 'tanuki', 'maneki', 'scarecrow', 'windbell', 'bench', 'snowman', 'reindeer', 'xpenguin', 'tenguFan', 'kamiFox', 'kamiDeer', 'windmill', 'postbox'],
  tech: ['novaGlass','novaArch','novaOrrery', 'swingGalaxy', 'starPath', 'phoneBooth', 'gramophone', 'barberShop', 'cableCar', 'timeGlass', 'musicBox', 'observatory', 'steamLoco', 'clockTower', 'crystalShrine', 'armillary', 'city', 'cybercity', 'shop', 'cybershop', 'holotree', 'holoflower', 'holosign', 'kamiHalo', 'vending', 'busstop', 'giftCube', 'giftGate', 'giftWard'],
};
export const TRAIT_SETS = TRAIT_ITEMS;
const TRAIT_OF = Object.fromEntries(Object.entries(TRAIT_ITEMS).flatMap(([t, list]) => list.map(k => [k, t])));
export const EXCLUSIVE = { nature: 'kamiSapling', festive: 'kamiLantern', solemn: 'kamiGohei', water: 'kamiOrb', stone: 'kamiIwakura', playful: 'kamiFox', tech: 'kamiHalo' };
export const BAD = ['kareeda', 'yabureChochin'];
// v203: blocks that only a deity can make. They appear among generated blocks from 神威 Lv3 up.
export const DIVINE = ['kamiDeer', 'kamiToriiLight', 'kamiKoi', 'kamiTree', 'kamiPhoenix', 'kamiCloud'];
const DIVINE_CHANCE = [0, 0, 4, 8, 14];
const OPPOSITE = { nature: 'tech', tech: 'nature', festive: 'solemn', solemn: 'festive', water: 'stone', stone: 'water', playful: 'solemn' };
export const PERSONA = { nature: '溫柔的森羅之神', festive: '愛熱鬧的祭典之神', solemn: '莊嚴的古老之神', water: '沉靜的水鏡之神', stone: '固執的磐石之神', playful: '頑皮的童心之神', tech: '好奇的新時代之神' };
const TYPE_TASTE = { forest: { nature: 3 }, rice: { nature: 2, festive: 1 }, water: { water: 3 }, sea: { water: 2, playful: 1 }, mountain: { stone: 3 }, plain: { solemn: 3 } };
const FAMILY_TASTE = { kirizaka: { festive: 1, solemn: 1, stone: 1 }, moai: { stone: 2, solemn: 1 }, olympus: { solemn: 2, stone: 1 }, valhalla: { festive: 1, solemn: 1, stone: 1 }, taiwanTemple: { festive: 2, water: 1 }, alien: { tech: 2, playful: 1 }, stellar: { tech: 2, solemn: 1 }, tenmangu: { solemn: 2, nature: 1 }, hachiman: { solemn: 2, stone: 1 }, onbashira: { nature: 2, stone: 1 }, sengen: { stone: 2, nature: 1 }, benten: { water: 2, festive: 1 }, ebisu: { playful: 2, water: 1 }, tanabata: { festive: 2, playful: 1 }, ookami: { stone: 1, nature: 2 }, cyber: { tech: 3 }, urban: { festive: 2, tech: 1 }, royal: { solemn: 2, festive: 1 }, volcano: { stone: 2, festive: 1 }, sky: { playful: 2, solemn: 1 }, jiufen: { festive: 2, stone: 1 }, inari: { playful: 2, nature: 1 }, lanternFair: { festive: 3 }, foxGates: { playful: 2, festive: 1 } };
// v320: a deity the player invited keeps its own nature wherever it lives; the taste of the shrine it moves into does not matter.
const KAMI_TASTE = { sea: { water: 2, playful: 1 }, water: { water: 3 }, mountain: { stone: 3 }, forest: { nature: 3 }, rice: { nature: 2, festive: 1 }, harvest: { festive: 2, nature: 1 }, plain: { solemn: 3 }, trade: { festive: 2, playful: 1 }, royalGuardian: { solemn: 2, stone: 1 }, cityGuard: { tech: 2, solemn: 1 }, net: { tech: 3 }, skyTransit: { playful: 2, tech: 1 }, raijin: { festive: 2, tech: 1 }, makemake: { stone: 2, solemn: 1 }, zeus: { solemn: 2, stone: 1 }, odin: { solemn: 2, festive: 1 }, mazu: { water: 2, festive: 1 }, raihoushin: { tech: 2, playful: 1 }, hoshiwatari: { tech: 2, solemn: 1 }, kiritomoshi: { festive: 2, stone: 1 }, tenjin: { solemn: 2, nature: 1 }, hachimanGod: { solemn: 2, stone: 1 }, takeminakata: { nature: 2, stone: 1 }, sakuya: { nature: 2, stone: 1 }, benzaiten: { water: 2, festive: 1 }, ebisuGod: { playful: 2, water: 1 }, tanabataGod: { festive: 2, playful: 1 }, makami: { nature: 2, stone: 1 }, sumiyoshi: { water: 2, solemn: 1 }, munakata: { water: 2, nature: 1 }, shiotsuchi: { water: 2, stone: 1 }, takaokami: { water: 2, solemn: 1 }, seoritsu: { water: 3 }, toyouke: { nature: 2, festive: 1 }, ukemochi: { nature: 2, playful: 1 }, iwanaga: { stone: 3 }, shirayama: { stone: 2, nature: 1 }, kayano: { nature: 3 }, itakeru: { nature: 3 }, ubusuna: { solemn: 2, nature: 1 }, uzume: { festive: 3 }, omoikane: { tech: 2, solemn: 1 }, sarutahiko: { playful: 2, stone: 1 }, sukunahikona: { playful: 2, water: 1 } };
// Where the player's dealings with a shrine's deity are kept: by shrine for the one it was made with, by deity for a guest of honour.
export const keyOf = a => a?.lore?.kami ? '@' + a.lore.kami : a?.lore?.name || 'shrine';
export const OFFER_DAILY = 30, GIFT_CAP = 60;
export const CHORES = {
  drain: { name: '排水', faith: 1, cooldown: 0, daily: 30 },
  sweep: { name: '掃落葉', faith: 1, cooldown: 0, daily: 30 },
  light: { name: '點燈', faith: 2, cooldown: 0, daily: 24 },
  bride: { name: '白無垢的祝福', faith: 20, cooldown: 0, daily: 1 }, // v229: greeting the bride who walks in the fog
};
export const LIGHTABLE = new Set(['lamp', 'chochin', 'jflantern', 'kamiLantern', 'bonfire', 'xcandle']);
const TIERS = [[90, 10, 0], [75, 22, 3], [60, 32, 8], [45, 40, 15], [30, 45, 25]];

export function traitOf(item) { return BAD.includes(item) ? 'bad' : TRAIT_OF[item] || 'solemn'; }
function tierOf(item) { if (Object.values(EXCLUSIVE).includes(item) || DIVINE.includes(item) || C.pools.slice(3).some(q => q.items.includes(item))) return 3; for (let t = 2; t >= 0; t--) if (C.pools[t].items.includes(item)) return t; return BAD.includes(item) ? 0 : 1; }
// 神威: the more faith the player holds, the more and rarer the blocks a pleased deity hands back.
export function level(faith) { return faith >= 8000 ? 5 : faith >= 3000 ? 4 : faith >= 1000 ? 3 : faith >= 300 ? 2 : 1; }
function hash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const ALL = Object.keys(TRAIT_OF).filter(k => !k.startsWith('kami') && !C.KEPT.has(k));
const GRADE_OF = item => BAD.includes(item) ? -1 : tierOf(item);
function fresh(a) {
  const taste = Object.fromEntries(Object.keys(TRAITS).map(t => [t, 0])), seed = hash(keyOf(a));
  for (const [t, v] of Object.entries((a.lore?.kami && KAMI_TASTE[a.lore.kami]) || FAMILY_TASTE[a.complex?.family] || TYPE_TASTE[a.lore?.type] || TYPE_TASTE.plain)) taste[t] += v;
  taste[Object.keys(TRAITS)[seed % 7]] += 1;
  const fav = ALL[(seed >>> 3) % ALL.length]; let taboo = ALL[(seed >>> 11) % ALL.length]; if (taboo === fav) taboo = ALL[(ALL.indexOf(fav) + 7) % ALL.length];
  return { taste, mood: 0, offered: 0, fav, taboo, known: [], last: 0 };
}
function deity(p, a) { p.deities ||= {}; const k = keyOf(a); return p.deities[k] ||= fresh(a); }
function ranked(taste) { return Object.entries(taste).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).map(([t]) => t); }
// It dislikes the opposite of its main taste, unless that is still one of its two favourites; then whatever it has had least of.
function dislikeOf(r) { const o = OPPOSITE[r[0]]; return r.slice(0, 2).includes(o) ? r[r.length - 1] : o; }
function reset(p, now) { const d = C.day(now); if (p.offerDay !== d) { p.offerDay = d; p.offerCount = 0; } }
function calm(g, now) { if (g.last && now - g.last > 3600000) g.mood = Math.round(g.mood * Math.pow(.7, Math.min(24, (now - g.last) / 3600000)) * 100) / 100; }
function describe(g, faith, i) {
  const r = ranked(g.taste), dislike = dislikeOf(r), lv = level(faith), [c, rr, e] = TIERS[lv - 1];
  return { i, trait: r[0], persona: PERSONA[r[0]], likes: r.slice(0, 2), dislike, mood: g.mood, offered: g.offered,
    fav: g.known.includes('fav') ? g.fav : null, taboo: g.known.includes('taboo') ? g.taboo : null, level: lv, best: g.best || 0, works: g.works || 0, gift: { count: lv, rare: rr, epic: e, common: c } };
}
// v320: what a deity would be like in this shrine.
export function nature(p, a, id) { const q = { ...a, lore: { ...a.lore, kami: id } }, g = p.deities?.[keyOf(q)] || fresh(q), r = ranked(g.taste); return { trait: r[0], persona: PERSONA[r[0]], likes: r.slice(0, 2), dislike: dislikeOf(r), offered: g.offered || 0 }; }
// v206: what a shrine's deity is like, for raising unknown island cores.
export function profile(p, i) { const a = p.island?.tiles?.[i], g = a ? p.deities?.[keyOf(a)] || fresh(a) : null, r = g ? ranked(g.taste) : ['solemn']; return { taste: g ? { ...g.taste } : {}, trait: r[0], persona: PERSONA[r[0]], level: level(p.faith || 0), mood: g?.mood || 0 }; }
export function view(p, now) {
  const out = {}; reset(p, now);
  for (const i of (p.island ? C.shrineAnchors(p.island) : [])) { const a = p.island.tiles[i], g = p.deities?.[keyOf(a)]; out[i] = describe(g || fresh(a), p.faith || 0, i); }
  return { deities: out, offers: { today: p.offerCount || 0, limit: OFFER_DAILY, traits: TRAIT_SETS, bad: BAD, theme: weekTheme(now) }, chores: choreView(p, now), deityGifts: (p.deityGifts || []).map(({ id, item, grade, i }) => ({ id, item, grade, i })) };
}
// A pleased deity generates blocks: as many as its 神威 level, graded by that level; they wait at the shrine until tapped.
function generate(p, lv, n, i, now, rnd, room, out) {
  const [c, r] = TIERS[lv - 1];
  for (let k = 0; k < n && out.gifts.length < room; k++) {
    let item, grade;
    if (rnd.int(0, 100) < DIVINE_CHANCE[lv - 1]) { item = DIVINE[rnd.int(0, DIVINE.length)]; grade = 3; }
    else { const roll = rnd.int(0, 100); grade = roll < c ? 0 : roll < c + r ? 1 : 2; const list = C.pools[grade].items; item = list[rnd.int(0, list.length)]; }
    out.gifts.push({ id: now.toString(36) + '-' + rnd.int(0, 1e9).toString(36) + '-' + out.gifts.length, item, grade, i, at: now });
  }
}
// v233 供台: blocks stacked on a 5×5 stand, up to 5 high, each resting on the plate or on a block below.
// The page runs the same judgeWork to show completeness while the player builds; this copy decides the reward.
export const WORK_SIZE = 5, WORK_HIGH = 5, WORK_MAX = 30;
export const WORK_GRADES = [['divine', .88], ['fine', .72], ['earnest', .52], ['plain', .32], ['crude', -1]];
export const WORK_BONUS = { divine: { like: 1.4, faith: [8, 4], mood: .6 }, fine: { like: .9, faith: [4, 2], mood: .4 }, earnest: { like: .45, faith: [2, 1], mood: .2 }, plain: { like: 0, faith: [0, 0], mood: 0 }, crude: { like: -.5, faith: [0, 0], mood: -.4 } };
export function judgeWork(build, likes, traitOf) {
  const n = build.length; if (!n) return null;
  const r2 = v => Math.round(v * 100) / 100, at = new Map(), cols = new Map();
  for (const [x, y, z, k] of build) { at.set(x + ',' + y + ',' + z, traitOf(k)); const c = x + ',' + y; cols.set(c, Math.max(cols.get(c) || 0, z + 1)); }
  let h = 0; for (const v of cols.values()) h = Math.max(h, v);
  const seen = new Set(); let big = 0;
  for (const c of cols.keys()) {
    if (seen.has(c)) continue; let m = 0; const st = [c]; seen.add(c);
    while (st.length) { const [x, y] = st.pop().split(',').map(Number); m++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (x + dx) + ',' + (y + dy); if (cols.has(q) && !seen.has(q)) { seen.add(q); st.push(q); } } }
    big = Math.max(big, m);
  }
  let x0 = 99, x1 = -1, y0 = 99, y1 = -1; for (const [x, y] of build) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const mirror = fx => { let shape = 0, same = 0; for (const [x, y, z] of build) { const [mx, my] = fx(x, y), t = at.get(mx + ',' + my + ',' + z); if (t !== undefined) { shape++; if (t === at.get(x + ',' + y + ',' + z)) same++; } } return .6 * shape / n + .4 * same / n; };
  const sym = Math.max(mirror((x, y) => [x0 + x1 - x, y]), mirror((x, y) => [x, y0 + y1 - y]));
  const height = [0, .35, .7, .9, 1][Math.min(h, 5) - 1], top = build.filter(b => b[2] === h - 1).length, crown = h >= 2 && top === 1 ? 1 : h >= 3 && top <= 2 ? .5 : 0;
  const traits = build.map(b => traitOf(b[3])), liked = traits.filter(t => likes.includes(t)).length / n, kinds = new Set(traits).size, bad = traits.filter(t => t === 'bad').length;
  const harmony = Math.max(0, .7 * liked + .3 * (kinds <= 3 ? 1 : kinds === 4 ? .6 : .3) - bad / n), size = Math.min(1, n / 16), conn = big / cols.size;
  const form = .28 * sym + .12 * conn + .3 * height + .1 * crown + .2 * harmony, score = r2(Math.pow(size, .6) * (.25 + .75 * form));
  const grade = WORK_GRADES.find(g => score >= g[1])[0];
  const short = { size: (1 - Math.pow(size, .6)) * .6, sym: (1 - sym) * .28, conn: (1 - conn) * .12, height: (1 - height) * .3, crown: (1 - crown) * .1, harmony: (1 - harmony) * .2 };
  const tip = grade === 'divine' ? null : Object.entries(short).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
  return { score, grade, tip, parts: { size: r2(size), sym: r2(sym), conn: r2(conn), height: r2(height), crown: r2(crown), harmony: r2(harmony) } };
}
// v234: the plot, row by row from the back: [height 1–8, ground, block or ''], as the island stores tiles.
export const STAGE_SIDE = 5, GROUNDS = ['grass', 'water', 'path', 'rice'];
export function stageItems(plot) { const used = []; for (const [h, t, o] of plot) { for (let k = 1; k < h; k++) used.push('raise'); if (t !== 'grass') used.push(t); if (o) used.push(o); } return used; }
export function judgeStage(plot, likes, traitOf) {
  const S = 5, r2 = v => Math.round(v * 100) / 100, at = (x, z) => plot[z * S + x], used = stageItems(plot), n = used.length;
  if (!n) return null;
  const changed = []; for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) { const [h, t, o] = at(x, z); if (h > 1 || t !== 'grass' || o) changed.push([x, z]); }
  const live = new Set(changed.map(([x, z]) => x + ',' + z)), seen = new Set(); let big = 0;
  for (const c of live) {
    if (seen.has(c)) continue; let m = 0; const st = [c]; seen.add(c);
    while (st.length) { const [x, z] = st.pop().split(',').map(Number); m++; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (x + dx) + ',' + (z + dz); if (live.has(q) && !seen.has(q)) { seen.add(q); st.push(q); } } }
    big = Math.max(big, m);
  }
  let x0 = 9, x1 = -1, z0 = 9, z1 = -1; for (const [x, z] of changed) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const kind = a => a[2] ? traitOf(a[2]) : '', mirror = f => { let shape = 0, mat = 0; for (const [x, z] of changed) { const a = at(x, z), [mx, mz] = f(x, z), b = at(mx, mz); if (a[0] === b[0] && a[1] === b[1] && !!a[2] === !!b[2]) { shape++; if (kind(a) === kind(b)) mat++; } } return .6 * shape / changed.length + .4 * mat / changed.length; };
  const sym = Math.max(mirror((x, z) => [x0 + x1 - x, z]), mirror((x, z) => [x, z0 + z1 - z]));
  let top = 1; for (const a of plot) top = Math.max(top, a[0]);
  const levels = top - 1, height = [0, .35, .7, .9, 1][Math.min(levels, 4)], peaks = plot.filter(a => a[0] === top);
  const crown = levels >= 1 && peaks.length === 1 ? (peaks[0][2] ? 1 : .7) : levels >= 2 && peaks.length <= 2 ? .5 : 0;
  const decor = used.filter(k => k !== 'raise'), traits = decor.map(traitOf), objects = plot.filter(a => a[2]).length;
  const liked = decor.length ? traits.filter(t => likes.includes(t)).length / decor.length : 0, kinds = new Set(traits).size, bad = traits.filter(t => t === 'bad').length;
  const harmony = decor.length ? Math.max(0, .6 * liked + .2 * (kinds <= 3 ? 1 : kinds === 4 ? .6 : .3) + .2 * Math.min(1, objects / 6) - bad / decor.length) : 0;
  const size = Math.min(1, n / 16), conn = big / changed.length;
  const form = .26 * sym + .12 * conn + .3 * height + .1 * crown + .22 * harmony, score = r2(Math.pow(size, .6) * (.25 + .75 * form));
  const grade = WORK_GRADES.find(g => score >= g[1])[0];
  const short = { size: (1 - Math.pow(size, .6)) * .6, sym: (1 - sym) * .26, conn: (1 - conn) * .12, height: (1 - height) * .3, crown: (1 - crown) * .1, harmony: (1 - harmony) * .22 };
  const tip = grade === 'divine' ? null : Object.entries(short).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
  return { score, grade, tip, parts: { size: r2(size), sym: r2(sym), conn: r2(conn), height: r2(height), crown: r2(crown), harmony: r2(harmony) } };
}
// v236 每週主題: one theme a week (weeks start on Monday, Taiwan time). A piece that fits it earns extra faith.
const LIGHTS = ['lamp', 'chochin', 'jflantern', 'kamiLantern', 'bonfire', 'xcandle', 'takeakari', 'kamiToriiLight', 'redLantern', 'rabbitLantern', 'skyLantern'];
export const WORK_THEMES = [
  { id: 'water', name: '水景週', desc: '供台上至少 3 格水域，或一半以上是清水類物塊' },
  { id: 'garden', name: '花園週', desc: '一半以上的擺設是草木類物塊' },
  { id: 'light', name: '燈火週', desc: '擺上至少 3 座燈籠或燈火' },
  { id: 'tower', name: '高塔週', desc: '用升地堆出 4 層以上' },
  { id: 'stone', name: '石庭週', desc: '一半以上的擺設是山石類物塊，或鋪了 3 格以上石徑' },
  { id: 'festival', name: '祭典週', desc: '一半以上的擺設是祭典類物塊' },
];
export function weekTheme(now) { const days = Math.floor((now + 8 * 3600000) / 86400000) + 3; return WORK_THEMES[Math.floor(days / 7) % WORK_THEMES.length]; }
export function themeMet(plot, theme, traitOf) {
  const decor = plot.filter(a => a[2]).map(a => traitOf(a[2])), share = t => decor.length ? decor.filter(x => x === t).length / decor.length : 0, ground = t => plot.filter(a => a[1] === t).length;
  let top = 1; for (const a of plot) top = Math.max(top, a[0]);
  switch (theme.id) {
    case 'water': return ground('water') >= 3 || decor.length >= 2 && share('water') >= .5;
    case 'garden': return decor.length >= 2 && share('nature') >= .5;
    case 'light': return plot.filter(a => LIGHTS.includes(a[2])).length >= 3;
    case 'tower': return top - 1 >= 4;
    case 'stone': return ground('path') >= 3 || decor.length >= 2 && share('stone') >= .5;
    case 'festival': return decor.length >= 2 && share('festive') >= .5;
  }
  return false;
}
const GALLERY = 12;
// The deity keeps its last twelve stand pieces; its best one is shown to friends who visit.
export function gallery(p, i) { const a = p.island?.tiles?.[i]; C.ensure(a?.o === 'shrine', '找不到這座神社'); const g = p.deities?.[keyOf(a)]; return (g?.gallery || []).map(w => ({ ...w, plot: w.plot.map(x => x.slice()) })); }
export function bestWorks(p) { const out = {}; for (const i of p.island ? C.shrineAnchors(p.island) : []) { const g = p.deities?.[keyOf(p.island.tiles[i])]; if (g?.bestWork) out[i] = g.bestWork; } return out; }
function readStage(stage) {
  C.ensure(Array.isArray(stage) && stage.length === STAGE_SIDE * STAGE_SIDE, '供台資料不符');
  const plot = stage.map(a => {
    C.ensure(Array.isArray(a) && a.length === 3, '供台資料不符');
    const [h, t, o] = a;
    C.ensure(Number.isInteger(h) && h >= 1 && h <= 8 && GROUNDS.includes(t) && typeof o === 'string', '供台資料不符');
    C.ensure(o === '' || Object.hasOwn(C.items, o) && o !== 'raise' && !GROUNDS.includes(o), '供台資料不符');
    C.ensure(!o || t === 'grass' || t === 'path', '物塊需要擺在乾燥的空地上');
    return [h, t, o];
  });
  const used = stageItems(plot), want = {};
  C.ensure(used.length > 0, '供台上還沒有供品');
  C.ensure(used.length <= WORK_MAX, '供台最多放 ' + WORK_MAX + ' 個物塊');
  for (const k of used) want[k] = (want[k] || 0) + 1;
  return { want, plot };
}
function readWork(p, build) {
  C.ensure(Array.isArray(build) && build.length > 0, '供台上還沒有物塊');
  C.ensure(build.length <= WORK_MAX, '供台最多放 ' + WORK_MAX + ' 個物塊');
  const cells = new Set(), want = {}, out = [];
  for (const b of build) {
    C.ensure(Array.isArray(b) && b.length === 4, '供台資料不符');
    const [x, y, z, k] = b;
    C.ensure([x, y].every(v => Number.isInteger(v) && v >= 0 && v < WORK_SIZE) && Number.isInteger(z) && z >= 0 && z < WORK_HIGH && typeof k === 'string' && Object.hasOwn(C.items, k), '供台資料不符');
    const key = x + ',' + y + ',' + z; C.ensure(!cells.has(key), '供台資料不符'); cells.add(key);
    want[k] = (want[k] || 0) + 1; out.push([x, y, z, k]);
  }
  for (const [x, y, z] of out) C.ensure(z === 0 || cells.has(x + ',' + y + ',' + (z - 1)), '有物塊懸在半空中，請從底層往上疊');
  return { want, cells: out };
}
const RANK = { exclusive: 6, gift: 5, faith: 4, happy: 3, angry: 2, bad: 1, wrath: 0 };
export function offer(p, i, req, now, rnd, build, stage) {
  C.ensure(p.island && Number.isInteger(i) && p.island.tiles[i]?.o === 'shrine', '請在自己的神社供奉');
  const work = stage ? readStage(stage) : build ? readWork(p, build) : null;
  const want = work ? work.want : typeof req === 'string' ? { [req]: 1 } : req && typeof req === 'object' && !Array.isArray(req) ? req : {}, list = [];
  for (const [k, n] of Object.entries(want)) {
    C.ensure(Object.hasOwn(C.items, k) && Number.isInteger(n) && n > 0 && n <= 100, '供品資料不符');
    C.ensure(!C.KEPT.has(k), '「' + C.items[k] + '」是鎮島的寶物，主神請你自己留著');
    C.ensure((p.inventory?.[k] || 0) >= n, '背包裡的「' + C.items[k] + '」不夠');
    for (let m = 0; m < n; m++) list.push(k);
  }
  C.ensure(list.length > 0, '請先選擇要供奉的物塊');
  reset(p, now); const left = OFFER_DAILY - p.offerCount;
  C.ensure(left > 0, '主神今天已經收下 ' + OFFER_DAILY + ' 份供品了，明天再來吧');
  C.ensure(list.length <= left, '今天還能再供奉 ' + left + ' 個');
  p.deityGifts ||= [];
  const lv = level(p.faith || 0), room = Math.min(6 + 2 * lv, GIFT_CAP - p.deityGifts.length);
  C.ensure(room > 0, '主神賜予的物塊還沒領完，請先點擊神社旁的光塊領取');
  const a = p.island.tiles[i], g = deity(p, a); calm(g, now);
  const out = { i, count: list.length, outcomes: {}, faith: 0, gifts: [], revealed: [], level: lv };
  // The deity's mood at the start counts for the whole batch; its change is applied once at the end, so a big batch cannot snowball.
  const mood0 = g.mood; let likeSum = 0, dm = 0, gotExclusive = false;
  // The piece is judged before the blocks change the deity's tastes: what it liked when it saw the piece is what counts.
  const judged = work ? (work.plot ? judgeStage(work.plot, ranked(g.taste).slice(0, 2), traitOf) : judgeWork(work.cells, ranked(g.taste).slice(0, 2), traitOf)) : null, bonus = judged ? WORK_BONUS[judged.grade] : null;
  for (const item of list) {
    const trait = traitOf(item), tier = tierOf(item), total = Object.values(g.taste).reduce((n, v) => n + v, 0) || 1, r = ranked(g.taste), dislike = dislikeOf(r);
    let like;
    if (trait === 'bad') like = -2.2 + (rnd.int(0, 201) - 100) / 100;
    else {
      like = .5 + g.taste[trait] / total * 3 + tier * .4 + mood0 * .4 + (rnd.int(0, 241) - 120) / 100 - (trait === dislike ? 1.8 : 0) + (bonus ? bonus.like : 0);
      if (item === g.fav) { like += 2.5; if (!g.known.includes('fav')) { g.known.push('fav'); out.revealed.push({ kind: 'fav', item }); } }
      if (item === g.taboo) { like -= 4; if (!g.known.includes('taboo')) { g.known.push('taboo'); out.revealed.push({ kind: 'taboo', item }); } }
    }
    likeSum += like;
    p.inventory = { ...p.inventory, [item]: p.inventory[item] - 1 };
    if (trait !== 'bad') g.taste[trait] = Math.round((g.taste[trait] + 1 + tier * .5) * 10) / 10;
    g.offered++; g.last = now; p.offerCount++;
    let o;
    if (like >= 3.6 && !gotExclusive) { o = 'exclusive'; gotExclusive = true; out.faith += 2 + lv; if (out.gifts.length < room) out.gifts.push({ id: now.toString(36) + '-' + rnd.int(0, 1e9).toString(36) + '-x' + out.gifts.length, item: EXCLUSIVE[r[0]], grade: 3, i, at: now }); generate(p, lv, lv - 1, i, now, rnd, room, out); dm += 1; }
    else if (like >= 2.7) { o = 'gift'; out.faith += 1; generate(p, lv, lv, i, now, rnd, room, out); dm += .7; }
    else if (like >= 1.8) { o = 'faith'; out.faith += 2 + lv + tier; dm += .5; }
    else if (like >= .9) { o = 'happy'; dm += .6; }
    else if (like >= -.1) { o = 'angry'; dm -= .8; }
    else if (like >= -1.3) { o = 'bad'; if (out.gifts.length < room) out.gifts.push({ id: now.toString(36) + '-' + rnd.int(0, 1e9).toString(36) + '-b' + out.gifts.length, item: BAD[rnd.int(0, BAD.length)], grade: -1, i, at: now }); dm -= 1; }
    else { o = 'wrath'; out.faith -= 3 + lv * 2; dm -= 1.2; }
    out.outcomes[o] = (out.outcomes[o] || 0) + 1;
  }
  if (judged) {
    out.faith += bonus.faith[0] + bonus.faith[1] * lv; dm += bonus.mood;
    // A masterpiece of twelve blocks or more always earns the deity's own block.
    if (judged.grade === 'divine' && list.length >= 12 && !gotExclusive && out.gifts.length < room) { gotExclusive = true; out.outcomes.exclusive = (out.outcomes.exclusive || 0) + 1; out.gifts.push({ id: now.toString(36) + '-' + rnd.int(0, 1e9).toString(36) + '-w', item: EXCLUSIVE[ranked(g.taste)[0]], grade: 3, i, at: now }); }
    if (work.plot) {
      const theme = weekTheme(now), met = themeMet(work.plot, theme, traitOf);
      if (met) out.faith += 10 + 2 * lv;
      judged.theme = { id: theme.id, name: theme.name, met };
      const entry = { plot: work.plot, score: judged.score, grade: judged.grade, at: now, theme: met ? theme.name : '' };
      g.gallery = [entry, ...(g.gallery || [])].slice(0, GALLERY);
      if (!g.bestWork || judged.score >= g.bestWork.score) g.bestWork = { plot: work.plot, score: judged.score, grade: judged.grade, at: now };
    }
    g.best = Math.max(g.best || 0, judged.score); g.works = (g.works || 0) + 1;
    out.work = { ...judged, n: list.length, best: g.best };
  }
  g.mood = Math.round(Math.max(-3, Math.min(3, mood0 + Math.max(-1.5, Math.min(1.5, dm)))) * 100) / 100;
  out.faith = Math.max(-(p.faith || 0), out.faith);
  p.faith = Math.min(1000000, Math.max(0, (p.faith || 0) + out.faith));
  p.deityGifts.push(...out.gifts);
  // The headline reaction: the one that happened most, the rarer one on a tie; a single exclusive gift always leads.
  out.outcome = out.outcomes.exclusive ? 'exclusive' : Object.entries(out.outcomes).sort((x, y) => y[1] - x[1] || RANK[y[0]] - RANK[x[0]])[0][0];
  out.items = out.gifts.map(({ item }) => ({ item, count: 1 })); out.item = list[0]; out.trait = traitOf(list[0]);
  out.gifts = out.gifts.map(({ id, item, grade, i }) => ({ id, item, grade, i })); out.avg = Math.round(likeSum / list.length * 100) / 100;
  Object.assign(out, describe(g, p.faith, i), { trait: out.trait, main: ranked(g.taste)[0], today: p.offerCount, limit: OFFER_DAILY });
  return out;
}
export function claim(p, ids) {
  const list = p.deityGifts || [], take = ids === 'all' ? list.slice() : list.filter(g => ids.includes(g.id));
  C.ensure(take.length > 0, '這些光塊已經領取過了');
  for (const g of take) p.inventory = { ...p.inventory, [g.item]: (p.inventory?.[g.item] || 0) + 1 };
  p.deityGifts = list.filter(g => !take.includes(g));
  return take.map(({ id, item, grade }) => ({ id, item, grade }));
}
function choreReset(p, now) { const d = C.day(now); if (p.chores?.day !== d) p.chores = { day: d }; for (const k of Object.keys(CHORES)) p.chores[k] ||= { n: 0, last: 0 }; }
export function choreView(p, now) {
  choreReset(p, now);
  return Object.fromEntries(Object.entries(CHORES).map(([k, c]) => [k, { done: p.chores[k].n, daily: c.daily, faith: c.faith, wait: Math.max(0, c.cooldown - (now - p.chores[k].last)) }]));
}
export function chore(p, kind, n, now) {
  C.ensure(Object.hasOwn(CHORES, kind), '未知的工作');
  C.ensure(p.island, '請先生成神社');
  choreReset(p, now); const c = CHORES[kind], s = p.chores[kind];
  let count = Math.max(1, Math.min(12, Number.isInteger(n) ? n : 1));
  if (kind === 'light') count = Math.min(count, p.island.tiles.filter(a => LIGHTABLE.has(a.o)).length);
  C.ensure(count > 0, '島上沒有可以點的燈');
  if (now - s.last < c.cooldown) return { kind, faith: 0, notice: c.name + '的獎勵還在冷卻中，稍後再來', done: s.n, daily: c.daily, wait: c.cooldown - (now - s.last) };
  count = Math.min(count, c.daily - s.n);
  if (count <= 0) return { kind, faith: 0, notice: '今日' + c.name + '的信仰獎勵已達上限', done: s.n, daily: c.daily, wait: 0 };
  s.n += count; s.last = now; const faith = count * c.faith; p.faith = Math.min(1000000, (p.faith || 0) + faith);
  // A tidy island pleases its deities a little.
  for (const g of Object.values(p.deities || {})) g.mood = Math.min(3, Math.round((g.mood + .15 * count) * 100) / 100);
  return { kind, faith, count, done: s.n, daily: c.daily, wait: c.cooldown, notice: '' };
}
// v249 主神物語: five chapters for each shrine's deity, opened by offerings, the deity's 神威 and stand pieces.
// The words live on the page (they use the deity's name); the server keeps which chapters were read and pays once.
export const STORY = [{ off: 0, lv: 1 }, { off: 3, lv: 1 }, { off: 10, lv: 2 }, { off: 20, lv: 2, works: 1 }, { off: 40, lv: 3 }];
export const STORY_FAITH = 20;
function storyOf(p, i) {
  const a = p.island?.tiles?.[i]; C.ensure(a?.o === 'shrine', '找不到這座神社');
  const name = keyOf(a), g = p.deities?.[name] || fresh(a), lv = level(p.faith || 0), read = p.storyRead?.[name] || [];
  return { name, chapters: STORY.map((c, k) => ({ ch: k + 1, open: (g.offered || 0) >= c.off && lv >= c.lv && (g.works || 0) >= (c.works || 0), read: read.includes(k + 1), need: c })), offered: g.offered || 0, works: g.works || 0, level: lv, trait: ranked(g.taste)[0] };
}
export function storyView(p) { const out = {}; for (const i of (p.island ? C.shrineAnchors(p.island) : [])) out[i] = storyOf(p, i); return out; }
export function storyReady(p) { let n = 0; for (const s of Object.values(storyView(p))) n += s.chapters.filter(c => c.open && !c.read).length; return n; }
export function storyRead(p, i, ch) {
  const s = storyOf(p, i), c = s.chapters[ch - 1]; C.ensure(c, '沒有這一章');
  C.ensure(c.open, '這一章還沒有開啟');
  if (c.read) return { i, ch, faith: 0 };
  p.storyRead ||= {}; p.storyRead[s.name] = [...(p.storyRead[s.name] || []), ch];
  const faith = STORY_FAITH * ch; p.faith = Math.min(1000000, (p.faith || 0) + faith);
  return { i, ch, faith };
}
