import * as THREE from 'three';
import { type } from './fonts';
import {
  add,
  box,
  Cable,
  crate,
  group,
  panel,
  pencil,
  rect,
  rod,
  screen,
  Spring,
  THICK,
} from './kit';
import type { Bench, Machine } from './machine';
import { coin, hitBox, Throw } from './parts';

// The small things. Each one stands above its own few words and does one thing.

interface Toy {
  group: THREE.Group;
  name: string;
  play(): void;
  step?(dt: number, time: number): void;
}
type Make = (bench: Bench) => Toy;

const colours = ['#2f6d8f', '#c3a13a', '#3f7d4e', '#8a3b52', '#5a5f8a', '#b8b2a4'];
const matte = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.6 });

const uniloom: Make = ({ kit, sound }) => {
  const g = new THREE.Group();
  const lean = group(g, 0, 0, -0.3);
  lean.rotation.x = -0.42;
  panel(kit, lean, rect(2.5, 1.5, 0, 0.75));
  ['to do', 'doing', 'done'].forEach((name, i) => {
    pencil(lean, name, 0.24, { align: 'center' }).position.set((i - 1) * 0.8, 1.29, THICK + 0.01);
    if (i) add(box(0.012, 1.3, 0.012), kit.black, lean, (i - 1.5) * 0.8, 0.72, THICK);
  });
  const cards = [0, 1, 2, 3].map((i) => {
    const card = add(box(0.6, 0.26, 0.05), i ? matte(colours[i]) : kit.orange, lean);
    card.position.set(
      -0.8 + (i === 3 ? 1.6 : i === 2 ? 0.8 : 0),
      i === 1 ? 0.6 : 0.95,
      THICK + 0.03,
    );
    return { throw: new Throw(card), card };
  });
  let column = 0;
  return {
    group: g,
    name: 'Move it along',
    play() {
      column = (column + 1) % 3;
      const y = column === 0 ? 0.95 : 0.6;
      cards[0].throw.go(new THREE.Vector3((column - 1) * 0.8, y, THICK + 0.03), 0.15, 0.3, () =>
        sound.tok(0.7),
      );
      sound.slide();
    },
    step: (dt) => cards[0].throw.step(dt),
  };
};

const createAdorex: Make = ({ kit, sound }) => {
  const g = new THREE.Group();
  crate(kit, g, 1.9, 0.85, 1.2, { lid: false });
  pencil(g, 'npm create adorex', 0.27, { align: 'center', tilt: 0 }).position.set(0, 0.42, 0.61);
  const lid = group(g, 0, 0.85, -0.6);
  const cover = panel(kit, lid, rect(1.98, 1.28));
  cover.rotation.x = -Math.PI / 2;
  cover.position.z = 0.62;
  add(box(0.34, 0.09, 0.3), kit.orange, lid, 0, 0.03, 1.3);
  const sign = group(g, 0, 0.1, -0.1);
  panel(kit, sign, rect(1.65, 0.62, 0, 0.9));
  add(rod(0.03, 0.6, 8), kit.black, sign, 0, 0.3, -0.02);
  pencil(sign, 'Good luck! XD', 0.3, { align: 'center', tilt: 0.03 }).position.set(
    0,
    0.9,
    THICK + 0.01,
  );
  const open = new Spring(0, 130, 11);
  return {
    group: g,
    name: 'Open it',
    play() {
      open.to = open.to ? 0 : 1;
      if (open.to) sound.servo(3);
      else sound.clack(0.4);
    },
    step(dt) {
      const k = open.step(dt);
      lid.rotation.x = -Math.max(0, k) * 1.9;
      sign.position.y = -0.95 + k * 1.05;
      sign.visible = k > 0.08;
    },
  };
};

