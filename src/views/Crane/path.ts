// Where you are on the way through the port. Plain numbers, so it can be tested.

const WAIT = 0.2;

// Turns the scroll position into a stop: 2 is the second stop, 2.5 halfway to the third
export function along(y: number, tops: number[]) {
  const last = tops.length - 1;
  if (y >= tops[last]) return last;
  let i = 0;
  while (i < last - 1 && y >= tops[i + 1]) i++;
  const t = (y - tops[i]) / (tops[i + 1] - tops[i]);
  const x = Math.min(1, Math.max(0, (t - WAIT) / (1 - WAIT * 2)));
  return i + x * x * (3 - 2 * x);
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

export interface Fit {
  wide: number;
  tall: number;
}

// How far back the camera has to stand to see that much
export function distance({ wide, tall }: Fit, aspect: number, fov: number) {
  return Math.max(tall, wide / aspect) / 2 / Math.tan((fov / 2) * (Math.PI / 180));
}

export const GAP = 17.5;
// Five homes and the empty spot after them. The one it lives in now is the middle of the world.
export const spots = [0, 1, 2, 3, 4, 5].map((i) => (i - 4) * GAP);

export const nearest = (x: number) =>
  spots.reduce((best, spot, i) => (Math.abs(spot - x) < Math.abs(spots[best] - x) ? i : best), 0);

// Where it comes down when it's let go: a short, clear throw already counts for the next spot
export function drop(from: number, aim: number) {
  const to = nearest(aim);
  const far = aim - spots[from];
  if (to !== from || Math.abs(far) < GAP * 0.25) return to;
  return Math.min(spots.length - 1, Math.max(0, from + Math.sign(far)));
}

// A finger that goes up or down wants to scroll, one that goes sideways wants to carry
export const sideways = (dx: number, dy: number) => Math.abs(dx) > Math.abs(dy) * 1.2;

// On a phone the port is seen at an angle, so a swipe counts by how much of the screen it crosses
export const haul = (dx: number, wide: number) => (dx / wide) * GAP * 2;
