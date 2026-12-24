// v320 請神入座: a shrine can enshrine another deity, as long as the player has met it. The deity may say no.
// The choice is kept on the shrine itself (tile.lore.kami), so that visitors see it too; without it the shrine has the
// deity it was made with. What a deity thinks of the player stays with the deity (deity.js, keyOf), wherever it lives.
import * as C from './core.js';
import * as D from './deity.js';
import * as G from './kguest.js';
import * as X from './dex.js';

export const WAIT = 3 * 3600000; // after a refusal the same deity is not asked again for three hours
// The deity each kind of shrine was made for: it feels at home there.
const HOME = { moai: 'makemake', olympus: 'zeus', parthenon: 'zeus', valhalla: 'odin', taiwanTemple: 'mazu', alien: 'raihoushin', stellar: 'hoshiwatari', tenmangu: 'tenjin', hachiman: 'hachimanGod', onbashira: 'takeminakata', sengen: 'sakuya', benten: 'benzaiten', ebisu: 'ebisuGod', tanabata: 'tanabataGod', ookami: 'makami', kirizaka: 'kiritomoshi', thunderDrum: 'raijin', seabed: 'sea', sky: 'skyTransit', starTower: 'skyTransit', inari: 'rice', royal: 'royalGuardian', urban: 'trade', cyber: 'net' };
// Which deity a shrine was made with is worked out by the page (from the seed); the server only makes sure that it is one it could be.
const FAMILY = { moai: 'makemake', olympus: 'zeus', valhalla: 'odin', taiwanTemple: 'mazu', alien: 'raihoushin', stellar: 'hoshiwatari', tenmangu: 'tenjin', hachiman: 'hachimanGod', onbashira: 'takeminakata', sengen: 'sakuya', benten: 'benzaiten', ebisu: 'ebisuGod', tanabata: 'tanabataGod', ookami: 'makami', kirizaka: 'kiritomoshi', thunderDrum: 'raijin' };
const CITY = { royal: ['royalGuardian'], urban: ['trade', 'cityGuard'], cyber: ['net', 'skyTransit'] };
const ROSTER = { sea: ['sumiyoshi', 'munakata', 'shiotsuchi'], water: ['takaokami', 'seoritsu'], rice: ['toyouke', 'ukemochi', 'harvest'], mountain: ['iwanaga', 'shirayama', 'sarutahiko'], forest: ['kayano', 'itakeru'], plain: ['ubusuna', 'uzume', 'omoikane', 'sukunahikona'] };
export function livesIn(a, id) {
  if (!id || a?.o !== 'shrine') return false; if (a.lore?.kami) return a.lore.kami === id;
  const f = a.complex?.family, t = a.lore?.type; return FAMILY[f] ? FAMILY[f] === id : CITY[f] ? CITY[f].includes(id) : id === t || !!ROSTER[t]?.includes(id);
}
const madeWith = (a, id) => livesIn({ ...a, lore: { ...a.lore, kami: '' } }, id);
const LINES = {
  nature: ['這裡的風還帶著別的味道，讓我再想想。', '山裡的花正要開，等開完再說。'],
  festive: ['今天的祭典我還沒逛完，改天再來找我。', '再熱鬧一點，我就搬過來。'],
  solemn: ['心意收到了，時候還沒到。', '入座是大事，容我再看看。'],
  water: ['水還沒流到這裡，再等一等。', '等潮水漲上來，我們再談。'],
  stone: ['我坐慣了自己的石頭，不急著搬。', '再給我一點時間，我動得慢。'],
  playful: ['抓到我再說！……今天沒抓到，下次吧。', '我還想在外面多玩幾天。'],
  tech: ['訊號不太穩，過一會兒再連線。', '我正在更新，請稍後再試。'],
};
const clean = v => typeof v === 'string' ? v.slice(0, 24) : '';
export const known = id => X.CATS.kami.all().includes(id);
export const baseOf = id => id === 'raijin' ? 'raijin' : Object.hasOwn(G.BASES, id) ? id : G.EXTRA[id];
// Whoever has lived here before comes back whenever it is asked. A stranger weighs the player's faith, how often they
// have met, whether the shrine suits it, and how often it has already been asked.
export function chance(p, a, id) {
  if (!id || p.kamiHome?.[id]) return 100;
  const met = Math.min(4, p.kamiMet?.[baseOf(id)] || 0), no = Math.min(4, p.kamiAsk?.[id]?.no || 0);
  const suits = HOME[a.complex?.family] === id || baseOf(id) === a.lore?.type;
  return Math.max(15, Math.min(92, Math.round(24 + 40 * (1 - Math.exp(-Math.max(0, p.faith || 0) / 2500)) + 4 * met + 9 * no + (suits ? 14 : 0))));
}
function shrine(p, i) { const a = p.island?.tiles?.[i]; C.ensure(Number.isInteger(i) && a?.o === 'shrine', '找不到這座神社'); return a; }
// Everyone the player could ask. `own` is the deity this shrine was made with, as the page works it out.
export function roster(p, i, own, now) {
  const a = shrine(p, i), here = a.lore?.kami || ''; if (known(own) && madeWith(a, own)) X.meetOwn(p, own); // nobody is a stranger at home
  const met = new Set(p.dex?.kami || []);
  const list = X.CATS.kami.all().map(id => { const w = p.kamiAsk?.[id]?.until || 0, seen = met.has(id); return { id, met: seen, ...(seen ? { chance: chance(p, a, id), home: !!p.kamiHome?.[id], wait: w > now ? w - now : 0, ...D.nature(p, a, id) } : {}) }; });
  return { i, here, own: known(own) && madeWith(a, own) ? own : '', faith: p.faith || 0, met: list.filter(k => k.met).length, total: list.length, list };
}
export function invite(p, i, id, own, now, rnd, force = '') {
  const a = shrine(p, i), here = a.lore?.kami || ''; id = clean(id); own = clean(own); if (id && id === own) id = ''; // back to the one it was made with, whichever that is
  C.ensure(id !== here, '祂已經是這座神社的主神了');
  if (!id) { delete a.lore.kami; return { i, id: '', ok: true, chance: 100, back: true }; }
  C.ensure(known(id), '找不到這位神明'); C.ensure((p.dex?.kami || []).includes(id), '還沒遇見過這位神明，要先見過面才能請祂');
  const ask = (p.kamiAsk ||= {})[id] || {}; C.ensure(!(ask.until > now), '祂剛剛婉拒了，過一陣子再請');
  const pct = chance(p, a, id), back = !!p.kamiHome?.[id], ok = back || (force ? force === 'yes' : rnd.int(0, 100) < pct);
  if (!ok) {
    p.kamiAsk[id] = { no: (ask.no || 0) + 1, until: now + WAIT }; const L = LINES[D.nature(p, a, id).trait] || LINES.solemn;
    return { i, id, ok: false, chance: pct, line: L[rnd.int(0, L.length)], wait: WAIT, next: chance(p, a, id) };
  }
  delete p.kamiAsk[id]; a.lore = { ...a.lore, kami: id }; (p.kamiHome ||= {})[id] = now; if (own && known(own) && madeWith(a, own)) p.kamiHome[own] ||= now;
  return { i, id, ok: true, chance: pct, back };
}
