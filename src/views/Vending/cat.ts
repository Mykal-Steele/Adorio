import * as THREE from 'three';
import { drawn, standard } from './street';

const ease = (k: number, dt: number) => 1 - Math.exp(-k * dt);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

// White below, ginger above, with darker stripes across
const coat = (from: number, stripes: number) =>
  drawn(512, 256, (g) => {
    g.fillStyle = '#f2ece2';
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#d9822f';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(512, 0);
    for (let x = 512; x >= 0; x -= 16)
      g.lineTo(x, from + Math.sin(x * 0.049) * 13 + Math.sin(x * 0.0245) * 9);
    g.fill();
    g.strokeStyle = '#a9571a';
    g.lineCap = 'round';
    g.lineWidth = 9;
    for (let i = 0; i < stripes; i++) {
      const x = (i / stripes) * 512;
      g.beginPath();
      g.moveTo(x, 8);
      g.quadraticCurveTo(x + 9, from * 0.4, x - 3, from * (i % 2 ? 0.8 : 0.62));
      g.stroke();
    }
  });

// Dry under the red stool. It watches you, listens to the machine, and can be stroked.
export class Cat extends THREE.Group {
  readonly hit: THREE.Mesh;
  private readonly head = new THREE.Group();
  private readonly body: THREE.Mesh;
  private readonly lids: THREE.Mesh[] = [];
  private readonly ears: THREE.Mesh[] = [];
  private readonly tip: THREE.Mesh;
  private readonly to = new THREE.Vector3();
  private readonly turn = { x: 0, y: 0 };
  private clock = 0;
  private blink = 2;
  private heard = 0;
  private happy = 0;

  constructor() {
    super();
    const ball = new THREE.SphereGeometry(1, 28, 20);
    const ginger = standard('#d9822f', { roughness: 0.95 });
    const white = standard('#f2ece2', { roughness: 0.95 });
    const part = (
      parent: THREE.Object3D,
      material: THREE.Material,
      size: [number, number, number],
      at: [number, number, number],
    ) => {
      const mesh = new THREE.Mesh(ball, material);
      mesh.scale.set(...size);
      mesh.position.set(...at);
      parent.add(mesh);
      return mesh;
    };
    this.body = part(
      this,
      standard('#ffffff', { roughness: 0.95, map: coat(138, 13) }),
      [0.205, 0.175, 0.29],
      [0, 0.17, -0.04],
    );
    part(this, white, [0.12, 0.13, 0.1], [0, 0.15, 0.19]);
    for (const side of [-1, 1]) {
      part(this, white, [0.055, 0.04, 0.075], [side * 0.065, 0.04, 0.27]);
      part(this, ginger, [0.075, 0.115, 0.14], [side * 0.165, 0.115, -0.14]);
    }

    this.head.position.set(0, 0.33, 0.21);
    this.add(this.head);
    part(
      this.head,
      standard('#ffffff', { roughness: 0.95, map: coat(132, 9) }),
      [0.142, 0.122, 0.118],
      [0, 0, 0],
    );
    for (const side of [-1, 1])
      part(this.head, white, [0.042, 0.034, 0.036], [side * 0.03, -0.038, 0.1]);
    part(this.head, standard('#d98a86'), [0.016, 0.011, 0.012], [0, -0.012, 0.13]);
    const eye = new THREE.MeshStandardMaterial({
      color: '#9fbf4a',
      emissive: '#6d8f1f',
      emissiveIntensity: 0.5,
      roughness: 0.1,
    });
    const black = new THREE.MeshBasicMaterial({ color: '#0b0c08' });
    const glint = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    for (const side of [-1, 1]) {
      part(this.head, eye, [0.026, 0.028, 0.014], [side * 0.056, 0.02, 0.1]);
      part(this.head, black, [0.013, 0.022, 0.008], [side * 0.056, 0.02, 0.1095]);
      part(this.head, glint, [0.005, 0.005, 0.004], [side * 0.056 + 0.007, 0.03, 0.1165]);
      const lid = part(this.head, ginger, [0.031, 0.033, 0.021], [side * 0.056, 0.021, 0.1]);
      lid.visible = false;
      this.lids.push(lid);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.1, 4), ginger);
      ear.position.set(side * 0.085, 0.12, -0.005);
      ear.rotation.set(0.05, side * 0.3, -side * 0.32);
      ear.scale.z = 0.5;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.066, 4), standard('#d9a08c'));
      inner.position.set(0, -0.008, 0.026);
      ear.add(inner);
      this.head.add(ear);
      this.ears.push(ear);
    }

    const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const tail = new THREE.CatmullRomCurve3([
      at(0.06, 0.07, -0.3),
      at(0.24, 0.05, -0.24),
      at(0.29, 0.045, -0.02),
      at(0.25, 0.045, 0.2),
      at(0.13, 0.05, 0.335),
    ]);
    this.add(new THREE.Mesh(new THREE.TubeGeometry(tail, 26, 0.036, 10), ginger));
    this.tip = part(this, white, [0.05, 0.04, 0.04], [0.12, 0.05, 0.34]);

    this.hit = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.62, 0.8),
      new THREE.MeshBasicMaterial(),
    );
    this.hit.visible = false;
    this.hit.position.set(0, 0.28, 0.05);
    this.hit.userData = { cat: true };
    this.add(this.hit);
  }

  hear() {
    this.heard = 1;
  }

  stroke() {
    this.happy = 2.6;
  }

  // Looks at a point in the world. calm keeps it still.
  tick(dt: number, look: THREE.Vector3, calm: boolean) {
    this.clock += dt;
    this.happy = Math.max(0, this.happy - dt);
    this.heard = Math.max(0, this.heard - dt * 1.4);
    this.to.copy(look);
    this.worldToLocal(this.to).sub(this.head.position);
    const yaw = clamp(Math.atan2(this.to.x, Math.max(0.2, this.to.z)), -1.05, 1.05);
    const pitch = clamp(-Math.atan2(this.to.y, Math.hypot(this.to.x, this.to.z)), -0.5, 0.25);
    const pleased = Math.min(1, this.happy * 2);
    const k = calm ? 1 : ease(3.6, dt);
    this.turn.y += (yaw * (1 - pleased) - this.turn.y) * k;
    this.turn.x += (pitch * (1 - pleased) - 0.16 * pleased - this.turn.x) * k;
    this.head.rotation.set(
      this.turn.x,
      this.turn.y,
      calm ? 0 : Math.sin(this.clock * 3.1) * 0.13 * pleased,
    );
    this.blink -= dt;
    if (this.blink < -0.13) this.blink = 2.4 + Math.random() * 4;
    for (const lid of this.lids) lid.visible = pleased > 0 || (!calm && this.blink < 0);
    if (calm) return;
    this.body.scale.y = 0.175 * (1 + Math.sin(this.clock * 1.9) * 0.02);
    this.ears.forEach((ear, i) => {
      ear.rotation.x = 0.05 - this.heard * 0.3 * Math.abs(Math.sin(this.clock * 13 + i));
    });
    this.tip.position.y = 0.05 + Math.max(0, Math.sin(this.clock * 1.3)) ** 6 * 0.05;
  }
}
