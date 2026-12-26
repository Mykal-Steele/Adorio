// Everything on this page that has to be right, without any drawing in it.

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

export interface Size {
  w: number;
  h: number;
}
export interface Rect extends Size {
  x: number;
  y: number;
}

// The biggest a drawing can be in a space, and where its corner goes
export function fit(box: Size, to: Rect) {
  const s = Math.min(to.w / box.w, to.h / box.h);
  return { s, x: to.x + (to.w - box.w * s) / 2, y: to.y + (to.h - box.h * s) / 2 };
}

// The radius that shows `part` when a circle of radius r shows `whole`
export const scaled = (r: number, whole: number, part: number) => r * Math.sqrt(part / whole);

// What gets written down after each payment
export function pay(balance: number, payments: number[], fixed: boolean) {
  let now = balance;
  return payments.map((amount) => (now = (fixed ? now : balance) - amount));
}

// How thick the tape is on both reels once a part of it has moved over
export function reels(done: number, hub: number, full: number): [number, number] {
  const tape = full * full - hub * hub;
  return [Math.sqrt(hub * hub + tape * (1 - done)), Math.sqrt(hub * hub + tape * done)];
}

export const rolled = (distance: number, r: number) => distance / r;

// The angle that brings hole i to the top, by the short way
export function turnTo(from: number, i: number, holes: number) {
  const whole = Math.PI * 2;
  const to = (-i * whole) / holes;
  return to + Math.round((from - to) / whole) * whole;
}

// Rows of words in a circle, the longest rows in the middle. Null when they don't fit.
export function pack(widths: number[], r: number, line: number, gap: number) {
  for (let rows = 1; rows * line <= r * 2; rows++) {
    const spots: { x: number; y: number }[] = [];
    let next = 0;
    for (let row = 0; row < rows && next < widths.length; row++) {
      const y = (row - (rows - 1) / 2) * line;
      const edge = Math.abs(y) + line / 2;
      const room = 2 * Math.sqrt(Math.max(0, r * r - edge * edge));
      let wide = 0;
      const start = next;
      while (next < widths.length) {
        const more = wide + (next > start ? gap : 0) + widths[next];
        if (more > room) break;
        wide = more;
        next++;
      }
      let x = -wide / 2;
      for (let i = start; i < next; i++) {
        spots.push({ x: x + widths[i] / 2, y });
        x += widths[i] + gap;
      }
    }
    if (next === widths.length) return spots;
  }
  return null;
}
