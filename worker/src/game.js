// Server-authoritative game actions. Ported from the former Firebase Cloud Function.
// `db` is synchronous (Durable Object SQLite); all writes are buffered and committed at the end,
// so a failed check never leaves a half-applied action.
import * as C from './core.js';
import * as L from './ledger.js';
import * as W from './wardrobe.js';
import * as S from './season.js';
import * as X from './dex.js';
import * as Q from './commission.js';
import * as Soc from './social.js';
import * as P from './push.js';
import * as F from './fair.js';
import * as A from './achieve.js';
import * as Sp from './spirit.js';
import * as F2 from './fest2.js';
import * as Club from './club.js';
import * as M from './mail.js';
import * as D from './deity.js';
import * as I2 from './isle2.js';
import * as K from './cores.js';
import * as G from './kguest.js';
import * as HC from './homecore.js';
import * as LK from './links.js';
import * as LN from './lanterns.js';
import * as V from './invite.js';
import * as R from './roam.js';
import * as HA from './hana.js';
import * as JT from './joint.js';
import * as SV from './rites.js';
import * as HT from './hearts.js';
import * as BD from './bonds.js';
import * as FI from './fish.js';
import * as PO from './post.js';
import * as SG from './swing.js';
import * as NM from './names.js';
import * as MY from './myth.js';
import { homeKind, homeNames } from './homecores.js';
// v355: what the shrine island goes by.
const CHART = homeNames(), homeName = (p, now) => p.island ? NM.home(p, now, SV.RITES, CHART[homeKind(p.island)]?.isle || '神社島') : false;
// A blessing won from a visiting deity adds to whatever the wardrobe set gives; so do the holy beasts that live on the island.
const FX = (p, now) => MY.effects(p, G.effects(p, now, W.effects(p)));
// v281: which portraits of each role the player has ever had on staff; those count as unlocked in the portrait codex.
function seenLooks(p) {
  if (!p.island) return false; let changed = false; const seen = { ...(p.staffSeen || {}) };
  for (const i of C.shrineAnchors(p.island)) for (const r of p.island.tiles[i].residents || []) {
    if (!Number.isInteger(r.look)) continue; const list = seen[r.role] || [];
    if (!list.includes(r.look)) { seen[r.role] = [...list, r.look].sort((a, b) => a - b); changed = true; }
  }
  if (changed) p.staffSeen = seen; return changed;
}
const staffPayout = (p, base, now) => base + Math.floor(base * (FX(p, now).staff || 0));
// v273 好感度: each talk pays a little faith; a role's total bond unlocks her further portraits in the gallery.
const TALK_FAITH = 3, ROLE_BOND_STEPS = [{ at: 3, faith: 30, portrait: 1 }, { at: 8, faith: 60, portrait: 2 }, { at: 15, faith: 100, portrait: 3 }];

export class GameError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

const uidOk = s => typeof s === 'string' && s.length > 0 && s.length <= 128 && !s.includes('/');
const starterInventory = { raise: 8, path: 12, grass: 5, tree: 3, flower: 5, lamp: 2 };

// Reuse the established shard odds for first arrivals. A ticket improves the
// relative weight of the rarer roles, never the levels of staff being moved.
const START_STAFF_CHANCE = 55;
const STAFF_POOLS = {
  normal: C.STAFF_SHARD_ROLES,
  silver: [['miko', 24], ['negi', 18], ['monk', 9], ['kagura', 12], ['gagaku', 10], ['yamabushi', 9], ['onmyoji', 10], ['guji', 5], ['kitsune', 2], ['saio', 1]],
  gold:   [['miko', 18], ['negi', 15], ['monk', 6], ['kagura', 12], ['gagaku', 11], ['yamabushi', 9], ['onmyoji', 14], ['guji', 9], ['kitsune', 4], ['saio', 2]],
};
function residentRoles(island) {
  return new Set(C.shrineAnchors(island).flatMap(i => island.tiles[i].residents.map(r => r.role)));
}
function staffPool(kind, roles, lastVisit) {
  return STAFF_POOLS[kind].filter(([role]) => role !== lastVisit && !(roles.size === 1 && roles.has(role)));
}
function rollStaff(pool, rnd) {
  const total = pool.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = rnd.int(0, total);
  for (const [role, weight] of pool) {
    if (roll < weight) return role;
    roll -= weight;
  }
  throw new Error('Invalid staff weights');
}
// Use the same filtered weights for the picker and the actual server roll.
function staffPreview(generated, staff) {
  const roles = new Set(staff.map(r => r.role));
  if (roles.size >= 2) return null;
  const pools = { normal: staffPool('normal', roles) };
  if (generated) {
    pools.silver = staffPool('silver', roles);
    pools.gold = staffPool('gold', roles);
  }
  return { chance: generated ? 100 : START_STAFF_CHANCE, pools };
}

function publicPlayer(p, now) {
  const staff = C.staffView(p.island, now);
  return {
    uid: p.uid, name: p.name, code: p.code, faith: p.faith, tickets: p.tickets, inventory: p.inventory,
    generated: !!p.island, revision: p.revision, fireVersion: 1, friendIds: p.friendIds, incoming: p.incoming,
    outgoing: p.outgoing, visits: p.visits || [],
    homeName: p.island ? NM.view(p, '神社島', now) : null,
    staff, staffPreview: staffPreview(!!p.island, staff), pendingFaith: staff.reduce((n, r) => n + r.pending, 0), shards: p.shards || { staff: 0, pet: 0 },
    pets: p.island?.pets || [], staffSlots: C.freeShrine(p.island || { tiles: [] }) >= 0,
    kami: { seen: p.kamiDay === C.day(now) ? p.kamiSeen || 0 : 0, limit: OBSERVE_DAILY },
    guestsNew: guestView(p, now).unseen, silver: p.silver || 0, gold: p.gold || 0, wanderer: wanderView(p, now), yokai: yokaiView(p, now), kamiGuest: G.view(p, now), blessing: G.blessView(p, now), guideRewarded: !!p.guideReward, dressLeft: (p.dressPlan || []).length,
    recycleRates: L.RECYCLE_RATES, ...L.reclaimView(p), ...W.wardrobeView(p), ...D.view(p, now), ...I2.view(p, now), ...K.view(p, now), ...HC.view(p, now), ...LK.view(p, now), ...JT.view(p, now), ...SV.view(p, now), ...HT.view(p, now),
    popWeek: p.pop && p.pop.week === Soc.weekKey(now) ? p.pop.n : 0, staffSeen: p.staffSeen || {}, staffBond: p.staffBond || {}, staffMet: p.dex?.staff || [], bondSteps: ROLE_BOND_STEPS, shrineSwap: p.island ? C.replaceInfo(p.island, new Set(Object.keys(L.ledger(p).shrines).map(Number))) : null, freeDraw: p.freeDrawDay !== C.day(now), pity: { n: p.pity || 0, need: C.PITY }, ...MY.view(p), drawThemes: [...MY.owned(p, C.THEME_KEYS)], drawTotal: p.drawTotal || 0, drawLog: p.drawLog || [],
    drawCost: [1, 10].map(n => Math.round(C.COST_DRAW * n * (1 - (FX(p, now).drawDiscount || 0)))),
    event: (ev => ev && { id: ev.id, name: ev.name, theme: ev.theme || 'xmas', until: ev.to, pool: ev.pool.map(([item, w, q, rarity]) => ({ item, chance: w, quantity: q, rarity })), buy: ev.buy, bag: ev.bag ? { ...ev.bag, bought: p.bagDay === C.day(now) } : null })(C.activeEvent(now)),
    eventNext: (ev => ev && { id: ev.id, name: ev.name, theme: ev.theme, from: ev.from, show: ev.show, fresh: ev.fresh })(C.nextEvent(now)),
    hana: { table: p.hana?.table || null }, season: S.view(p, now), dexReady: X.ready(p), push: P.view(p), fair: F.view(p, now), title: A.titleOf(p), titleId: p.title || '', achReady: A.ready(p), spirit: Sp.view(p, now), mermaidToday: p.mermaidDay === C.day(now), fest2: F2.view(p, now), storyReady: D.storyReady(p), clubInvites: (p.clubInvites || []).length, inClub: !!p.club, commReady: Q.ready(p, now), commOpen: Q.openKinds(p, now), commList: Q.view(p, now).list, crowns: p.crowns || 0, signDays: p.signTotal || 0, signStep: p.sign7 ?? (p.signStreak || 0) % 7, signTo30: 30 - (p.sign30 ?? (p.signStreak || 0) % 30), lantern: LN.view(p, now),
    today: { signed: p.signDay === C.day(now), self: p.rewardDay === C.day(now) && !!p.selfPrayed, visited: p.rewardDay === C.day(now) ? (p.visitedToday || []).length : 0, comm: Q.count(p, now) },
  };
}
// Divine manifestations (神明顯現): the server grants them, the player earns faith by observing one while it is present.
const OMEN_COOLDOWN = 15000, OMEN_TTL = 150000, OMEN_MIN_AGE = 2000, OMEN_DAILY = 10, OBSERVE_DAILY = 6;
const OMEN_REWARD = { ambient: 8, visit: 12 }, OMEN_CHANCE = { ambient: 30, visit: 35 };
// Wandering staff (v151): besides the shop, staff only join by chance. While the owner is on their own island the
// client asks every ~minute; the server rolls at most once per WANDER_CHECK, at most WANDER_DAILY times a day,
// and only while a shrine has room. Recruiting the wanderer is free but must happen before it leaves.
const WANDER_CHECK = 50000, WANDER_TTL = 180000, WANDER_DAILY = 3, WANDER_CHANCE = 10; // v268: up to three visits a day
// Silent encounters. Only a timely greeting on the owner's island consumes a roll.
// Rolled on the same once-a-minute check as wandering staff, at most YOKAI_DAILY visits a day.
const YOKAI_CHECK = 45000, YOKAI_TTL = 240000, YOKAI_DAILY = 3, YOKAI_CHANCE = 9;
const YOKAI = {
  tengu: { name: '天狗', special: 'tenguFan', ordinary: ['pine', 'maple', 'rock', 'tree', 'bamboo'] },
  kappa: { name: '河童', special: 'kappaSpring', ordinary: ['iris', 'hydrangea', 'water', 'flower', 'rice'] },
};
const SPECIAL_CHANCE = 15, COMMON_CHANCE = 50;
function encounterGift(kind, rnd) {
  const { special, ordinary } = YOKAI[kind], roll = rnd.int(0, 100);
  if (roll < SPECIAL_CHANCE) return { outcome: 'exclusive', item: special, count: 1 };
  if (roll < SPECIAL_CHANCE + COMMON_CHANCE) {
    return { outcome: 'common', item: ordinary[rnd.int(0, ordinary.length)], count: 1 };
  }
  return { outcome: 'none', item: null, count: 0 };
}
function yokaiView(p, now) { const y = p.yokai; return y && now < y.until ? { id: y.id, kind: y.kind, name: YOKAI[y.kind].name, left: y.until - now } : null; }
function wanderView(p, now) { const w = p.wanderer; return w && now < w.until ? { id: w.id, role: w.role, roleName: C.STAFF[w.role].name, left: w.until - now } : null; }
function kamiReset(p, now) { const d = C.day(now); if (p.kamiDay !== d) { p.kamiDay = d; p.kamiGranted = 0; p.kamiSeen = 0; } }
function grantOmen(p, island, owner, i, trigger, now, rnd, chance = OMEN_CHANCE[trigger]) {
  kamiReset(p, now);
  if (p.omen && !p.omen.observed && now < p.omen.expires) return null; // one at a time
  if (p.kamiGranted >= OMEN_DAILY || rnd.int(0, 100) >= chance * (FX(p, now).omen || 1)) return null;
  p.kamiGranted++;
  p.omen = { id: rnd.hex(8), i, owner, seed: island.tiles[i].lore?.seed ?? 0, trigger, started: now, expires: now + OMEN_TTL, observed: false };
  return { id: p.omen.id, i, trigger, reward: OMEN_REWARD[trigger] };
}
// Terrain update (v143): players whose island existed before it get one free generation ticket, once.
const TERRAIN_GIFT = { tickets: 1, reason: 'terrain-v143' };
// Guests: the host keeps a short log of friends arriving, praying and leaving, and sees who is there now.
const NOTE_WINDOW = 15 * 60000, NOTE_DAILY = 5;
const GUEST_LOG = 60, GUEST_PRESENT_MS = 10 * 60000;
function guestEvent(host, guest, kind, extra, now) {
  if (kind === 'leave' && host.guestLive) delete host.guestLive[guest.uid];
  host.guests = [{ uid: guest.uid, name: guest.name, title: A.titleOf(guest), kind, t: now, look: W.publicLook(guest), ...extra }, ...(host.guests || [])].slice(0, GUEST_LOG);
}
function guestView(p, now, db) {
  const log = (p.guests || []).filter(e => p.friendIds.includes(e.uid)), latest = new Map();
  for (const e of log) if (e.kind !== 'pet' && !latest.has(e.uid)) latest.set(e.uid, e);
  const present = [...latest.values()].filter(e => { const live = p.guestLive?.[e.uid]; return e.kind !== 'leave' && (live && live.t >= e.t ? now - live.t < 45000 : now - e.t < GUEST_PRESENT_MS); }).map(e => {
    const live = p.guestLive?.[e.uid];
    if (!live || live.t < e.t || now - live.t > 45000) return e;
    if (live.revision !== p.revision) return { ...e, tile: null, kind: 'arrive' };
    const emote = A.liveEmote(live.emote, now);
    return { ...e, tile: live.tile ?? e.tile, t: live.t, look: live.look || e.look, title: live.title ?? e.title, kind: live.tile !== e.tile ? 'walk' : e.kind, ...(live.used ? { used: live.used } : {}), ...(emote ? { emote } : {}) };
  });
  // v319: friends who walked over the bridge are here too, as long as they keep walking about
  for (const [k, l] of Object.entries(p.guestLive || {})) if (l.walk && now - l.t < 45000 && p.friendIds.includes(k) && !present.some(e => e.uid === k)) present.push({ uid: k, name: l.name || '好友', title: l.title, kind: 'walk', t: l.t, tile: l.revision === p.revision ? l.tile : null, look: l.look, walk: true });
  // v323: the same for everybody who came over by themselves, wherever on the islands they are (see roam.js)
  if (db) for (const e of R.guests(db, p, now)) if (!present.some(x => x.uid === e.uid)) present.push({ uid: e.uid, name: e.name || '好友', title: e.title, kind: 'walk', t: e.t, tile: e.k[0] === 'm' ? Number(e.k.slice(1)) : null, look: e.look, walk: true });
  const seen = p.guestsSeen || 0, unseen = new Set(log.filter(e => e.t > seen && e.kind !== 'leave').map(e => e.uid)).size;
  return { present, log: log.slice(0, 30), unseen, now };
}
// v241 daily activity counters for the admin dashboard (meta "stats", the last five weeks).
export function stat(db, now, key, n = 1) {
  if (typeof db.getMeta !== 'function' || typeof db.putMeta !== 'function' || !n) return;
  const d = C.day(now), all = db.getMeta('stats') || {}, day = all[d] ||= {};
  day[key] = (day[key] || 0) + n;
  const keys = Object.keys(all).sort(); while (keys.length > 35) delete all[keys.shift()];
  db.putMeta('stats', all);
}
const STAT_ACTIONS = { mermaid: 'mermaid', storyRead: 'story', clubGive: 'club', clubCreate: 'clubNew', fest2: 'fest2', term: 'term', qixiCard: 'qixi', spirit: 'spirit', emote: 'emote', achClaim: 'ach', fairPlay: 'fair', fairDice: 'dice', fairSnack: 'snack', procession: 'procession', finish: 'worship', visit: 'visit', draw: 'draw', eventDraw: 'eventDraw', eventBag: 'bag', offer: 'offer', commClaim: 'comm', commHand: 'comm', isleHand: 'hand', emaWrite: 'ema', emaPray: 'emaPray', stageVote: 'vote', redOpen: 'red', redGive: 'redGive', setsubun: 'oni', lion: 'lion', lanternRelease: 'lantern', riddleAnswer: 'riddle', generate: 'generate', regen: 'regen', place: 'place', autoPlace: 'place', friendNote: 'note', commPhoto: 'photo', yokaiGreet: 'yokai', parley: 'parley' };
// v334: whoever has an island has a 牌樓, on it or in the bag; after a new generation another one is put in the bag.
// v353: the same for the 釣具店 and the 魚屋.
const HOUSES = ['hanaro', 'tackleShop', 'fishShop', 'postOffice'];
const keepHouse = p => { if (!p.island) return false; let gave = false; for (const k of HOUSES) if (!((p.inventory?.[k] || 0) > 0 || p.island.tiles.some(a => a && a.o === k))) { p.inventory = { ...(p.inventory || {}), [k]: 1 }; gave = true; } return gave; };
const migrate = (p, now) => { let changed = false; if (!p.shards) { p.shards = { staff: 0, pet: 0 }; changed = true; }
  if (p.island && p.terrainGift === undefined) { p.tickets = (p.tickets || 0) + TERRAIN_GIFT.tickets; p.terrainGift = now; p._gift = TERRAIN_GIFT; changed = true; }
  // v151: every player who existed before silver/gold tickets gets one of each, once.
  if (p.premiumGift === undefined) { p.silver = (p.silver || 0) + 1; p.gold = (p.gold || 0) + 1; p.premiumGift = now; p._gift = { ...(p._gift || {}), silver: 1, gold: 1 }; changed = true; }
  // v153: new island generator; every existing player gets one generation, silver and gold ticket, once.
  const ev = C.activeEvent(now); if (ev && p.island && p.eventGift !== ev.id) { p.eventGift = ev.id; p.inventory = { ...(p.inventory || {}) }; for (const [k, n] of Object.entries(ev.gift)) p.inventory[k] = (p.inventory[k] || 0) + n; p._gift = { ...(p._gift || {}), items: { ...ev.gift }, event: ev.name }; changed = true; }
  // v334: the 牌樓, one for everybody who has an island.
  if (p.island && !p.hanaGift) { p.hanaGift = now; keepHouse(p); p._gift = { ...(p._gift || {}), hana: 1 }; changed = true; } // (a new island has been given its one already)
  if (keepHouse(p)) changed = true;
  if (PO.arrive(p, now)) changed = true; // v354: a pigeon has come
  if (p.grant153 === undefined) { p.tickets = (p.tickets || 0) + 1; p.silver = (p.silver || 0) + 1; p.gold = (p.gold || 0) + 1; p.grant153 = now; const g = p._gift || {}; p._gift = { ...g, tickets: (g.tickets || 0) + 1, silver: (g.silver || 0) + 1, gold: (g.gold || 0) + 1 }; changed = true; } if (C.normalizeStaff(p.island, now)) changed = true; if (C.futureLegacy(p.island)) changed = true; if (C.seabedMetroLegacy(p.island)) changed = true; p._migrated = changed; return p; };