const social: Make = ({ kit, sound, wait }) => {
  const g = new THREE.Group();
  const lean = group(g, 0, 0, -0.35);
  lean.rotation.x = -0.6;
  panel(kit, lean, rect(2.4, 1.6, 0, 0.8));
  const tall = [0.62, 0.42, 0.52, 0.5, 0.66, 0.42];
  const spots = [
    [-0.76, 1.17],
    [0, 1.27],
    [0.76, 1.22],
    [-0.76, 0.53],
    [0, 0.65],
    [0.76, 0.67],
  ];
  const photos = tall.map((h, i) => {
    const mesh = add(
      box(0.68, h, 0.04),
      matte(colours[i]),
      lean,
      spots[i][0],
      spots[i][1],
      THICK + 0.03,
    );
    // A small sun and a hill, so it reads as a photo
    add(new THREE.CircleGeometry(0.07, 18), matte('#fdf6df'), mesh, 0.18, h / 2 - 0.13, 0.022);
    const hill = add(
      new THREE.CircleGeometry(0.24, 20, 0, Math.PI),
      matte('#22201f'),
      mesh,
      -0.08,
      -h / 2,
      0.022,
    );
    hill.scale.y = 0.7;
    return new Throw(mesh);
  });
  add(box(0.42, 0.1, 0.05), kit.orange, lean, 0, 0.09, THICK + 0.03);
  const send = (order: number[]) =>
    photos.forEach((photo, i) =>
      photo.go(
        new THREE.Vector3(spots[order[i]][0], spots[order[i]][1], THICK + 0.03 + i * 0.004),
        0.18,
        0.34,
      ),
    );
  return {
    group: g,
    name: 'Load more',
    play() {
      sound.slide();
      send([1, 2, 0, 4, 5, 3]);
      wait(() => {
        sound.tok(0.6);
        send([0, 1, 2, 3, 4, 5]);
      }, 750);
    },
    step: (dt) => photos.forEach((p) => p.step(dt)),
  };
};

const hosting: Make = ({ kit, sound, wait }) => {
  const g = new THREE.Group();
  const at = group(g, -0.35, 0, -0.1);
  crate(kit, at, 1.6, 0.75, 1.1);
  add(box(0.95, 0.03, 0.12), kit.black, at, 0, 0.75 + THICK, 0.05);
  let count = 0;
  const look = screen(
    at,
    0.95,
    0.4,
    (c, w, h) => {
      c.fillStyle = '#14100e';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff4e6';
      c.textAlign = 'center';
      c.font = `600 ${h * 0.42}px ${type.text}`;
      c.fillText(`${count} looked`, w / 2, h * 0.65);
    },
    320,
  );
  look.mesh.position.set(0, 0.38, 0.565);
  const file = add(box(0.72, 0.9, 0.035), kit.orange, at, 0, 1.15, 0.05);
  add(box(0.44, 0.05, 0.01), kit.black, file, -0.05, 0.2, 0.02);
  add(box(0.52, 0.05, 0.01), kit.black, file, -0.01, 0.05, 0.02);
  const link = pencil(g, 'oakar.dev/…', 0.27, { colour: '#fff4e6', tilt: 0.12 });
  link.rotation.x = -Math.PI / 2;
  link.position.set(0.52, 0.02, 0.55);
  link.visible = false;
  const down = new Spring(0, 130, 15);
  return {
    group: g,
    name: 'Drop the file in',
    play() {
      down.to = 1;
      sound.slide();
      wait(() => {
        link.visible = true;
        sound.tok(0.7);
      }, 420);
      wait(() => {
        count++;
        look.redraw();
        sound.tick();
      }, 850);
      wait(() => (down.to = 0), 1500);
    },
    step(dt) {
      file.position.y = 1.15 - down.step(dt) * 0.82;
    },
  };
};

const rhythm: Make = ({ kit, sound }) => {
  const g = new THREE.Group();
  crate(kit, g, 2.5, 0.35, 1.3);
  const dots = [0, 1, 2, 3].map((i) => {
    const x = -0.87 + i * 0.58;
    add(new THREE.TorusGeometry(0.24, 0.03, 8, 30), kit.black, g, x, 0.36 + THICK, 0.3).rotation.x =
      Math.PI / 2;
    const dot = add(rod(0.2, 0.09, 30), kit.orange, g, x, 0.4 + THICK, 0.3);
    return { dot, hop: new Spring(0, 260, 12) };
  });
  let next = 0;
  return {
    group: g,
    name: 'Hit it',
    play() {
      dots[next].hop.speed = 7;
      sound.servo(next * 4);
      next = (next + [1, 2, 1, 3][next]) % 4;
    },
    step(dt) {
      for (const { dot, hop } of dots)
        dot.position.set(
          dot.position.x,
          0.4 + THICK + Math.abs(hop.step(dt)),
          0.3 - Math.abs(hop.value) * 0.5,
        );
    },
  };
};

