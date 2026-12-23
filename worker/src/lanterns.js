// v304 祭典燈籠: a player and their friends light lanterns together. Signing in lights one, and so does each worship that
// earned something, at home or at a friend's shrine. The lanterns of the whole circle of friends hang on every island in it.
// Each Monday (Taiwan time) starts a new string; anything reached but not collected by then is sent by letter.
import * as C from './core.js';
import { weekKey } from './social.js';

export const STEPS = [{ need: 10, faith: 40 }, { need: 25, faith: 80 }, { need: 40, faith: 60, tickets: 1 }];
export const MAX = 40;
const weekEnd = now => { let t = now; const w = weekKey(now); t = Math.ceil((now + 8 * 3600000) / 86400000) * 86400000 - 8 * 3600000; while (weekKey(t) === w) t += 86400000; return t; };
const mine = (p, now) => { const w = weekKey(now); if (!p.lan || p.lan.week !== w) p.lan = { week: w, n: 0, circle: 0, got: [] }; return p.lan; };
// Call before anything else touches the new week: what was reached last week and never collected.
export function settle(p, now) {
  const l = p.lan; if (!l || l.week === weekKey(now)) return null;
  const left = STEPS.filter((s, k) => Math.max(l.circle || 0, l.n || 0) >= s.need && !(l.got || []).includes(k));
  mine(p, now); if (!left.length) return null;
  return { faith: left.reduce((n, s) => n + (s.faith || 0), 0), ...(left.some(s => s.tickets) ? { tickets: left.reduce((n, s) => n + (s.tickets || 0), 0) } : {}) };
}
export function light(p, now, other = null) {
  const l = mine(p, now); l.n++; l.circle = (l.circle || 0) + 1;
  if (other) { const o = mine(other, now); o.circle = (o.circle || 0) + 1; } // a friend sees it at once; the exact sum comes with circle()
  return l;
}
export function circle(p, friends, now) { const l = mine(p, now), w = l.week; l.circle = l.n + friends.reduce((n, f) => n + (f?.lan?.week === w ? f.lan.n || 0 : 0), 0); return l; }
export function claim(p, k, now) {
  const l = mine(p, now), s = STEPS[k]; C.ensure(s, '沒有這份燈籠謝禮');
  C.ensure(Math.max(l.circle, l.n) >= s.need, '燈籠還沒亮到 ' + s.need + ' 盞'); C.ensure(!l.got.includes(k), '這份謝禮已經收下了');
  l.got.push(k); p.faith = Math.min(1000000, (p.faith || 0) + (s.faith || 0)); if (s.tickets) p.tickets = (p.tickets || 0) + s.tickets;
  return { step: k, faith: s.faith || 0, tickets: s.tickets || 0 };
}
export const shown = (p, now) => p?.lan?.week === weekKey(now) ? Math.min(MAX, Math.max(p.lan.circle || 0, p.lan.n || 0)) : 0;
export function view(p, now) {
  const l = p.lan?.week === weekKey(now) ? p.lan : { n: 0, circle: 0, got: [] }, all = Math.max(l.circle || 0, l.n || 0);
  return { n: l.n || 0, circle: all, until: weekEnd(now), steps: STEPS.map((s, k) => ({ ...s, ready: all >= s.need && !l.got.includes(k), claimed: l.got.includes(k) })) };
}
export const people = (p, friends, now) => { const w = weekKey(now); return [p, ...friends].map(f => ({ uid: f.uid, name: f.name, me: f.uid === p.uid, n: f.lan?.week === w ? f.lan.n || 0 : 0 })).filter(x => x.n || x.me).sort((a, b) => b.n - a.n).slice(0, 12); };