// Snapshot tag also catches changes that intentionally do not advance the topology revision
// (staff, pets, fortune text). This is a cache validator, never an authorization token.
function visitSnapshotTag(island) {
  const raw = JSON.stringify(island); let a = 2166136261, b = 0x9e3779b9;
  for (let i = 0; i < raw.length; i++) { const c = raw.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822519); }
  return raw.length + ':' + (a >>> 0).toString(16) + ':' + (b >>> 0).toString(16);
}
function syncVisit(db, uid, d, now) {
  const p = db.get(uid); C.ensure(p?.session && p.session.id === d.session, '拜訪已失效，請重新傳送');
  const ss = p.session, host = db.get(ss.owner);
  C.ensure(host?.island && p.friendIds.includes(host.uid) && host.friendIds.includes(uid), '好友關係或島嶼已失效');
  settlePlayerFire(host,now);
  const gr = C.graph(host.island.tiles), changed = ss.revision !== host.revision;
  // When the island changes, preserve the last verified position only if its origin and route
  // remain valid. Otherwise return to a legal spawn and restart movement timing.
  let reset = false;
  if (changed) {
    const origin = ss.at, old = ss.liveAt ?? origin;
    if (!gr.nodes.has(origin) || !gr.nodes.has(old) || !C.distances(gr, origin).has(old)) {
      const at = C.spawn(host.island.tiles); C.ensure(at >= 0, '好友島嶼沒有可通行的參道');
      ss.at = at; ss.entered = now; ss.liveAt = at; ss.liveTime = now; reset = true;
    }
    ss.revision = host.revision; p.ritual = null;
  }
  let at = ss.liveAt ?? ss.at;
  if (!reset && Number.isInteger(d.at) && gr.nodes.has(d.at)) {
    const dist = C.distances(gr, at).get(d.at), fromStart = C.distances(gr, ss.at).get(d.at);
    const speed = FX(p, now).speed || 1, elapsed = Math.max(0, now - (ss.liveTime ?? ss.entered));
    if (Number.isInteger(dist) && Number.isInteger(fromStart) && dist * 350 / speed <= elapsed + 350 && fromStart * 350 / speed <= now - ss.entered + 350) at = d.at;
  }
  const moved = ss.liveAt !== at; ss.liveAt = at;
  if (moved || !Number.isFinite(ss.liveTime)) ss.liveTime = now;
  const tag = visitSnapshotTag(host.island), live = host.guestLive || {};
  // Presence is separate from the journal: periodic updates must not create arrivals or rewards.
  for (const k of Object.keys(live)) if (now - live[k].t > 600000 || !host.friendIds.includes(k)) delete live[k];
  // v214: when the guest last used their hand item, so the host and other guests can see it acted out.
  const used = Number.isFinite(d.used) && d.used > now - 60000 && d.used <= now + 5000 ? Math.floor(d.used) : live[uid]?.used;
  const em = A.liveEmote(live[uid]?.emote, now);
  live[uid] = { tile: at, t: now, revision: host.revision, look: W.publicLook(p), title: A.titleOf(p), ...(used ? { used } : {}), ...(em ? { emote: em } : {}) }; host.guestLive = live;
  db.put(p); db.put(host);
  R.say(db, p, d.roam, now, host.uid);
  return { visitSync: { uid: host.uid, session: ss.id, revision: host.revision, tag, at, from: ss.at, reset, island: d.tag === tag && !changed ? null : host.island, guests: guestView(host, now, db).present.filter(e => e.uid !== uid), roam: R.about(db, host, uid, now), hostTitle: A.titleOf(host), hostEmote: A.liveEmote(host.hostEmote, now) } };
}
// Server clock and authoritative island tiles determine fire outcomes. No client can edit a friend's island.
function settlePlayerFire(p,now){const before=C.fireTag(p.island),burned=C.fireSettle(p.island,now);if(burned.length)L.syncLedger(p);return {burned,changed:before!==C.fireTag(p.island)}}
function fireAction(db,uid,d,now,rnd,pub){
 const p=db.get(uid); C.ensure(p?.island&&!p.session,'請先回到自己的島嶼');
 const settled=settlePlayerFire(p,now);let changed=settled.changed,ignited=false,rescued=false;
 if(d.action==='fireStrike'){
  if(Number.isInteger(d.i)&&C.fireEligible(p.island.tiles[d.i])&&!C.fireBurning(p.island.tiles[d.i])&&now-(p.fireAttemptAt||0)>=C.FIRE_COOLDOWN){
   p.fireAttemptAt=now;changed=true;ignited=C.fireStart(p.island,d.i,now,rnd.int(0,100));
  }
 }else if(d.action==='fireExtinguish'){
  rescued=C.fireExtinguish(p.island,d.i,now);changed=changed||rescued;
 }
 if(changed)db.put(p);
 const tag=C.fireTag(p.island),need=d.tag!==tag||ignited||rescued||settled.burned.length>0;
 return {fire:{tag,ignited,rescued,burned:settled.burned,now},...(need?{player:pub(p),island:p.island}:{})};
}

const GUIDE_REWARD = 100;
const invalidateSession = p => { p.session = null; p.ritual = null; };

// auth: { uid, name, provider } from a verified Firebase ID token.
// rnd: { int(min, max) -> integer in [min, max), hex(bytes) -> string }
// The stored player as the client sees it (used after admin actions).
export function playerView(db, uid, now) { const p = db.get(uid); return p ? { ...publicPlayer(p, now), mailNew: M.unread(p, db) } : null; }