const cozytalk: Make = (bench) => {
  const { kit, sound, wait } = bench;
  const g = new THREE.Group();
  const tin = new THREE.MeshStandardMaterial({
    color: '#c7c9cc',
    roughness: 0.3,
    metalness: 0.7,
    side: THREE.DoubleSide,
  });
  const cans = [-1, 1].map((side) => {
    const can = group(g, side * 0.95, 0.36, -0.1);
    const body = add(new THREE.CylinderGeometry(0.33, 0.33, 0.72, 30, 1, true), tin, can);
    body.castShadow = true;
    add(rod(0.32, 0.02, 30), kit.black, can, 0, side > 0 ? -0.2 : 0.2, 0);
    for (const y of [-0.34, 0.34])
      add(new THREE.TorusGeometry(0.33, 0.018, 6, 30), tin, can, 0, y, 0).rotation.x = Math.PI / 2;
    const band = add(
      new THREE.CylinderGeometry(0.336, 0.336, 0.3, 30, 1, true),
      side < 0 ? kit.orange : matte('#2f6d8f'),
      can,
    );
    band.castShadow = false;
    return { can, wobble: new Spring(0, 220, 6) };
  });
  const string = new Cable(
    kit,
    g,
    new THREE.Vector3(-0.72, 0.3, 0.12),
    new THREE.Vector3(0.72, 0.3, 0.12),
    2.3,
    0.022,
    new THREE.Vector3(0, -0.2, 0.7),
    matte('#efe6d2'),
  );
  const hi = pencil(g, 'hi, stranger', 0.32, { colour: '#fff4e6', align: 'center', tilt: -0.05 });
  hi.position.set(0.95, 1.12, -0.1);
  hi.rotation.x = -0.7;
  hi.visible = false;
  return {
    group: g,
    name: 'Say hi',
    play() {
      cans[0].wobble.speed = 5;
      sound.tok(0.8);
      wait(() => {
        cans[1].wobble.speed = 5;
        hi.visible = true;
        sound.ping();
      }, 420);
      wait(() => (hi.visible = false), 2600);
    },
    step(dt) {
      for (const { can, wobble } of cans) can.rotation.z = wobble.step(dt) * 0.35;
      string.step();
    },
  };
};

const vexta: Make = ({ kit, sound }) => {
  const g = new THREE.Group();
  // The computer, and on it whatever the phone sees
  const desk = group(g, 0.55, 0, -0.35);
  desk.rotation.y = -0.18;
  const tilt = group(desk);
  tilt.rotation.x = -0.35;
  add(box(1.5, 1.05, 0.07), kit.black, tilt, 0, 0.55, 0);
  let smile = false;
  const view = screen(
    tilt,
    1.36,
    0.9,
    (c, w, h) => {
      c.fillStyle = '#7b3a25';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#f0c24f';
      c.beginPath();
      c.arc(w / 2, h / 2, h * 0.34, 0, 7);
      c.fill();
      c.fillStyle = c.strokeStyle = '#2b1709';
      for (const s of [-1, 1]) {
        c.beginPath();
        c.arc(w / 2 + s * h * 0.12, h * 0.42, h * 0.035, 0, 7);
        c.fill();
      }
      c.lineWidth = h * 0.035;
      c.beginPath();
      if (smile) c.arc(w / 2, h * 0.5, h * 0.17, 0.3, Math.PI - 0.3);
      else {
        c.moveTo(w * 0.44, h * 0.62);
        c.lineTo(w * 0.56, h * 0.62);
      }
      c.stroke();
    },
    420,
  );
  view.mesh.position.set(0, 0.55, 0.045);
  // The phone, and the face it's pointed at
  const phone = group(g, -0.95, 0, -0.1);
  phone.rotation.y = 0.35;
  crate(kit, phone, 0.6, 0.2, 0.45);
  const body = add(box(0.46, 0.92, 0.06), kit.black, phone, 0, 0.66, 0);
  body.rotation.x = -0.2;
  const lens = add(rod(0.075, 0.04, 20), kit.metal, body, 0.1, 0.3, 0.04);
  lens.rotation.x = Math.PI / 2;
  add(box(0.3, 0.09, 0.03), kit.orange, body, 0, -0.32, 0.035);
  const flash = add(
    new THREE.CircleGeometry(0.06, 16),
    new THREE.MeshBasicMaterial({ color: '#fff' }),
    body,
    -0.08,
    0.3,
    0.035,
  );
  flash.castShadow = false;
  const face = group(g, -0.55, 0, 0.62);
  const ball = add(new THREE.SphereGeometry(0.25, 26, 20), matte('#f0c24f'), face, 0, 0.25, 0);
  const hop = new Spring(0, 200, 9);
  const light = new Spring(0, 60, 14);
  return {
    group: g,
    name: 'Smile',
    play() {
      smile = !smile;
      view.redraw();
      hop.speed = 5;
      light.speed = 60;
      sound.click();
    },
    step(dt) {
      ball.position.y = 0.25 + Math.abs(hop.step(dt)) * 0.9;
      flash.scale.setScalar(1 + Math.max(0, light.step(dt)) * 1.2);
    },
  };
};

