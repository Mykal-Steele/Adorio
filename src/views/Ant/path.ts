// Where you are on the way through the box. Plain numbers, so it can be tested.

const WAIT = 0.16;

// Turns the scroll position into a stop: 2 is the third stop, 2.5 halfway to the fourth
export function along(y: number, tops: number[]) {
  const last = tops.length - 1;
  if (y >= tops[last]) return last;
  let i = 0;
  while (i < last - 1 && y >= tops[i + 1]) i++;
  const t = (y - tops[i]) / (tops[i + 1] - tops[i]);
  return i + Math.min(1, Math.max(0, (t - WAIT) / (1 - WAIT * 2)));
}

// Where a scroll that has come to rest should end up. Less than this many pixels was a slip.
const SLIP = 40;
export function onward(y: number, tops: number[], down: boolean) {
  if (!down)
    return Math.max(
      0,
      tops.findLastIndex((top) => top <= y + SLIP),
    );
  const next = tops.findIndex((top) => top >= y - SLIP);
  return next < 0 ? tops.length - 1 : next;
}
