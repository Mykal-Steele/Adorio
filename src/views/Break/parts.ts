import * as THREE from 'three';
import { add, box, crate, group, pencil, rod, Spring, type Kit } from './kit';

// Bits and pieces more than one machine uses

// What a pointer can hit. A little bigger than what you see, so you don't have to aim.
export function hitBox(w: number, h: number, d: number, to: THREE.Object3D, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(box(w, h, d));
  mesh.visible = false;
  mesh.position.set(x, y, z);
  to.add(mesh);
  return mesh;
}

// The table is looked at from above and in front. To keep something under the pointer while
// it's lifted off the table, it has to come this much closer for every bit it goes up.
export const LEAN = Math.tan(THREE.MathUtils.degToRad(47));

// Where something hangs when it's picked up at this point and lifted this high
const spot = new THREE.Vector3();
export function carried(from: THREE.Object3D, at: THREE.Vector3, up: number) {
  const { x, z } = from.worldToLocal(spot.copy(at));
  return [x, up, z + up * LEAN] as const;
}

export const steer = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));

export function button(
  kit: Kit,
  to: THREE.Object3D,
  { w = 1.1, d = 0.8, label = '', size = 0.27 } = {},
) {
  const g = group(to);
  const base = crate(kit, g, w + 0.3, 0.22, d + 0.3);
  const cap = group(g, 0, 0.3, 0);
  add(box(w, 0.26, d), kit.orange, cap, 0, 0.05, 0);
  if (label) {
    const words = pencil(cap, label, size, { colour: '#2b0c02', align: 'center', tilt: 0 });
    words.rotation.x = -Math.PI / 2;
    words.position.set(0, 0.19, 0.06);
  }
  const push = new Spring(0, 520, 20);
  return {
    group: g,
    base,
    mesh: hitBox(w + 0.4, 0.7, d + 0.4, g, 0, 0.3, 0),
    down: (on: boolean) => (push.to = on ? 0.17 : 0),
    tap: () => (push.speed = 4.5),
    step(dt: number) {
      cap.position.y = 0.3 - steer(push.step(dt), -0.02, 0.19);
    },
  };
}

// One thin wire, bent up in the middle
export function jumper(
  to: THREE.Object3D,
  from: [number, number, number],
  till: [number, number, number],
  up: number,
  colour: string,
  r = 0.018,
) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...till);
  const mid = a.clone().lerp(b, 0.5);
  mid.y += up;
  const curve = new THREE.CatmullRomCurve3([
    a,
    a
      .clone()
      .lerp(mid, 0.45)
      .setY(a.y + up * 0.75),
    mid,
    b
      .clone()
      .lerp(mid, 0.45)
      .setY(b.y + up * 0.75),
    b,
  ]);
  return add(
    new THREE.TubeGeometry(curve, 22, r, 6),
    new THREE.MeshStandardMaterial({ color: colour, roughness: 0.5 }),
    to,
  );
}

export function coin(kit: Kit, to: THREE.Object3D, r = 0.2) {
  const mesh = add(rod(r, r * 0.26, 28), kit.coin, to);
  const rim = add(new THREE.TorusGeometry(r * 0.86, r * 0.07, 6, 28), kit.coin, mesh);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = r * 0.13;
  return mesh;
}

// Something thrown from one place to another in an arc
export class Throw {
  private t = 1;
  private from = new THREE.Vector3();
  private till = new THREE.Vector3();
  private up = 1;
  private long = 0.5;
  private then?: () => void;
  constructor(readonly thing: THREE.Object3D) {}
  go(till: THREE.Vector3, up = 1, long = 0.5, then?: () => void) {
    this.from.copy(this.thing.position);
    this.till.copy(till);
    this.up = up;
    this.long = long;
    this.then = then;
    this.t = 0;
  }
  get flying() {
    return this.t < 1;
  }
  step(dt: number) {
    if (this.t >= 1) return;
    this.t = Math.min(1, this.t + dt / this.long);
    const { t, thing } = this;
    thing.position.lerpVectors(this.from, this.till, t);
    thing.position.y += Math.sin(t * Math.PI) * this.up;
    if (t >= 1) {
      const then = this.then;
      this.then = undefined;
      then?.();
    }
  }
}