const mistbound: Make = ({ kit, sound, calm }) => {
  const g = new THREE.Group();
  crate(kit, g, 2.5, 0.2, 1.1);
  // Paper hills, one behind the other
  const hills: [string, number, number][] = [
    ['#6f7f86', -0.42, 0.95],
    ['#4d5d64', -0.2, 0.66],
  ];
  for (const [colour, z, high] of hills) {
    const s = new THREE.Shape();
    s.moveTo(-1.2, 0);
    s.lineTo(-1.2, high * 0.55);
    s.quadraticCurveTo(-0.75, high * 1.1, -0.3, high * 0.6);
    s.quadraticCurveTo(0.2, high * 0.15, 0.65, high * 0.85);
    s.quadraticCurveTo(1, high * 1.1, 1.2, high * 0.5);
    s.lineTo(1.2, 0);
    s.closePath();
    add(
      new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }),
      matte(colour),
      g,
      0,
      0.26,
      z,
    );
  }
  add(box(0.24, 0.24, 0.24), matte('#2d3438'), g, 0.15, 0.38, 0.22);
  const him = group(g, -0.8, 0.26, 0.22);
  add(box(0.2, 0.3, 0.1), kit.orange, him, 0, 0.27, 0);
  add(new THREE.SphereGeometry(0.12, 18, 14), matte('#f0d7b8'), him, 0, 0.53, 0);
  const legs = [-1, 1].map((s) => add(box(0.06, 0.16, 0.07), kit.black, him, s * 0.055, 0.07, 0));
  const jump = new Throw(him);
  let right = false;
  return {
    group: g,
    name: 'Jump',
    play() {
      if (jump.flying) return;
      right = !right;
      sound.servo(6);
      jump.go(new THREE.Vector3(right ? 0.85 : -0.8, 0.26, 0.22), 0.75, calm ? 0.01 : 0.6, () =>
        sound.tok(0.7),
      );
    },
    step(dt) {
      jump.step(dt);
      legs.forEach((leg, i) => (leg.position.z = jump.flying ? (i ? 0.05 : -0.05) : 0));
    },
  };
};

// Eight lamps that count in binary
const archmaster: Make = ({ kit, sound }) => {
  const g = new THREE.Group();
  crate(kit, g, 2.6, 0.75, 0.9);
  let count = 5;
  const look = screen(
    g,
    2.3,
    0.46,
    (c, w, h) => {
      c.fillStyle = '#14100e';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff4e6';
      c.textAlign = 'center';
      c.font = `600 ${h * 0.56}px ${type.text}`;
      c.fillText(`${count.toString(2).padStart(8, '0')} = ${count}`, w / 2, h * 0.7);
    },
    640,
  );
  look.mesh.position.set(0, 0.38, 0.465);
  const off = matte('#4a4441');
  const lamps = Array.from({ length: 8 }, (_, i) => ({
    mesh: add(rod(0.11, 0.12, 22), off, g, 0.98 - i * 0.28, 0.75 + THICK + 0.05, 0),
    hop: new Spring(0, 260, 12),
  }));
  const light = () =>
    lamps.forEach(({ mesh }, i) => (mesh.material = (count >> i) & 1 ? kit.orange : off));
  light();
  return {
    group: g,
    name: 'Add one',
    play() {
      const was = count;
      count = (count + 1) % 256;
      lamps.forEach(({ hop }, i) => {
        if (((was ^ count) >> i) & 1) hop.speed = 4;
      });
      light();
      look.redraw();
      sound.click();
    },
    step(dt) {
      for (const { mesh, hop } of lamps)
        mesh.position.y = 0.8 + THICK + Math.abs(hop.step(dt)) * 0.7;
    },
  };
};

