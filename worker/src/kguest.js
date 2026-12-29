// v228 神明來訪與交涉. A deity other than the island's own descends for a few minutes. Tapping it lets the island's main
// deity parley with it: the more faith the player holds, the better the odds. Success brings that deity's own gift block
// or a day-long blessing; failure costs faith, a block from the bag, or sends a calamity to the islanders.
import * as C from './core.js';

// One gift block and one blessing per figure type. A blessing uses the same effect keys as the wardrobe sets.
export const BASES = {
  sea: { item: 'giftTide', bless: ['worship', 6] },
  water: { item: 'giftSpring', bless: ['recycle', 0.3] },
  mountain: { item: 'giftPeak', bless: ['cap', 30] },
  forest: { item: 'giftGrove', bless: ['observe', 6] },
  rice: { item: 'giftInari', bless: ['staff', 0.3] },
  harvest: { item: 'giftSheaf', bless: ['self', 10] },
  plain: { item: 'giftSun', bless: ['worship', 8] },
  trade: { item: 'giftCoin', bless: ['drawDiscount', 0.2] },
  royalGuardian: { item: 'giftSeal', bless: ['host', 6] },
  cityGuard: { item: 'giftWard', bless: ['cap', 30] },
  net: { item: 'giftCube', bless: ['drawDiscount', 0.2] },
  skyTransit: { item: 'giftGate', bless: ['omen', 2] },
};
export const GIFTS = Object.values(BASES).map(b => b.item);
// Named deities from the client's roster (KAMI_EXTRA) and the figure type each one borrows.
export const EXTRA = {"makemake": "mountain", "zeus": "mountain", "odin": "royalGuardian", "mazu": "water", "raihoushin": "skyTransit", "hoshiwatari": "skyTransit", "tenjin": "plain", "hachimanGod": "royalGuardian", "takeminakata": "mountain", "sakuya": "rice", "benzaiten": "water", "ebisuGod": "mountain", "tanabataGod": "skyTransit", "makami": "mountain", "kiritomoshi": "mountain", "sumiyoshi": "sea", "munakata": "water", "shiotsuchi": "mountain", "takaokami": "sea", "seoritsu": "water", "toyouke": "rice", "ukemochi": "rice", "iwanaga": "forest", "shirayama": "forest", "kayano": "forest", "itakeru": "plain", "ubusuna": "plain", "uzume": "rice", "omoikane": "cityGuard", "sarutahiko": "mountain", "sukunahikona": "plain"};
export const TTL = 6 * 60000, DAILY = 3, CHECK = 90000, CHANCE = 8, BLESS_MS = 24 * 3600000;

// 20% with nothing in hand, about half at 1,000 faith, three in four at 3,000, never above 85%.
export function chance(faith) { return Math.max(20, Math.min(85, Math.round(20 + 65 * (1 - Math.exp(-Math.max(0, Number(faith) || 0) / 1800))))); }
const baseOf = id => Object.hasOwn(BASES, id) ? id : EXTRA[id];

export function summon(p, now, rnd, own = '', force = '') {
  const ids = [...Object.keys(BASES), ...Object.keys(EXTRA)].filter(id => id !== own);
  const deity = baseOf(force) ? force : ids[rnd.int(0, ids.length)];
  p.kamiGuest = { id: rnd.hex(8), deity, base: baseOf(deity), at: now, until: now + TTL };
  return p.kamiGuest;
}
export function view(p, now) {
  const g = p.kamiGuest;
  return g && now < g.until ? { id: g.id, deity: g.deity, base: g.base, left: g.until - now, chance: chance(p.faith), item: BASES[g.base].item, bless: BASES[g.base].bless } : null;
}
export function blessView(p, now) { const b = p.blessing; return b && now < b.until ? { base: b.base, deity: b.deity, key: b.key, val: b.val, left: b.until - now } : null; }
// Added to the wardrobe set's effects; the odds of an apparition multiply, everything else adds.
export function effects(p, now, fx = {}) {
  const b = p.blessing; if (!b || !(now < b.until)) return fx;
  return { ...fx, [b.key]: b.key === 'omen' ? (fx.omen || 1) * b.val : (fx[b.key] || 0) + b.val };
}
// `calamity()` opens an incident among the islanders and returns the victim's name, or null if nobody lives there.
export function parley(p, id, now, rnd, calamity, force = '') {
  const g = p.kamiGuest, last = p.kamiGuestLast;
  if (last && typeof id === 'string' && last.id === id) return { ...last.out, replayed: true };
  C.ensure(g && g.id === id && now < g.until, '神明已經離去');
  const pct = chance(p.faith), B = BASES[g.base];
  const ok = force ? ['item', 'bless'].includes(force) : rnd.int(0, 100) < pct;
  let out;
  if (ok) {
    const had = (p.kamiGifts || {})[g.base] || 0, kind = force || (!had || rnd.int(0, 100) < 50 ? 'item' : 'bless');
    if (kind === 'item') {
      p.inventory = { ...p.inventory, [B.item]: (p.inventory?.[B.item] || 0) + 1 }; p.kamiGifts = { ...(p.kamiGifts || {}), [g.base]: had + 1 };
      out = { ok: true, kind, item: B.item, count: 1 };
    } else {
      p.blessing = { base: g.base, deity: g.deity, key: B.bless[0], val: B.bless[1], until: now + BLESS_MS };
      out = { ok: true, kind, key: B.bless[0], val: B.bless[1], hours: BLESS_MS / 3600000 };
    }
  } else {
    let kind = force || (r => r < 45 ? 'faith' : r < 75 ? 'block' : 'curse')(rnd.int(0, 100));
    if (kind === 'curse') { const who = calamity(); if (who) out = { ok: false, kind, who }; else kind = 'faith'; }
    if (kind === 'block') {
      // Ordinary blocks only: never a deity's gift, and never something that is not a block.
      const have = Object.entries(p.inventory || {}).filter(([k, n]) => n > 0 && Object.hasOwn(C.items, k) && !k.startsWith('gift') && !k.startsWith('kami') && !C.KEPT.has(k));
      if (have.length) {
        const [k, n] = have[rnd.int(0, have.length)], take = Math.min(n, rnd.int(0, 100) < 35 ? 2 : 1);
        p.inventory = { ...p.inventory, [k]: n - take }; out = { ok: false, kind, item: k, count: take };
      } else kind = 'faith';
    }
    if (kind === 'faith') { const lose = Math.min(p.faith, Math.max(10, Math.min(300, Math.round(p.faith * 0.08)))); p.faith -= lose; out = { ok: false, kind, faith: lose }; }
  }
  out = { ...out, chance: pct, deity: g.deity, base: g.base };
  p.kamiGuest = null; p.kamiMet = { ...(p.kamiMet || {}), [g.base]: ((p.kamiMet || {})[g.base] || 0) + 1 }; p.kamiGuestLast = { id, out };
  return out;
}
