import * as THREE from 'three';
import { add, group, std } from './kit';
import type { World } from './solid';

export interface Stance {
  at: THREE.Vector3;
  up: THREE.Vector3;
  head: THREE.Vector3;
}

const a = new THREE.Vector3();
const b = new THREE.Vector3();
const n = new THREE.Vector3();
const q = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

// Puts a unit rod between two points
function stretch(mesh: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3, thick: number) {
  a.copy(to).sub(from);
  const long = a.length();
  mesh.position.copy(from).addScaledVector(a, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, a.divideScalar(long || 1));
  mesh.scale.set(thick, long, thick);
}

// About a centimetre and a half long. Its feet stay where they are until they have to move,
// three at a time, so they never slide.
export function createAnt(scene: THREE.Scene, size = 1) {
  let world!: World;
  const skin = std({ color: '#c24a12', roughness: 0.27 });
  const dark = std({ color: '#6b1d08', roughness: 0.3 });
  const eye = std({ color: '#120604', roughness: 0.1 });

  const body = group(scene);
  body.scale.setScalar(size);
  const [TOP, LOW, STRIDE] = [0.46 * size, 0.62 * size, 0.62 * size];
  const ball = (
    m: THREE.Material,
    to: THREE.Object3D,
    x: number,
    y: number,
    [w, h, d]: number[],
  ) => {
    const mesh = add(new THREE.SphereGeometry(1, 28, 20), m, to, x, y, 0);
    mesh.scale.set(w, h, d);
    return mesh;
  };
  // x is forwards here
  ball(skin, body, 0.08, 0.03, [0.27, 0.13, 0.12]);
  ball(skin, body, 0.24, 0.07, [0.15, 0.13, 0.13]);
  ball(dark, body, -0.24, 0.03, [0.07, 0.1, 0.06]);
  const tail = group(body, -0.3, 0.04);
  ball(dark, tail, -0.27, 0.05, [0.32, 0.22, 0.23]);
  for (const x of [-0.13, -0.26, -0.39]) {
    const r = Math.sqrt(1 - ((x + 0.27) / 0.32) ** 2);
    const ring = add(new THREE.TorusGeometry(1, 0.03, 6, 36), skin, tail, x, 0.05);
    ring.rotation.y = Math.PI / 2;
    ring.scale.set(0.232 * r, 0.222 * r, 0.3);
  }
  const head = group(body, 0.4, 0.09);
  ball(skin, head, 0.15, 0, [0.21, 0.15, 0.185]);
  for (const side of [-1, 1]) {
    const e = ball(eye, head, 0.17, 0.055, [0.055, 0.05, 0.035]);
    e.position.z = side * 0.155;
    const jaw = add(new THREE.ConeGeometry(0.04, 0.17, 10), dark, head, 0.38, -0.05, side * 0.05);
    jaw.rotation.set(side * 0.35, 0, -Math.PI / 2);
  }
  const feelers = [-1, 1].map((side) => {
    const root = group(head, 0.28, 0.07, side * 0.07);
    const long = new THREE.CylinderGeometry(0.016, 0.02, 0.36, 8).translate(0, 0.18, 0);
    const one = add(long, skin, root);
    one.rotation.set(side * 0.75, 0, -0.75);
    const tip = group(one, 0, 0.36);
    add(new THREE.CapsuleGeometry(0.021, 0.3, 4, 8).translate(0, 0.16, 0), dark, tip);
    tip.rotation.z = -0.85;
    return { root, tip, side };
  });

  const thigh = new THREE.CylinderGeometry(0.03, 0.045, 1, 10);
  const shin = new THREE.CylinderGeometry(0.03, 0.014, 1, 10).rotateX(Math.PI);
  const legs = [0, 1, 2].flatMap((row) =>
    [-1, 1].map((side) => ({
      hip: new THREE.Vector3(0.2 - row * 0.13, -0.02, side * 0.09),
      rest: new THREE.Vector3(
        [0.62, 0.06, -0.6][row],
        0,
        side * [0.5, 0.66, 0.6][row],
      ).multiplyScalar(size),
      first: (row + (side > 0 ? 1 : 0)) % 2 === 0,
      foot: new THREE.Vector3(),
      from: new THREE.Vector3(),
      to: new THREE.Vector3(),
      t: 1,
      upper: add(thigh, skin, scene),
      lower: add(shin, dark, scene),
      knee: add(new THREE.SphereGeometry(0.036, 10, 8), skin, scene),
    })),
  );

  // Soft dark spot under it, for the places no lamp reaches
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const fade = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  fade.addColorStop(0, 'rgba(0,0,0,0.62)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  const spot = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.15),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    }),
  );
  spot.scale.setScalar(size);
  scene.add(spot);

  const frame = new THREE.Matrix4();
  const side = new THREE.Vector3();
  const now = {
    at: new THREE.Vector3(),
    up: new THREE.Vector3(0, 1, 0),
    head: new THREE.Vector3(1, 0, 0),
  };
  let time = 0;
  let pace = 0;
  let nose = 0;

  // Where a foot wants to be: next to the body, on whatever is there
  const ground = (out: THREE.Vector3, rest: THREE.Vector3, ahead: number) => {
    out
      .copy(now.at)
      .addScaledVector(now.head, rest.x + ahead)
      .addScaledVector(side, rest.z)
      .addScaledVector(now.up, -0.2 * size);
    for (let i = 0; i < 3; i++) {
      const far = world.far(out);
      world.off(out, n);
      out.addScaledVector(n, 0.01 - far);
    }
    // Nothing near enough to stand on, such as past the side of a wire
    a.copy(out).sub(now.at);
    if (a.length() > 0.95 * size) out.copy(now.at).addScaledVector(a.normalize(), 0.95 * size);
    return out;
  };

  function set(s: Stance, on: World, dt: number, still = false) {
    world = on;
    const moved = still ? 0 : now.at.distanceTo(s.at);
    const jump = still || moved > 2.5;
    b.copy(s.at).sub(now.at);
    const ahead = dt > 0 && !jump ? Math.sign(b.dot(s.head) || 1) : 0;
    const speed = dt > 0 && !jump ? moved / dt : 0;
    pace += (speed - pace) * (1 - Math.exp(-dt * 12));
    time += dt;
    now.at.copy(s.at);
    now.up.copy(s.up);
    now.head.copy(s.head);
    side.crossVectors(now.head, now.up).normalize();
    frame.makeBasis(now.head, now.up, side);
    body.quaternion.setFromRotationMatrix(frame);
    const bob = Math.sin(time * 22) * Math.min(1, pace / 6) * 0.012;
    body.position.copy(now.at).addScaledVector(now.up, bob);
    body.updateMatrixWorld();

    const busy = [true, false].map((k) => legs.some((leg) => leg.first === k && leg.t < 1));
    for (const leg of legs) {
      const reach = Math.min(STRIDE * 0.5, pace * 0.05) * ahead;
      if (jump) {
        ground(leg.foot, leg.rest, (leg.first ? 0.14 : -0.14) * size);
        leg.t = 1;
      } else if (leg.t >= 1) {
        ground(leg.to, leg.rest, reach);
        const off = leg.foot.distanceTo(leg.to);
        if ((off > STRIDE * 0.55 && !busy[leg.first ? 1 : 0]) || off > STRIDE * 1.3) {
          leg.from.copy(leg.foot);
          leg.t = 0;
        }
      }
      if (leg.t < 1) {
        ground(leg.to, leg.rest, reach);
        leg.t = Math.min(1, leg.t + dt * Math.max(8, pace * 2.6));
        leg.foot.lerpVectors(leg.from, leg.to, leg.t);
        leg.foot.addScaledVector(now.up, Math.sin(leg.t * Math.PI) * 0.15 * size);
      }
      // Two bones from the hip to the foot, with the knee up and out
      const hip = leg.hip.clone().applyMatrix4(body.matrixWorld);
      const way = leg.foot.clone().sub(hip);
      const long = Math.min(TOP + LOW - 0.02, Math.max(0.2, way.length()));
      way.normalize();
      const x = (long * long + TOP * TOP - LOW * LOW) / (2 * long);
      const h = Math.sqrt(Math.max(0, TOP * TOP - x * x));
      const bend = now.up.clone().addScaledVector(way, -now.up.dot(way)).normalize();
      const knee = hip.clone().addScaledVector(way, x).addScaledVector(bend, h);
      const foot = hip.clone().addScaledVector(way, long);
      stretch(leg.upper, hip, knee, size);
      stretch(leg.lower, knee, foot, size);
      leg.knee.position.copy(knee);
    }

    // Looks around a little when it has stopped
    const rest = 1 - Math.min(1, pace / 3);
    nose +=
      ((Math.sin(time * 0.7) + Math.sin(time * 1.9)) * 0.16 * rest - nose) *
      (1 - Math.exp(-dt * 5));
    head.rotation.y = nose;
    tail.rotation.z = Math.sin(time * 1.3) * 0.03;
    for (const f of feelers) {
      f.root.rotation.y = Math.sin(time * (3.1 + f.side * 0.6)) * 0.2;
      f.tip.rotation.z = -0.85 + Math.sin(time * (4.3 - f.side * 0.9)) * 0.28;
    }

    n.copy(now.at).addScaledVector(now.up, -0.285 * size);
    spot.position.copy(n);
    a.copy(now.at).sub(spot.position).normalize();
    frame.makeBasis(now.head, side.clone().negate(), now.up);
    spot.quaternion.copy(q.setFromRotationMatrix(frame));
  }

  const show = (on: boolean) => {
    body.visible = spot.visible = on;
    for (const leg of legs) for (const part of [leg.upper, leg.lower, leg.knee]) part.visible = on;
  };
  return { set, show, now, body };
}
