import { Vector3 } from 'three';
import { DEEP, FLOOR, lid, parts, SLOPE, stopNames, THICK, WIDE, type Plan } from './place';

// Where the camera is at every point of the way. Plain numbers, so it can be tested.

export const FOV = 30;
const HALF = Math.tan((FOV * Math.PI) / 360);

// How much of the picture is free next to the words
export interface Room {
  aspect: number;
  wide: number;
  tall: number;
}
export interface Shot {
  eye: Vector3;
  at: Vector3;
  up: Vector3;
}
interface Pose {
  at: Vector3;
  way: Vector3;
  up: Vector3;
  // What has to fit
  wide: number;
  tall: number;
}

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const top = FLOOR + THICK / 2;
const back = -DEEP / 2 + THICK / 2;
const OVER = v(Math.sin(SLOPE), Math.cos(SLOPE), 0);
const DOWN = v(Math.cos(SLOPE), -Math.sin(SLOPE), 0);
const pose = (at: Vector3, way: Vector3, up: Vector3, wide: number, tall: number): Pose => ({
  at,
  way: way.normalize(),
  up,
  wide,
  tall,
});
const STAND = v(0, 1, 0);
const HANG = v(0, -1, 0);

const poses: Record<string, Pose> = {
  top: pose(v(1, 13.5, 1), v(0.62, 0.55, 0.62), STAND, 34, 33),
  'check-in-box': pose(
    lid(-1.6, 0, -0.6),
    OVER.clone()
      .addScaledVector(DOWN, 0.6)
      .add(v(0, 0, 0.12)),
    DOWN.clone().negate(),
    14,
    12.5,
  ),
  'city-wallet': pose(lid(6, -0.5, 3), v(0.12, -0.62, 1), HANG, 9.5, 8),
  'class-bot': pose(lid(-3.4, -0.7, -1.6), v(0.75, -0.75, 0.9), HANG, 10, 8.5),
  homes: pose(v(-3.1, top + 0.9, 2.4), v(0.2, 0.7, 1), STAND, 9.5, 9),
  'coding-challenges': pose(v(1, top + 2, 4.4), v(0.4, 0.75, 1), STAND, 8, 7),
  'chess-engine': pose(v(4.3, top + 1, 4.4), v(0.15, 0.95, 0.85), STAND, 8, 7),
  skills: pose(v(0.6, top + 3.2, 4.4), v(0.55, 0.35, 1), STAND, 9, 8),
  more: pose(v(0, 15.8, back), v(0.06, 0.06, 1), STAND, 11, 8.5),
  work: pose(v(-1.6, 1.4, -2.6), v(0.12, 0.5, 1), STAND, 13, 9),
  certificates: pose(v(0, 4.8, back), v(0.03, 0.12, 1), STAND, 12, 8.6),
  contact: pose(v(1.5, 6, 12), v(0.2, 0.33, 1), STAND, 30, 25),
};

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

