// Everything on this page that has to be right, without any drawing in it.

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const part = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const ease = (t: number) => t * t * (3 - 2 * t);

// Turns the scroll position into a stop: 2 is the third stop, 2.5 halfway to the fourth
export function along(y: number, tops: number[]) {
  const last = tops.length - 1;
  if (y >= tops[last]) return last;
  let i = 0;
  while (i < last - 1 && y >= tops[i + 1]) i++;
  return i + Math.max(0, (y - tops[i]) / (tops[i + 1] - tops[i]));
}

// How far a circle is on its way to the next stop. It leans there from the first pixel, so a pull
// shows, and travels most of the way in the middle
export const way = (t: number, from: number, to: number) => 0.4 * t + 0.6 * ease(part(t, from, to));
// How much of a face or of the words is there. A pull leaves them alone
export const whole = (t: number) => 1 - part(t, 0.13, 0.3);
// How much a circle is stretched by a pull, from either side
export const strain = (t: number) => {
  const near = Math.min(t, 1 - t);
  return part(near, 0, 0.14) * (1 - part(near, 0.18, 0.34));
};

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

export interface Payment {
  kind: 'top up' | 'send' | 'metro';
  amount: number;
  before: number;
  after: number;
}

// A top-up and two payments, which end where they started
export function cityDay() {
  const list: Payment[] = [
    { kind: 'top up', amount: 50, before: 100, after: 150 },
    { kind: 'send', amount: 20, before: 150, after: 130 },
    { kind: 'metro', amount: 30, before: 130, after: 100 },
  ];
  let i = 0;
  return {
    now: () => list[i],
    next: () => list[(i = (i + 1) % list.length)],
  };
}

// How far out the holes of the dial are, and how big they can be
export function dialHoles(n: number) {
  const round = 252;
  return { round, hole: Math.min(74, round * Math.sin(Math.PI / n) * 0.9) };
}

// Where a picture lies when it's magnified around one point
export function loupe(paper: Rect, at: { x: number; y: number }, zoom: number): Rect {
  return {
    x: at.x - (at.x - paper.x) * zoom,
    y: at.y - (at.y - paper.y) * zoom,
    w: paper.w * zoom,
    h: paper.h * zoom,
  };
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

export interface Round {
  x: number;
  y: number;
  r: number;
}
type Span = [number, number];

// How much of a circle a row covers: all of it that's sure to be inside, or all that touches
function across({ x, y, r }: Round, row: number, line: number, touch = false): Span | null {
  const off = Math.abs(row - y);
  const edge = touch ? Math.max(0, off - line / 2) : off + line / 2;
  if (edge >= r) return null;
  const half = Math.sqrt(r * r - edge * edge);
  return [x - half, x + half];
}

// Names in rows. `span` says from where to where a row at some height can go.
function lay(
  widths: number[],
  line: number,
  gap: number,
  span: (y: number) => Span | null,
  [top, middle, bottom]: [number, number, number],
) {
  const place = (rows: number, y0: number, most: number) => {
    const spots: { x: number; y: number }[] = [];
    let next = 0;
    for (let row = 0; row < rows && next < widths.length; row++) {
      const y = y0 + row * line;
      const free = span(y);
      if (!free) continue;
      const room = Math.min(most, free[1] - free[0]);
      const start = next;
      let wide = 0;
      while (next < widths.length) {
        const more = wide + (next > start ? gap : 0) + widths[next];
        if (more > room) break;
        wide = more;
        next++;
      }
      let x = (free[0] + free[1] - wide) / 2;
      for (let i = start; i < next; i++) {
        spots.push({ x: x + widths[i] / 2, y });
        x += widths[i] + gap;
      }
    }
    return next === widths.length ? spots : null;
  };
  const longest = Math.max(...widths);
  for (let rows = 1; rows * line <= bottom - top; rows++) {
    const high = ((rows - 1) * line) / 2;
    // From the middle outwards, until it fits
    for (let off = 0; off <= bottom - top; off += line / 6)
      for (const y0 of [middle - high - off, middle - high + off]) {
        if (y0 - line / 2 < top || y0 + high * 2 + line / 2 > bottom) continue;
        if (!place(rows, y0, Infinity)) continue;
        // Rows of about the same length look better than one short one at the end
        let most = longest;
        for (; ; most += 6) {
          const even = place(rows, y0, most);
          if (even) return even;
        }
      }
  }
  return null;
}

// Names for only the big circle, for both, and for only the small one. Null when they don't fit.
export function sort(big: Round, lil: Round, sets: number[][], line: number, gap: number) {
  const without = (c: Round, other: Round) => (y: number) => {
    const own = across(c, y, line);
    const taken = across(other, y, line, true);
    if (!own || !taken || taken[0] >= own[1] || taken[1] <= own[0]) return own;
    const left: Span = [own[0], taken[0] - gap];
    const right: Span = [taken[1] + gap, own[1]];
    const best = left[1] - left[0] > right[1] - right[0] ? left : right;
    return best[1] > best[0] ? best : null;
  };
  const shared = (y: number): Span | null => {
    const a = across(big, y, line);
    const b = across(lil, y, line);
    if (!a || !b) return null;
    const both: Span = [Math.max(a[0], b[0]), Math.min(a[1], b[1])];
    return both[1] > both[0] ? both : null;
  };
  // The middle of each part lies on the line through both circles
  const far = Math.hypot(lil.x - big.x, lil.y - big.y);
  const down = (lil.y - big.y) / far;
  const height = (from: number, to: number) => big.y + (down * (from + to)) / 2;
  const spots = [
    lay(sets[0], line, gap, without(big, lil), [
      big.y - big.r,
      height(-big.r, far - lil.r),
      big.y + big.r,
    ]),
    lay(sets[1], line, gap, shared, [
      Math.max(big.y - big.r, lil.y - lil.r),
      height(far - lil.r, big.r),
      Math.min(big.y + big.r, lil.y + lil.r),
    ]),
    lay(sets[2], line, gap, without(lil, big), [
      lil.y - lil.r,
      height(big.r, far + lil.r),
      lil.y + lil.r,
    ]),
  ];
  return spots.every((part) => part) ? spots.flatMap((part) => part!) : null;
}

// Where the cart stops after it's let go. `at` and `speed` are counted in homes.
export function thrown(at: number, speed: number, last: number) {
  const near = Math.round(at);
  const aim = Math.round(at + speed);
  return Math.min(last, Math.max(0, near + Math.sign(aim - near)));
}

// From where to where a jump goes, or null when it's close enough to pass through
export function journey(from: number, to: number): [number, number] | null {
  return Math.abs(to - from) > 1.5 ? [Math.round(from), Math.round(to)] : null;
}
