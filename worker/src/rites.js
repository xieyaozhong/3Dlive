// v344 本島儀式: what the deity of the shrine island asks for.
//
// Every day the deity asks for up to three rites. Which ones depends on what lies near (the 離島 and what is believed there),
// on what has happened on those islands in the last days, on the season and the calendar, and on the rites held before.
// A rite has two things to be got ready, done in person by the player's avatar; then it is held in front of the shrine.
// It brings experience in the deity's service (神務), and it leaves something in the air for two days.
//
// Rites know each other: one leaves a mood that helps or hinders the next (餘韻), some grow out of others (after), some
// answer what an outer island is doing (共鳴), two that suit each other make a joint one (pair), and some cannot both be held
// on the same day (ex). What the shrine has mastered is learnt by the islands around it (folk.js: learn).
import * as C from './core.js';
import * as I2 from './isle2.js';

const HOUR = 3600000, DAY = 24 * HOUR, SLOTS = 3, FRESH = 4 * DAY, AIR = 48 * HOUR, LASTS = 40 * 60000;
// What the mood of one aspect does to the others.
const HELPS = { water: ['life', 'moon'], fire: ['sun', 'wind'], wind: ['fire', 'water'], earth: ['life', 'sun'], life: ['earth', 'sun'], spirit: ['moon', 'wind'], moon: ['water', 'spirit'], sun: ['life', 'fire'] };
const HINDERS = { water: ['fire'], fire: ['water'], wind: ['earth'], earth: ['wind'], life: ['spirit'], spirit: ['life'], moon: ['sun'], sun: ['moon'] };
// n name, d what it is, a aspect, st how it is held [kind, form] (page), t what has to be got ready, w when it may be asked for, after what it grows
// out of [rite, times], ex what cannot be held on the same day, say what the deity says.
const R = (n, d, a, st, t, w, o = {}) => ({ n, d, a, st, t, w, ...o });
export const RITES = {
  // the sea and the rain
  calm: R('鎮海祭', '把寫了名字的燈放到海上，請海安靜下來。', 'water', ['lantern', 0], ['gather:shell', 'fuda:shore'], { ev: ['sea', 'storm'] }, { ex: ['sharkgod'], say: '海最近睡得不好，替我哄哄它。' }),
  sharkgod: R('鯊神祭', '打鼓請海裡的大傢伙吃飯，交個朋友。', 'water', ['drum', 0], ['haul:fish', 'offer'], { ev: ['shark', 'gone'], belief: ['shark'] }, { ex: ['sharkoff', 'calm'], say: '牠不是壞，是餓。請牠吃一頓吧。' }),
  sharkoff: R('驅鯊祭', '戴上鬼面在岸邊大吼，叫鯊魚搬家。', 'spirit', ['mask', 2], ['flag:shore', 'invite'], { ev: ['shark', 'gone'] }, { ex: ['sharkgod'], say: '這次換我們去嚇牠。' }),
  rain: R('祈雨祭', '對著雲吹海螺，吹到第一滴雨落下來。', 'water', ['chant', 1], ['gather:shell', 'listen:hill'], { isle: ['desert', 'paddy', 'ember', 'oasis'], ev: ['famine', 'fire'], season: ['summer'] }, { ex: ['clear'], fx: 'rain', say: '土在叫渴，你聽見了嗎？' }),
  clear: R('祈晴祭', '繞著圈把雲轉散，太陽就會探頭。', 'sun', ['ring', 0], ['flag:shrine', 'gather:cone'], { ev: ['storm', 'sick'], season: ['spring'] }, { ex: ['rain'], fx: 'clear', say: '曬不到太陽，我的被子都有霉味了。' }),
  water: R('分水祭', '把泉水分給每一座島，誰也不多拿。', 'water', ['wash', 0], ['invite', 'offer'], { isle: ['oasis', 'onsen', 'tide', 'coral', 'aegean'], belief: ['spring', 'tide'] }, { say: '水要分著喝才甜。' }),
  tide: R('潮音祭', '退潮的晚上，跟著海的拍子唱歌。', 'moon', ['chant', 0], ['listen:shore', 'gather:shell'], { isle: ['tide', 'coral', 'seabed', 'sea'], ev: ['sea'] }, { say: '今晚的潮聲特別好聽，別浪費了。' }),
  bridge: R('鎮橋祭', '舉著火把走過每一座橋，告訴它們辛苦了。', 'earth', ['march', 1], ['fuda:shore', 'invite'], { ev: ['storm', 'sea'], linked: 1 }, { say: '橋最近一直喀啦喀啦響，去安慰它一下。' }),
  // fire
  seed: R('傳火祭', '把火種從一個人的手上，傳到下一個人的手上。', 'fire', ['leap', 0], ['gather:wood', 'invite'], { isle: ['ember', 'festival', 'volcano', 'snow'], belief: ['flame'], any: 1 }, { ex: ['thankfire'], say: '火不能只在一個人手上。' }),
  blaze: R('大篝火祭', '每座島添一根柴，燒成看得見的約定。', 'fire', ['fire', 0], ['gather:wood', 'haul:log'], {}, { after: ['seed', 2], ex: ['rain', 'thankfire'], say: '火種夠多了，來燒一堆大的。' }),
  eternal: R('不滅火', '從今天起，這堆火不會再熄。', 'fire', ['fire', 1], ['haul:log', 'offer'], {}, { after: ['blaze', 2], ex: ['rain', 'thankfire'], big: 1, say: '這一堆，要燒到你的曾孫都看得見。' }),
  thankfire: R('謝火祭', '跟燒過的地方道歉，請火回去睡覺。', 'water', ['wash', 2], ['fuda:shrine', 'gather:herb'], { ev: ['fire'] }, { ex: ['seed', 'blaze', 'eternal'], say: '火不是故意的。替它說聲對不起。' }),
  // wind and sky
  wind: R('風祭', '把心願綁在風箏上，請風收下。', 'wind', ['kite', 0], ['listen:hill', 'gather:wood'], { isle: ['sky', 'cloud', 'windmill'], ev: ['storm'], belief: ['wind'], any: 1 }, { say: '風問我，你們最近怎麼都不跟它玩。' }),
  swallow: R('迎燕祭', '放出燕子風箏，請春天帶路回來。', 'wind', ['kite', 2], ['gather:cone', 'flag:shrine'], { season: ['spring', 'winter'] }, { say: '燕子找不到路，放一隻給牠們看。' }),
  carp: R('登龍祭', '讓鯉魚風箏逆著風往上游，誰家的孩子都會長高。', 'wind', ['kite', 1], ['haul:fish', 'flag:shrine'], { ev: ['birth'], belief: ['cradle'] }, { after: ['wind', 1], say: '游得上去的，就會變成龍。' }),
  // earth
  found: R('奠基祭', '每個人放一顆石頭，島就站得更穩。', 'earth', ['stack', 0], ['gather:wood', 'fuda:shrine'], { isle: ['mountain', 'peaks', 'rapanui', 'crystal'], belief: ['stone', 'heart'], any: 1 }, { say: '島又長大了，要跟地底下說一聲。' }),
  quake: R('地鎮祭', '兩面鼓一問一答，問地底下的那位睡得好不好。', 'earth', ['drum', 1], ['listen:hill', 'offer'], {}, { after: ['found', 2], say: '祂翻了個身，幫我拍拍祂。' }),
  open: R('開山祭', '扛著神像走上山，山路從今天開放。', 'earth', ['march', 0], ['flag:hill', 'gather:cone'], { isle: ['mountain', 'peaks', 'forest', 'nordic'], season: ['spring', 'summer'] }, { say: '山門關了一整個冬天，該開了。' }),
  tug: R('山海拔河', '山邊和海邊各拉一頭，贏的那邊今年豐收。', 'earth', ['rope', 0], ['haul:log', 'invite'], { linked: 1, any: 1 }, { say: '我賭山邊贏。別告訴海。' }),
  // the fields, and those who live from them
  rice: R('新穀祭', '第一碗新米先給神明，第二碗給最老的人。', 'life', ['feast', 0], ['offer', 'invite'], { ev: ['harvest'], isle: ['paddy', 'rice'], belief: ['grain'], season: ['autumn'] }, { say: '新米的味道，隔著一片海都聞得到。' }),
  mochi: R('神米糕祭', '用新米搗米糕，黏住一整年的福氣。', 'life', ['mochi', 0], ['gather:wood', 'offer'], {}, { after: ['rice', 1], say: '上次的米還有剩，搗一搗吧。' }),
  plant: R('插秧祭', '打著扇子唱插秧歌，秧苗會長得比較整齊。', 'life', ['ring', 2], ['gather:herb', 'listen:hill'], { isle: ['paddy', 'meadow'], season: ['spring', 'summer'], ev: ['famine'] }, { say: '田在等，歌也在等。' }),
  born: R('滿月祝', '給新來的孩子一首歌、一碗湯、一個好名字。', 'life', ['feast', 2], ['gather:herb', 'invite'], { ev: ['birth'] }, { ex: ['farewell'], say: '有個新的哭聲，好響亮。快去慶祝。' }),
  heal: R('祈安祭', '每個人守一根蠟燭，直到病人退燒。', 'moon', ['hush', 1], ['gather:herb', 'fuda:shrine'], { ev: ['sick', 'hurt'] }, { ex: ['drums', 'demons'], say: '有人不舒服。小聲一點，陪陪他們。' }),
  tea: R('獻藥祭', '熬一鍋苦苦的藥茶，喝完要吃糖。', 'life', ['feast', 1], ['gather:herb', 'gather:shroom'], {}, { after: ['heal', 1], say: '光祈禱不夠，藥也要喝。' }),
  farewell: R('送行燈', '放一盞燈，照著他走的那條路。', 'spirit', ['lantern', 1], ['gather:shell', 'listen:shore'], { ev: ['death', 'gone'], belief: ['elder'] }, { ex: ['born', 'drums', 'demons'], say: '有人出遠門了。替他點亮前面那一段。' }),
  welcome: R('迎魂會', '火堆旁多擺一副碗筷，今晚他們會回來坐坐。', 'spirit', ['tale', 1], ['offer', 'gather:wood'], {}, { after: ['farewell', 1], say: '他們說想家了，門別關太緊。' }),
  peace: R('和解祭', '吵架的兩邊坐同一張桌子，分同一壺茶。', 'life', ['feast', 1], ['invite', 'gather:shroom'], { ev: ['quarrel'] }, { say: '再不和好，我就要親自去罵人了。' }),
  knot: R('結緣祭', '拉著彩帶繞竿子，繞著繞著就認識了。', 'life', ['pole', 0], ['gather:herb', 'invite'], { linked: 1, any: 1, ev: ['quarrel', 'birth'] }, { say: '線我綁好了，剩下的他們自己走。' }),
  wedding: R('連理大祭', '花藤編成一條長辮子，祝所有在一起的人。', 'life', ['pole', 1], ['flag:shrine', 'gather:shroom'], {}, { after: ['knot', 2], big: 1, say: '聽說有好消息？快，把花都拿出來。' }),
  // spirits
  demons: R('追儺', '戴上鬼面敲鑼打鼓，把壞東西趕到海上。', 'spirit', ['mask', 2], ['fuda:shrine', 'sumo'], { ev: ['yokai'] }, { ex: ['parade', 'heal', 'farewell'], say: '有東西躲在屋簷下。去，大聲一點。' }),
  parade: R('百鬼宴', '請妖怪們吃頓飯，問問牠們到底想要什麼。', 'spirit', ['mask', 1], ['offer', 'sumo'], { ev: ['yokai'], isle: ['yokai', 'jiufen'] }, { ex: ['demons'], say: '別急著趕。牠們只是沒有收過請帖。' }),
  fox: R('狐火祭', '花轎裡坐的是誰，掀開來是一團小小的火。', 'spirit', ['march', 2], ['fox', 'offer'], { isle: ['paddy', 'sakura', 'bamboo'], any: 1 }, { say: '我的跑腿又偷懶了，把牠找回來。' }),
  catgod: R('貓神祭', '演一齣皮影戲給貓看，貓睡著就算成功。', 'spirit', ['tale', 2], ['haul:fish', 'fox'], { isle: ['cat'], belief: ['cat'] }, { say: '那邊的貓派了代表來抗議，說很久沒人理牠們。' }),
  drums: R('迎神鼓', '敲到神明睡不著，只好起來。', 'sun', ['drum', 0], ['haul:log', 'flag:shrine'], { any: 1, belief: ['heart', 'stone'] }, { ex: ['heal', 'farewell', 'quiet'], say: '我沒有睡，我在閉目養神。……好吧，敲吧。' }),
  quiet: R('靜夜祭', '什麼都不做，一起聽完一整首風的歌。', 'moon', ['hush', 0], ['listen:hill', 'listen:shore'], { any: 1, belief: ['box', 'star', 'tree'] }, { ex: ['drums'], say: '今晚不要熱鬧。陪我坐一下就好。' }),
  // odd islands, odd rites
  spore: R('菇輪祭', '踏進蘑菇圈跳舞，出來時別忘了自己是誰。', 'spirit', ['ring', 3], ['gather:shroom', 'invite'], { isle: ['mushroom'], belief: ['spore'] }, { say: '那圈蘑菇又挪了位子，好像在留你。' }),
  sugar: R('糖雨祭', '搗一塊紅豆糕，請天上再下一次糖。', 'life', ['mochi', 2], ['gather:shroom', 'offer'], { isle: ['candy'], belief: ['sweet'] }, { say: '上一場糖雨是我打翻的，這件事不要說出去。' }),
  star: R('迎星祭', '躺在地上數星星，數錯的要重來。', 'moon', ['hush', 2], ['listen:hill', 'gather:cone'], { isle: ['starry', 'alien', 'stellar', 'astral'], belief: ['star'] }, { say: '有一顆星星說想下來看看。' }),
  cross: R('星渡', '放起千盞燈，替星星鋪一條下來的路。', 'moon', ['sky', 0], ['invite', 'flag:hill'], {}, { after: ['star', 2], big: 1, say: '路鋪好了，它們就下來了。' }),
  snow: R('雪見祭', '疊一座米糕山，看雪慢慢把它蓋成白的。', 'moon', ['stack', 2], ['gather:cone', 'offer'], { isle: ['snow', 'nordic'], season: ['winter'] }, { say: '下雪的聲音，要很安靜才聽得到。' }),
  bloom: R('花鎮祭', '一路灑花瓣，請花慢一點謝。', 'life', ['march', 2], ['gather:herb', 'flag:shrine'], { isle: ['sakura', 'meadow', 'rainforest'], season: ['spring'] }, { say: '花跟我抱怨，說你們都不看它。' }),
  machine: R('言靈祭', '搖著鈴對著機器唱歌，說不定它聽得懂。', 'wind', ['chant', 2], ['listen:hill', 'fuda:shrine'], { isle: ['neon', 'future', 'city'], belief: ['box'] }, { say: '它一直在發出嗡嗡聲，我想它在練習說話。' }),
  dawn: R('日待祭', '一起等太陽，等的時候可以打瞌睡。', 'sun', ['drum', 2], ['listen:shore', 'gather:wood'], { any: 1, season: ['winter', 'autumn'] }, { ex: ['moonrise'], say: '太陽說它今天想賴床，去叫它。' }),
  moonrise: R('月待祭', '把團子疊好，等月亮來拿。', 'moon', ['feast', 3], ['gather:herb', 'offer'], { any: 1, season: ['autumn'] }, { ex: ['dawn'], say: '月亮是個愛吃鬼，我也是。' }),
  guest: R('迎賓祭', '請離島的神明來作客，坐在上座。', 'sun', ['gods', 0], ['invite', 'offer'], { faith: 2 }, { say: '聽說那邊也有一位，請來聊聊。', guest: 1 }),
  share: R('百家宴', '每座島端一道菜，不好吃也要說好吃。', 'life', ['table', 0], ['invite', 'gather:shroom'], {}, { after: ['guest', 1], big: 1, say: '上次的客人說，還想再來。' }),
  // two that suit each other, held within two days, make a third
  mirror: R('海天鏡祭', '海上的燈和天上的星，照成同一片光。', 'moon', ['sky', 0], ['listen:shore', 'flag:shore'], {}, { pair: ['water', 'moon'], big: 1, say: '海和月亮和好了，趁現在。' }),
  forge: R('風火祭', '風吹著火，火追著風，燒出七種顏色。', 'fire', ['fire', 1], ['haul:log', 'listen:hill'], {}, { pair: ['fire', 'wind'], big: 1, ex: ['rain'], say: '風和火難得玩在一起，別錯過。' }),
  sprout: R('天地祝', '土醒了，太陽也醒了，大家圍成兩圈跳舞。', 'life', ['dance', 2], ['gather:herb', 'invite'], {}, { pair: ['earth', 'sun'], big: 1, say: '腳底下癢癢的，是種子在翻身。' }),
  masque: R('幽冥舞會', '活著的、離開的、沒有名字的，今晚都戴上面具。', 'spirit', ['mask', 0], ['sumo', 'gather:shroom'], {}, { pair: ['spirit', 'moon'], big: 1, say: '門今晚是開著的，跳完舞記得關。' }),
  // the calendar
  yearend: R('除夜祭', '把一年份的煩惱敲走，一下算一個。', 'fire', ['drum', 1], ['fuda:shrine', 'haul:log'], { date: [[12, 29], [12, 31]] }, { big: 1, say: '舊的一年要走了，好好送它。' }),
  newyear: R('歲旦祭', '新年第一鼓、第一口年糕、第一句好話。', 'sun', ['mochi', 0], ['offer', 'flag:shrine'], { date: [[1, 1], [1, 7]] }, { big: 1, say: '新年快樂。今年也請多多指教。' }),
  spring: R('立春祭', '撒花瓣繞祭壇，春天就會認得路。', 'sun', ['wash', 1], ['gather:herb', 'fuda:shrine'], { date: [[2, 2], [2, 6]] }, { big: 1, say: '我聞到土的味道了，春天到了。' }),
};
export const THINGS = { shell: 4, cone: 4, shroom: 3, wood: 4, herb: 3 };
const PAIR = { mirror: '水與月', forge: '火與風', sprout: '土與日', masque: '靈與月' };
const TASK = {
  gather: a => [{ shell: '找四個貝殼', cone: '找四顆松果', shroom: '找三朵蘑菇', wood: '找四根枯枝', herb: '找三株藥草' }[a], '東西獻上了'],
  fuda: a => [a === 'shore' ? '在海邊貼三張御札' : '在神社旁貼三張御札', '御札貼好了'], flag: a => [a === 'shore' ? '在海邊插三面祭旗' : a === 'hill' ? '在高處插三面祭旗' : '在神社旁插三面祭旗', '祭旗插好了'], listen: a => [a === 'shore' ? '到海邊聽潮聲' : '到高處聽風聲', '聽清楚了'],
  haul: a => [a === 'fish' ? '從海裡拉一條大魚上來' : '把漂來的神木拉上岸', '拉上來了'], offer: () => ['端供品到神前', '供品擺好了'], sumo: () => ['和河童比一場相撲', '贏了相撲'], fox: () => ['把偷懶的神使小白狐找回來', '神使回來了'], invite: () => ['去請離島的代表', '代表答應來了'],
};
// ---- the service of the deity: experience and what it opens
export const LEVELS = [0, 60, 150, 280, 460, 700, 1000, 1380, 1850, 2450];
export const TITLES = ['見習', '奉仕', '出仕', '權禰宜', '禰宜', '權宮司', '宮司', '大宮司', '齋主', '神代'];
export const PERKS = ['每天一件神務', '每天兩件神務', '供品多得 10% 信仰值', '每天三件神務', '儀式的餘韻多留一天', '一天可以辦兩場儀式', '離島更快學會本島的儀式', '合祭的經驗加倍', '每場儀式必有回禮', '神代的稱號'];
export const levelOf = xp => { let l = 1; LEVELS.forEach((n, i) => { if ((xp || 0) >= n) l = i + 1; }); return l; };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const pickW = (L, rnd) => { let r = rnd.int(0, L.reduce((n, x) => n + x[1], 0)); for (const x of L) { r -= x[1]; if (r < 0) return x[0]; } return L[L.length - 1][0]; };
// The day's choice follows from the player and the date, so that asking for it changes nothing else.
const seeded = q => { let h = hash(q) || 1; return { int: (a, b) => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return a + h % Math.max(1, b - a); } }; };
const state = p => p.svc ||= { xp: 0, day: '', list: [], held: {}, past: [], air: [] };
const slots = l => l >= 4 ? 3 : l >= 2 ? 2 : 1, heldMax = l => l >= 6 ? 2 : 1, airTime = l => AIR + (l >= 5 ? DAY : 0);
const alive = (S, now) => (S.air || []).filter(a => a.until > now);
export const mastery = n => n >= 6 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0, MASTER = ['', '初傳', '中傳', '奧傳'];
const seasonOf = now => { const m = new Date(now + 8 * HOUR).getUTCMonth() + 1; return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter'; };
const dateIn = (w, now) => { const d = new Date(now + 8 * HOUR), n = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); return n >= w[0][0] * 100 + w[0][1] && n <= w[1][0] * 100 + w[1][1]; };
export const EV_WORD = { sea: '有人落海', storm: '暴風雨', shark: '鯊魚靠近', gone: '有人沒有回來', famine: '缺糧', fire: '失火', harvest: '豐收', birth: '有孩子出生', sick: '有人生病', hurt: '有人受傷', death: '有人離開', quarrel: '有人吵架', yokai: '妖怪作怪', fest: '辦了祭典', lost: '有人迷路', gift: '收到禮物', help: '受了幫忙' };