export function createCamera({ way, marks, shell }: Plan, room: Room) {
  const last = stopNames.length - 1;
  const fit = (p: Pose): Shot => {
    const far = Math.max(p.tall / room.tall, p.wide / (room.aspect * room.wide)) / 2 / HALF;
    return { at: p.at.clone(), eye: p.at.clone().addScaledVector(p.way, far), up: p.up.clone() };
  };
  const set = stopNames.map((name) => fit(poses[name]));

  function far(p: number) {
    const i = Math.min(last - 1, Math.floor(p));
    return marks[i] + (marks[i + 1] - marks[i]) * smooth(clamp(p - i));
  }

  // Walking round an edge turns the picture over a few centimetres, never at once
  const TICK = 0.5;
  let ups = Array.from({ length: Math.ceil(way.long / TICK) + 1 }, (_, i) => way.spot(i * TICK).up);
  for (let k = 0; k < 180; k++)
    ups = ups.map((up, i) =>
      up
        .clone()
        .multiplyScalar(2)
        .add(ups[Math.max(0, i - 1)])
        .add(ups[Math.min(ups.length - 1, i + 1)])
        .normalize(),
    );
  const upright = (at: number) => {
    const f = Math.min(ups.length - 1.001, Math.max(0, at / TICK));
    const i = Math.floor(f);
    return ups[i]
      .clone()
      .lerp(ups[i + 1], f - i)
      .normalize();
  };
  // Where it goes down through the floor
  let hole = marks[8];
  while (way.spot(hole).at.y > FLOOR && hole < marks[9]) hole += 0.1;
  const mean = (at: number, key: 'at' | 'head', reach: number) => {
    const sum = v(0, 0, 0);
    for (let k = -6; k <= 6; k++) sum.add(way.spot(at + (k / 6) * reach)[key]);
    return sum.divideScalar(13);
  };
  const inside = ({ x, y, z }: Vector3) =>
    Math.abs(x) < WIDE / 2 && Math.abs(z) < DEEP / 2 && y < lid(0, 0, 0).y - x * Math.tan(SLOPE);

  const indoors = (at: number) => {
    let n = 0;
    for (let k = -8; k <= 8; k++) if (inside(way.spot(at + k * 0.5).at)) n++;
    return smooth(n / 17);
  };

  // Behind the ant and above it, or from the open side when it's in the box
  function chase(at: number): Shot {
    const target = mean(at, 'at', 0.8);
    const up = upright(at);
    const head = mean(at, 'head', 3);
    // Downstairs there's a ceiling close above
    const low = indoors(at) * smooth(clamp((FLOOR + 1 - target.y) / 3));
    const dir = up
      .clone()
      .multiplyScalar(0.75 - low * 0.18)
      .addScaledVector(head, -0.35);
    dir.addScaledVector(v(0, 0, 1), 0.3 + 0.8 * indoors(at)).normalize();
    let far = Math.min(16, 11 / Math.min(1, room.aspect));
    // The floor passes by in front of the camera, like in a lift
    const lift = smooth(clamp(2 - Math.abs(at - hole) / 10));
    dir.lerp(v(0.05, 0.12, 1), lift).normalize();
    up.lerp(STAND, lift).normalize();
    far += (24 - far) * lift;
    return { at: target, up, eye: target.clone().addScaledVector(dir, far) };
  }
  const through = (at: number) => Math.abs(at - hole) < 11;

  // Nearer to the ant when a wall is in the way
  function clear(ant: Vector3, eye: Vector3) {
    const line = eye.clone().sub(ant);
    const long = line.length();
    line.divideScalar(long);
    const spot = v(0, 0, 0);
    for (let d = 1.4; d < long; d += 0.2)
      if (shell.far(spot.copy(ant).addScaledVector(line, d)) < 0.5) {
        eye.copy(ant).addScaledVector(line, d - 0.2);
        return;
      }
  }

  function shot(p: number): Shot {
    const i = Math.min(last - 1, Math.floor(p));
    const t = clamp(p - i);
    const [a, b] = [set[i], set[i + 1]];
    const s = smooth(t);
    const c = chase(far(p));
    const w = smooth(clamp(Math.min(t, 1 - t) / 0.34));
    const one = (key: 'at' | 'up') => a[key].clone().lerp(b[key], s).lerp(c[key], w);
    // Distances multiply, they don't add, so pulling back goes at an even pace
    const back = (shot: Shot) => {
      const to = shot.eye.clone().sub(shot.at);
      const long = to.length();
      return { to: to.divideScalar(long), long: Math.log(long) };
    };
    const [d, e, f] = [back(a), back(b), back(c)];
    const to = d.to.lerp(e.to, s).lerp(f.to, w).normalize();
    const long = Math.exp((d.long + (e.long - d.long) * s) * (1 - w) + f.long * w);
    const out: Shot = { eye: v(0, 0, 0), at: one('at'), up: one('up').normalize() };
    out.eye.copy(out.at).addScaledVector(to, long);
    if (!through(far(p))) clear(way.spot(far(p)).at, out.eye);
    return out;
  }
  return { far, shot, through, clear };
}
