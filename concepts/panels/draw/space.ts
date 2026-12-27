// A small camera, so a thing keeps its shape from every side.
import type { P } from './ink';

export type V = [number, number, number];
export type Look = (p: V) => P;

const minus = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V): V => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export interface Camera {
  at: V;
  to: V;
  w: number;
  h: number;
  // 1 shows about as much as a normal photo
  zoom?: number;
  // Where on the sheet the looked-at point lands, 0 to 1
  cx?: number;
  cy?: number;
  // Tilts the head, in degrees
  tilt?: number;
}

// x to the right, y up, z away from you
export function camera({ at, to, w, h, zoom = 1, cx = 0.5, cy = 0.5, tilt = 0 }: Camera): Look {
  const ahead = unit(minus(to, at));
  const right = unit(cross([0, 1, 0], ahead));
  const up = cross(ahead, right);
  const size = Math.max(w, h) * zoom * 1.2;
  const [c, s] = [Math.cos((tilt * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180)];
  return (p) => {
    const d = minus(p, at);
    const far = Math.max(0.05, dot(d, ahead));
    const x = (dot(d, right) / far) * size;
    const y = (-dot(d, up) / far) * size;
    return [w * cx + x * c - y * s, h * cy + x * s + y * c];
  };
}

export const between = (a: V, b: V, t: number): V => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

// A circle lying flat (y), facing you (z) or standing sideways (x)
export function ring(look: Look, [x, y, z]: V, r: number, axis: 'x' | 'y' | 'z', n = 20): P[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const [c, s] = [Math.cos(a) * r, Math.sin(a) * r];
    if (axis === 'y') return look([x + c, y, z + s]);
    return look(axis === 'z' ? [x + c, y + s, z] : [x, y + s, z + c]);
  });
}
