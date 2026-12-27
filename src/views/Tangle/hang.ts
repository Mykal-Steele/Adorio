// How the wires hang: they go where they belong and stop there.

// The springs that hold every point. A combed wire is tight, and only a plucked one may ring.
export function springs(combed: number, ring: number) {
  const stiff = 62 + combed * 900;
  const calm = 2 * Math.sqrt(stiff) * 0.98;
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
