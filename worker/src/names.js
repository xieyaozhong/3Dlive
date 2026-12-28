// v355 島名: what people call an island.
//
// Every island comes with the name on the chart (翠綠島, 雲海浮島 …). Those who live there soon call it something else:
// after the one who came first, after what they do all day, after a night nobody forgets, after the belief they grew and
// the rite they hold most. When something says more about the place than the name it has, they get together and want to
// change it; the player may agree, keep the old one, or choose the name. Nobody waits longer than a day for an answer.
// On feast days every island goes by another name for as long as the feast lasts, and then by its own again.
// What an island was called before stays in its book, with the reason.
//
// H.nm = { n name, k where it comes from, w reason, a, b, c what the reason is about, t since, by, hist, next, no, ask, al }
import * as C from './core.js';
const HOUR = 3600000, DAY = 24 * HOUR, TZ = 8 * HOUR;
export const ASK_HOURS = 24, KEEP = 5 * DAY, OWN_MAX = 8, HIST = 12;

export const BELIEF = {
  tree: ['老樹島', '千葉島', '神木之洲'], stone: ['坐石島', '不動島', '磐石之洲'], tide: ['潮音島', '浪鼓島', '白浪之洲'], shark: ['大牙島', '背鰭島', '深影之洲'],
  star: ['一星島', '牧星島', '星宿之洲'], cat: ['呼嚕島', '三花島', '貓神之洲'], flame: ['火種島', '不滅島', '長明之洲'], wind: ['借風島', '風話島', '北風之洲'],
  grain: ['一粒島', '稻穗島', '豐年之洲'], elder: ['燈影島', '記名島', '先人之洲'], cradle: ['搖籃島', '初啼島', '花籃之洲'], heart: ['心跳島', '脈動島', '島心之洲'],
  hand: ['援手島', '大手島', '恩手之洲'], box: ['想事島', '零號島', '長燈之洲'], spore: ['菇圈島', '小傘島', '螢菇之洲'], sweet: ['糖香島', '甜嘴島', '糖雨之洲'],
  snow: ['初雪島', '白眉島', '雪痕之洲'], spring: ['泉眼島', '井月島', '不涸之洲'],
};
export const RITE = { ring: '圓舞島', lantern: '流燈島', stack: '疊石島', feast: '一鍋島', march: '繞境島', hush: '靜聽島', mask: '百面島', leap: '跳火島', chant: '海歌島', drum: '鼓聲島', mochi: '米糕島', rope: '長繩島', pole: '彩帶島', kite: '紙鳶島', tale: '說書島', wash: '清香島' };
export const KIND = { farmer: '田家島', fisher: '漁火島', woodcutter: '斧聲島', gardener: '花匠島', mason: '石工島', merchant: '市集島', teamaster: '茶煙島', yumori: '湯屋島', apprentice: '鈴音島', monk: '誦經島', child: '童聲島', engineer: '齒輪島' };
// [name, why, how much it says about a place]
export const EVENT = {
  sick: ['守夜島', '那一夜大家輪流守著生病的人，天亮的時候，燒退了。', 9], hurt: ['補湯島', '受傷的人喝了大家燉的補湯，隔天就下床了。', 9], lost: ['引路島', '有人在霧裡迷了路，是島上的火把帶他回家的。', 11],
  gone: ['等船島', '有人出海沒有回來，岸邊每晚都留著一盞燈。', 12], sea: ['平安島', '落海的人平安上了岸，大家說這是一座好運的島。', 11], fire: ['春草島', '火燒過的地方，隔天就冒出了新的草。', 11],
  yokai: ['趕妖島', '妖怪把人帶走，大家敲著鼓去要了回來。', 12], quarrel: ['和好島', '大吵一架之後，整座島安靜了三天，然後就和好了。', 9], famine: ['分粥島', '存糧見底的那幾天，大家把最後一鍋粥分成了一樣多。', 12],
  storm: ['補橋島', '暴風雨過後，大家一起把橋一格一格補好。', 11], shark: ['躲鯊島', '鯊魚來過以後，出海的人都會先看一眼水面。', 12], birth: ['添丁島', '島上多了一個孩子，家家戶戶都掛出了彩帶。', 11],
  death: ['慰靈島', '有人走完了一生，大家在海邊替他留了一個位子。', 11], harvest: ['滿倉島', '收成多到倉庫關不上門，連路上都是米香。', 11], gift: ['回禮島', '神社島送來的禮物，大家一直記在心裡。', 7],
  fest: ['祭燈島', '那場祭典的燈籠，亮到隔天早上都沒有人捨得拿下來。', 9], help: ['恩人島', '最難的時候有人伸出了手，大家決定把這件事記在名字裡。', 9],
};
// The shrine island: by the aspect of the rites held there most.
export const ASPECT = {
  water: ['聽潮洲', '鎮海洲', '萬波之洲'], fire: ['篝火洲', '長明洲', '不夜之洲'], wind: ['紙鳶洲', '御風洲', '天風之洲'], earth: ['磐根洲', '鎮地洲', '大地之洲'],
  life: ['百花洲', '五穀洲', '生生之洲'], spirit: ['狐火洲', '鬼面洲', '幽世之洲'], moon: ['待月洲', '星渡洲', '月宮之洲'], sun: ['迎日洲', '曙光洲', '高天之洲'],
};
// Why: {a} {b} are names (a deity, a rite, people), {c} a number.
export const WHY = {
  chart: '海圖上一開始就是這個名字。', founder: '最早搬來的是 {a}，大家問路的時候，都說「去 {a} 那裡」。', kind: '島上的{a}最多，走到哪裡都遇得到。',
  belief0: '大家開始偷偷拜「{a}」，說著說著，就這樣叫起這座島了。', belief1: '「{a}」的信徒組成了講社，出海的人都用這個名字報上家門。', belief2: '「{a}」的祭典成了傳統，海圖上也改寫成這個名字。',
  rite: '島上三天兩頭就辦「{a}」，外地人都這樣認這座島。', cats: '貓比人還多，大家走路都要先看腳下。', love: '{a} 和 {b} 在這裡成了家，大家高興得把島名也改了。',
  elder: '長老一個比一個硬朗，有人說是這裡的風特別好。', big: '島越長越大，站在這頭，已經看不到那頭。', bath: '溫泉的熱氣遠遠就看得到，船都靠著它認路。', age: '從第一位島民搬來，已經過了 {c} 天。',
  theme: '從海上遠遠看過來，第一眼就是這個樣子。', aspect0: '這裡辦過「{a}」，來參拜的人就這樣叫它。', aspect1: '這裡常辦「{a}」，連離島的人都改口了。', aspect2: '「{a}」辦得最勤，遠方的船看到這裡，就知道快到了。',
  link: '橋一路通到好友的島，橋上的人就沒有停過。', friends: '好友一個接一個來參拜，石階都踩平了。', staff: '神職多了，鈴聲從早響到晚。', fish: '出海的船回來時，魚簍總是滿的。', hana: '牌樓裡洗牌的聲音，隔著海都聽得見。',
  pigeon: '信鴿來來去去，天空沒有一天是空的。', homeAge: '神社蓋好以後，已經過了 {c} 天。', you: '這是島主取的名字。',
};
export const MISC = { cats: '打盹島', love: '連理島', elder: '長壽島', big: '連天島', bath: '湯煙島', week: '七日島', month: '滿月島', hundred: '百日島', link: '同舟洲', friends: '千客洲', staff: '神樂洲', fish: '大漁洲', hana: '花牌洲', pigeon: '鴿信洲', homeMonth: '滿月洲', homeHundred: '百日洲' };
// Feast days: [key, from, to (month, day), the five names (shrine island, then the others), what is going on]. Lunar feasts go by the dates of 2027.
const F = (k, from, to, names, why, year) => ({ k, from, to, names, why, year });
export const FEASTS = [
  F('newyear', [1, 1], [1, 3], ['初日洲', '初浪島', '門松島', '初夢島', '年糕島'], '新年到了，第一道日光會先照到這裡。'),
  F('setsubun', [2, 3], [2, 3], ['豆撒洲', '福內島', '鬼外島', '豆香島', '假面島'], '今天撒豆子，鬼出去，福氣進來。'),
  F('lunar', [2, 5], [2, 9], ['紅燈洲', '春聯島', '炮竹島', '團圓島', '紅包島'], '過年了，紅燈籠從橋頭一路掛到橋尾。', 2027),
  F('yuanxiao', [2, 20], [2, 20], ['千燈洲', '兔燈島', '燈謎島', '天燈島', '湯圓島'], '元宵節，整座海都被燈籠照亮了。', 2027),
  F('hina', [3, 1], [3, 3], ['雛祭洲', '人偶島', '桃花島', '菱餅島', '紙雛島'], '大家把人偶請出來曬太陽，替孩子們祈福。'),
  F('hanami', [3, 25], [3, 31], ['花見洲', '落櫻島', '花筏島', '花影島', '櫻餅島'], '櫻花開了，誰都不想待在屋子裡。'),
  F('qingming', [4, 4], [4, 6], ['細雨洲', '青草島', '紙鷂島', '柳枝島', '追思島'], '清明時節，風裡都是青草的味道。'),
  F('songkran', [4, 13], [4, 15], ['潑水洲', '水花島', '沙塔島', '水盆島', '濕衣島'], '潑水節，走在路上的人沒有一個是乾的。'),
  F('duanwu', [6, 8], [6, 10], ['粽香洲', '龍舟島', '香包島', '鼓浪島', '艾草島'], '端午到了，鼓聲和粽葉香一起飄過海。', 2027),
  F('qixi', [8, 7], [8, 8], ['鵲橋洲', '牛郎島', '織女島', '銀河島', '乞巧島'], '七夕的晚上，每座島都在等鵲橋搭起來。', 2027),
  F('zhongyuan', [8, 15], [8, 17], ['送火洲', '水燈島', '普度島', '歸燈島', '引魂島'], '中元節，大家放水燈，替回家的人照路。', 2027),
  F('zhongqiu', [9, 13], [9, 16], ['望月洲', '玉兔島', '柚香島', '烤肉島', '團子島'], '中秋的月亮太圓了，誰都捨不得睡。', 2027),
  F('maple', [11, 15], [11, 21], ['紅葉洲', '拾楓島', '栗香島', '霜葉島', '秋燈島'], '滿山的葉子都紅了，整座島像著了火。'),
  F('winter', [12, 21], [12, 22], ['冬至洲', '柚浴島', '暖爐島', '長夜島', '紅豆島'], '一年裡最長的晚上，大家圍著爐子取暖。'),
  F('xmas', [12, 24], [12, 25], ['聖夜洲', '雪鈴島', '襪子島', '燭光島', '薑餅島'], '聖誕夜到了，家家戶戶都點起了小燈。'),
  F('yearend', [12, 31], [12, 31], ['除夜洲', '掃塵島', '守歲島', '敲鐘島', '麵香島'], '一年的最後一天，大家忙著把煩惱掃進海裡。'),
];
const SLOT = { '': 0, E: 1, W: 2, S: 3, N: 4 };
export function feastAt(t) { const d = new Date(t + TZ), n = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(), y = d.getUTCFullYear(); return FEASTS.find(f => n >= f.from[0] * 100 + f.from[1] && n <= f.to[0] * 100 + f.to[1] && (!f.year || f.year === y)) || null; }

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const cand = (n, k, w, s, o = {}) => ({ n, k, w, s, ...o });
// What it goes by today; `base` is the name on the chart.
export const shown = (q, base) => q?.al?.n || q?.n || base;
const pack = q => ({ n: q.n, k: q.k, w: q.w, ...(q.a ? { a: q.a } : {}), ...(q.b ? { b: q.b } : {}), ...(q.c ? { c: q.c } : {}) });
function adopt(q, x, t, by, base) {
  q.hist = [...(q.hist || []), q.n ? { ...pack(q), t: q.t, to: t, ...(q.by ? { by: q.by } : {}) } : { n: base, k: 'chart', w: 'chart', t: q.at0 || t, to: t }].slice(-HIST);
  for (const k of ['n', 'k', 'w', 'a', 'b', 'c', 'by']) delete q[k]; Object.assign(q, pack(x), { t, next: t + Math.min(14, 1 + 2 * q.hist.length) * DAY }, by ? { by } : {}); delete q.ask; // (the older a place, the less often it changes its name)
}
// One hour. o: { base, side, since, folk (somebody to do the naming), cands() , used, log(text), named(name), quiet }
export function tick(H, t, o) {
  const q = H.nm ||= { hist: [], at0: o.since || t }; let ch = false; const f = feastAt(t);
  if (!f && q.al) { delete q.al; ch = true; } else if (f && q.al?.k !== f.k && !(q.off > t) && q.by !== 'you' && o.folk) { q.al = { k: f.k, n: f.names[SLOT[o.side || ''] ?? 0] }; ch = true; o.log(f.why + '這幾天，大家都叫這裡「' + q.al.n + '」。'); }
  if (q.ask && q.ask.until <= t) { const x = q.ask; adopt(q, x, t, '', o.base); o.log('島民等不到你的回答，就先改口叫「' + x.n + '」了。'); o.named?.(x.n); ch = true; }
  if (!o.folk || q.ask || q.by === 'you' || t < (q.next || 0) || t - (o.since || t) < DAY) return ch;
  const hold = q.n ? 7.5 + Math.min(7.5, (t - q.t) / DAY * .35) : 0, gone = new Set([...(q.hist || []).slice(-5).map(h => h.n), ...(q.no || []).filter(z => t - z.t < 14 * DAY).map(z => z.n)]), wk = Math.floor((t + TZ) / (4 * DAY));
  let best = null; for (const x of o.cands()) { if (!x.n || x.n === q.n || x.n === o.base || gone.has(x.n) || o.used.has(x.n)) continue; const s = x.s + hash(x.n + (o.side || '') + wk) % 40 / 10; if (!best || s > best.s) best = { ...x, s }; }
  if (!best || best.s <= hold) return ch;
  if (!q.n || o.direct) { adopt(q, best, t, '', o.base); if (!o.quiet) o.log('不知道從誰開始，大家都改口叫這座島「' + best.n + '」了。'); o.named?.(best.n); return true; }
  q.ask = { ...pack(best), at: t, until: t + ASK_HOURS * HOUR }; o.log('島民聚在一起商量，想把「' + q.n + '」改叫「' + best.n + '」。'); return true;
}
// An island that was lived on before v355 has had other names already.
export function backfill(H, t, o, early) {
  const q = H.nm ||= { hist: [], at0: o.since || t }, age = t - (o.since || t); if (q.n || age < 5 * DAY || !early.length) return;
  let at = o.since + DAY; const L = early.filter(x => x.n !== o.base && !o.used.has(x.n)).slice(0, age > 12 * DAY ? 2 : 1);
  L.forEach((x, i) => { adopt(q, x, at, '', o.base); at += Math.max(2 * DAY, (age - 2 * DAY) * (i ? .5 : .4)); }); q.next = 0;
}
// The player answers: ok, keep, or a name of their own; and may leave it to the islanders again.
export function answer(H, d, t, o) {
  const q = H.nm ||= { hist: [], at0: o.since || t }, k = String(d.do || ''); if (['ok', 'own', 'back'].includes(k) && q.al) { delete q.al; q.off = t + 10 * DAY; } // an answer counts at once, feast or not
  if (k === 'ok') { C.ensure(q.ask, '這件事已經決定好了'); const x = q.ask; adopt(q, x, t, '', o.base); o.log('你點了頭，從今天起，這裡就叫「' + x.n + '」。'); o.named?.(x.n); return { name: x.n, was: q.hist[q.hist.length - 1].n }; }
  if (k === 'keep') { C.ensure(q.ask, '這件事已經決定好了'); const x = q.ask; delete q.ask; q.no = [...(q.no || []), { n: x.n, t }].slice(-6); q.next = t + KEEP; o.log('大家聽了你的意見，還是叫「' + (q.n || o.base) + '」。'); return { kept: q.n || o.base }; }
  if (k === 'own') { // (two letters take the room of one character)
    const n = String(d.name || '').replace(/[（）()「」『』<>·・]/g, '').replace(/\s+/g, ' ').replace(/(?<=[^\x00-\u024f]) | (?=[^\x00-\u024f])/g, '').trim(), len = [...n].reduce((k, c) => k + (/[\x00-\u024f\u0e00-\u0e7f]/.test(c) ? .5 : 1), 0), some = [...n].length; C.ensure(some >= 2, '島名至少要兩個字'); C.ensure(len <= OWN_MAX, '島名最多 ' + OWN_MAX + ' 個字'); C.ensure(!/[\u0000-\u001f\u007f]/.test(n) && !/^[\d\W_]+$/u.test(n.replace(/[\p{L}\p{N}]/gu, 'a')), '這個名字不能用'); C.ensure(!o.used.has(n), '已經有一座島叫這個名字了'); C.ensure(n !== q.n, '現在就叫這個名字');
    adopt(q, { n, k: 'you', w: 'you' }, t, 'you', o.base); o.log('島主替這座島取了名字：「' + n + '」。'); o.named?.(n); return { name: n, was: q.hist[q.hist.length - 1].n, own: true };
  }
  if (k === 'back') { // one of the names it had
    const i = Number(d.i), x = (q.hist || [])[i]; C.ensure(x, '找不到這個名字'); C.ensure(!o.used.has(x.n), '已經有一座島叫這個名字了'); q.hist = q.hist.filter((_, j) => j !== i); adopt(q, x, t, 'you', o.base); if (x.w === 'chart') { q.k = 'chart'; } o.log('大家又把這裡叫回「' + x.n + '」了。'); o.named?.(x.n); return { name: x.n, was: q.hist[q.hist.length - 1].n, own: true };
  }
  C.ensure(k === 'free' && q.by === 'you', '沒有這個選項'); delete q.by; q.next = t + DAY; o.log('島主說，以後島名就讓大家自己決定。'); return { free: true };
}
export function view(H, base, t) {
  const q = H.nm || {}, f = q.al && FEASTS.find(z => z.k === q.al.k); return { n: q.n || base, w: q.n ? q.w : 'chart', a: q.a || '', b: q.b || '', c: q.c || 0, k: q.k || 'chart', t: q.t || q.at0 || 0, by: q.by || '',
    ...(q.al ? { al: q.al.n, alWhy: f?.why || '' } : {}), hist: (q.hist || []).map(h => ({ n: h.n, w: h.w, a: h.a || '', b: h.b || '', c: h.c || 0, t: h.t, to: h.to, by: h.by || '' })), ask: q.ask ? { n: q.ask.n, w: q.ask.w, a: q.ask.a || '', b: q.ask.b || '', c: q.ask.c || 0, until: q.ask.until } : null };
}
export function rewind(H, ms) { const q = H.nm; if (!q) return; for (const k of ['t', 'at0', 'next']) if (q[k]) q[k] -= ms; for (const h of q.hist || []) { h.t -= ms; h.to -= ms; } for (const z of q.no || []) z.t -= ms; if (q.ask) { q.ask.at -= ms; q.ask.until -= ms; } }

