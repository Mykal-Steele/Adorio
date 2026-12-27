import { Vector3 } from 'three';

// One piece of the way, as points in centimetres. A marble on it is a distance from its start.

export type Kind =
  // On a rail or in a tube, in the air, rocking in a bowl, or carried by a machine
  'roll' | 'fall' | 'swing' | 'carry';

export interface Options {
  // Where it can go from here
  leads: string[];
  // How much the air or a narrow tube slows it down
  drag?: number;
  // Where a marble comes in, and where it leaves, when that isn't the ends
  from?: number;
  off?: number;
  // How fast a machine carries it
  speed?: number;
  tube?: boolean;
}

export class Piece {
  readonly far: number[] = [0];
  readonly long: number;
  readonly leads: string[];
  readonly drag: number;
  readonly from: number;
  readonly off?: number;
  readonly speed: number;
  readonly tube: boolean;

  constructor(
    readonly name: string,
    readonly kind: Kind,
    readonly points: Vector3[],
    { leads, drag, from = 0, off, speed = 20, tube = false }: Options,
  ) {
    for (let i = 1; i < points.length; i++)
      this.far.push(this.far[i - 1] + points[i].distanceTo(points[i - 1]));
    this.long = this.far[this.far.length - 1];
    this.leads = leads;
    this.drag = drag ?? { roll: 1.25, fall: 0.2, swing: 0.9, carry: 0 }[kind];
    this.from = from;
    this.off = off;
    this.speed = speed;
    this.tube = tube;
  }

  at(s: number) {
    const { points, far } = this;
    const d = Math.min(this.long, Math.max(0, s));
    let [low, high] = [0, far.length - 1];
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if (far[mid] <= d) low = mid;
      else high = mid;
    }
    const step = far[high] - far[low] || 1;
    const way = points[high].clone().sub(points[low]).divideScalar(step);
    return { at: points[low].clone().addScaledVector(way, d - far[low]), way };
  }
}

type P = [number, number];
const Z = 3;
const v = ([x, y]: P) => new Vector3(x, y, Z);

export const line = (a: P, b: P, n = 12) =>
  Array.from({ length: n + 1 }, (_, i) => v(a).lerp(v(b), i / n));

// Off the end of one rail and down to the next, as something thrown sideways falls
export function toss(a: P, b: P, n = 16) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return v([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t * t]);
  });
}
// Over the edge, round, and back under it
export function turn(a: P, b: P, out: number, n = 20) {
  const [p, q, r, s] = [v(a), v([a[0] + out, a[1] - 0.4]), v([b[0] + out, b[1] + 1.4]), v(b)];
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return p
      .clone()
      .multiplyScalar(u * u * u)
      .addScaledVector(q, 3 * u * u * t)
      .addScaledVector(r, 3 * u * t * t)
      .addScaledVector(s, t * t * t);
  });
}
// Part of a circle, from one angle to another. 0 is to the right, a quarter turn is up.
export const arc = ([x, y]: P, r: number, from: number, to: number, n = 60) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return v([x + Math.cos(a) * r, y + Math.sin(a) * r]);
  });
