// v313 手機數字: how long the game takes to open and how smoothly it runs on players' phones, counted per day, release and
// kind of device. Only counts are kept: no account, name or address goes with them.
import * as C from './core.js';
const OPEN = [500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000, 6000, 8000, 10000, 15000, 20000, 30000, 60000]; // upper edges in ms
const FPS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 75, 90, 121];
const KINDS = ['ios', 'android', 'pc'], KEEP = 14, AGAIN = 600000;
const slot = (edges, v) => { const i = edges.findIndex(e => v <= e); return i < 0 ? edges.length - 1 : i; };
const add = (row, key, edges, v) => { const a = row[key] ||= edges.map(() => 0); a[slot(edges, v)]++; };
// One visit's numbers: { open: ms until the island was in view, first: 1 when nothing was kept on the device yet, fps, kind, lost: 1, err: 1, crash: 1 }.
export function note(db, d, client, now, seen, uid) {
  if (!d || typeof d !== 'object' || typeof db.getMeta !== 'function' || typeof db.putMeta !== 'function') return false;
  if (seen) { if (now - (seen.get(uid) || -1e15) < AGAIN) return false; seen.set(uid, now); if (seen.size > 500) seen.delete(seen.keys().next().value); }
  const open = Number(d.open), fps = Number(d.fps), okOpen = Number.isFinite(open) && open >= 100 && open <= 120000, okFps = Number.isFinite(fps) && fps >= 1 && fps <= 240;
  if (!okOpen && !okFps) return false;
  const v = Number.isInteger(client) && client > 0 && client < 100000 ? client : 0, kind = KINDS.includes(d.kind) ? d.kind : 'pc', all = db.getMeta('perf') || {}, day = all[C.day(now)] ||= {}, row = day[v + '|' + kind] ||= {};
  if (okOpen) add(row, d.first ? 'first' : 'open', OPEN, open);
  if (okFps) add(row, 'fps', FPS, fps);
  for (const f of ['lost', 'err', 'crash']) if (d[f] === 1) row[f] = (row[f] || 0) + 1; // v316: visits on which a paint could not be built, or the page ran into an error; v338: visits after one the phone broke off
  const days = Object.keys(all).sort(); while (days.length > KEEP) delete all[days.shift()];
  db.putMeta('perf', all); return true;
}
// The value below which the share q of the visits lie, read off the counts.
function part(edges, a, q) {
  const n = a.reduce((s, x) => s + x, 0); if (!n) return null; let want = q * n, lo = 0;
  for (let i = 0; i < a.length; i++) { if (a[i] && want <= a[i]) return lo + (edges[i] - lo) * (want / a[i]); want -= a[i]; lo = edges[i]; }
  return edges[edges.length - 1];
}
// For the owner's page: the last seven days, newest release first.
export function view(db, now) {
  const all = (typeof db.getMeta === 'function' && db.getMeta('perf')) || {}, from = C.day(now - 6 * 86400000), sum = new Map();
  for (const [d, rows] of Object.entries(all)) { if (d < from) continue; for (const [k, r] of Object.entries(rows)) { const t = sum.get(k) || {}; for (const f of ['open', 'first', 'fps']) if (r[f]) t[f] = (t[f] || r[f].map(() => 0)).map((x, i) => x + (r[f][i] || 0)); for (const f of ['lost', 'err', 'crash']) t[f] = (t[f] || 0) + (r[f] || 0); sum.set(k, t); } }
  const count = a => (a || []).reduce((s, x) => s + x, 0), sec = v => v === null ? null : Math.round(v / 100) / 10, whole = v => v === null ? null : Math.round(v);
  return [...sum].map(([k, r]) => { const [v, kind] = k.split('|'); return { v: Number(v), kind, n: Math.max(count(r.open) + count(r.first), count(r.fps)),
    open: r.open ? sec(part(OPEN, r.open, .5)) : null, slow: r.open ? sec(part(OPEN, r.open, .9)) : null, first: r.first ? sec(part(OPEN, r.first, .5)) : null,
    fps: r.fps ? whole(part(FPS, r.fps, .5)) : null, low: r.fps ? whole(part(FPS, r.fps, .1)) : null, lost: r.lost || 0, err: r.err || 0, crash: r.crash || 0 }; })
    .sort((a, b) => b.v - a.v || KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind)).slice(0, 18);
}
