// Tearing a packet along the line a hand draws. A point is [x, y] on the front of the packet:
// x runs from 0 to 1 across, y from 0 at the bottom to TALL at the top, in the same unit.

export type Point = [number, number];
export type Path = Point[];

export const TALL = 1.4;
export const SHEET: Path = [
  [0, 0],
  [1, 0],
  [1, TALL],
  [0, TALL],
];

// The rim of a real packet isn't quite straight, so what's on the rim reaches a little over it
export const inflate = ([x, y]: Point, by: number): Point => [
  x <= 0.001 ? -by : x >= 0.999 ? 1 + by : x,
  y <= 0.001 ? -by : y >= TALL - 0.001 ? TALL + by : y,
];

const away = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function area(shape: Path) {
  let sum = 0;
  shape.forEach(([x, y], i) => {
    const [nx, ny] = shape[(i + 1) % shape.length];
    sum += x * ny - nx * y;
  });
  return Math.abs(sum) / 2;
}

function inside([x, y]: Point, shape: Path) {
  let odd = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [ax, ay] = shape[i];
    const [bx, by] = shape[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd;
}

// Where two pieces of line cross: how far along each of them
function cross(a: Point, b: Point, c: Point, d: Point) {
  const [rx, ry] = [b[0] - a[0], b[1] - a[1]];
  const [sx, sy] = [d[0] - c[0], d[1] - c[1]];
  const k = rx * sy - ry * sx;
  if (Math.abs(k) < 1e-12) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / k;
  const u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / k;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { t, u } : null;
}

const between = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];

// A hand can go round in a loop. Paper doesn't, so the loop is left out
function untangle(path: Path) {
  const out: Path = [];
  for (const p of path) {
    const last = out.at(-1);
    if (last && away(last, p) < 1e-6) continue;
    if (last)
      for (let i = 0; i < out.length - 2; i++) {
        const hit = cross(out[i], out[i + 1], last, p);
        if (!hit) continue;
        const at = between(out[i], out[i + 1], hit.t);
        out.length = i + 1;
        out.push(at);
        break;
      }
    out.push(p);
  }
  return out;
}

// The two pieces a tear leaves, the larger one first. null when it doesn't go all the way through
export function split(shape: Path, line: Path): [Path, Path] | null {
  const path = untangle(line);
  let enter: { at: Point; side: number; u: number; i: number } | null = null;
  for (let i = 0; i < path.length - 1; i++) {
    const hits = shape
      .flatMap((c, side) => {
        const hit = cross(path[i], path[i + 1], c, shape[(side + 1) % shape.length]);
        return hit ? [{ ...hit, side }] : [];
      })
      .sort((a, b) => a.t - b.t);
    for (const { t, u, side } of hits) {
      const at = between(path[i], path[i + 1], t);
      if (!enter || away(enter.at, at) < 1e-6 || !through(enter, i, at)) {
        enter = { at, side, u, i };
        continue;
      }
      const cut: Path = [enter.at, ...path.slice(enter.i + 1, i + 1), at];
      const n = shape.length;
      const walk = (from: number, to: number, ahead: boolean) => {
        const out: Path = [];
        if (from === to && ahead) return out;
        for (let k = (from + 1) % n, left = n; left--; k = (k + 1) % n) {
          out.push(shape[k]);
          if (k === to) break;
        }
        return out;
      };
      // Along the rim from where it leaves to where it came in, and the other way round
      const one = [...cut, ...walk(side, enter.side, side === enter.side && enter.u > u)];
      const two = [
        ...cut.toReversed(),
        ...walk(enter.side, side, side === enter.side && u > enter.u),
      ];
      return area(one) >= area(two) ? [one, two] : [two, one];
    }
  }
  return null;

  // Between two crossings the line is either in the packet or beside it
  function through(from: { at: Point; i: number }, i: number, to: Point) {
    const next = i > from.i ? path[from.i + 1] : to;
    return inside(between(from.at, next, 0.5), shape);
  }
}

// The same rough edge every time for the same line
export function jag(path: Path, seed = 1): Path {
  const long = path.reduce((sum, p, i) => sum + (i ? away(path[i - 1], p) : 0), 0);
  const count = Math.max(2, Math.round(long / 0.024));
  const out: Path = [];
  let s = seed * 7919 + 13;
  const next = () => (s = (s * 16807) % 2147483647) / 2147483647 - 0.5;
  let i = 1;
  let done = 0;
  for (let k = 0; k <= count; k++) {
    const want = (long * k) / count;
    while (i < path.length - 1 && done + away(path[i - 1], path[i]) < want)
      done += away(path[i - 1], path[i++]);
    const [a, b] = [path[i - 1], path[i]];
    const d = away(a, b) || 1;
    const p = between(a, b, Math.min(1, (want - done) / d));
    const rough = k && k < count ? next() * 0.03 : 0;
    out.push([p[0] - ((b[1] - a[1]) / d) * rough, p[1] + ((b[0] - a[0]) / d) * rough]);
  }
  return out;
}

const RIM = 0.15;
const REACH = 0.14;
// Near the edge a hand tears, in the middle it turns the packet round
export const atEdge = ([x, y]: Point) =>
  x > -REACH &&
  x < 1 + REACH &&
  y > -REACH &&
  y < TALL + REACH &&
  !(x > RIM && x < 1 - RIM && y > RIM && y < TALL - RIM);

// Where a line that goes on straight from its end would leave the sheet
function out(path: Path): Point {
  const end = path.at(-1)!;
  const from = path.findLast((p) => away(p, end) > 0.08) ?? path[0];
  const d = away(from, end) || 1;
  const way: Point = [(end[0] - from[0]) / d, (end[1] - from[1]) / d];
  let k = 0;
  const at = (): Point => [end[0] + way[0] * k, end[1] + way[1] * k];
  while (k < 2 && inside(at(), SHEET)) k += 0.02;
  k += 0.06;
  return at();
}

// A tear that's this far through goes on by itself
export function enough(path: Path) {
  const end = path.at(-1)!;
  const left = away(end, out(path));
  const long = path.reduce((sum, p, i) => sum + (i ? away(path[i - 1], p) : 0), 0);
  return long > 0.35 && long / (long + left) > 0.6;
}
export const finish = (path: Path): Path => [...path, out(path)];

// Under the top seal, where a packet has its notch
export const NOTCH: Path = jag(
  [
    [-0.04, TALL * 0.89],
    [0.3, TALL * 0.885],
    [0.65, TALL * 0.9],
    [1.04, TALL * 0.89],
  ],
  5,
);

// The first part of a line
export function torn(path: Path, k: number): Path {
  if (k <= 0) return [];
  if (k >= 1) return path;
  const at = k * (path.length - 1);
  const i = Math.floor(at);
  return [...path.slice(0, i + 1), between(path[i], path[i + 1], at - i)];
}