// Three days with the same budget each. What's left of one goes to the next.
const runway: Make = ({ kit, sound }) => {
  const g = new THREE.Group();
  crate(kit, g, 2.6, 0.45, 1);
  const days = ['Mon', 'Tue', 'Wed'].map((day, i) => {
    const x = (i - 1) * 0.82;
    pencil(g, day, 0.27, { align: 'center', tilt: 0 }).position.set(x, 0.22, 0.51);
    for (let k = 0; k < 2; k++) coin(kit, g, 0.25).position.set(x, 0.55 + k * 0.075, 0);
    return new THREE.Vector3(x, 0.7, 0);
  });
  const left = coin(kit, g, 0.25);
  left.position.copy(days[0]);
  const hop = new Throw(left);
  let day = 0;
  return {
    group: g,
    name: 'Save it for the next day',
    play() {
      if (hop.flying) return;
      day = (day + 1) % days.length;
      hop.go(days[day], 0.55, 0.45, () => sound.coin());
    },
    step: (dt) => hop.step(dt),
  };
};

const guides: Make = ({ kit, sound }) => {
  const g = new THREE.Group();
  const lean = group(g, 0, 0.1, 0.15);
  lean.rotation.x = -Math.PI / 2 + 0.5;
  add(box(2.6, 1.6, 0.05), kit.orange, lean, 0, 0.55, -0.04);
  const paper = (to: THREE.Object3D, words: string, x: number, back = false) => {
    const side = group(to, x, 0.55, 0);
    if (back) side.rotation.y = Math.PI;
    if (words) pencil(side, words, 0.27, { align: 'center', tilt: 0 }).position.set(0, 0.42, 0.024);
    for (let i = 0; i < 4; i++)
      add(
        box(i === 3 ? 0.5 : 0.85, 0.035, 0.004),
        kit.black,
        side,
        i === 3 ? -0.17 : 0,
        0.12 - i * 0.18,
        0.022,
      );
  };
  for (const s of [-1, 1]) add(box(1.22, 1.46, 0.04), kit.plain, lean, s * 0.62, 0.55, 0);
  paper(lean, '', -0.62);
  paper(lean, 'Direct Debit', 0.62);
  // The one page that turns
  const page = group(lean, 0, 0, 0.03);
  add(box(1.2, 1.44, 0.02), kit.plain, page, 0.61, 0.55, 0);
  paper(page, 'DeepLink', 0.61);
  paper(page, '', 0.61, true);
  const turn = new Spring(0, 60, 13);
  return {
    group: g,
    name: 'Turn the page',
    play() {
      turn.to = turn.to ? 0 : 1;
      sound.slide();
    },
    step(dt) {
      page.rotation.y = -Math.PI * Math.min(1, Math.max(0, turn.step(dt)));
    },
  };
};

const toys: Record<string, Make> = {
  archmaster,
  runway,
  'scb-api-guides': guides,
  uniloom,
  'create-adorex': createAdorex,
  social,
  hosting,
  'rhythm-dots': rhythm,
  cozytalk,
  vexta,
  mistbound,
};

export const bitMakers = Object.fromEntries(
  Object.entries(toys).map(([id, make]) => [
    id,
    (bench: Bench): Machine => {
      const toy = make(bench);
      const nudge = new Spring(0, 260, 13);
      return {
        group: toy.group,
        size: [2.8, 2.1, 1.3],
        hits: [
          {
            mesh: hitBox(2.6, 1.5, 1.5, toy.group, 0, 0.7, 0),
            name: () => toy.name,
            press: () => toy.play(),
            hover: (on) => {
              if (on) nudge.speed = 1.6;
            },
          },
        ],
        step(dt, time) {
          toy.group.position.y = Math.abs(nudge.step(dt)) * 0.6;
          toy.step?.(dt, time);
        },
        act: () => toy.play(),
      };
    },
  ]),
);
