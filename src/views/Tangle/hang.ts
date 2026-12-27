// How the wires hang: they go where they belong, stop there, and make room for a hand.

const REACH = 0.42;

// How far a wire moves aside for a pointer, from the distance between the two. It depends on where
// the wire belongs and not on where it is now, so a resting hand never keeps it moving.
export function parted(x: number, y: number, z: number): [number, number, number] {
  const far = (x * x + y * y + z * z) / (REACH * REACH);
  if (far >= 1) return [0, 0, 0];
  const push = 1.15 * (1 - far) * (1 - far);
  return [x * push, y * push, z * push];
}

// The springs that hold every point. A combed wire is tight, and only a plucked one may ring.
export function springs(combed: number, ring: number) {
  const stiff = 62 + combed * 900;
  const calm = 2 * Math.sqrt(stiff) * 0.82;
  return { stiff, damp: calm + (4.2 - calm) * ring * combed };
}

// Which wires are ringing, and for how much longer
export class Ring {
  private left: Float32Array;

  constructor(count: number) {
    this.left = new Float32Array(count);
  }

  pluck(wire: number) {
    this.left[wire] = 1.6;
  }

  of(wire: number) {
    return Math.min(1, this.left[wire]);
  }

  step(dt: number) {
    for (let i = 0; i < this.left.length; i++) this.left[i] = Math.max(0, this.left[i] - dt);
  }
}
