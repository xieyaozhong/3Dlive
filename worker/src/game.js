// Server-authoritative game actions. Ported from the former Firebase Cloud Function.
// `db` is synchronous (Durable Object SQLite); all writes are buffered and committed at the end,
// so a failed check never leaves a half-applied action.
import * as C from './core.js';

export class GameError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

const uidOk = s => typeof s === 'string' && s.length > 0 && s.length <= 128 && !s.includes('/');
const starterInventory = { raise: 8, path: 12, grass: 5, tree: 3, flower: 5, lamp: 2 };

function publicPlayer(p, now) {
  const staff = C.staffView(p.island, now);
  return {
    uid: p.uid, name: p.name, code: p.code, faith: p.faith, tickets: p.tickets, inventory: p.inventory,
    generated: !!p.island, revision: p.revision, friendIds: p.friendIds, incoming: p.incoming,
    outgoing: p.outgoing, visits: p.visits || [],
    staff, pendingFaith: staff.reduce((n, r) => n + r.pending, 0), shards: p.shards || { staff: 0, pet: 0 },
    pets: p.island?.pets || [], staffSlots: C.freeShrine(p.island || { tiles: [] }) >= 0,
    kami: { seen: p.kamiDay === C.day(now) ? p.kamiSeen || 0 : 0, limit: OBSERVE_DAILY },
  };
}
// Divine manifestations (神明顯現): the server grants them, the player earns faith by observing one while it is present.
const OMEN_COOLDOWN = 15000, OMEN_TTL = 150000, OMEN_MIN_AGE = 2000, OMEN_DAILY = 10, OBSERVE_DAILY = 6;
const OMEN_REWARD = { ambient: 8, visit: 12 }, OMEN_CHANCE = { ambient: 30, visit: 35 };
function kamiReset(p, now) { const d = C.day(now); if (p.kamiDay !== d) { p.kamiDay = d; p.kamiGranted = 0; p.kamiSeen = 0; } }
function grantOmen(p, island, owner, i, trigger, now, rnd, chance = OMEN_CHANCE[trigger]) {
  kamiReset(p, now);
  if (p.omen && !p.omen.observed && now < p.omen.expires) return null; // one at a time
  if (p.kamiGranted >= OMEN_DAILY || rnd.int(0, 100) >= chance) return null;
  p.kamiGranted++;
  p.omen = { id: rnd.hex(8), i, owner, seed: island.tiles[i].lore?.seed ?? 0, trigger, started: now, expires: now + OMEN_TTL, observed: false };
  return { id: p.omen.id, i, trigger, reward: OMEN_REWARD[trigger] };
}
// Terrain update (v143): players whose island existed before it get one free generation ticket, once.
const TERRAIN_GIFT = { tickets: 1, reason: 'terrain-v143' };
const migrate = (p, now) => { let changed = false; if (!p.shards) { p.shards = { staff: 0, pet: 0 }; changed = true; }
  if (p.island && p.terrainGift === undefined) { p.tickets = (p.tickets || 0) + TERRAIN_GIFT.tickets; p.terrainGift = now; p._gift = TERRAIN_GIFT; changed = true; } if (C.normalizeStaff(p.island, now)) changed = true; p._migrated = changed; return p; };
const invalidateSession = p => { p.session = null; p.ritual = null; };

