import { Vector3 } from 'three';
import { BACK, HIGH, lid, OFF, THICK, TOP, worlds } from './place';
import type { World } from './solid';
import { D, onto, R, screen, U, type Spot } from './view';

// Where the ant is. Its place is a place in the picture, put on whatever you see there, so it's
// always in sight, gets to everything you can see and has no edges to fall off.

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const on = THICK / 2 + HIGH;
const board = TOP + 0.86 + HIGH;

// Where it stands at each stop, with what it comes past on the way to the next one
const ways: Vector3[][] = [
  [lid(-8.4, on, 8.2), lid(-9.4, on, 3)],
  [lid(-9, on, -1.6), lid(-12, on, -1.8), v(-12.2, 24.6, -5), v(-11.6, 21, BACK + HIGH)],
  [v(-2, 14.2, BACK + HIGH), v(0, 14, BACK + HIGH)],
  [v(6.4, 12.4, BACK + HIGH), v(5, TOP + HIGH, -8), v(5.4, board, -5)],
  [v(1.9, board, -6.9), v(5.8, board, -5), v(7.6, TOP + HIGH, -2.6)],
  [v(3.6, board, 2.4), v(1.6, TOP + HIGH, 4.4)],
  [v(-1.1, TOP + HIGH, 6.8), v(1, TOP + HIGH, 8.8)],
  [v(1.1, 6.4, 11 + HIGH), v(0.4, 5.4, 11 + HIGH)],
  [v(-0.6, 3.4, 11 + HIGH), v(-0.6, HIGH, 12)],
  [v(2.2, HIGH, 15.4), v(5.4, HIGH, 24), v(6.4, 8, 35.8)],
  [v(7.1, 2.8, 39.6), v(8.9, HIGH, 44.6)],
  [v(9, HIGH, 50.4)],
];
interface Leg {
  spots: Spot[];
  // How far along each of them is, from 0 to 1
  marks: number[];
}
const legs: Leg[] = ways.slice(0, -1).map((way, i) => {
  const spots = [...way, ways[i + 1][0]].map(screen);
  const marks = [0];
  for (let k = 1; k < spots.length; k++)
    marks.push(
      marks[k - 1] + Math.hypot(spots[k][0] - spots[k - 1][0], spots[k][1] - spots[k - 1][1]),
    );
  return { spots, marks: marks.map((m) => m / marks[marks.length - 1]) };
});
// It has to be off the lid by the time the lid goes up
legs[1].marks = [0, 0.17, OFF - 1, 0.62, 1];

export function route(p: number): Spot {
  const i = Math.min(legs.length - 1, Math.max(0, Math.floor(p)));
  const t = Math.min(1, Math.max(0, p - i));
  const { spots, marks } = legs[i];
  const k = Math.min(
    spots.length - 2,
    Math.max(
      0,
      marks.findLastIndex((m) => m <= t),
    ),
  );
  const f = (t - marks[k]) / (marks[k + 1] - marks[k]);
  const [from, to] = [spots[k], spots[k + 1]];
  return [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f];
}

const off = new Vector3();
const sum = new Vector3();
const spot = new Vector3();
const way = new Vector3();
const near = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
// Centimetres a second when you lead it
const PACE = 13;

export class Lead {
  s: Spot;
  at = new Vector3();
  up = new Vector3();
  head = new Vector3(1, 0, 0);
  private deep = 0;
  private world: World | null = null;

  constructor(a: number, b: number) {
    this.s = [a, b];
  }

  // Which way is up here, over about as much ground as it stands on
  private ground(world: World) {
    sum.set(0, 0, 0);
    for (const [a, b] of [
      [0, 0],
      [0.55, 0],
      [-0.55, 0],
      [0, 0.4],
      [0, -0.4],
    ])
      sum.add(world.off(onto(world, [this.s[0] + a, this.s[1] + b], spot), off));
    // What it stands on may lean away from you a lot, and then it still shows its back
    sum.normalize();
    const back = sum.dot(D);
    if (back < 0.42) sum.addScaledVector(D, 0.42 - back).normalize();
    return sum;
  }

  private put(world: World, a: number, b: number, dt: number) {
    const [da, db] = [a - this.s[0], b - this.s[1]];
    this.s = [a, b];
    const fresh = !this.world;
    this.world = world;
    onto(world, this.s, this.at);
    const up = this.ground(world);
    const deep = this.at.dot(D);
    this.up.lerp(up, fresh ? 1 : near(11, dt)).normalize();
    // Steps are taken in depth only, and that can't be seen as a jump
    this.deep += (deep - this.deep) * (fresh ? 1 : near(26, dt));
    this.at.addScaledVector(D, this.deep - deep);
    const long = Math.hypot(da, db);
    if (long > 0.002 && dt) {
      this.along(da / long, db / long);
      const turn = this.head.angleTo(way);
      if (turn > 3) way.addScaledVector(off.crossVectors(this.up, this.head), 0.3).normalize();
      if (turn > 0.001) {
        const most = Math.min(1, (dt * 14) / turn);
        this.head.lerp(way, Math.min(most, near(16, dt)));
      }
    }
    this.head.addScaledVector(this.up, -this.head.dot(this.up));
    if (this.head.lengthSq() < 1e-4) this.head.copy(R).addScaledVector(this.up, -R.dot(this.up));
    this.head.normalize();
  }

  // The direction on the ground that looks like this one in the picture
  private along(a: number, b: number) {
    way.copy(R).multiplyScalar(a).addScaledVector(U, b);
    way.addScaledVector(D, -way.dot(this.up) / Math.max(0.3, D.dot(this.up)));
    const long = way.length();
    way.divideScalar(long || 1);
    return long;
  }

  // There at once, after a jump
  leap(p: number) {
    this.world = null;
    this.put(worlds(p), ...route(p), 0);
  }

  // Where the page is decides where it is. From somewhere else it runs back to its way first.
  follow(p: number, dt: number) {
    const [a, b] = route(p);
    const [da, db] = [a - this.s[0], b - this.s[1]];
    const long = Math.hypot(da, db);
    const k = Math.min(1, long > 0.004 ? Math.max(near(15, dt), Math.min(1, 0.004 / long)) : 1);
    const most = Math.min(1, (dt * 75) / (long || 1));
    const f = this.world ? Math.min(k, most) : 1;
    this.put(worlds(p), this.s[0] + da * f, this.s[1] + db * f, dt);
    return long > 0.01;
  }

  // Straight to a spot in the picture, at a walk. False once it's there.
  toward(world: World, [a, b]: Spot, dt: number, pace = PACE) {
    const [da, db] = [a - this.s[0], b - this.s[1]];
    const long = Math.hypot(da, db);
    if (long < 0.03) {
      this.put(world, a, b, dt);
      return false;
    }
    if (!this.world) this.put(world, ...this.s, 0);
    // Ground that leans away is longer than it looks
    const real = Math.min(2, this.along(da / long, db / long));
    const f = Math.min(1, (dt * pace * Math.min(1, 0.25 + long / 1.4)) / real / long);
    this.put(world, this.s[0] + da * f, this.s[1] + db * f, dt);
    return true;
  }
}
