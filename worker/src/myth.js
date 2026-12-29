// v368 神話：五聖獸. While the stone of a holy beast stands on the shrine island, the beast lives in the sky over it and blesses its owner.
// All five together: every blessing counts twice. The 300th draw without one is always one, and nobody draws a beast they
// already have before all five are there.
import * as C from './core.js';

export const BLESS = { beastDragon: ['worship', 3], beastBird: ['omen', 1.3], beastTiger: ['staff', 0.1], beastTurtle: ['cap', 30], beastKirin: ['drawDiscount', 0.1] };
export const NEED = 300, CREDIT = 150;
const KINDS = C.pools[5].items, TALES = C.pools[4].items;
// Whoever had drawn before there were beasts starts half-way at most.
export const count = p => p.mythPity ?? Math.min(CREDIT, p.drawTotal || 0);
export const sure = p => count(p) >= NEED - 1;
export const living = p => KINDS.filter(k => p.island?.tiles?.some(a => a.o === k));
export const owned = (p, list = KINDS) => new Set(list.filter(k => (p.inventory?.[k] || 0) > 0 || p.dex?.items?.includes(k) || p.island?.tiles?.some(a => a.o === k)));
export function effects(p, fx = {}) {
  const on = living(p); if (!on.length) return fx; const out = { ...fx }, m = on.length === KINDS.length ? 2 : 1;
  for (const k of on) { const [key, v] = BLESS[k]; if (key === 'omen') out.omen = (out.omen || 1) * (1 + (v - 1) * m); else out[key] = Math.round(((out[key] || 0) + v * m) * 1000) / 1000; }
  return out;
}
export const view = p => ({ myth: { n: count(p), need: NEED, on: living(p), got: [...owned(p)], tales: [...owned(p, TALES)] } });
// What is KEPT goes back into the bag when the ground under it is cleared or the island is made anew.
export function keep(p, tiles) {
  const back = tiles.map(a => a?.o).filter(k => C.KEPT.has(k));
  if (back.length) { p.inventory = { ...p.inventory }; for (const k of back) p.inventory[k] = (p.inventory[k] || 0) + 1; }
  return back;
}