// auth: { uid, name, provider } from a verified Firebase ID token.
// rnd: { int(min, max) -> integer in [min, max), hex(bytes) -> string }
export function handle(db, auth, d, now, rnd) {
  const state = p => ({ player: publicPlayer(p, now), island: p.island || null });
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
    if (existing) { migrate(existing, now); const gift = existing._gift; delete existing._gift; if (existing._migrated) { delete existing._migrated; db.put(existing); } return gift ? { ...state(existing), gift } : state(existing); }
    let code = null;
    for (let j = 0; j < 8 && !code; j++) { const c = rnd.hex(6).toUpperCase(); if (!db.getCode(c)) code = c; }
    C.ensure(code, '好友代碼建立失敗');
    const p = {
      uid, name, code, faith: 0, tickets: 0, inventory: { ...starterInventory }, island: null, revision: 0,
      friendIds: [], incoming: [], outgoing: [], visits: [], session: null, ritual: null,
      rewardDay: '', earnedToday: 0, selfPrayed: false, visitedToday: [], lastAction: 0, shards: { staff: 0, pet: 0 }, terrainGift: 0,
    };
    db.putCode(code, uid); db.put(p);
    return state(p);
  }

  if (action === 'friends') {
    const p = db.get(uid); C.ensure(p, '請先登入');
    const ids = [...new Set([...p.friendIds, ...p.incoming, ...p.outgoing])];
    return {
      player: publicPlayer((migrate(p, now), delete p._migrated, delete p._gift, p), now),
      people: ids.map(x => db.get(x)).filter(Boolean).map(a => ({ uid: a.uid, name: a.name, generated: !!a.island })),
    };
  }

  const p = migrate(read(uid), now);
  delete p._migrated;
  const gift = p._gift; delete p._gift;
  let other = null;
  if (action === 'request') {
    const code = String(d.code || '').trim().toUpperCase();
    C.ensure(/^[A-F0-9]{12}$/.test(code), '好友代碼錯誤');
    const target = db.getCode(code); C.ensure(target, '找不到好友');
    other = read(target);
  } else if (['accept', 'decline', 'visit'].includes(action)) other = read(d.uid);
  else if (action === 'finish' && p.ritual?.owner && p.ritual.owner !== uid) other = read(p.ritual.owner);
  else if ((action === 'begin' || action === 'omen') && p.session?.owner) other = read(p.session.owner);

  // Background manifestation checks have their own limits and never block the player's own taps.
  if (action !== 'omen' && action !== 'observe') { C.ensure(now - p.lastAction >= 180, '操作過快，請稍候'); p.lastAction = now; }
  const result = gift ? { gift } : {};

  switch (action) {
    case 'generate':
      C.ensure(!p.island, '每個帳號僅可免費生成一次');
      p.island = C.makeIsland(seed(), d.theme); p.revision++; p.terrainGift = 0;
      C.normalizeStaff(p.island, now);
      if (rnd.int(0, 100) < 55) result.bonusStaff = C.addStaff(p.island, ['miko', 'miko', 'negi', 'monk'][rnd.int(0, 4)], seed(), now);
      if (rnd.int(0, 100) < 60) {
        const fam = p.island.tiles.find(a => a.o === 'shrine')?.complex?.family;
        const kinds = { mountain: ['deer', 'fox', 'bird'], inari: ['fox', 'frog', 'rabbit'] }[fam] || ['cat', 'rabbit', 'bird'];
        result.bonusPet = C.addPet(p.island, kinds[rnd.int(0, kinds.length)], seed());
      }
      break;
    case 'draw': {
      C.ensure(p.island && p.faith >= C.COST_DRAW, '需要 30 信仰值');
      const x = C.draw(p.inventory, () => rnd.int(0, 1000000) / 1000000, p.shards);
      p.faith -= C.COST_DRAW; p.inventory = x.inventory; p.shards = x.shards;
      result.draw = { kind: x.kind, item: x.item, quantity: x.quantity, rarity: x.rarity, shards: x.shards };
      break;
    }
    case 'buyTicket':
      C.ensure(p.island && p.faith >= C.COST_GENERATE, '需要 120 信仰值');
      p.faith -= C.COST_GENERATE; p.tickets++;
      break;
    case 'expand': {
      C.ensure(p.island && p.tickets > 0, '需要神社生成券');
      const x = C.expandIsland(p.island, seed());
      p.island = x.island; p.tickets--; p.revision++; result.shrine = x.shrine; result.family = x.family; invalidateSession(p);
      break;
    }
    case 'place': {
      C.ensure(p.island, '請先生成島嶼');
      const x = C.place(p.island, p.inventory, d.tool, d.i);
      p.island = x.island; p.inventory = x.inventory; p.revision++; invalidateSession(p);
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
      } else throw new GameError('invalid-argument', '未知兌換');
      break;
    }
    case 'collect': {
      C.ensure(p.island, '請先生成島嶼');
      const n = C.collectStaff(p.island, now); C.ensure(n > 0, '神職們還在累積信仰值，稍後再來');
      p.faith = Math.min(1000000, p.faith + n); result.collected = n;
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
      const gain = OMEN_REWARD[o.trigger] || 8; p.kamiSeen++; p.faith = Math.min(1000000, p.faith + gain);
      result.kami = { faith: gain, notice: '', seen: p.kamiSeen, limit: OBSERVE_DAILY };
      break;
    }
    case 'autoPlace': {
      C.ensure(p.island, '請先生成島嶼');
      const tool = String(d.tool || ''), have = p.inventory?.[tool] || 0;
      C.ensure(have > 0, '物塊不足，請至信仰商店抽取');
      const count = Math.min(have, 10, Number.isInteger(d.count) && d.count > 0 ? d.count : have); // ≤10 per call keeps CPU low; the client chains calls
      const x = C.autoPlace(p.island, p.inventory, tool, count, seed());
      C.ensure(x.placed.length > 0, '島上找不到適合放置的位置；可以先清出一些空地');
      p.island = x.island; p.inventory = x.inventory; p.revision++; invalidateSession(p);
      result.auto = { tool, placed: x.placed.length, requested: count, tiles: x.placed, left: p.inventory[tool] || 0 };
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
      const at = C.spawn(other.island.tiles);
      C.ensure(at >= 0, '好友島嶼沒有可通行的參道');
      p.session = { id: id(), owner: other.uid, revision: other.revision, at, entered: now };
      p.ritual = null;
      result.visit = { uid: other.uid, name: other.name, island: other.island, at, session: p.session.id };
      break;
    }
    case 'home':
      invalidateSession(p);
      break;
    case 'begin': {
      const guest = !!p.session, host = guest ? other : p;
      C.ensure(host?.island, '沒有神社');
      const i = d.i, a = host.island.tiles[i];
      C.ensure(Number.isInteger(i) && a?.o === 'shrine', '無效神社');
      if (guest) {
        C.ensure(p.friendIds.includes(host.uid) && p.session.revision === host.revision, '好友島嶼已更新，請重新拜訪');
        C.ensure(d.session === p.session.id && Number.isInteger(d.at), '無效拜訪工作階段');
        const gr = C.graph(host.island.tiles), dist = C.distances(gr, p.session.at).get(d.at);
        C.ensure(C.entrances(host.island.tiles, gr, i).includes(d.at) && Number.isInteger(dist) && dist > 0, '請先走到神社入口');
        C.ensure(now - p.session.entered >= dist * 350, '移動時間不足');
      }
      p.ritual = { id: id(), owner: host.uid, revision: host.revision, i, seed: a.lore.seed, started: now, session: guest ? p.session.id : null };
      result.ritual = p.ritual.id;
      break;
    }
    case 'finish': {
      const w = p.ritual, host = w?.owner === uid ? p : other;
      C.ensure(w && w.id === d.ritual && host?.island && host.revision === w.revision && host.island.tiles[w.i]?.lore?.seed === w.seed, '參拜已失效，請重新開始');
      C.ensure(now - w.started >= 4000 && now - w.started < 600000, '參拜時間不足或已逾時');
      if (host !== p) C.ensure(p.session?.id === w.session && p.friendIds.includes(host.uid), '拜訪已失效');
      let reward = { visitor: 0, owner: 0 }, notice = '';
      try { reward = C.rewards(p, host, host === p, now); } catch (e) { if (e.code !== 'failed-precondition') throw e; notice = e.message; }
      p.ritual = null;
      p.visits = [{ owner: host.uid, name: host.name, shrine: host.island.tiles[w.i].lore.name, at: now, faith: reward.visitor }, ...(p.visits || [])].slice(0, 80);
      if (host !== p) write(host);
      result.reward = { ...reward, notice };
      result.omen = grantOmen(p, host.island, host.uid, w.i, 'visit', now, rnd, d._testOmenChance ?? OMEN_CHANCE.visit);
      break;
    }
    default:
      throw new GameError('invalid-argument', '未知操作');
  }
  write(p);
  commit();
  return { ...state(p), ...result };
}
