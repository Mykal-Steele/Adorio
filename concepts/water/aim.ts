type Far = (x: number, y: number) => number;

/** How far water falls from here before it lands, up to `most` */
function fall(far: Far, x: number, top: number, most: number, wide: number) {
  for (let d = 0; d < most; d += 12) if (far(x, top + d) < wide / 2) return d;
  return most;
}

/**
 * The place for the tap: a long fall, but onto something you can see, and not further away than it's worth.
 * Looks between `lo` and `hi`. On a big screen that leaves out the very edge, where nobody looks.
 */
export function aim(
  far: Far,
  now: number,
  top: number,
  view: number,
  width: number,
  wide: number,
  lo = width > 820 ? width * 0.1 : 34,
  hi = width - lo,
) {
  const good = (x: number) => {
    const d = fall(far, x, top, view * 0.85, wide);
    return (d >= view * 0.85 ? view * 0.3 : Math.min(d, view * 0.6)) - Math.abs(x - now) * 0.08;
  };
  let best = Math.min(hi, Math.max(lo, now));
  let score = good(best) + 90;
  for (let x = lo; x <= hi; x += 18) {
    const g = good(x);
    if (g > score) [best, score] = [x, g];
  }
  return best;
}
