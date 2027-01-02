// v323 同遊: where a player's avatar is at this moment (on whose island, on which spot, on board what), so that linked
// friends and whoever is visiting the same island see it too. It is only ever held in memory: nothing is written down, no
// visit begins, nothing is rewarded, and it is forgotten about a minute after the last word.
import * as W from './wardrobe.js';
import * as A from './achieve.js';

export const TTL = 70000;
const AWAKE = 75000, KINDS = new Set(['boat', 'train', 'plane']), SIDES = new Set(['', 'E', 'W', 'N', 'S']);
const SPOT = /^(m\d{1,3}|b\d{1,3}|i[EWNS]:\d{1,3}|s[EWNS]\d{1,2}|sea[0-8])$/; // sea0-8: v327, the stops of the sea train out at sea
const PLACE = /^(m\d{1,3}|[EWNS]\d{1,3})$/; // v324: a stall, a bench, a hot spring … that the avatar is busy at
import { seen as angling, RODS } from './fish.js'; // v353: whoever is fishing is seen fishing
const PAL = new Set(['wave', 'bow', 'five', 'chat', 'tea', 'snack', 'selfie', 'duet', 'tall', 'arm']); // v352: what two avatars do together
const book = db => db.roam ||= { at: new Map(), awake: new Map() };
const linked = (p, uid) => (p.links || []).some(l => l.uid === uid);

// One word from a player's page: { o: whose island, k: the spot, ride: { n, kind, a, b, u, d }, act: { k, s } }. It may be their own island, a
// linked friend's, or the one they are visiting (host). Anything else means: not to be seen.
export function say(db, p, d, now, host = '') {
  const { at, awake } = book(db); awake.set(p.uid, now);
  if (d === undefined) return; // an older page has nothing to say about the avatar
  const near = o => o === p.uid || o === host || linked(p, o), o = String(d?.o || p.uid), k = String(d?.k || '');
  if (!d || !near(o) || !SPOT.test(k)) { at.delete(p.uid); return; }
  const end = e => { if (!Array.isArray(e)) return null; const w = String(e[0] || p.uid), s = String(e[1] || ''); return near(w) && SIDES.has(s) ? [w, s] : null; };
  const r = d.ride && typeof d.ride === 'object' && KINDS.has(d.ride.kind) ? d.ride : null, a = r && end(r.a), b = r && end(r.b);
  const ride = a && b && a.join() !== b.join() ? {
    n: String(r.n || '').replace(/[^a-z0-9]/gi, '').slice(0, 10), kind: r.kind, a, b, // which trip, from which island to which
    u: Number.isFinite(r.u) && r.u >= 0 ? Math.min(1, r.u) : -1, d: Math.max(2, Math.min(90, Number(r.d) || 20)), // how far along (-1: still ashore), and how many seconds it takes
  } : null;
  const does = !ride && d.act && PLACE.test(String(d.act.k)) ? { k: String(d.act.k), s: Math.max(0, Math.min(9, d.act.s | 0)), ...(Number.isFinite(d.act.h) ? { h: Math.max(0, Math.min(9, d.act.h | 0)) } : {}) } : null; // h: v358, how high a swing goes
  const duo = !ride && d.duo && typeof d.duo === 'object' && PAL.has(d.duo.k) && /^[\w-]{4,64}$/.test(String(d.duo.u)) ? { u: String(d.duo.u), k: d.duo.k, n: String(d.duo.n || '').replace(/[^a-z0-9]/gi, '').slice(0, 10) } : null;
  const fish = !ride && !does ? angling(d.fish) : null;
  const hold = typeof d.hold === 'string' && Object.hasOwn(RODS, d.hold) && (p.fish?.rods || ['bamboo']).includes(d.hold) ? d.hold : ''; // v355: the rod it carries
  // v377: a train has just sent the avatar flying: which time (n), which kind of train (b), which way (a, an angle) and how fast (v)
  const hit = !ride && d.hit && typeof d.hit === 'object' && typeof d.hit.n === 'string' && /^[a-z0-9]{1,10}$/.test(d.hit.n) ? { n: d.hit.n, b: d.hit.b === 'sea' ? 'sea' : 'car', a: Math.max(-3.15, Math.min(3.15, Number(d.hit.a) || 0)), v: Math.max(0, Math.min(3, Number(d.hit.v) || 1)) } : null;
  at.set(p.uid, { duo, fish, hold, hit, uid: p.uid, name: p.name, title: A.titleOf(p), look: W.publicLook(p), o, k, ride, act: does, t: now });
  if (at.size > 300 || awake.size > 600) { for (const [u, e] of at) if (now - e.t > TTL) at.delete(u); for (const [u, t] of awake) if (now - t > AWAKE) awake.delete(u); }
}
export function gone(db, uid) { book(db).at.delete(uid); }

// What the others get to know: an island they cannot see from where they are stays nameless.
const view = (e, seen, now) => {
  const known = w => seen.has(w) ? w : '?';
  return { uid: e.uid, name: e.name, title: e.title, look: e.look, o: known(e.o), k: seen.has(e.o) ? e.k : '', t: e.t, ago: Math.max(0, now - e.t),
    ...(e.act && seen.has(e.o) ? { act: e.act } : {}), ...(e.duo && seen.has(e.o) ? { duo: e.duo } : {}), ...(e.fish && seen.has(e.o) ? { fish: e.fish } : {}), ...(e.hold ? { hold: e.hold } : {}), ...(e.hit && seen.has(e.o) ? { hit: e.hit } : {}),
    ...(e.ride ? { ride: { ...e.ride, a: [known(e.ride.a[0]), e.ride.a[1]], b: [known(e.ride.b[0]), e.ride.b[1]] } } : {}) };
};
const touches = (e, seen) => seen.has(e.o) || !!e.ride && (seen.has(e.ride.a[0]) || seen.has(e.ride.b[0]));

// For someone at home: friends on their own islands, and on those of the linked friends they see out at sea.
export function around(db, p, now) {
  const seen = new Set([p.uid, ...(p.links || []).map(l => l.uid)]), friends = new Set(p.friendIds || []), out = [];
  for (const e of book(db).at.values()) if (e.uid !== p.uid && now - e.t < TTL && friends.has(e.uid) && touches(e, seen)) out.push(view(e, seen, now));
  return out;
}
// For someone visiting: everybody on that player's islands, the player too.
export function about(db, host, uid, now) {
  const seen = new Set([host.uid]), friends = new Set([host.uid, ...(host.friendIds || [])]), out = [];
  for (const e of book(db).at.values()) if (e.uid !== uid && now - e.t < TTL && friends.has(e.uid) && touches(e, seen)) out.push(view(e, seen, now));
  return out;
}
// Friends who came over by themselves (on foot, by boat, by plane) and are on this player's islands now.
export function guests(db, p, now) {
  const friends = new Set(p.friendIds || []);
  return [...book(db).at.values()].filter(e => e.uid !== p.uid && e.o === p.uid && now - e.t < TTL && friends.has(e.uid));
}
// How many friends could be watching: the page only speaks up often when somebody is.
export function eyes(db, p, now) {
  const { awake } = book(db); let n = 0;
  for (const l of p.links || []) if (now - (awake.get(l.uid) || 0) < AWAKE) n++;
  for (const g of Object.values(p.guestLive || {})) if (!g.walk && now - g.t < 45000) n++;
  return n;
}
