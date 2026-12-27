import { Euler, Quaternion, Vector3 } from 'three';

// The shapes the ant can stand on, as distances. A shape is a function that says how far
// a point is from it, so floors, walls, wires and chips are all walked on the same way.

export interface Solid {
  far(x: number, y: number, z: number): number;
  // A ball around it, to skip it from far away
  mid: Vector3;
  reach: number;
}

export function block(mid: Vector3, size: Vector3, turn = new Vector3(), round = 0): Solid {
  const back = new Quaternion().setFromEuler(new Euler(turn.x, turn.y, turn.z)).invert();
  const { x: hx, y: hy, z: hz } = size.clone().multiplyScalar(0.5).subScalar(round);
  const p = new Vector3();
  return {
    mid,
    reach: size.length() / 2,
    far(x, y, z) {
      p.set(x - mid.x, y - mid.y, z - mid.z).applyQuaternion(back);
      const a = Math.abs(p.x) - hx;
      const b = Math.abs(p.y) - hy;
      const c = Math.abs(p.z) - hz;
      const out = Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0));
      return out + Math.min(Math.max(a, b, c), 0) - round;
    },
  };
}

// A wire through these points
export function tube(points: Vector3[], thick: number): Solid {
  const mid = points.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(points.length);
  return {
    mid,
    reach: Math.max(...points.map((p) => p.distanceTo(mid))) + thick,
    far(x, y, z) {
      let best = Infinity;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        const wx = b.x - a.x;
        const wy = b.y - a.y;
        const wz = b.z - a.z;
        const long = wx * wx + wy * wy + wz * wz || 1;
        const t = ((x - a.x) * wx + (y - a.y) * wy + (z - a.z) * wz) / long;
        const k = Math.min(1, Math.max(0, t));
        const dx = x - a.x - wx * k;
        const dy = y - a.y - wy * k;
        const dz = z - a.z - wz * k;
        best = Math.min(best, dx * dx + dy * dy + dz * dz);
      }
      return Math.sqrt(best) - thick;
    },
  };
}

// Where two things meet, the corner is filled in by this much, so a walker can turn in it
const SOFT = 0.25;
const TINY = 0.004;

export class World {
  constructor(private solids: Solid[]) {}

  add(...solids: Solid[]) {
    this.solids.push(...solids);
  }

  far({ x, y, z }: Vector3) {
    let best = Infinity;
    for (const solid of this.solids) {
      const { mid, reach } = solid;
      const skip = best + SOFT + reach;
      const dx = x - mid.x;
      const dy = y - mid.y;
      const dz = z - mid.z;
      if (dx * dx + dy * dy + dz * dz > skip * skip) continue;
      const d = solid.far(x, y, z);
      const near = Math.max(SOFT - Math.abs(best - d), 0) / SOFT;
      best = Math.min(best, d) - (near * near * SOFT) / 4;
    }
    return best;
  }

  // The way straight off the surface
  off(at: Vector3, into = new Vector3()) {
    let x = 0;
    let y = 0;
    let z = 0;
    for (const [a, b, c] of CORNERS) {
      const d = this.far(probe.set(at.x + a * TINY, at.y + b * TINY, at.z + c * TINY));
      x += a * d;
      y += b * d;
      z += c * d;
    }
    return into.set(x, y, z).normalize();
  }
}

const probe = new Vector3();
const CORNERS = [
  [1, -1, -1],
  [-1, -1, 1],
  [-1, 1, -1],
  [1, 1, 1],
];