// Everything that speaks for a rite today: [weight, why, side of the island it is about].
function reasons(p, k, now, ctx) {
  const X = RITES[k], w = X.w, S = p.svc, out = [];
  if (X.after) return (S.held[X.after[0]]?.n || 0) >= X.after[1] ? [[X.big ? 7 : 6, '由「' + RITES[X.after[0]].n + '」傳承而來', '', 'after']] : [];
  if (X.pair) { const on = new Set(alive(S, now).map(a => a.a)); return X.pair.every(a => on.has(a)) ? [[16, PAIR[k] + '的餘韻相合，可以辦合祭', '', 'pair']] : []; }
  if (w.date) return dateIn(w.date, now) ? [[14, '時節到了', '', 'date']] : [];
  for (const I of ctx.isles) {
    const n = I2.islandName(I), side = I.side || 'E', e = (I.folk?.recent || []).filter(q => now - q.t < FRESH && w.ev?.includes(q.ev)).sort((a, b) => b.t - a.t)[0];
    if (e) out.push([9 - Math.floor((now - e.t) / DAY), n + '：' + EV_WORD[e.ev], side, 'ev']);
    if (w.isle?.includes(I.type)) out.push([4, n + '就在旁邊', side, 'isle']);
    if (w.belief?.includes(I.folk?.k)) out.push([5, n + '相信' + I.folk.name, side, 'belief']);
    if (w.faith && (I.folk?.stage || 0) >= w.faith) out.push([5, I.folk.name + '（' + n + '）想來作客', side, 'belief']);
  }
  if (w.linked && ctx.linked.length) out.push([3, '離島已經連上了', ctx.linked[0].side || 'E', 'link']);
  if (w.season?.includes(ctx.season)) out.push([2, '這個季節正適合', '', 'season']);
  if (w.any) out.push([1.4, '主神突然想到', '', 'any']);
  return out.sort((a, b) => b[0] - a[0]);
}
const context = (p, now) => { const isles = I2.isles(p), linked = isles.filter(I => I2.linked(I) && (I.people || []).some(x => x.st === 'ok')); return { isles, linked, season: seasonOf(now) }; };
function taskOf(t, ctx, why, seed) {
  const [k, a = ''] = t.split(':'); if (k !== 'invite') return { k, a, done: false };
  const I = ctx.linked.find(q => (q.side || 'E') === why[2]) || ctx.linked[seed % Math.max(1, ctx.linked.length)]; if (!I) return { k: 'offer', a: '', done: false };
  const L = I.people.filter(x => x.st === 'ok'), x = L.slice().sort((a, b) => (a.born || a.t || 0) - (b.born || b.t || 0))[0]; return { k, a: I.side || 'E', who: { id: x.id, name: x.name, kind: x.kind }, isle: I2.islandName(I), done: false };
}
function make(p, k, now, ctx, why) {
  const X = RITES[k], S = p.svc, seed = hash(k + S.day), t = X.t.map((q, i) => taskOf(q, ctx, why, seed + i)); if (t[0].k === t[1].k && t[0].a === t[1].a) t[1] = { k: 'gather', a: 'herb', done: false };
  return { id: S.day + '-' + k, k, why: why[1], side: why[2], src: why[3], t, st: 'open' };
}
// The day's rites. Chosen once a day (and once more when a rite was held, so that what grows out of it can appear).
export function refresh(p, now, _, force) {
  if (!p.island) return false; const S = state(p), today = C.day(now); if (S.day === today && !force) return false; const rnd = seeded((p.uid || '') + today + (S.done || 0) + (S.total || 0));
  const keep = S.day === today ? S.list : [], ctx = context(p, now), n = slots(levelOf(S.xp)), last = new Set(S.past.slice(0, 3).map(x => x.k)); S.day = today; S.air = alive(S, now); S.list = keep.filter(x => x.st !== 'shut'); if (!keep.length) S.done = 0;
  const pool = []; for (const k of Object.keys(RITES)) { if (S.list.some(x => x.k === k)) continue; const why = reasons(p, k, now, ctx)[0]; if (!why) continue; pool.push([[k, why], Math.max(1, Math.round(10 * why[0] * (last.has(k) ? .25 : 1) * (S.held[k] ? 1 : 1.5)))]); }
  while (S.list.length < Math.max(n, keep.length) && pool.length) {
    const c = pickW(pool, rnd); pool.splice(pool.findIndex(x => x[0] === c), 1); S.list.push(make(p, c[0], now, ctx, c[1]));
    // Now and then the deity cannot make up its mind and asks for two that do not go together.
    const ex = pool.filter(x => RITES[c[0]].ex?.includes(x[0][0])); if (ex.length && S.list.length < n && rnd.int(0, 100) < 60) { const e = ex[rnd.int(0, ex.length)]; pool.splice(pool.indexOf(e), 1); S.list.push(make(p, e[0][0], now, ctx, e[0][1])); }
  }
  return true;
}
const find = (p, id) => { const x = (p.svc?.list || []).find(q => q.id === id); C.ensure(x, '這件神務已經過去了'); return x; };
const shut = (S, x) => S.list.find(o => o !== x && (o.st === 'held' || o.t.some(t => t.done)) && (RITES[x.k].ex?.includes(o.k) || RITES[o.k].ex?.includes(x.k)));
// One of the two things to be got ready has been done, by the avatar, in person.
export function step(p, id, i, now) {
  const S = state(p), x = find(p, id); C.ensure(x.st === 'open', '這場儀式不需要再準備了'); const b = shut(S, x); C.ensure(!b, '已經選了「' + (b ? RITES[b.k].n : '') + '」，今天不能再辦這一場');
  const t = x.t[Number(i)]; C.ensure(t && !t.done, '這件事已經準備好了'); t.done = true; S.xp += 5; p.faith = Math.min(C.MAX_FAITH ?? 1000000, (p.faith || 0) + 5);
  const off = S.list.filter(o => o !== x && o.st === 'open' && !o.t.some(q => q.done) && (RITES[x.k].ex?.includes(o.k) || RITES[o.k].ex?.includes(x.k))); for (const o of off) { o.st = 'shut'; o.by = x.k; }
  return { id, i: Number(i), xp: 5, faith: 5, ready: x.t.every(q => q.done), text: TASK[t.k](t.a)[1], shut: off.map(o => RITES[o.k].n) };
}
// What the mood in the air and the islands around make of it.
function measure(p, x, now) {
  const S = p.svc, X = RITES[x.k], notes = []; let m = 1; const n = S.held[x.k]?.n || 0;
  for (const a of alive(S, now)) { if (a.k === x.k) continue; if (HELPS[a.a]?.includes(X.a)) { m += .25; notes.push(['up', '「' + RITES[a.k].n + '」的餘韻幫了忙']); } else if (HINDERS[a.a]?.includes(X.a)) { m -= .25; notes.push(['down', '「' + RITES[a.k].n + '」的餘韻還在，有點辦不起來']); } }
  const echo = []; for (const I of I2.isles(p)) { const F = I.folk; if (!F?.k) continue; const own = F.rites?.includes(X.st[0]) || F.learnt?.includes(x.k), on = F.now && F.now.until > now; if (own || on) echo.push([I, on]); }
  if (echo.length) { m += Math.min(.5, .2 * echo.length + (echo.some(e => e[1]) ? .1 : 0)); notes.push(['up', echo.map(e => I2.islandName(e[0])).join('、') + '也有同樣的儀式，兩邊一起共鳴']); }
  if (X.pair) notes.push(['up', '合祭：' + PAIR[x.k] + '一起到場']);
  return { m: Math.max(.5, Math.min(2.2, m)), notes, echo: echo.map(e => e[0]), n };
}
export function hold(p, id, now, rnd) {
  const S = state(p), x = find(p, id), X = RITES[x.k], l0 = levelOf(S.xp); C.ensure(x.st === 'open', '這場儀式已經辦過了'); C.ensure(x.t.every(t => t.done), '還有東西沒有準備好'); C.ensure((S.done || 0) < heldMax(l0), '今天的儀式已經辦完了，明天再來'); const b = shut(S, x); C.ensure(!b, '今天不能再辦這一場');
  const M = measure(p, x, now), n = M.n + 1, ms = mastery(n), up = ms > mastery(M.n), xp = Math.round((X.big ? 45 : 28) * M.m * (X.pair && l0 >= 8 ? 2 : 1)) + (up ? 10 * ms : 0), faith = Math.min(150, Math.round((X.big ? 60 : 35) * M.m)), dev = M.echo.length ? 4 : 0;
  S.held[x.k] = { n, t: now }; S.done = (S.done || 0) + 1; S.xp += xp; p.faith = Math.min(C.MAX_FAITH ?? 1000000, (p.faith || 0) + faith); x.st = 'held'; x.at = now; x.v = ms; for (const o of S.list) if (o.st === 'open' && (X.ex?.includes(o.k) || RITES[o.k].ex?.includes(x.k))) { o.st = 'shut'; o.by = x.k; }
  S.air = [...alive(S, now).filter(a => a.k !== x.k), { k: x.k, a: X.a, until: now + airTime(l0) }].slice(-4); S.past = [{ k: x.k, t: now, v: ms, why: x.why }, ...S.past].slice(0, 20); S.total = (S.total || 0) + 1;
  const items = []; if (l0 >= 9 || rnd.int(0, 100) < (X.big ? 80 : 45)) { const pool = C.pools[X.big ? 2 : 1].items.filter(k => has(C.items, k)), item = pool[rnd.int(0, pool.length)]; p.inventory = { ...p.inventory, [item]: (p.inventory?.[item] || 0) + 1 }; items.push(item); }
  const l1 = levelOf(S.xp); if (l1 > l0) p.tickets = (p.tickets || 0) + 1;
  // The islands hear of it: they are glad, they remember, and what the shrine has mastered they take home.
  const learnt = [], told = []; for (const I of I2.isles(p)) { const s = I2.shrineRite(I, now, { k: x.k, name: X.n, kind: X.st[0], a: X.a, about: x.side === (I.side || 'E'), echo: dev && M.echo.includes(I), teach: n >= (l0 >= 7 ? 2 : 3), ex: X.ex || [] }); if (s?.learnt) learnt.push(I2.islandName(I)); if (s?.text) told.push(s.text); }
  p.rite = { id: rnd.hex(6), k: x.k, st: X.st, a: X.a, big: !!X.big, fx: X.fx || '', name: X.n, v: ms, t: now, until: now + LASTS, parts: [...new Set([...x.t.filter(t => t.k === 'invite').map(t => t.a), x.side, ...M.echo.map(I => I.side || 'E')])].filter(Boolean).slice(0, 3), guest: X.guest ? x.side : '' };
  const next = Object.keys(RITES).filter(k => RITES[k].after?.[0] === x.k && RITES[k].after[1] === n); refresh(p, now, rnd, next.length > 0 && S.list.length < SLOTS + 1);
  return { id, k: x.k, name: X.n, xp, faith, items, n, master: up ? MASTER[ms] : '', notes: M.notes, level: l1, up: l1 > l0 ? { title: TITLES[l1 - 1], perk: PERKS[l1 - 1], ticket: 1 } : null, learnt, told, opens: next.map(k => RITES[k].n) };
}
const live = (p, now) => p.rite && p.rite.until > now ? p.rite : null;
export function view(p, now) {
  if (!p.island) return { svc: null, rite: null }; const S = p.svc || { xp: 0, list: [], held: {}, past: [], air: [] }, l = levelOf(S.xp), ctx = S.list.length ? 1 : 0;
  const card = x => { const X = RITES[x.k], M = x.st === 'open' && ctx ? measure({ ...p, svc: S }, x, now) : null; return { id: x.id, k: x.k, name: X.n, desc: X.d, say: X.say, a: X.a, big: !!X.big, why: x.why, src: x.src, st: x.st, by: x.by ? RITES[x.by].n : '', ex: S.list.filter(o => o !== x && (X.ex?.includes(o.k) || RITES[o.k].ex?.includes(x.k))).map(o => RITES[o.k].n), notes: M?.notes || [], m: M ? Math.round(M.m * 100) : 100, xp: M ? Math.round((X.big ? 45 : 28) * M.m) : 0, n: S.held[x.k]?.n || 0, t: x.t.map(t => ({ k: t.k, a: t.a, who: t.who, isle: t.isle, done: t.done, text: t.k === 'invite' ? '邀請' + t.isle + '的「' + t.who.name + '」' : TASK[t.k](t.a)[0], n: t.k === 'gather' ? THINGS[t.a] : 1 })) }; };
  return { svc: { xp: S.xp, level: l, title: TITLES[l - 1], perk: PERKS[l - 1], from: LEVELS[l - 1], next: LEVELS[l] || 0, nextPerk: PERKS[l] || '', left: Math.max(0, heldMax(l) - (S.day === C.day(now) ? S.done || 0 : 0)), total: S.total || 0, list: S.day === C.day(now) ? S.list.map(card) : [], air: alive(S, now).map(a => ({ k: a.k, name: RITES[a.k].n, a: a.a, until: a.until })), held: Object.fromEntries(Object.entries(S.held).map(([k, h]) => [k, h.n])), past: S.past.slice(0, 8).map(q => ({ k: q.k, name: RITES[q.k].n, t: q.t })) }, rite: live(p, now) };
}
// The book of rites, for the page: sent once, on request.
export const book = p => Object.entries(RITES).map(([k, X]) => ({ k, name: X.n, desc: X.d, a: X.a, big: !!X.big, n: p.svc?.held?.[k]?.n || 0, after: X.after ? { k: X.after[0], name: RITES[X.after[0]].n, n: X.after[1], have: p.svc?.held?.[X.after[0]]?.n || 0 } : null, pair: X.pair ? PAIR[k] : null, ex: (X.ex || []).map(q => RITES[q].n), when: whenOf(X) }));
function whenOf(X) { const w = X.w, L = []; if (X.after || X.pair) return ''; if (w.date) return w.date[0].join('/') + '–' + w.date[1].join('/'); if (w.ev) L.push('附近的島上：' + w.ev.slice(0, 2).map(e => EV_WORD[e]).join('、')); if (w.isle || w.belief || w.faith) L.push('附近有合適的離島'); if (w.linked) L.push('離島連上以後'); if (w.season) L.push({ spring: '春天', summer: '夏天', autumn: '秋天', winter: '冬天' }[w.season[0]]); if (w.any) L.push('主神想到的時候'); return L.slice(0, 2).join('、'); }
// Emulator tests only: today's list of the given rites; '+' for everything got ready.
export function force(p, list, now, rnd) { const S = state(p); S.day = C.day(now); S.done = 0; const ctx = context(p, now); S.list = list.map(q => { const ready = q.endsWith('+'), k = ready ? q.slice(0, -1) : q; if (!has(RITES, k)) return null; const x = make(p, k, now, ctx, reasons(p, k, now, ctx)[0] || [1, '主神突然想到', ctx.isles[0]?.side || '', 'any']); if (ready) for (const t of x.t) t.done = true; return x; }).filter(Boolean); }
