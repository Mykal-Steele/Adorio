// Between two windows there's an edge. A pull presses the request into it and it bends, until it
// gives way and the request goes through the next project. f is how far the page is between them.

// The share of the way a page can be pulled before it turns, see reach() in hand.ts
export const BREAK = 0.22;
const EASE = 0.1; // how much of the window a pull moves
const past = (f: number) => (f - BREAK) / (1 - BREAK);
const n = (v: number) => Math.round(v * 10) / 10;

export const pan = (f: number) =>
  f <= BREAK ? (EASE * f) / BREAK : f >= 1 ? 1 : EASE + (1 - EASE) * past(f);

// How much of the next piece of the line is there
export const drawn = (f: number, long: number, deep: number) =>
  f <= BREAK ? (deep * f) / BREAK : deep + (long - deep) * past(f);

// How far the edge is bent. Once it's broken it swings back
export function bulge(f: number, deep: number) {
  if (f <= BREAK) return (deep * f) / BREAK;
  const x = past(f);
  return deep * Math.exp(-9 * x) * Math.cos(14 * x) * (1 - x);
}

// The next window's ground, w by h, with its top edge bent by b at x
export function edge(w: number, h: number, x: number, b: number) {
  const wide = 60 + Math.abs(b) * 2.6;
  const [l, r] = [Math.max(0, x - wide), Math.min(w, x + wide)];
  const [a, c] = [(x - l) * 0.45, (r - x) * 0.45];
  return `M0 0L${n(l)} 0C${n(l + a)} 0 ${n(x - a)} ${n(b)} ${n(x)} ${n(b)}C${n(x + c)} ${n(b)} ${n(r - c)} 0 ${n(r)} 0L${n(w)} 0V${n(h)}H0Z`;
}