export function handle(db, auth, d, now, rnd) {
  const pub = p => ({ ...publicPlayer(p, now), mailNew: M.unread(p, db) });
  const state = p => ({ player: pub(p), island: p.island || null });
  if (!auth || auth.provider !== 'google.com') throw new GameError('unauthenticated', '請使用 Google 帳號登入');
  d = d && typeof d === 'object' ? d : {};
  const uid = auth.uid, action = d.action;
  const name = String(auth.name || '森庭旅人').trim().slice(0, 24) || '森庭旅人';
  const seed = () => rnd.int(1, 1000000000), id = () => rnd.hex(16);
  const read = u => { C.ensure(uidOk(u), '無效帳號'); const p = db.get(u); C.ensure(p, '找不到玩家'); return p; };
  const writes = new Map(), write = x => writes.set(x.uid, x);
  const commit = () => { for (const x of writes.values()) db.put(x); };

  if (action === 'bootstrap') {
    C.ensure(uidOk(uid), '無效帳號');
    const existing = db.get(uid);
    if (existing) { migrate(existing, now); if(settlePlayerFire(existing,now).changed)existing._migrated=true; if (I2.settle(existing, now, rnd, true)) existing._migrated = true; if (HC.settle(existing, now, rnd)) existing._migrated = true; if (homeName(existing, now)) existing._migrated = true; /* local emulator tests only; index.js strips _testGift otherwise */ if (d._testGift) { existing.silver = (existing.silver || 0) + 1; existing.gold = (existing.gold || 0) + 1; existing.tickets = (existing.tickets || 0) + 1; existing.faith += 3000; existing.coreUnknown = (existing.coreUnknown || 0) + 1; existing.shards = { ...(existing.shards || {}), core: (existing.shards?.core || 0) + 10 }; existing.wardrobe = Object.fromEntries(Object.keys(W.WEAR).map(k => [k, 1])); existing.cores = { ...(existing.cores || {}), ...Object.fromEntries(Object.keys(K.CORES).map(k => [k, 2])) }; existing.inventory = { ...existing.inventory }; for (const k of ['ginkgo', 'willow', 'sunflower', 'lavender', 'reeds', 'cosmos', 'lotus', 'shimenawa', 'omamori', 'ryubasin', 'taiko', 'postbox', 'vending', 'ramen', 'busstop', 'koinobori', 'takeakari', 'kadomatsu', 'kagamimochi', 'senbon', 'shinme', 'windmill', 'kamiDeer', 'kamiToriiLight', 'kamiKoi', 'kamiTree', 'kamiPhoenix', 'kamiCloud', 'kamiSapling', 'kamiLantern', 'kamiGohei', 'kamiOrb', 'kamiIwakura', 'kamiFox', 'kamiHalo', 'kareeda', 'yabureChochin', 'holotree', 'holoflower', 'holosign', 'onsen', 'yuya', 'ashiyu', 'sakura', 'maple', 'hydrangea', 'bench', 'ema', 'well', 'chochin', 'bell', 'stall', 'pagoda', 'teahouse', 'xmastree', 'snowman', 'giftbox', 'candycane', 'reindeer', 'pine', 'iris', 'camellia', 'komainu', 'daruma', 'tanuki', 'maneki', 'bonfire', 'scarecrow', 'wisteria', 'zen', 'windbell', 'castle', 'waterwheel', 'kagura', 'xtree_snow', 'xtree_pink', 'xtree_gold', 'xtree_shrine', 'xtree_giant', 'xwreath', 'xsleigh', 'xgingerbread', 'xarch', 'xglobe', 'xcandle', 'xsanta', 'xpenguin', 'jfhouse', 'jflantern']) existing.inventory[k] = (existing.inventory[k] || 0) + 1; existing._migrated = true; } if (Q.refresh(existing, now, rnd)) existing._migrated = true; const near = existing.island ? (existing.friendIds || []).map(x => db.get(x)).filter(Boolean) : [], weekPrize = existing.island ? Soc.settleWeek(existing, near, now, rnd) : null; if (weekPrize) existing._migrated = true; const popPrize = existing.island ? Soc.popSettle(existing, near, now) : null; if (popPrize) existing._migrated = true;
      const lanBack = LN.settle(existing, now); if (lanBack) { existing._migrated = true; M.deliver(existing, { title: '上週的祭典燈籠', body: '上週大家一起點亮了燈籠，這是還沒收下的謝禮。這週的燈籠已經掛上新的一串了。', gift: lanBack }, '森庭', 'l' + rnd.hex(8), now, { kind: 'admin' }); }
      if (d._testRites) SV.force(existing, d._testRites.split(','), now, rnd); if (SV.refresh(existing, now, rnd) || d._testRites) existing._migrated = true; // v344 本島儀式
      if (HT.settle(existing, now, d._testLove)) existing._migrated = true; // v345 島民的心事
      { const jt = JT.auto(existing, db, now, rnd, d._testJoint); if (jt) { existing._migrated = true; for (const o of jt.told) db.put(o); } } // v337 聯合儀式
      for (const m of I2.folkLetters(existing)) { existing._migrated = true; M.deliver(existing, m, '島民', 'f' + rnd.hex(8), now, { kind: 'admin' }); }
      const godLetter = F2.homecoming(existing, now); if (godLetter) { existing._migrated = true; M.deliver(existing, godLetter, '主神', 'g' + rnd.hex(8), now, { kind: 'admin' }); }
      const sign = X.signIn(existing, now, rnd); if (sign) LN.light(existing, now); if (existing.island) { const had = existing.lan?.circle; if (LN.circle(existing, near, now).circle !== had) existing._migrated = true; }
      if (sign) { existing._migrated = true; stat(db, now, 'dau'); } if (X.dexUpdate(existing, now)) existing._migrated = true; if (seenLooks(existing)) existing._migrated = true; const gift = existing._gift; delete existing._gift;
      // v313: opening the game used to take two requests, this one and then 'home'. A page that says so gets both at once.
      if (d.home) {
        const host = existing.session?.owner ? db.get(existing.session.owner) : null;
        if (host) { guestEvent(host, existing, 'leave', {}, now); db.put(host); }
        invalidateSession(existing); R.gone(db, uid); existing.lastAction = now; if (Number.isInteger(d.client) && d.client > 0 && d.client < 100000) existing.client = d.client; existing._migrated = true;
      }
      if (existing._migrated || gift) { delete existing._migrated; db.put(existing); } return { ...state(existing), ...(d.home ? { homed: true } : {}), ...(gift ? { gift } : {}), ...(sign ? { sign } : {}), ...(weekPrize ? { weekPrize } : {}), ...(popPrize ? { popPrize } : {}) }; }
    let code = null;
    for (let j = 0; j < 8 && !code; j++) { const c = rnd.hex(6).toUpperCase(); if (!db.getCode(c)) code = c; }
    C.ensure(code, '好友代碼建立失敗');
    const p = {
      uid, name, code, faith: 0, tickets: 0, inventory: { ...starterInventory }, island: null, revision: 0,
      friendIds: [], incoming: [], outgoing: [], visits: [], session: null, ritual: null,
      rewardDay: '', earnedToday: 0, selfPrayed: false, visitedToday: [], lastAction: 0, shards: { staff: 0, pet: 0 }, terrainGift: 0, premiumGift: 0, grant153: 0, silver: 0, gold: 0, joined: now,
    };
    db.putCode(code, uid); db.put(p); stat(db, now, 'new');
    return state(p);
  }

  if (['fireSync','fireStrike','fireExtinguish'].includes(action)) return fireAction(db,uid,d,now,rnd,pub);
  if (action === 'visitSync') return syncVisit(db, uid, d, now);
  if (action === 'guestSync') { const p = read(uid); R.say(db, p, d.roam, now); return { guests: { ...PO.hint(p, now), ...(p.hana?.ask && now - p.hana.ask.at < HA.OPEN_MS ? { hana: p.hana.ask } : {}), ...guestView(p, now, db), roam: R.around(db, p, now), eyes: R.eyes(db, p, now) } }; }
  // v319 散步: someone who walked over the bridge is seen on the island they walk about on. No visit begins, nothing is rewarded.
  if (action === 'stroll') {
    const p = read(uid), o = read(String(d.uid || '')); C.ensure(o.island && (p.links || []).some(l => l.uid === o.uid) && (o.links || []).some(l => l.uid === uid), '你們的島沒有連在一起');
    const live = o.guestLive || {};
    if (d.leave) { if (!live[uid]?.walk) return { stroll: false }; delete live[uid]; }
    else { const gr = C.graph(o.island.tiles), tile = Number.isInteger(d.at) && gr.nodes.has(d.at) ? d.at : live[uid]?.tile ?? C.spawn(o.island.tiles); live[uid] = { ...(live[uid] || {}), tile, t: now, revision: o.revision, look: W.publicLook(p), title: A.titleOf(p), name: p.name, walk: true }; }
    o.guestLive = live; db.put(o); return { stroll: true };
  }

  // v334 花牌: only the table comes back, not the whole player; a page waiting for the other one's card asks every few seconds, so
  // nothing is written unless something has changed.
  if (action === 'hana') {
    const p = migrate(read(uid), now); delete p._migrated; delete p._gift; const was = JSON.stringify([p.hana, p.faith, p.hanaGift]), push = [];
    const out = HA.act(db, p, d, now, rnd, (to, k, title, body, tag) => { if (to && P.wants(to, k)) push.push({ uid: to.uid, kind: k, title, body, tag }); });
    if (JSON.stringify([p.hana, p.faith, p.hanaGift]) !== was) { p.lastAction = now; db.put(p); }
    return { hana: out, ...(push.length ? { _push: push } : {}) };
  }

  // v354 郵局: letters to friends and to the admins; only the writer's own post comes back.
  if (action === 'post') {
    const p = migrate(read(uid), now); delete p._migrated; delete p._gift; const push = [];
    const out = PO.act(db, p, d, now, rnd, read, (to, title, body, tag) => { if (to && P.wants(to, 'gifts')) push.push({ uid: to.uid, kind: 'gifts', title, body, tag }); });
    if (d.do && d.do !== 'home') { p.lastAction = now; db.put(p); }
    return { post: out, ...(push.length ? { _push: push } : {}) };
  }

  // v353 釣魚: only the angler's own things come back, not the whole player.
  if (action === 'fish') {
    const p = migrate(read(uid), now); delete p._migrated; delete p._gift; const was = JSON.stringify([p.fish, p.faith]);
    const out = FI.act(p, d, now, rnd); { const fresh = d.do === 'land' ? A.tally(p, 'fish', out, now) : null; if (fresh) out.achNew = fresh; }
    if (JSON.stringify([p.fish, p.faith]) !== was) { p.lastAction = now; db.put(p); }
    return { fish: out };
  }

  // v358 盪鞦韆: as high as it goes.
  if (action === 'swing') {
    const p = migrate(read(uid), now); delete p._migrated; delete p._gift; const out = SG.top(p, d, now), fresh = A.tally(p, 'swing', out, now); if (fresh) out.achNew = fresh;
    if (out.faith || fresh) { p.lastAction = now; db.put(p); }
    return { swing: out };
  }

  // v290 連島: the linked friends' islands, read-only and light (no player state is sent back).
  if (action === 'linkIslands') { const p = db.get(uid); C.ensure(p, '請先登入'); return { linkIslands: LK.islands(p, db, W.publicLook, o => I2.linkView(o, now)) }; }

  if (action === 'friends') {
    const p = db.get(uid); C.ensure(p, '請先登入');
    const ids = [...new Set([...p.friendIds, ...p.incoming, ...p.outgoing])];
    return {
      player: pub((migrate(p, now), delete p._migrated, delete p._gift, p)),
      people: ids.map(x => db.get(x)).filter(Boolean).map(a => ({ uid: a.uid, name: a.name, title: A.titleOf(a), generated: !!a.island, shrines: a.island ? C.shrineAnchors(a.island).length : 0, isles: (a.isles || []).length + (a.isle2 ? 1 : 0), seen: a.lastAction || 0, prayed: p.rewardDay === C.day(now) && (p.visitedToday || []).includes(a.uid), staff: a.island ? C.staffView(a.island, now).length : 0, look: W.publicLook(a) })),
    };
  }

  const p = migrate(read(uid), now); settlePlayerFire(p,now);
  if (d._testIsle2) { I2.rewind(p, d._testIsle2); if (p.nm) { NM.rewind(p, d._testIsle2 * 3600000); delete p.nm.hour; } } // emulator tests only
  I2.settle(p, now, rnd, !['omen', 'observe', 'guests', 'wander'].includes(action));
  HC.settle(p, now, rnd); homeName(p, now); // v286 本島核心, v355 島名
  if (d._testIncident) I2.forceIncident(p, d._testIncident, now);
  if (d._testLife) I2.forceLife(p, d._testLife, now, rnd);
  // Include a visit already in progress when upgrading from an older release.
  if (p.wanderer) p.lastWanderRole = p.wanderer.role;
  delete p._migrated;
  if (Number.isInteger(d.client) && d.client > 0 && d.client < 100000) p.client = d.client; // which page version the player runs (admin diagnostics)
  let other = null;
  if (action === 'request') {
    const code = String(d.code || '').trim().toUpperCase();
    C.ensure(/^[A-F0-9]{12}$/.test(code), '好友代碼錯誤');
    const target = db.getCode(code); C.ensure(target, '找不到好友');
    other = read(target);
  } else if (['accept', 'decline', 'visit'].includes(action)) other = read(d.uid);
  else if (action === 'finish' && p.ritual?.owner && p.ritual.owner !== uid) other = read(p.ritual.owner);
  else if ((action === 'begin' || action === 'omen' || action === 'home') && p.session?.owner) other = read(p.session.owner);
  else if (action === 'friendNote' && p.noteTicket?.host) other = read(p.noteTicket.host);
  else if (['emaWall', 'emaWrite', 'emaPray'].includes(action) && p.session?.owner) other = read(p.session.owner);
  else if (action === 'stageVote') other = read(String(d.uid || ''));
  else if (['linkInvite', 'linkAccept', 'linkCut', 'linkStyle'].includes(action)) other = db.get(String(d.uid || '')) ? read(String(d.uid || '')) : null;
  else if (action === 'redGive' || action === 'lanternBless' || action === 'qixiCard' || action === 'clubInvite') other = read(String(d.uid || ''));
  else if (action === 'catPet') { const at = String(d.uid || p.session?.owner || ''); other = p.friendIds.includes(at) && db.get(at) ? read(at) : null; } // v333
  else if (['fairPlay', 'fairDice', 'fairSnack', 'procession', 'emote', 'spirit'].includes(action) && p.session?.owner) other = read(p.session.owner);

  // Background manifestation checks have their own limits and never block the player's own taps.
  if (!['omen', 'observe', 'guests', 'wander', 'lanternSky', 'metKami'].includes(action)) { C.ensure(now - p.lastAction >= 180, '操作過快，請稍候'); p.lastAction = now; }
  Q.refresh(p, now, rnd);
  // Push messages this action sends; the Durable Object delivers them after the action is saved.
  const notify = (to, kind, title, body, tag) => { if (to && P.wants(to, kind)) (pushOut ||= []).push({ uid: to.uid, kind, title, body, tag: tag || kind }); };
  let pushOut = null;
  if (d._testComm) Q.force(p, String(d._testComm).split(','), now, rnd); // emulator tests only
  const result = {}; // gifts (p._gift) wait for the next bootstrap, which is when the client shows them

  switch (action) {
    case 'generate':
      C.ensure(!p.island, '每個帳號僅可免費生成一次');
      p.island = C.makeIsland(seed(), d.theme, 'normal', !!d._testSky, !!d._testSeabed, d._testHidden ? String(d._testHidden) : ''); p.revision++; p.terrainGift = 0; L.resetLedger(p);
      C.normalizeStaff(p.island, now);
      if (rnd.int(0, 100) < START_STAFF_CHANCE) {
        result.bonusStaff = C.addStaff(p.island, rollStaff(STAFF_POOLS.normal, rnd), seed(), now);
      }
      if (rnd.int(0, 100) < 60) {
        const fam = p.island.tiles.find(a => a.o === 'shrine')?.complex?.family;
        const kinds = { mountain: ['deer', 'fox', 'bird'], inari: ['fox', 'frog', 'rabbit'] }[fam] || ['cat', 'rabbit', 'bird'];
        result.bonusPet = C.addPet(p.island, kinds[rnd.int(0, kinds.length)], seed());
      }
      break;
    case 'draw': case 'eventDraw': {
      // One draw, or ten at once; ten always hold at least one rare-or-better result.
      const n = d.count === 10 ? 10 : 1, ev = action === 'eventDraw' ? C.activeEvent(now) : null;
      // v272 每日免費單抽: the first single normal draw of each day costs nothing when the client asks for it.
      const free = !!d.free && n === 1 && action === 'draw';
      C.ensure(!free || p.freeDrawDay !== C.day(now), '今天的免費抽取已經用過了，明天再來');
      const cost = free ? 0 : Math.round(C.COST_DRAW * n * (1 - (FX(p, now).drawDiscount || 0)));
      C.ensure(action === 'draw' || ev, '限定活動已經結束');
      C.ensure(p.island && p.faith >= cost, '需要 ' + cost + ' 信仰值');
      if (free) { p.freeDrawDay = C.day(now); result.freeDraw = true; }
      const random = () => rnd.int(0, 1000000) / 1000000, list = [], extraPity = new Set(), beasts = MY.owned(p); if (!ev) p.mythPity = MY.count(p);
      const batch = ev ? null : { seen: new Set(), tales: MY.owned(p, C.pools[4].items), themes: MY.owned(p, C.THEME_KEYS) };
      for (let k = 0; k < n; k++) {
        const guard = n === 10 && k === n - 1 && list.every(r => C.LOW.has(r.rarity)), sure = !ev && MY.sure(p), pity = !ev && (p.pity || 0) >= C.PITY - 1;
        const x = ev ? C.eventDraw(p.inventory, random, ev, guard) : C.draw(p.inventory, random, p.shards, guard, pity, sure, beasts, { ...batch, wardrobe: p.wardrobe });
        if (!ev) { p.pity = C.TOP.has(x.rarity) ? 0 : (p.pity || 0) + 1; p.mythPity = x.rarity === '神話' ? 0 : p.mythPity + 1; if (pity || sure) extraPity.add(k); }
        if (x.rarity === '神話') beasts.add(x.item);
        if (batch && (x.kind === 'item' || x.kind === 'wear')) {
          batch.seen.add(x.item);
          if (x.rarity === '傳說') batch.tales.add(x.item);
          if (C.THEME_KEYS.includes(x.item)) batch.themes.add(x.item);
        }
        p.drawTotal = (p.drawTotal || 0) + 1;
        p.inventory = x.inventory; if (x.shards) p.shards = x.shards;
        const got = x.kind === 'wear' ? W.gain(p, x.item) : null; // duplicates of clothes turn into faith
        const extra = {};
        // v270: faith pouches, whole tickets, and (rarely) a whole staff member or pet. A full shrine or a full
        // island turns the staff member or pet into the shards it is worth, so a draw never fails.
        if (x.kind === 'faith') p.faith = Math.min(C.MAX_FAITH || 1000000, p.faith + x.quantity);
        else if (x.kind === 'ticket') { const f = x.item === 'ticket' ? 'tickets' : x.item; p[f] = (p[f] || 0) + x.quantity; }
        else if (x.kind === 'staff') {
          if (C.freeShrine(p.island) >= 0) { const h = C.addStaff(p.island, x.item, seed(), now); extra.hired = { role: h.role, name: h.name, look: h.look, shrine: h.shrine }; }
          else { p.shards = { ...p.shards, staff: (p.shards.staff || 0) + C.STAFF_SHARDS }; extra.converted = C.STAFF_SHARDS; }
        } else if (x.kind === 'pet') {
          if ((p.island.pets || []).length < C.PET_CAP) { const a = C.addPet(p.island, x.item, seed()); extra.adopted = { kind: a.kind, name: a.name }; }
          else { p.shards = { ...p.shards, pet: (p.shards.pet || 0) + C.PET_SHARDS }; extra.converted = C.PET_SHARDS; }
        }
        list.push({ kind: x.kind, item: x.item, quantity: x.quantity, rarity: x.rarity, shards: p.shards, ...extra, ...(extraPity.has(k) ? { pity: true } : {}), ...(got ? { dup: got.dup, refund: got.refund } : {}) });
      }
      // v271 抽取紀錄: the last 30 results, newest first, kept compact.
      p.drawLog = [...list.map(d => [now, d.kind, d.item, d.quantity, d.rarity, ev ? 1 : 0, d.hired?.name || d.adopted?.name || '']).reverse(), ...(p.drawLog || [])].slice(0, 30);
      p.faith -= cost; result.draw = list[0]; result.draws = list; Q.progress(p, 'draw');
      break;
    }
    // A message and/or a gift for the owner, left right after worshipping at a friend's shrine. Lands in their mailbox.
    case 'friendNote': {
      const tk = p.noteTicket;
      C.ensure(tk && now < tk.until && other && other.uid === tk.host, '要在好友的神社參拜後才能留言');
      C.ensure(p.friendIds.includes(other.uid) && other.friendIds.includes(p.uid), '你們不是好友');
      const text = String(d.text || '').replace(/\r\n?/g, '\n').trim(), faith = Number(d.faith || 0), item = String(d.item || ''), count = Number(d.count || 0);
      C.ensure([...text].length <= 120, '留言最多 120 個字');
      C.ensure(Number.isInteger(faith) && faith >= 0 && faith <= 1000, '信仰值禮物一次最多 1000');
      C.ensure(faith <= p.faith, '信仰值不夠');
      const gift = {};
      if (faith) gift.faith = faith;
      if (item || count) {
        C.ensure(Object.hasOwn(C.items, item) && Number.isInteger(count) && count >= 1 && count <= 20, '物塊禮物一次最多 20 個');
        C.ensure((p.inventory?.[item] || 0) >= count, '背包裡的物塊不夠');
        gift.items = { [item]: count };
      }
      C.ensure(text || gift.faith || gift.items, '請寫下留言或選擇禮物');
      const today = C.day(now);
      if (p.noteDay !== today) { p.noteDay = today; p.notesSent = {}; }
      C.ensure((p.notesSent[other.uid] || 0) < NOTE_DAILY, '今天已經給這位好友留了 ' + NOTE_DAILY + ' 次');
      p.notesSent = { ...p.notesSent, [other.uid]: (p.notesSent[other.uid] || 0) + 1 };
      p.faith -= faith;
      if (gift.items) p.inventory = { ...p.inventory, [item]: p.inventory[item] - count };
      const title = p.name + (gift.faith || gift.items ? ' 在' + tk.shrine + '參拜，送你禮物' : ' 在' + tk.shrine + '參拜時留言');
      M.deliver(other, { title, body: text, gift }, p.name, 'f' + rnd.hex(8), now, { kind: 'friend', fromUid: p.uid });
      delete p.noteTicket; write(other); notify(other, 'gifts', p.name + ' 寫了一封信給你', gift && Object.keys(gift).length ? '信裡附了禮物，打開信箱看看。' : '打開信箱看看他說了什麼。', 'note');
      result.noted = { to: other.name, gift };
      break;
    }
    case 'mail': break;
    case 'mailRead': M.read(p, db, String(d.id || '')); break;
    case 'mailClaim': result.claimed = { letters: 1, gift: M.claim(p, db, String(d.id || '')) }; break;
    case 'mailClaimAll': result.claimed = M.claimAll(p, db); break;
    case 'mailDelete': M.remove(p, db, String(d.id || '')); break;
    case 'wear': {
      result.set = W.wear(p, String(d.slot || ''), d.item ? String(d.item) : null);
      break;
    }
    case 'wearStyle': { result.maskStyle = W.maskStyle(p, d.mask === 'side'); break; }
    case 'eventBuy': {
      const ev = C.activeEvent(now); C.ensure(ev, '限定活動已經結束');
      const item = String(d.item || ''), price = ev.buy[item]; C.ensure(price, '這個物塊不能直接購買');
      C.ensure(p.island && p.faith >= price, '需要 ' + price + ' 信仰值');
      p.faith -= price; p.inventory = { ...p.inventory, [item]: (p.inventory[item] || 0) + 1 }; result.bought = { item, price };
      break;
    }
    // v235 新春福袋: once a day, a handful of festival blocks with a few rare ones guaranteed.
    case 'eventBag': {
      const ev = C.activeEvent(now); C.ensure(ev?.bag, '目前沒有福袋');
      C.ensure(p.island && p.faith >= ev.bag.price, '需要 ' + ev.bag.price + ' 信仰值');
      const dd = C.day(now); C.ensure(p.bagDay !== dd, '今天的福袋已經買過了，明天再來');
      const random = () => rnd.int(0, 1000000) / 1000000, list = [];
      for (let k = 0; k < ev.bag.count; k++) {
        const x = C.eventDraw(p.inventory, random, ev, k < ev.bag.rare); p.inventory = x.inventory;
        const got = x.kind === 'wear' ? W.gain(p, x.item) : null;
        list.push({ kind: x.kind, item: x.item, quantity: x.quantity, rarity: x.rarity, ...(got ? { dup: got.dup, refund: got.refund } : {}) });
      }
      p.faith -= ev.bag.price; p.bagDay = dd; result.bag = list;
      break;
    }
    case 'santa': { result.santa = S.santa(p, now, rnd); break; }
    // v240 農曆新年 and 節分
    case 'setsubun': { C.ensure(!p.session, '請回到自己的島上撒豆'); result.setsubun = S.setsubun(p, now); break; }
    case 'redOpen': { result.red = S.redOpen(p, now, rnd); break; }
    case 'redGive': { const r = S.redGive(p, other, Number(d.amount), now); M.deliver(other, { title: '紅包', body: p.name + ' 給你一個紅包：新年快樂，恭喜發財！', gift: { faith: r.amount } }, p.name, 'r' + rnd.hex(8), now, { kind: 'friend', fromUid: p.uid }); write(other); notify(other, 'gifts', p.name + ' 給你一個紅包', r.amount + ' 信仰值已經放進你的帳號，新年快樂！', 'red'); result.redGiven = r; break; }
    case 'lion': { C.ensure(!p.session, '請回到自己的島上'); result.lion = S.lion(p, now, rnd); break; }
    case 'lanternRelease': { result.lantern = S.lanternRelease(p, d.text, now, rnd); break; }
    case 'lanternSky': { result.lanterns = S.lanternSky(p, p.friendIds.map(x => db.get(x)).filter(Boolean), now); break; }
    case 'lanternBless': { result.blessed = S.lanternBless(p, other, String(d.id || ''), now); write(other); notify(other, 'gifts', p.name + ' 祝福了你的天燈', '願望隨著天燈飛得更高了。', 'lantern'); break; }
    case 'riddles': { result.riddles = S.riddles(p, now); break; }
    case 'riddleAnswer': { result.riddle = S.riddleAnswer(p, Number(d.k), Number(d.choice), now); result.riddles = S.riddles(p, now); break; }
    // v245 廟口
    case 'fairPlay': case 'fairDice': case 'fairSnack': case 'procession': {
      const host = p.session ? other : p;
      if (host !== p) C.ensure(p.friendIds.includes(host.uid), '只能在好友的島上逛廟口');
      if (action === 'fairPlay') result.fair = F.play(p, host, String(d.game || ''), d.score, now, rnd);
      else if (action === 'fairDice') result.dice = F.dice(p, host, now, rnd);
      else if (action === 'fairSnack') result.snackBought = F.snack(p, host, String(d.kind || ''), now);
      else result.procession = F.procession(p, host, now, rnd);
      break;
    }
    case 'pushSub': { result.push = P.subscribe(p, d.sub, d.prefs, now, !!d._testLocalPush); break; }
    case 'pushUnsub': { result.push = P.unsubscribe(p, String(d.endpoint || '')); break; }
    case 'pushPrefs': { result.push = P.setPrefs(p, d.prefs); break; }
    case 'pushTest': { C.ensure(p.push?.length, '這個帳號還沒有開啟通知'); notify(p, 'test', '森庭通知已開啟', '好友來訪、收到禮物或節慶開始時，會在這裡通知你。', 'test'); result.push = P.view(p); break; }
    case 'comm': { result.comm = Q.view(p, now); break; }
    case 'commGive': { C.ensure(!p.session, '請回到自己的島上'); result.commGive = Q.give(p, String(d.id || '')); result.comm = Q.view(p, now); break; }
    case 'commHand': { C.ensure(!p.session, '請回到自己的島上'); result.commClaim = Q.hand(p, String(d.id || ''), now, rnd); result.comm = Q.view(p, now); break; }
    case 'commClaim': { result.commClaim = Q.claim(p, String(d.id || ''), now, rnd); result.comm = Q.view(p, now); break; }
    case 'commPhoto': { result.commMoved = Q.progress(p, 'photo').length; result.comm = Q.view(p, now); break; }
    case 'emaWall': case 'emaWrite': case 'emaPray': {
      const host = p.session ? other : p; C.ensure(host?.island, '這座島還沒有神社');
      if (host !== p) C.ensure(p.friendIds.includes(host.uid), '只能在好友的島上掛繪馬');
      if (action === 'emaWrite') { result.emaWritten = Soc.write(host, p, d.text, now, rnd); if (host !== p) { guestEvent(host, p, 'ema', { text: result.emaWritten.text }, now); write(host); } }
      if (action === 'emaPray') {
        const r = Soc.pray(host, p, String(d.id || ''), now);
        let author = r.author === host.uid ? host : null;
        if (!author) { try { author = read(r.author); } catch (e) { author = null; } }
        if (author) {
          author.faith = Math.min(1000000, (author.faith || 0) + r.authorFaith);
          if (r.granted) { const g = Soc.grantWish(author, rnd); notify(author, 'gifts', '繪馬的願望實現了', '「' + r.text + '」集滿了朋友的祈願，主神送來了禮物。', 'ema'); M.deliver(author, { title: '繪馬的願望實現了', body: '「' + r.text + '」得到了 ' + Soc.EMA_WISH + ' 位朋友的祈願。主神送來「' + C.items[g.item] + '」，已經放進你的背包。', gift: { faith: g.faith } }, '森庭', 'w' + rnd.hex(8), now, { kind: 'system' }); }
          write(author);
        }
        if (host !== p) write(host);
        result.emaPray = { id: r.id, faith: r.faith, prayers: r.prayers, granted: r.granted, name: r.authorName };
      }
      result.ema = Soc.wall(host, p, now);
      break;
    }
    case 'stageRank': { const fr = p.friendIds.map(x => db.get(x)).filter(Boolean); result.stageRank = Soc.board(p, fr, now); result.popRank = Soc.popBoard(p, fr, now); break; }
    case 'stageVote': { result.stageVote = Soc.vote(p, other, now); write(other); notify(other, 'gifts', p.name + ' 奉納了你的供台作品', '本週已收到 ' + result.stageVote.votes + ' 次奉納。', 'vote'); result.stageRank = Soc.board(p, p.friendIds.map(x => x === other.uid ? other : db.get(x)).filter(Boolean), now); break; }
    // v304 祭典燈籠: the whole circle, counted afresh.
    case 'lanterns': { const near = p.friendIds.map(x => db.get(x)).filter(Boolean); LN.circle(p, near, now); result.lanterns = { ...LN.view(p, now), people: LN.people(p, near, now) }; break; }
    case 'lanternGift': { result.lanternGift = LN.claim(p, Number(d.step), now); break; }
    case 'dex': { X.dexUpdate(p, now); result.dex = X.view(p); break; }
    case 'dexClaim': { result.dexClaim = X.claim(p, String(d.cat || ''), Number(d.step)); result.dex = X.view(p); break; }
    case 'buyTicket':
      C.ensure(p.island && p.faith >= C.COST_GENERATE, '需要 120 信仰值');
      p.faith -= C.COST_GENERATE; p.tickets++;
      break;
    case 'replaceShrine': {
      // v283: a 神社生成券 rebuilds the original shrine as a different one. The player's bond with its 主神 (personality,
      // offerings, works, story read) is kept under the shrine's new name.
      C.ensure(p.island && !p.session, '請先回到自己的島嶼');
      C.ensure(p.tickets > 0, '需要神社生成券');
      const x = C.replaceShrine(p.island, seed(), new Set(Object.keys(L.ledger(p).shrines).map(Number)), d._testFamily || null);
      p.island = x.island; p.tickets--; p.revision++; invalidateSession(p);
      if (x.oldName !== x.name) for (const k of ['deities', 'storyRead']) if (p[k] && Object.hasOwn(p[k], x.oldName)) { const o = { ...p[k], [x.name]: p[k][x.oldName] }; delete o[x.oldName]; p[k] = o; }
      result.replaced = { shrine: x.shrine, family: x.family, from: x.from, name: x.name, oldName: x.oldName };
      break;
    }
    case 'expand': {
      C.ensure(false, '追加神社已改成「更換原本的神社」，請重新整理遊戲後再使用生成券');
      C.ensure(p.island && p.tickets > 0, '需要神社生成券');
      const x = C.expandIsland(p.island, seed(), d._testFamily || null, new Set(Object.keys(L.ledger(p).paid).map(Number)));
      p.island = x.island; p.tickets--; p.revision++; result.shrine = x.shrine; result.family = x.family; invalidateSession(p);
      L.recordShrine(p, x.shrine); // bought with a ticket, so it can be stored later
      break;
    }
    case 'place': {
      C.ensure(p.island, '請先生成島嶼');
      const before = p.island.tiles, x = C.place(p.island, p.inventory, d.tool, d.i, d.dir);
      p.island = x.island; p.inventory = x.inventory; p.revision++; invalidateSession(p);
      if (d.tool === 'erase') { const back = MY.keep(p, [before[d.i]]); if (back.length) result.keptBack = back; }
      if (d.tool !== 'erase') { L.recordPlacement(p, before, d.tool, [d.i]); Q.progress(p, 'place', 1, { item: d.tool }); }
      break;
    }
    case 'hire': {
      C.ensure(p.island, '請先生成島嶼');
      const role = String(d.role || ''); C.ensure(Object.hasOwn(C.STAFF, role), '沒有這種神職');
      const price = C.STAFF[role].price; C.ensure(p.faith >= price, '需要 ' + price + ' 信仰值');
      result.hired = C.addStaff(p.island, role, seed(), now); p.faith -= price;
      break;
    }
    case 'adopt': {
      C.ensure(p.island, '請先生成島嶼');
      const kind = String(d.kind || ''); C.ensure(Object.hasOwn(C.PETS, kind), '沒有這種小動物');
      C.ensure(p.faith >= C.PET_PRICE, '需要 ' + C.PET_PRICE + ' 信仰值');
      result.adopted = C.addPet(p.island, kind, seed()); p.faith -= C.PET_PRICE;
      break;
    }
    case 'redeem': {
      C.ensure(p.island, '請先生成島嶼');
      const random = () => rnd.int(0, 1000000) / 1000000;
      if (d.type === 'staff') {
        C.ensure(p.shards.staff >= C.STAFF_SHARDS, '神職碎片需要 ' + C.STAFF_SHARDS + ' 片');
        result.hired = C.addStaff(p.island, C.pickWeighted(C.STAFF_SHARD_ROLES, random), seed(), now); p.shards.staff -= C.STAFF_SHARDS;
      } else if (d.type === 'pet') {
        C.ensure(p.shards.pet >= C.PET_SHARDS, '生靈碎片需要 ' + C.PET_SHARDS + ' 片');
        const kinds = Object.keys(C.PETS);
        result.adopted = C.addPet(p.island, kinds[rnd.int(0, kinds.length)], seed()); p.shards.pet -= C.PET_SHARDS;
      } else if (d.type === 'silver' || d.type === 'gold') {
        const k = d.type + 'Shard', need = d.type === 'gold' ? C.GOLD_SHARDS : C.SILVER_SHARDS;
        C.ensure((p.shards[k] || 0) >= need, (d.type === 'gold' ? '黃金' : '白銀') + '生成券碎片需要 ' + need + ' 片');
        p.shards = { ...p.shards, [k]: p.shards[k] - need }; p[d.type] = (p[d.type] || 0) + 1; result.ticket = d.type;
      } else throw new GameError('invalid-argument', '未知兌換');
      break;
    }
    case 'dismissStaff': {
      C.ensure(p.island && !p.session, '請先回到自己的島嶼');
      const staff = C.dismissStaff(p.island, d.id, now);
      const collected = Math.max(0, Math.min(1000000 - p.faith, staffPayout(p, staff.pending, now)));
      p.faith += collected;
      result.dismissed = { ...staff, collected };
      break;
    }
    case 'collect': {
      C.ensure(p.island, '請先生成島嶼');
      const base = C.collectStaff(p.island, now); C.ensure(base > 0, '神職們還在累積信仰值，稍後再來');
      const n = staffPayout(p, base, now); p.faith = Math.min(1000000, p.faith + n); result.collected = n; if (n > base) result.collectedBonus = n - base;
      break;
    }
    case 'wander': {
      X.meetOwn(p, String(d.own || '').slice(0, 24));
      const today = C.day(now); if (p.wanderDay !== today) { p.wanderDay = today; p.wanderCount = 0; }
      if (p.wanderer && now >= p.wanderer.until) p.wanderer = null;
      if (!p.wanderer && p.island && !p.session && C.freeShrine(p.island) >= 0 && p.wanderCount < WANDER_DAILY && now - (p.wanderAsked || 0) >= WANDER_CHECK) {
        p.wanderAsked = now;
        if (rnd.int(0, 100) < (d._testWanderChance ?? WANDER_CHANCE)) {
          const role = rollStaff(staffPool('normal', residentRoles(p.island), p.lastWanderRole), rnd);
          p.wanderCount++;
          p.lastWanderRole = role;
          p.wanderer = { id: rnd.hex(8), role, until: now + WANDER_TTL };
        }
      }
      if (p.yokai && now >= p.yokai.until) p.yokai = null;
      if (p.yokaiDay !== today) { p.yokaiDay = today; p.yokaiCount = 0; }
      if (!p.yokai && p.island && !p.session && p.yokaiCount < YOKAI_DAILY && now - (p.yokaiAsked || 0) >= YOKAI_CHECK) {
        p.yokaiAsked = now;
        if (rnd.int(0, 100) < (d._testYokaiChance ?? YOKAI_CHANCE)) {
          const water = p.island.tiles.some(a => a.h > 0 && a.t === 'water');
          p.yokaiCount++; p.yokai = { id: rnd.hex(8), kind: rnd.int(0, 100) < (water ? 60 : 45) ? 'kappa' : 'tengu', until: now + YOKAI_TTL };
        }
      }
      // v228: now and then a deity that is not this island's own comes down. `own` is the main deity's id, so it never visits itself.
      if (p.kamiGuest && now >= p.kamiGuest.until) p.kamiGuest = null;
      if (p.kamiGuestDay !== today) { p.kamiGuestDay = today; p.kamiGuestCount = 0; }
      if (!p.kamiGuest && p.island && !p.session && (d._testKGuest || p.kamiGuestCount < G.DAILY && now - (p.kamiGuestAsked || 0) >= G.CHECK)) {
        p.kamiGuestAsked = now;
        if (d._testKGuest || rnd.int(0, 100) < G.CHANCE) { p.kamiGuestCount++; G.summon(p, now, rnd, typeof d.own === 'string' ? d.own.slice(0, 24) : '', d._testKGuest ? String(d._testKGuest) : ''); }
      }
      result.wanderer = wanderView(p, now);
      result.yokai = yokaiView(p, now);
      result.kamiGuest = G.view(p, now);
      break;
    }
    case 'recruit': {
      const w = p.wanderer;
      C.ensure(w && w.id === d.id && now < w.until, '這位遊方神職已經離開了');
      C.ensure(p.island && !p.session, '請回到自己的島上再招募');
      result.hired = C.addStaff(p.island, w.role, seed(), now); p.wanderer = null;
      break;
    }
    case 'guideReward':
      C.ensure(p.island, '請先生成島嶼');
      C.ensure(!p.guideReward, '新手指引獎勵已經領過了');
      C.ensure((p.visits || []).length > 0, '完成第一次參拜後才能領取新手指引獎勵');
      p.faith = Math.min(C.MAX_FAITH ?? 1000000, p.faith + GUIDE_REWARD); p.guideReward = now; result.guideReward = GUIDE_REWARD;
      break;
    case 'staffTalk': {
      // v273 好感度. With an id: talk to that staff member; without: greet everyone not yet greeted today.
      C.ensure(p.island && !p.session, '請先回到自己的島嶼');
      const id = d.id ? String(d.id) : '', list = C.staffTalk(p.island, id, now);
      C.ensure(list.length, id ? '今天已經聊過了，明天再來找她吧' : '今天已經和每一位都打過招呼了');
      p.staffBond = { ...(p.staffBond || {}) }; let faith = 0; const unlocked = [];
      for (const t of list) {
        const b0 = p.staffBond[t.role] || 0, b1 = b0 + 1; p.staffBond[t.role] = b1; faith += TALK_FAITH; t.roleBond = b1;
        const m = ROLE_BOND_STEPS.find(x => x.at === b1); if (m) { faith += m.faith; unlocked.push({ role: t.role, at: m.at, faith: m.faith, portrait: m.portrait }); }
      }
      p.faith = Math.min(1000000, p.faith + faith);
      result.talk = { list, faith, unlocked };
      break;
    }
    case 'recyclePlan': { // read-only preview for the bulk recycle sheet
      result.plans = L.BULK_KEEP.flatMap(k => [0, 1].map(sc => { const x = L.bulkPlan(p, k, sc); return { keep: k, scope: sc, count: x.count, kinds: x.items.length, faith: x.faith }; }));
      break;
    }
    case 'recycleBulk': {
      Object.assign(result, L.recycleBulk(p, d));
      const extra = FX(p, now).recycle;
      if (extra && !result.replayed) { const b = Math.floor(result.recycle.faith * extra); p.faith += b; result.recycleBonus = b; }
      break;
    }
    case 'recycle': {
      Object.assign(result, L.recycle(p, d));
      const extra = FX(p, now).recycle; // maid set; the ledger keeps the base amount
      if (extra && !result.replayed) { const b = Math.floor(result.recycle.faith * extra); p.faith += b; result.recycleBonus = b; }
      break;
    }
    case 'turnBlock': { // v365: a block looks another way
      C.ensure(p.island && !p.session, '請先回到自己的島嶼');
      p.island = L.turn(p, d.i, d.d); p.revision++; invalidateSession(p); result.turned = { i: d.i, d: p.island.tiles[d.i].d || 0 };
      break;
    }
    case 'reclaim': {
      const x = L.reclaim(p, d);
      if (!x.replayed) { p.revision++; invalidateSession(p); }
      Object.assign(result, x);
      break;
    }
    case 'placeStoredShrine': {
      const x = L.placeStored(p, d);
      if (!x.replayed) { p.revision++; invalidateSession(p); }
      Object.assign(result, x);
      break;
    }
    case 'parley': {
      C.ensure(p.island && !p.session, '請回到自己的島上再交涉');
      result.parley = G.parley(p, d.id, now, rnd, () => I2.wrath(p, now, rnd), d._testParley ? String(d._testParley) : '');
      break;
    }
    case 'yokaiGreet': {
      const y = p.yokai, last = p.yokaiLast;
      if (last && typeof d.id === 'string' && last.id === d.id) { result.yokaiGift = { ...last.gift, replayed: true }; break; }
      C.ensure(y && y.id === d.id && now < y.until, '牠已經離開了');
      C.ensure(p.island && !p.session, '請回到自己的島上再打招呼');
      const gift = encounterGift(y.kind, rnd);
      if (gift.item) p.inventory = { ...p.inventory, [gift.item]: (p.inventory?.[gift.item] || 0) + gift.count };
      p.yokai = null; p.yokaiMet = { ...(p.yokaiMet || {}), [y.kind]: ((p.yokaiMet || {})[y.kind] || 0) + 1 };
      result.yokaiGift = { kind: y.kind, name: YOKAI[y.kind].name, faith: 0, ...gift, met: p.yokaiMet[y.kind] };
      p.yokaiLast = { id: y.id, gift: result.yokaiGift };
      break;
    }
    // v200 主神: offer a block to a shrine's deity; island chores (drain, sweep, light) earn a little faith.
    case 'offer': { C.ensure(!p.session, '請回到自己的島上供奉'); result.offering = D.offer(p, d.i, d.items && typeof d.items === 'object' ? d.items : String(d.item || ''), now, rnd, Array.isArray(d.build) ? d.build : null, Array.isArray(d.stage) ? d.stage : null); K.care(p, d.i, result.offering.count || 1); Q.progress(p, 'offer');
      if (result.offering.work?.theme) { const a = p.island.tiles[d.i], e = p.deities?.[D.keyOf(a)]?.gallery?.[0]; if (e) Soc.recordWork(p, { plot: e.plot, score: e.score, grade: e.grade, theme: e.theme, deity: a.lore?.name || '' }, now); }
      break; }
    case 'gallery': { result.gallery = D.gallery(p, Number(d.i)); break; }
    // v320 請神入座: who could be asked, and asking. A deity met in passing (the thunder god over a strike) is written down.
    case 'kamiRoster': { C.ensure(!p.session, '請回到自己的島上'); result.kamiRoster = V.roster(p, Number(d.i), String(d.own || '').slice(0, 24), now); break; }
    case 'kamiInvite': { C.ensure(!p.session, '請回到自己的島上'); result.kamiInvite = V.invite(p, Number(d.i), d.id, d.own, now, rnd, d._testInvite || ''); break; }
    case 'metKami': { result.metKami = { id: 'raijin', first: d.id === 'raijin' && X.meetOwn(p, 'raijin') }; break; }
    case 'deityClaim': { C.ensure(!p.session, '請回到自己的島上領取'); result.claimed = D.claim(p, d.all ? 'all' : Array.isArray(d.ids) ? d.ids.map(String).slice(0, 60) : []); break; }
    // 第二島嶼 (v205)
    // 第二島嶼 (v205) and island cores (v206). The isle2* names are kept for pages that have not updated yet.
    case 'isle2Start': case 'isleStart': {
      C.ensure(p.island && !p.session, '請回到自己的島上');
      const side = action === 'isle2Start' ? 'E' : String(d.side || ''), core = action === 'isle2Start' ? 'meadow' : String(d.core || '');
      C.ensure(action === 'isleStart' || !I2.isles(p).length, '核心裝置已經啟動了');
      C.ensure(Object.hasOwn(K.CORES, core), '沒有這種核心');
      C.ensure(I2.freeSides(p).includes(side), I2.bySide(p, side) ? I2.SIDE_NAMES[side] + '方已經有島了' : '這一側的海岸沒辦法連出新島');
      const free = !I2.isles(p).length && core === 'meadow' && !(p.cores?.meadow > 0);
      if (!free) K.take(p, core);
      try { I2.create(p, now, rnd, side, core); } catch (e) { if (!free) K.give(p, core); throw e; }
      result.isle2Started = true; result.isleStarted = { side, core, free };
      break;
    }
    case 'isleCore': { C.ensure(!p.session, '請回到自己的島上'); result.isleInstalled = I2.install(p, String(d.side || ''), String(d.core || '')); break; }
    // v287 九份老屋與攤販: the owner picks a house's style or what a stall sells (free).
    case 'jfStyle': { C.ensure(!p.session, '請回到自己的島上'); C.ensure(p.island, '請先生成島嶼'); const i = Number(d.i), a = p.island.tiles[i];
      C.ensure(Number.isInteger(i) && a && ['jfhouse', 'jfstall'].includes(a.o), '這一格不是九份老屋或攤販'); const v = Number(d.v), max = a.o === 'jfhouse' ? C.JF_HOUSE_STYLES : C.JF_STALLS.length;
      C.ensure(Number.isInteger(v) && v >= 0 && v < max, '沒有這種樣式'); a.v = v; p.revision++; result.jfStyle = { i, o: a.o, v }; break; }
    // v290 連島: invite a friend to join islands, accept, decline, cut, or change the bridge.
    case 'linkInvite': { const r = LK.invite(p, other, String(d.kind || ''), now); result.link = r; write(other); notify(other, 'gifts', r.linked ? p.name + ' 和你的神社島連起來了' : p.name + ' 想把神社島和你的連起來', r.linked ? '打開「好友」看看兩座島之間的' + LK.KINDS[r.kind] + '。' : '打開「好友」接受或婉拒連島邀請。', 'link'); break; }
    case 'linkAccept': { C.ensure(other, '找不到這位好友'); const r = LK.accept(p, other, now); result.link = r; write(other); notify(other, 'gifts', p.name + ' 接受了連島', '兩座神社島之間有了' + LK.KINDS[r.kind] + '，島民可以走過去了。', 'link'); break; }
    case 'linkDecline': { result.link = LK.decline(p, String(d.uid || '')); break; }
    case 'linkCut': { result.link = LK.cut(p, other, String(d.uid || '')); if (other) write(other); break; }
    case 'linkStyle': { result.link = LK.restyle(p, other, String(d.kind || '')); write(other); break; }
    case 'linkFrom': { result.link = LK.from(p, String(d.uid || ''), String(d.at || ''), I2.isles(p).map(I => I.side || 'E')); break; }
    // v286 本島核心: a core on the shrine island grows its coast into the sea.
    case 'homeCore': { C.ensure(!p.session, '請回到自己的島上'); result.homeCore = HC.install(p, String(d.core || ''), now, rnd); break; }
    case 'homeCoreOff': { C.ensure(!p.session, '請回到自己的島上'); result.homeCoreOff = HC.remove(p); break; }
    case 'isle2Build': case 'isleBuild': { C.ensure(!p.session, '請回到自己的島上'); result.isle2Built = I2.build(p, String(d.side || 'E'), String(d.kind || 'b'), Number(d.n) || 1); break; }
    case 'isle2Decide': case 'isleDecide': { C.ensure(!p.session, '請回到自己的島上'); result.isle2Decided = I2.decide(p, String(d.id || ''), !!d.help, now, rnd, d._testOutcome ? String(d._testOutcome) : undefined); break; }
    // v355 島名: agree to the new name, keep the old one, give one's own, take back an old one, or leave it to them again.
    case 'isleName': { C.ensure(!p.session, '請回到自己的島上'); result.isleNamed = d.side ? I2.nameIsle(p, String(d.side), d, now) : { side: '', ...NM.homeAnswer(p, d, now) }; break; }
    case 'isle2Take': case 'isleTake': { result.isle2Take = I2.setTake(p, String(d.side || 'E'), !!d.on); break; }
    // v210 島民生活: grant a wish or give a present from the bag.
    case 'isleGo': { C.ensure(!p.session, '請回到自己的島上'); result.isleGo = I2.setOut(p, String(d.id || ''), now); break; } // v325: the avatar sets out to help
    case 'isleHand': { C.ensure(!p.session, '請回到自己的島上'); result.isle2Decided = I2.byHand(p, String(d.id || ''), now, rnd); break; }
    case 'isleWish': { C.ensure(!p.session, '請回到自己的島上'); result.isleGift = I2.grant(p, String(d.side || 'E'), String(d.id || ''), now, rnd, !!d.hand); break; }
    case 'isleGift': { C.ensure(!p.session, '請回到自己的島上'); result.isleGift = I2.gift(p, String(d.side || 'E'), String(d.id || ''), String(d.item || ''), now, rnd, !!d.hand); break; }
    case 'islePet': { C.ensure(!p.session, '請回到自己的島上'); result.isleCat = I2.pet(p, String(d.side || 'E'), String(d.id || ''), now, rnd); break; } // v212 貓島
    case 'catPet': { C.ensure(other && other.friendIds.includes(uid), '找不到這座島的島主'); const r = result.catPet = I2.petGuest(p, other, String(d.side || ''), String(d.id || ''), now); if (r.first) guestEvent(other, p, 'pet', {}, now); write(other); break; } // v333 嚕別人的貓
    case 'isleFolk': { C.ensure(!p.session, '請回到自己的島上'); result.isleFolk = d.act === 'offer' ? I2.folkOffer(p, String(d.side || 'E'), String(d.item || ''), D.traitOf(String(d.item || '')), now) : I2.folkAnswer(p, String(d.side || 'E'), d.pick, now); break; } // v308 島民的信仰
    // v337 聯合儀式: call one, or take part with the avatar.
    case 'jointCall': { C.ensure(!p.session, '請回到自己的島上'); const r = JT.call(p, db, d, now, rnd); for (const o of r.told) { write(o); notify(o, 'gifts', p.name + ' 邀你們的島民一起辦儀式', '「' + JT.JOINTS[r.J.k].v[r.J.v] + '」已經開始了，去看看吧。', 'joint'); } result.jointCall = { id: r.J.id, faith: r.faith }; break; }
    case 'svc': { SV.refresh(p, now, rnd); result.svcBook = SV.book(p); break; }
    case 'svcStep': { C.ensure(!p.session, '請回到自己的島上'); SV.refresh(p, now, rnd); result.svcStep = SV.step(p, String(d.id || ''), Number(d.i), now); break; }
    case 'svcHold': { C.ensure(!p.session, '請回到自己的島上'); result.svcHold = SV.hold(p, String(d.id || ''), now, rnd); break; }
    case 'love': { C.ensure(!p.session, '請回到自己的島上'); result.love = HT.answer(p, String(d.id || ''), String(d.w || ''), now); break; } // v345 島民的心事
    case 'loveTake': { C.ensure(!p.session, '請回到自己的島上'); result.loveTake = HT.thanks(p, String(d.id || ''), now); break; }
    case 'loveAlbum': { result.loveAlbum = HT.album(p, now); break; }
    case 'isleMeet': { C.ensure(!p.session, '請回到自己的島上'); result.isleMeet = BD.meet(p, String(d.side || 'E'), String(d.id || ''), String(d.k || ''), now, rnd); break; }
    case 'isleGame': { C.ensure(!p.session, '請回到自己的島上'); result.isleGame = HT.play(p, String(d.side || 'E'), String(d.id || ''), now); break; }
    case 'jointJoin': { result.jointJoin = JT.join(p, String(d.id || ''), now); break; }
    case 'isleRestyle': { C.ensure(!p.session, '請回到自己的島上'); result.isleRestyled = I2.restyle(p, String(d.side || 'E'), String(d.kind || '')); break; } // v282 換橋
    case 'isleTravel': { C.ensure(!p.session, '請回到自己的島上'); result.isleTravel = I2.setTravel(p, String(d.side || 'E'), String(d.mode || 'walk')); break; }
    case 'coreBuy': { C.ensure(p.island, '請先生成島嶼'); result.coreBought = K.buy(p, String(d.core || '')); break; }
    case 'coreRedeem': { result.coreRedeemed = K.redeem(p); break; }
    case 'coreEntrust': { C.ensure(!p.session, '請回到自己的島上'); result.coreEntrusted = K.entrust(p, d.i, now, rnd); break; }
    case 'coreHatch': { result.coreHatched = K.hatch(p, String(d.id || ''), now, rnd); break; }
    case 'chore': { C.ensure(!p.session, '請回到自己的島上'); result.chore = D.chore(p, String(d.kind || ''), d.n, now); if (result.chore.faith > 0) Q.progress(p, 'chore'); break; }
    case 'wanderLeave': {
      if (p.wanderer && p.wanderer.id === d.id) p.wanderer = null;
      break;
    }
    case 'omen': {
      const host = p.session ? other : p;
      C.ensure(host?.island, '沒有神社');
      const i = d.i, a = host.island.tiles[i];
      C.ensure(Number.isInteger(i) && a?.o === 'shrine', '無效神社');
      if (now - (p.omenAsked || 0) < OMEN_COOLDOWN) { result.omen = null; break; }
      p.omenAsked = now;
      result.omen = grantOmen(p, host.island, host.uid, i, 'ambient', now, rnd, d._testOmenChance ?? OMEN_CHANCE.ambient);
      break;
    }
    case 'observe': {
      const o = p.omen;
      C.ensure(o && o.id === d.id && !o.observed, '這次顯現已經記錄過了');
      C.ensure(now <= o.expires, '神明已經離去');
      C.ensure(now - o.started >= OMEN_MIN_AGE, '神明仍在降臨中');
      kamiReset(p, now); o.observed = true;
      if (p.kamiSeen >= OBSERVE_DAILY) { result.kami = { faith: 0, notice: '今日觀察神明的信仰獎勵已達上限（' + OBSERVE_DAILY + ' 次）' }; break; }
      const gain = (OMEN_REWARD[o.trigger] || 8) + (FX(p, now).observe || 0); p.kamiSeen++; p.faith = Math.min(1000000, p.faith + gain);
      result.kami = { faith: gain, notice: '', seen: p.kamiSeen, limit: OBSERVE_DAILY };
      break;
    }
    case 'autoPlace': {
      C.ensure(p.island, '請先生成島嶼');
      const tool = String(d.tool || ''), have = p.inventory?.[tool] || 0;
      C.ensure(have > 0, '物塊不足，請至信仰商店抽取');
      const count = Math.min(have, 10, Number.isInteger(d.count) && d.count > 0 ? d.count : have); // ≤10 per call keeps CPU low; the client chains calls
      const before = p.island.tiles, x = C.autoPlace(p.island, p.inventory, tool, count, seed(), { dir: d.dir });
      C.ensure(x.placed.length > 0, '島上找不到適合放置的位置；可以先清出一些空地');
      p.island = x.island; p.inventory = x.inventory; p.revision++; invalidateSession(p);
      L.recordPlacement(p, before, tool, x.placed); Q.progress(p, 'place', x.placed.length, { item: tool });
      result.auto = { tool, placed: x.placed.length, requested: count, tiles: x.placed, left: p.inventory[tool] || 0 };
      break;
    }
    case 'regen': {
      C.ensure(p.island, '請先生成島嶼');
      const kind = ['normal', 'silver', 'gold'].includes(d.kind) ? d.kind : 'silver', field = kind === 'normal' ? 'tickets' : kind;
      C.ensure((p[field] || 0) > 0, { normal: '需要神社生成券', silver: '需要白銀生成券', gold: '需要黃金生成券' }[kind]);
      const old = p.island, staff = C.shrineAnchors(old).flatMap(i => (old.tiles[i].residents || []).filter(r => Number.isFinite(r.since)));
      const hidden = d._testHidden ? String(d._testHidden) : '', isl = kind === 'gold' ? C.makeGoldIsland(seed(), d.theme, !!d._testSky, !!d._testSeabed, hidden) : C.makeIsland(seed(), d.theme, kind, !!d._testSky, !!d._testSeabed, hidden);
      C.normalizeStaff(isl, now); isl.pets = (old.pets || []).slice(0, C.PET_CAP);
      let refunded = 0;
      for (const r of staff) { const at = C.freeShrine(isl); if (at >= 0) isl.tiles[at].residents.push(r); else { refunded++; p.shards.staff += C.STAFF_SHARDS; } }
      // Move established staff first. Only supplement empty or single-role
      // islands, and never displace a resident or pay shards for a new roll.
      const roles = residentRoles(isl);
      if (roles.size < 2 && C.freeShrine(isl) >= 0) {
        result.bonusStaff = C.addStaff(isl, rollStaff(staffPool(kind, roles), rnd), seed(), now);
      }
      { const back = MY.keep(p, old.tiles); if (back.length) result.keptBack = back; }
      p.island = isl; p[field]--; p.revision++; invalidateSession(p); L.resetLedger(p); if (p.homeCore) result.homeCoreBack = HC.remove(p);
      p.dressPlan = kind === 'gold' ? C.goldDressPlan(isl) : null;
      const main = isl.tiles.find(a => a.o === 'shrine');
      result.regen = { kind, family: main?.complex?.family, size: main?.complex?.size, moved: staff.length - refunded, refunded, pets: isl.pets.length, terrain: isl.terrain, dressLeft: (p.dressPlan || []).length };
      break;
    }
    case 'goldDress': {
      C.ensure(p.island && p.dressPlan?.length, '沒有需要布置的黃金島嶼');
      C.goldDress(p.island, p.dressPlan.slice(0, 3), seed());
      p.dressPlan = p.dressPlan.slice(3); if (!p.dressPlan.length) p.dressPlan = null; p.revision++; invalidateSession(p);
      result.dressLeft = (p.dressPlan || []).length;
      break;
    }
    case 'guests': {
      if (d.seen) p.guestsSeen = now;
      result.guests = { ...guestView(p, now, db), roam: R.around(db, p, now), eyes: R.eyes(db, p, now) };
      break;
    }
    case 'setFortunes': {
      C.ensure(p.island, '請先生成島嶼');
      result.fortunes = C.setFortunes(p.island, d.i, d.fortunes);
      break;
    }
    case 'request':
      C.ensure(other.uid !== uid, '不能加入自己');
      C.ensure(p.friendIds.length < 40 && other.friendIds.length < 40 && p.outgoing.length < 40 && other.incoming.length < 40, '好友名額已滿');
      C.ensure(!p.friendIds.includes(other.uid) && !p.outgoing.includes(other.uid) && !p.incoming.includes(other.uid), '已有好友關係或申請');
      p.outgoing.push(other.uid); other.incoming.push(uid); write(other);
      break;
    case 'accept':
    case 'decline':
      C.ensure(p.incoming.includes(other.uid) && other.outgoing.includes(uid), '沒有此好友申請');
      p.incoming = p.incoming.filter(x => x !== other.uid);
      other.outgoing = other.outgoing.filter(x => x !== uid);
      if (action === 'accept') {
        C.ensure(p.friendIds.length < 40 && other.friendIds.length < 40, '好友名額已滿');
        p.friendIds.push(other.uid); other.friendIds.push(uid);
      }
      write(other);
      break;
    case 'visit': {
      C.ensure(p.friendIds.includes(other.uid) && other.friendIds.includes(uid) && other.island, '好友尚未生成島嶼或未接受邀請');
      settlePlayerFire(other,now);
      const from = C.spawn(other.island.tiles);
      C.ensure(from >= 0, '好友島嶼沒有可通行的參道');
      // v319: whoever has walked over the bridge between two linked islands comes in where they stand, with that walk behind them.
      // v323: wherever that is. A side of the shrine that no path from the usual entrance reaches will do, and so will the entrance itself.
      let at = from, start = from, walked = 0, foot = false;
      if (Number.isInteger(d.at) && (p.links || []).some(l => l.uid === other.uid)) { const gr = C.graph(other.island.tiles), far = C.distances(gr, from).get(d.at); if (gr.nodes.has(d.at)) { foot = true; at = d.at; if (far > 0) walked = far * 350 + 400; else start = at; } }
      if (p.session?.owner && p.session.owner !== other.uid) { const previous = db.get(p.session.owner); if (previous) { guestEvent(previous, p, 'leave', {}, now); write(previous); } }
      p.session = { id: id(), owner: other.uid, revision: other.revision, at: start, entered: now - walked, liveAt: at, liveTime: now, ...(foot ? { foot } : {}) };
      p.ritual = null;
      I2.settle(other, now, rnd); X.meetShrines(p, other.island);
      // v324: … and which end of the bridge the host chose, so that the visitor goes on seeing the bridge, and their own island beyond it.
      result.visit = { uid: other.uid, name: other.name, nm: NM.homeName(other), title: A.titleOf(other), island: other.island, works: D.bestWorks(other), lanterns: LN.shown(other, now), ...(v => ({ isle2: v.isle2, isles: v.isles }))(I2.view(other, now)), at, from: start, ...(walked ? { walked } : {}), ...(foot ? { foot } : {}), ...(l => l ? { link: { kind: l.kind, at: l.at || 'main' } } : {})((p.links || []).some(l => l.uid === other.uid) && (other.links || []).find(l => l.uid === uid)), session: p.session.id, revision: other.revision, tag: visitSnapshotTag(other.island) };
      if (P.wants(other, 'visits') && now - (other.lastAction || 0) > 90000) { other.pushVisit = Object.fromEntries(Object.entries(other.pushVisit || {}).filter(([, t]) => now - t < 3 * 3600000)); if (!other.pushVisit[uid]) { other.pushVisit[uid] = now; notify(other, 'visits', p.name + ' 來拜訪你的神社了', '回島上打個招呼，或看看他留下了什麼。', 'visit-' + uid); } }
      guestEvent(other, p, 'arrive', { tile: at }, now); other.guestLive = other.guestLive || {}; other.guestLive[uid] = {tile: at, t: now, revision: other.revision, look: W.publicLook(p), title: A.titleOf(p)}; write(other);
      R.say(db, p, { o: other.uid, k: 'm' + at }, now, other.uid);
      break;
    }
    case 'home':
      if (other && p.session?.owner === other.uid) { guestEvent(other, p, 'leave', {}, now); write(other); }
      invalidateSession(p); R.gone(db, uid);
      break;
    case 'begin': {
      const guest = !!p.session, host = guest ? other : p;
      C.ensure(host?.island, '沒有神社');
      const i = d.i, a = host.island.tiles[i];
      if (guest) C.ensure(p.session.revision === host.revision, '好友島嶼已更新，請同步後重新參拜');
      C.ensure(Number.isInteger(i) && a?.o === 'shrine', '無效神社');
      if (guest) {
        C.ensure(p.friendIds.includes(host.uid) && p.session.revision === host.revision, '好友島嶼已更新，請重新拜訪');
        C.ensure(d.session === p.session.id && Number.isInteger(d.at), '無效拜訪工作階段');
        // v324: visitors walk about freely, so any side of the shrine will do, also one that no path from the usual entrance leads to.
        const gr = C.graph(host.island.tiles), o = p.session.at, flat = Math.abs(d.at % 21 - o % 21) + Math.abs(Math.floor(d.at / 21) - Math.floor(o / 21)), dist = Math.min(C.distances(gr, o).get(d.at) ?? flat, flat);
        C.ensure(C.entrances(host.island.tiles, gr, i).includes(d.at) && (p.session.foot || dist > 0), '請先走到神社入口');
        C.ensure(p.session.foot || now - p.session.entered >= dist * 350 / (FX(p, now).speed || 1), '移動時間不足');
      }
      p.ritual = { id: id(), owner: host.uid, revision: host.revision, i, seed: a.lore.seed, started: now, session: guest ? p.session.id : null, at: guest ? d.at : null };
      if (guest) { guestEvent(host, p, 'pray', { tile: d.at, shrine: i, shrineName: a.lore.name }, now); write(host); }
      result.ritual = p.ritual.id;
      break;
    }
    case 'finish': {
      const w = p.ritual, host = w?.owner === uid ? p : other;
      C.ensure(w && w.id === d.ritual && host?.island && host.revision === w.revision && host.island.tiles[w.i]?.lore?.seed === w.seed, '參拜已失效，請重新開始');
      C.ensure(now - w.started >= 4000 && now - w.started < 600000, '參拜時間不足或已逾時');
      if (host !== p) C.ensure(p.session?.id === w.session && p.friendIds.includes(host.uid), '拜訪已失效');
      let reward = { visitor: 0, owner: 0 }, notice = '';
      try { reward = C.rewards(p, host, host === p, now, FX(p, now), host === p ? {} : W.effects(host)); } catch (e) { if (e.code !== 'failed-precondition') throw e; notice = e.message; }
      p.ritual = null;
      Q.progress(p, 'worship'); if (host !== p) Q.progress(p, 'friend', 1, { host: host.uid });
      if (!notice) { LN.light(p, now, host === p ? null : host); result.lantern = LN.view(p, now); }
      result.together = Soc.together(host, p, w.i, reward, now);
      if (result.together) { const mate = result.together.uid === host.uid ? host : (() => { try { return read(result.together.uid); } catch (e) { return null; } })(); if (mate) { M.deliver(mate, { title: '一起參拜', body: p.name + ' 和你在「' + host.island.tiles[w.i].lore.name + '」一起參拜，兩人結下了緣分。', gift: { faith: result.together.faith } }, p.name, 't' + rnd.hex(8), now, { kind: 'friend', fromUid: p.uid }); write(mate); notify(mate, 'gifts', '一起參拜', p.name + ' 和你一起參拜，兩人結緣，各得 ' + result.together.faith + ' 信仰值。', 'together'); } }
      if (host !== p && V.livesIn(host.island.tiles[w.i], d.kami)) X.meetOwn(p, d.kami); // v320: whoever has worshipped at a friend's shrine has met its deity
      p.visits = [{ owner: host.uid, name: host.name, shrine: host.island.tiles[w.i].lore.name, at: now, faith: reward.visitor }, ...(p.visits || [])].slice(0, 80);
      if (host !== p && !notice) Soc.popAdd(host, p, now); // v275 人氣神社: only worships that earned a reward count
      if (host !== p) { guestEvent(host, p, 'prayed', { tile: w.at ?? null, shrine: w.i, shrineName: host.island.tiles[w.i].lore.name, faith: reward.owner }, now); write(host); }
      result.reward = { ...reward, notice };
      result.hatsumode = S.hatsumode(p, reward, now, rnd);
      result.spring = S.spring(p, reward, now, rnd);
      result.snack = F.snackBonus(p, reward, now);
      if (host !== p) { p.noteTicket = { host: host.uid, shrine: host.island.tiles[w.i].lore.name, until: now + NOTE_WINDOW }; result.canNote = true; }
      result.omen = grantOmen(p, host.island, host.uid, w.i, 'visit', now, rnd, d._testOmenChance ?? OMEN_CHANCE.visit);
      break;
    }
    case 'mermaid': result.mermaid = Sp.mermaid(p, now, rnd); break;
    case 'spirit': {
      if (p.session) C.ensure(other && other.friendIds.includes(uid), '找不到這座島的島主');
      result.spirit = Sp.bless(p, p.session ? other : p, now, rnd);
      break;
    }
    case 'story': result.story = D.storyView(p); break;
    case 'storyRead': result.storyRead = D.storyRead(p, Number(d.i), Number(d.ch)); result.story = D.storyView(p); break;
    case 'club': result.club = Club.view(db, p, A.titleOf); break;
    case 'clubCreate': Club.create(db, p, d.name, now, rnd); result.club = Club.view(db, p, A.titleOf); break;
    case 'clubInvite': Club.invite(db, p, other); write(other); notify(other, 'gifts', p.name + ' 邀請你加入結社', '打開 ⋯ 選單的「結社」，一起蓋社殿。', 'club'); result.club = Club.view(db, p, A.titleOf); break;
    case 'clubJoin': Club.join(db, p, String(d.id || '')); result.club = Club.view(db, p, A.titleOf); break;
    case 'clubDecline': Club.decline(db, p, String(d.id || '')); result.club = Club.view(db, p, A.titleOf); break;
    case 'clubLeave': Club.leave(db, p); result.club = Club.view(db, p, A.titleOf); break;
    case 'clubNote': Club.note(db, p, d.text, now); result.club = Club.view(db, p, A.titleOf); break;
    case 'clubGive': {
      const r = Club.give(db, p, d.faith, d.item ? String(d.item) : '', d.n);
      for (const s of r.rose) {
        const st = Club.STAGES[s];
        for (const u of r.club.members) {
          const m = u === uid ? p : (() => { try { return read(u); } catch (e) { return null; } })(); if (!m) continue;
          M.deliver(m, { title: '結社「' + r.club.name + '」的社殿蓋好了' + st.name, body: '大家一起奉納，社殿升到第 ' + s + ' 階「' + st.name + '」。這是給每位社員的謝禮。', gift: st.gift }, '結社', 'c' + rnd.hex(8), now, { kind: 'admin' });
          if (m !== p) { write(m); notify(m, 'gifts', '結社的社殿升級了', st.name + '完成了，打開信箱領謝禮。', 'club'); }
        }
      }
      result.clubGive = { points: r.points, rose: r.rose.map(s => Club.STAGES[s].name) }; result.club = Club.view(db, p, A.titleOf); break;
    }
    case 'fest2': result.fest2 = F2.act(p, String(d.k || ''), now); break;
    case 'term': result.term = F2.term(p, now, rnd); break;
    case 'qixiCard': { const r = F2.qixiCard(p, other, now); M.deliver(other, { title: '七夕卡', body: p.name + ' 寄來一張七夕卡：願你和在乎的人都平安順心。', gift: { faith: r.gift } }, p.name, 'q' + rnd.hex(8), now, { kind: 'friend', fromUid: p.uid }); write(other); notify(other, 'gifts', p.name + ' 寄給你一張七夕卡', '卡片裡夾著 ' + r.gift + ' 信仰值。', 'qixi'); result.qixiCard = r; break; }
    case 'achievements': result.ach = A.view(p); break;
    case 'achClaim': result.achClaim = A.claim(p, String(d.id || '')); result.ach = A.view(p); break;
    case 'achTitle': result.achTitle = A.wear(p, String(d.id || '')); result.ach = A.view(p); break;
    case 'emote': {
      if (p.session) C.ensure(other && other.friendIds.includes(uid), '找不到這座島的島主');
      result.emote = A.emote(p, p.session ? other : null, String(d.k || ''), now);
      if (p.session) write(other);
      break;
    }
    default:
      throw new GameError('invalid-argument', '未知操作');
  }
  keepHouse(p); L.syncLedger(p);
  X.dexUpdate(p, now); seenLooks(p);
  { const fresh = A.tally(p, action, result, now); if (fresh) result.achNew = fresh; }
  write(p);
  commit();
  if (STAT_ACTIONS[action]) stat(db, now, STAT_ACTIONS[action], action === 'autoPlace' ? result.auto?.placed || 1 : 1);
  if (result.together) stat(db, now, 'together');
  if (pushOut) result._push = pushOut;
  if (action.startsWith('mail')) result.mail = M.letters(p, db).map(M.view);
  return { ...state(p), ...result };
}
