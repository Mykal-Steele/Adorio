import { Vector3 } from 'three';
import type { World } from './solid';

const way = new Vector3();

// Takes out of `v` whatever points along `up`
export const flat = (v: Vector3, up: Vector3) => v.addScaledVector(up, -v.dot(up));

// Something that walks on every side of things. Up is away from whatever it stands on.
export class Walker {
  at: Vector3;
  up = new Vector3(0, 1, 0);
  head = new Vector3(1, 0, 0);

  constructor(
    private world: World,
    at: Vector3,
    private high: number,
  ) {
    this.at = at.clone();
    this.stand();
    flat(this.head, this.up);
    if (this.head.lengthSq() < 0.01) flat(this.head.set(0, 0, 1), this.up);
    this.head.normalize();
  }

  private stand() {
    for (let i = 0; i < 4; i++) {
      this.world.off(this.at, this.up);
      this.at.addScaledVector(this.up, this.high - this.world.far(this.at));
    }
  }

  go(to: Vector3, far: number) {
    flat(way.copy(to), this.up);
    if (way.lengthSq() < 1e-6) way.copy(this.head);
    this.at.addScaledVector(way.normalize(), far);
    this.head.copy(way);
    this.stand();
    flat(this.head, this.up);
    if (this.head.lengthSq() < 1e-6) flat(this.head.set(this.up.y, this.up.z, this.up.x), this.up);
    this.head.normalize();
  }

  toward(place: Vector3, far: number) {
    this.go(place.clone().sub(this.at), far);
  }
}

export interface Spot {
  at: Vector3;
  up: Vector3;
  head: Vector3;
}

const STEP = 0.1;

export class Trail {
  marks: number[] = [];
  constructor(
    private ats: Vector3[],
    private ups: Vector3[],
  ) {}

  get long() {
    return (this.ats.length - 1) * STEP;
  }

  spot(far: number): Spot {
    const n = this.ats.length - 1;
    const f = Math.min(n, Math.max(0, far / STEP));
    const i = Math.min(n - 1, Math.floor(f));
    const at = this.ats[i].clone().lerp(this.ats[i + 1], f - i);
    const up = this.ups[i]
      .clone()
      .lerp(this.ups[i + 1], f - i)
      .normalize();
    const a = this.ats[Math.max(0, i - 2)];
    const b = this.ats[Math.min(n, i + 3)];
    return { at, up, head: flat(b.clone().sub(a), up).normalize() };
  }
}

const smooth = (list: Vector3[], n: number) =>
  list.map((_, i) => {
    const sum = new Vector3();
    // The ends stay where they are
    const k = Math.min(n, i, list.length - 1 - i);
    for (let j = i - k; j <= i + k; j++) sum.add(list[j]);
    return sum.divideScalar(k * 2 + 1);
  });

// The way along the surfaces from mark to mark. Every mark lies on something.
export function trail(world: World, marks: Vector3[], high: number) {
  const ant = new Walker(world, marks[0], high);
  const ats = [ant.at.clone()];
  const ups = [ant.up.clone()];
  const found = [0];
  marks.slice(1).forEach((mark, i) => {
    let best = Infinity;
    let since = 0;
    // Until it's there, or it can't get any closer
    while (ant.at.distanceTo(mark) > high + 0.12 && since < 60) {
      ant.toward(mark, STEP);
      ats.push(ant.at.clone());
      ups.push(ant.up.clone());
      const d = ant.at.distanceTo(mark);
      if (d < best - 0.02) {
        best = d;
        since = 0;
      } else since++;
    }
    if (best > high + 0.4)
      throw new Error(
        `No way to mark ${i + 1}, ${best.toFixed(1)} left at ${ant.at.toArray().map((n) => n.toFixed(1))} for ${mark.toArray().map((n) => n.toFixed(1))}`,
      );
    ats.length -= Math.min(since, ats.length - 2);
    ups.length = ats.length;
    ant.at.copy(ats[ats.length - 1]);
    ant.up.copy(ups[ups.length - 1]);
    found.push((ats.length - 1) * STEP);
  });
  const way = new Trail(
    smooth(ats, 1),
    smooth(smooth(ups, 3), 3).map((up) => up.normalize()),
  );
  way.marks = found;
  return way;
}
