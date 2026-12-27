// Where you are on the way through the port. Plain numbers, so it can be tested.

const WAIT = 0.2;

// Turns the scroll position into a stop: 2 is the second stop, 2.5 halfway to the third.
// A stop with more words than fit has some extra way to go before it moves on.
export function along(y: number, tops: number[], extra: number[] = []) {
  const last = tops.length - 1;
  if (y >= tops[last]) return last;
  let i = 0;
  while (i < last - 1 && y >= tops[i + 1]) i++;
  const from = tops[i] + (extra[i] ?? 0);
  const t = (y - from) / (tops[i + 1] - from);
  const x = Math.min(1, Math.max(0, (t - WAIT) / (1 - WAIT * 2)));
  return i + x * x * (3 - 2 * x);
}

// How far the words of a stop have moved up to show the rest of them
export const rest = (i: number, y: number, tops: number[], extra: number[]) =>
  Math.min(extra[i], Math.max(0, y - tops[i]));

// Whose words are up: always exactly one stop's
export const at = (way: number) => Math.round(way);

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

// The part of the window the words leave to the picture, in pixels
export interface Free {
  x: number;
  y: number;
  w: number;
  h: number;
}

// How far back the camera has to stand to get that much into the free part, and where its middle is
export function fits({ wide, tall }: Fit, free: Free, high: number, fov: number) {
  const seen = Math.max((tall * high) / free.h, (wide * high) / free.w);
  return {
    far: seen / 2 / Math.tan((fov / 2) * (Math.PI / 180)),
    side: free.x + free.w / 2,
    up: free.y + free.h / 2,
  };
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
  if (to !== from || Math.abs(far) < GAP * 0.18) return to;
  return Math.min(spots.length - 1, Math.max(0, from + Math.sign(far)));
}

// A finger that goes up or down wants to scroll, one that goes sideways wants to carry
export const sideways = (dx: number, dy: number) => Math.abs(dx) > Math.abs(dy) * 1.2;

// On a phone the port is seen at an angle, so a swipe counts by how much of the screen it crosses
export const haul = (dx: number, wide: number) => (dx / wide) * GAP * 2;