// ---- the shrine island. rites: the table of rites.js (for the aspects), base: the name on the chart (from its own core)
export function homeCands(p, t, rites, base) {
  const L = [], held = p.svc?.held || {}, sum = {}, top = {}, tl = p.tally || {}, days = Math.floor((t - (p.nm?.at0 || t)) / DAY);
  L.push(cand(base, 'theme', 'theme', 5));
  for (const [k, h] of Object.entries(held)) { const X = has(rites, k) && rites[k]; if (!X || !has(ASPECT, X.a)) continue; sum[X.a] = (sum[X.a] || 0) + h.n; if (!top[X.a] || h.n > top[X.a][1]) top[X.a] = [X.n, h.n]; }
  for (const [a, n] of Object.entries(sum)) { const tier = n >= 12 ? 2 : n >= 5 ? 1 : 0; L.push(cand(ASPECT[a][tier], 'aspect:' + a, 'aspect' + tier, 6 + tier * 3.5 + Math.min(3, n * .3) + (p.nm?.k === 'aspect:' + a ? 4 : 0), { a: top[a][0] })); }
  if ((p.links || []).length) L.push(cand(MISC.link, 'link', 'link', 7 + p.links.length)); if ((p.friendIds || []).length >= 5) L.push(cand(MISC.friends, 'friends', 'friends', 7));
  let staff = 0; for (const a of p.island?.tiles || []) if (a?.residents) staff += a.residents.length; if (staff >= 6) L.push(cand(MISC.staff, 'staff', 'staff', 7.5));
  if ((tl.fish || 0) >= 30) L.push(cand(MISC.fish, 'fish', 'fish', 8)); if ((tl.pigeon || 0) >= 5) L.push(cand(MISC.pigeon, 'pigeon', 'pigeon', 8)); if ((p.hana?.games || 0) >= 10) L.push(cand(MISC.hana, 'hana', 'hana', 8));
  if (days >= 30 && days < 34) L.push(cand(MISC.homeMonth, 'age', 'homeAge', 12, { c: 30 })); if (days >= 100 && days < 106) L.push(cand(MISC.homeHundred, 'age', 'homeAge', 15, { c: 100 }));
  return L;
}
export const homeName = p => shown(p?.nm, '');
export function home(p, t, rites, base) {
  if (!p.island) return false; const q = p.nm; if (q?.hour && t - q.hour < HOUR) return false;
  // (another shrine island was made: it starts again without a name)
  const mark = String(p.island.seed ?? p.island.theme ?? '') + base; if (q && q.of && q.of !== mark && q.by !== 'you') delete p.nm;
  const since = p.nm?.at0 || t - Math.min(60, p.signTotal || 0) * DAY, o = { base: '神社島', side: '', since, folk: true, cands: () => homeCands(p, t, rites, base), used: usedBy(p, null), log: () => {}, quiet: true };
  // (a shrine island from before v355 has been called something already)
  let direct = false; if (!p.nm) { p.nm = { hist: [], at0: since }; if (t - since >= 5 * DAY && homeCands(p, t, rites, base).length > 1) { backfill(p, t, o, [cand(base, 'theme', 'theme', 5)]); direct = true; } }
  const ch = tick(p, t, { ...o, direct }); p.nm.hour = t; p.nm.of = mark; return ch;
}
export function homeAnswer(p, d, t) { C.ensure(p.island, '請先生成島嶼'); return answer(p, d, t, { base: '神社島', since: t, used: usedBy(p, null), log: () => {} }); }
// The names the player's other islands go by.
export function usedBy(p, H) { const out = new Set(); const add = q => { if (q?.n) out.add(q.n); if (q?.ask) out.add(q.ask.n); }; if (H) add(p.nm); for (const I of p.isles || (p.isle2 ? [p.isle2] : [])) if (I !== H) add(I.nm); return out; }
