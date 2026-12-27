import { sample, type P, type Stroke } from '../draw/ink';
import { C, type Sheet } from '../draw/sheet';
import type { Look, V } from '../draw/space';
import { place, type Place } from './box';

export const all = (w: number, h: number): P[] => [
  [0, 0],
  [w, 0],
  [w, h],
  [0, h],
];

export const oval = (x: number, y: number, a: number, b = a, n = 22, turn = 0): P[] =>
  Array.from({ length: n }, (_, i) => {
    const [c, s] = [Math.cos((i / n) * 6.28319) * a, Math.sin((i / n) * 6.28319) * b];
    const r = (turn * Math.PI) / 180;
    return [x + c * Math.cos(r) - s * Math.sin(r), y + c * Math.sin(r) + s * Math.cos(r)];
  });

// A rectangle with cut corners, which the pen then rounds off
export const slab = (x: number, y: number, w: number, h: number, r = 20): P[] => [
  [x + r, y],
  [x + w - r, y],
  [x + w - r * 0.3, y + r * 0.3],
  [x + w, y + r],
  [x + w, y + h - r],
  [x + w - r * 0.3, y + h - r * 0.3],
  [x + w - r, y + h],
  [x + r, y + h],
  [x + r * 0.3, y + h - r * 0.3],
  [x, y + h - r],
  [x, y + r],
  [x + r * 0.3, y + r * 0.3],
];

// Keeps a slab's long sides straight when it's filled with soft corners
export const firm = (points: P[]): P[] =>
  points.flatMap((p, i): P[] => {
    const q = points[(i + 1) % points.length];
    return Math.hypot(q[0] - p[0], q[1] - p[1]) > 40
      ? [
          p,
          [p[0] + (q[0] - p[0]) * 0.1, p[1] + (q[1] - p[1]) * 0.1],
          [p[0] + (q[0] - p[0]) * 0.9, p[1] + (q[1] - p[1]) * 0.9],
        ]
      : [p];
  });

// A strip of paper along a line
export function ribbon(points: P[], width: number, step = 30): [P[], P[], P[]] {
  const line = sample(points, true, step);
  const left: P[] = [];
  const right: P[] = [];
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(line.length - 1, i + 1)];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [((b[1] - a[1]) / long) * (width / 2), (-(b[0] - a[0]) / long) * (width / 2)];
    left.push([p[0] + nx, p[1] + ny]);
    right.push([p[0] - nx, p[1] - ny]);
  });
  return [[...left, ...[...right].reverse()], left, right];
}

// A shape with rounded corners and one line round it
export const smooth = (s: Sheet, points: P[], colour: string, o: Stroke & { c?: string } = {}) =>
  s.round(firm(points), colour).loop(firm(points), { from: 0.9, to: 0.9, ...o });

const area = (p: P[]) =>
  p.reduce(
    (sum, [x, y], i) => sum + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y,
    0,
  );

export interface Tones {
  top?: string;
  front?: string;
  side?: string;
  line?: string;
  w?: number;
}

export type Face = (u: number, v: number) => P;

// A plain block. Hands back its faces, so things can be drawn on them: u to the right, v up (or away, on top)
export function block(
  s: Sheet,
  look: Look,
  spot: Parameters<typeof place>[0],
  [w, h, d]: V,
  o: Tones = {},
) {
  const { top = C.white, front = C.shade, side = C.ink, line = C.ink, w: pen = 8 } = o;
  const where: Place = place(spot, [w / 2, 0, d / 2]);
  const at = (x: number, y: number, z: number) => look(where([x, y, z]));
  const faces: Record<string, Face> = {
    front: (u, v) => at(u * w, v * h, 0),
    left: (u, v) => at(0, v * h, (1 - u) * d),
    right: (u, v) => at(w, v * h, u * d),
    back: (u, v) => at((1 - u) * w, v * h, d),
    top: (u, v) => at(u * w, h, v * d),
  };
  const square = (f: Face): P[] => [f(0, 0), f(1, 0), f(1, 1), f(0, 1)];
  for (const [name, colour] of [
    ['back', front],
    ['left', side],
    ['right', side],
    ['front', front],
    ['top', top],
  ] as const) {
    const p = square(faces[name]);
    if (area(p) >= 0) continue;
    s.fill(p, colour);
    s.edges(p, { w: pen, c: line });
  }
  return { ...faces, at } as {
    front: Face;
    left: Face;
    right: Face;
    top: Face;
    back: Face;
    at: (x: number, y: number, z: number) => P;
  };
}

export const on = (f: Face, u: number, v: number, w: number, h: number): P[] => [
  f(u, v),
  f(u + w, v),
  f(u + w, v + h),
  f(u, v + h),
];

export const curve = (s: Sheet, points: P[], o: Stroke & { c?: string } = {}) =>
  s.line(points, { smooth: true, ...o });
