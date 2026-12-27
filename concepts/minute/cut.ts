export type Point = [number, number];
// A moment and where the piece is then: [seconds, x, y, turn = 0, size = 1]
export type Key = [number, number, number, number?, number?];
export interface Part {
  svg: string;
  keys: Key[];
  // Gone again from this moment
  until?: number;
}

const round = (v: number) => Math.round(v * 10) / 10;

// The same seed always gives the same hand
function hand(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296 - 0.5;
  };
}

// Scissors don't cut straight: long sides get a few small kinks
export function cut(points: Point[], seed: number, rough = 7): string {
  const off = hand(seed);
  const out: string[] = [];
  points.forEach(([x, y], i) => {
    const [x2, y2] = points[(i + 1) % points.length];
    const long = Math.hypot(x2 - x, y2 - y);
    const kinks = Math.min(4, Math.floor(long / 90));
    out.push(`${round(x + off() * rough)} ${round(y + off() * rough)}`);
    for (let k = 1; k <= kinks; k++) {
      const at = k / (kinks + 1) + off() * 0.12;
      out.push(
        `${round(x + (x2 - x) * at + off() * rough)} ${round(y + (y2 - y) * at + off() * rough)}`,
      );
    }
  });
  return `M${out.join('L')}Z`;
}

const calm = (t: number) => 1 - (1 - t) ** 3;

export function place(keys: Key[], t: number) {
  if (t < keys[0][0] - 1e-6) return null;
  let i = keys.length - 1;
  while (i > 0 && t < keys[i][0]) i--;
  const [a, b] = [keys[i], keys[i + 1] ?? keys[i]];
  const part = b === a ? 1 : calm((t - a[0]) / (b[0] - a[0]));
  const mix = (n: number, none: number) => {
    const from = a[n] ?? none;
    return part === 1 && b === a ? from : from + ((b[n] ?? none) - from) * part;
  };
  return { x: mix(1, 0), y: mix(2, 0), r: mix(3, 0), s: mix(4, 1) };
}

let seed = 1;
export const poly = (points: Point[], fill: string, rough?: number) =>
  `<path fill="${fill}" d="${cut(points, seed++, rough)}"/>`;
export const rect = (x: number, y: number, w: number, h: number, fill: string, rough?: number) =>
  poly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    fill,
    rough,
  );
export const disc = (x: number, y: number, r: number, fill: string, sides = 15) =>
  poly(
    Array.from(
      { length: sides },
      (_, i): Point => [
        x + Math.cos((i / sides) * 6.283) * r,
        y + Math.sin((i / sides) * 6.283) * r,
      ],
    ),
    fill,
    r * 0.09,
  );
export const word = (
  text: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  side = 'middle',
) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${side}">${text}</text>`;
export const part = (svg: string, ...keys: Key[]): Part => ({ svg, keys });
export const till = (until: number, p: Part): Part => ({ ...p, until });
