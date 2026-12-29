// v358 盪鞦韆: a little faith for swinging as high as a swing goes. The page does the swinging; here it only counts the first time on
// each kind and three times a day. p.swing = { k: the kinds swung to the top, day, n }.
import * as C from './core.js';

export const KINDS = ['swing', 'swingPlank', 'swingTyre', 'swingBamboo', 'swingVine', 'swingDuo', 'swingNest', 'swingPaw', 'swingSakura', 'swingTorii', 'swingShip', 'swingMoon', 'swingCloud', 'swingGalaxy'];
const FIRST = 20, DAILY = 5, TIMES = 3;
export function top(p, d, now) {
  const k = String(d.k || ''); C.ensure(p.island, '請先生成島嶼'); C.ensure(KINDS.includes(k), '這裡沒有這種鞦韆');
  const s = p.swing ||= { k: [], day: '', n: 0 }, day = C.day(now), out = { k, faith: 0 };
  if (s.day !== day) { s.day = day; s.n = 0; }
  if (!s.k.includes(k)) { s.k.push(k); out.first = true; out.faith = FIRST; } else if (s.n < TIMES) { s.n++; out.faith = DAILY; }
  if (out.faith) p.faith = (p.faith || 0) + out.faith;
  out.now = p.faith || 0; out.kinds = s.k.length; return out;
}
