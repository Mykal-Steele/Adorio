// The pen. Every line in the drawings is a shape that swells and thins, like one drawn with a brush.

export type P = [number, number];

// The same line always gets the same small unevenness
const seed = (points: P[]) => {
  let n = 2166136261;
  for (const [x, y] of points)
    for (const v of [x, y]) n = Math.imul(n ^ Math.round(v * 10), 16777619);
  return () => {
    n = Math.imul(n ^ (n >>> 15), 2246822507) + 0x9e3779b9;
    return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
  };
};

const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// Points along a line. Smooth goes round the corners, through every point.
export function sample(points: P[], smooth = false, step = 26): P[] {
  const out: P[] = [points[0]];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]];
    const n = Math.max(2, Math.min(14, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)));
    const before = points[i - 1] ?? a;
    const after = points[i + 2] ?? b;
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      if (!smooth) out.push(mix(a, b, t));
      else {
        const at = (j: 0 | 1) =>
          0.5 *
          (2 * a[j] +
            (b[j] - before[j]) * t +
            (2 * before[j] - 5 * a[j] + 4 * b[j] - after[j]) * t * t +
            (3 * a[j] - before[j] - 3 * b[j] + after[j]) * t * t * t);
        out.push(k === n ? b : [at(0), at(1)]);
      }
    }
  }
  return out;
}

// Writes a path in steps from point to point, which takes about half the letters
const writer = (start: P) => {
  let [x, y] = [Math.round(start[0] * 10), Math.round(start[1] * 10)];
  const short = (v: number) => {
    return String(v / 10).replace(/^(-?)0\./, '$1.');
  };
  let d = `M${short(x)} ${short(y)}`;
  let letter = '';
  return {
    to(next: string, ...points: P[]) {
      const steps = points.flatMap((p): number[] => [
        Math.round(p[0] * 10) - x,
        Math.round(p[1] * 10) - y,
      ]);
      for (const [i, v] of steps.entries()) {
        const s = short(v);
        d += i === 0 && letter !== next ? next + s : s[0] === '-' ? s : ` ${s}`;
        letter = next;
      }
      [x, y] = [x + steps.at(-2)!, y + steps.at(-1)!];
    },
    done: (end = 'z') => d + end,
  };
};

// A closed shape with soft corners through the middles of its sides
export function soft(points: P[]): string {
  const mid = (i: number) => mix(points[i], points[(i + 1) % points.length], 0.5);
  const pen = writer(mid(points.length - 1));
  for (let i = 0; i < points.length; i++) pen.to('q', points[i], mid(i));
  return pen.done();
}

export function flat(points: P[]): string {
  const pen = writer(points[0]);
  for (const p of points.slice(1)) pen.to('l', p);
  return pen.done();
}

// Only the middle of a line, for ones too thin to swell
export function thin(points: P[], smooth = false): string {
  if (!smooth) {
    const pen = writer(points[0]);
    for (const p of points.slice(1)) pen.to('l', p);
    return pen.done('');
  }
  const line = sample(points, true, 40);
  const pen = writer(line[0]);
  for (let i = 1; i < line.length - 1; i++)
    pen.to('q', line[i], i === line.length - 2 ? line[i + 1] : mix(line[i], line[i + 1], 0.5));
  return pen.done('');
}

export interface Stroke {
  // How thick the line gets at its thickest
  w?: number;
  smooth?: boolean;
  // How thick it starts and ends, as a part of w
  from?: number;
  to?: number;
}

export function ink(points: P[], { w = 7, smooth = false, from = 0.6, to = 0.4 }: Stroke = {}) {
  const random = seed(points);
  const bend = (random() - 0.5) * 2;
  const wave = random() * 6;
  const line = sample(points, smooth, smooth ? 36 : 160);
  const last = line.length - 1;
  const left: P[] = [];
  const right: P[] = [];
  for (let i = 0; i <= last; i++) {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(last, i + 1)];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / long;
    const ny = (b[0] - a[0]) / long;
    const t = i / last;
    const swell = Math.min(1, t < 0.5 ? from + (1 - from) * t * 4 : to + (1 - to) * (1 - t) * 3);
    const half = (w / 2) * swell * (0.88 + 0.12 * Math.sin(wave + t * 7));
    const off = Math.sin(t * Math.PI) * bend * Math.min(2, w * 0.25);
    const [x, y] = [line[i][0] + nx * off, line[i][1] + ny * off];
    left.push([x + nx * half, y + ny * half]);
    right.unshift([x - nx * half, y - ny * half]);
  }
  return soft([...left, ...right]);
}
