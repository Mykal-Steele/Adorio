import * as THREE from 'three';
import { skills } from './content';
import { type } from './fonts';
import {
  add,
  bar,
  box,
  COBALT,
  decal,
  folded,
  group,
  paint,
  Pile,
  rnd,
  rod,
  std,
  type Kit,
} from './kit';

export const LONG = 15;
export const HIGH = 3;
export const DEEP = 3;
export const ROOMS = 5;
export const ROOM = LONG / ROOMS;
const POST = 0.17;

export const roomX = (i: number) => -LONG / 2 + ROOM * (i + 0.5);

// The painted side: his name, the old homes it's been to, and years of weather
function side(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = COBALT;
  g.fillRect(0, 0, w, h);
  const y = (n: number) => n * h;
  g.fillStyle = '#ffffff';
  g.textBaseline = 'alphabetic';
  g.font = `700 ${h * 0.7}px ${type.paint}`;
  const name = 'Oakar Oo';
  const wide = g.measureText(name).width;
  g.save();
  g.translate(w * 0.045, y(0.765));
  g.scale(1.22, 1);
  g.fillText(name, 0, 0);
  g.restore();
  const next = w * 0.045 + wide * 1.22;

  g.font = `700 ${h * 0.115}px ${type.paint}`;
  g.textAlign = 'right';
  g.fillText('OAKU 202706', w * 0.952, y(0.17));
  g.strokeStyle = '#ffffff';
  g.lineWidth = h * 0.008;
  g.strokeRect(w * 0.957, y(0.075), h * 0.09, h * 0.115);
  g.textAlign = 'center';
  g.fillText('4', w * 0.957 + h * 0.045, y(0.17));

  // Labels from everywhere it's been, the way a suitcase collects them
  const labels: [string, string, string, string][] = [
    ['Render', 'Feb 2025', '#f4efe4', '#1c1c1c'],
    ['DigitalOcean', 'May 2026', '#f6b91d', '#1c1c1c'],
    ['Azure', 'Aug 2026', '#ffffff', '#0b4fa8'],
    ['Northflank', 'Nov 2026', '#1f9d63', '#ffffff'],
    ['Google Cloud', 'Dec 2026', '#e2371f', '#ffffff'],
  ];
  const from = Math.max(next + w * 0.03, w * 0.7);
  labels.forEach(([host, when, back, ink], i) => {
    const lw = h * 0.44;
    const lh = h * 0.2;
    g.save();
    g.translate(from + lw * 0.5 + (i % 2) * lw * 1.08, y(0.36) + Math.floor(i / 2) * lh * 1.12);
    if (i === 4) g.translate(lw * 0.5, 0);
    g.rotate([-0.05, 0.035, 0.03, -0.045, 0.02][i]);
    g.fillStyle = 'rgba(8,20,60,.35)';
    g.fillRect(-lw / 2 + 4, -lh / 2 + 5, lw, lh);
    g.fillStyle = back;
    g.fillRect(-lw / 2, -lh / 2, lw, lh);
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.font = `700 ${lh * 0.46}px ${type.paint}`;
    g.fillText(host, 0, lh * 0.02);
    g.font = `600 ${lh * 0.27}px ${type.text}`;
    g.fillText(when, 0, lh * 0.33);
    g.restore();
  });
  g.textAlign = 'left';

  weather(g, w, h, 1);
}

function weather(g: CanvasRenderingContext2D, w: number, h: number, much: number) {
  // Rain has pulled dirt down from the top rail and splashed it up from the ground
  for (let i = 0; i < 90 * much; i++) {
    const x = rnd(0, w);
    const long = rnd(0.05, 0.5) * h;
    const run = g.createLinearGradient(0, 0, 0, long);
    run.addColorStop(0, `rgba(20,24,40,${rnd(0.05, 0.16)})`);
    run.addColorStop(1, 'rgba(20,24,40,0)');
    g.fillStyle = run;
    g.fillRect(x, 0, rnd(2, 9), long);
  }
  const low = g.createLinearGradient(0, h * 0.8, 0, h);
  low.addColorStop(0, 'rgba(120,96,70,0)');
  low.addColorStop(1, 'rgba(120,96,70,.34)');
  g.fillStyle = low;
  g.fillRect(0, h * 0.8, w, h * 0.2);
  // Scrapes down to the primer, with a little rust under each
  for (let i = 0; i < 46 * much; i++) {
    const x = rnd(0, w);
    const y = rnd() > 0.5 ? rnd(h * 0.7, h) : rnd(0, h);
    const long = rnd(8, 90);
    const t = rnd(1.5, 5);
    g.fillStyle = `rgba(214,220,236,${rnd(0.25, 0.7)})`;
    g.fillRect(x, y, long, t);
    if (rnd() > 0.55) {
      g.fillStyle = 'rgba(150,72,34,.6)';
      g.fillRect(x + rnd(0, long * 0.6), y + t * 0.4, long * 0.35, t + rnd(1, 9));
    }
  }
}

// Real containers carry their numbers on the doors. This one lists what he works with.
function leftDoor(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = '#ffffff';
  g.textAlign = 'right';
  g.font = `700 ${h * 0.197}px ${type.paint}`;
  g.fillText('Oakar', w * 0.93, h * 0.265);
  g.textAlign = 'left';
  let y = h * 0.355;
  for (const { title, list } of skills) {
    g.font = `700 ${h * 0.046}px ${type.paint}`;
    g.fillText(title, w * 0.09, y);
    g.fillRect(w * 0.09, y + h * 0.012, w * 0.82, h * 0.004);
    g.font = `600 ${h * 0.03}px ${type.text}`;
    let line = '';
    y += h * 0.05;
    for (const { name } of list) {
      const next = line ? `${line}, ${name}` : name;
      if (g.measureText(next).width > w * 0.82) {
        g.fillText(`${line},`, w * 0.09, y);
        y += h * 0.035;
        line = name;
      } else line = next;
    }
    g.fillText(line, w * 0.09, y);
    y += h * 0.062;
  }
}

function rightDoor(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = '#ffffff';
  g.font = `700 ${h * 0.197}px ${type.paint}`;
  g.fillText('Oo', w * 0.09, h * 0.265);
  g.font = `700 ${h * 0.062}px ${type.paint}`;
  g.fillText('OAKU 202706', w * 0.09, h * 0.405);
  g.strokeStyle = '#ffffff';
  g.lineWidth = h * 0.005;
  g.strokeRect(w * 0.66, h * 0.355, h * 0.052, h * 0.064);
  g.fillText('4', w * 0.66 + h * 0.012, h * 0.408);
  g.font = `600 ${h * 0.036}px ${type.text}`;
  ['Backend developer', 'Bangkok, Thailand', 'Free from June 2027'].forEach((line, i) =>
    g.fillText(line, w * 0.09, h * (0.485 + i * 0.05)),
  );
}

export interface Container {
  group: THREE.Group;
  inside: THREE.Group;
  // 0 is closed, 1 lies flat on the ground as a ramp
  fold(t: number): void;
  door(t: number): void;
  lamps: THREE.Object3D[];
  hit: THREE.Mesh;
  front: THREE.Group;
}

export function createContainer(kit: Kit, small: boolean): Container {
  const g = group(new THREE.Group());
  g.removeFromParent();
  const L = LONG / 2;
  const D = DEEP / 2;
  const { map } = paint(small ? 2560 : 4096, small ? 512 : 819, side);
  const painted = std({ map, roughness: 0.48, metalness: 0.12 });
  const plain = paint(1024, 512, (c, w, h) => {
    c.fillStyle = COBALT;
    c.fillRect(0, 0, w, h);
    weather(c, w, h, 0.35);
  });
  const worn = std({ map: plain.map, roughness: 0.5, metalness: 0.12 });

  // The frame: posts, rails and the eight corner castings a crane holds on to
  const frame = new Pile();
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      frame.put(
        kit.deep,
        box(POST, HIGH - 0.4, POST),
        x * (L - POST / 2),
        HIGH / 2,
        z * (D - POST / 2),
      );
      for (const y of [0.11, HIGH - 0.11]) {
        frame.put(kit.blue, box(0.27, 0.22, 0.24), x * (L - 0.125), y, z * (D - 0.11));
        const hole = rod(0.055, 0.25, 12);
        hole.scale(1.5, 1, 1);
        hole.rotateX(Math.PI / 2);
        frame.put(kit.dark, hole, x * (L - 0.125), y, z * (D - 0.11));
      }
    }
  for (const z of [-1, 1]) {
    frame.put(kit.deep, box(LONG - 0.4, 0.13, 0.1), 0, HIGH - 0.065, z * (D - 0.05));
    frame.put(kit.deep, box(LONG - 0.4, 0.16, 0.1), 0, 0.08, z * (D - 0.05));
  }
  for (const x of [-1, 1])
    for (const y of [0.08, HIGH - 0.07])
      frame.put(kit.deep, box(0.1, 0.15, DEEP - 0.4), x * (L - 0.05), y, 0);

  // The back wall, seen from both sides, the left end and the roof
  const back = folded(LONG - POST * 2, HIGH - 0.26);
  const inner = std({ color: '#ece6d8', roughness: 0.8 });
  back.rotateY(Math.PI);
  frame.put(worn, back, L - POST, 0.14, -D + 0.05);
  const end = folded(DEEP - POST * 2, HIGH - 0.26);
  const endIn = end.clone().rotateY(Math.PI / 2);
  frame.put(inner, endIn, -L + 0.06, 0.14, D - POST);
  end.rotateY(-Math.PI / 2);
  frame.put(worn, end, -L + 0.05, 0.14, -D + POST);
  const roof = folded(LONG - 0.2, DEEP - 0.2, 0.05, 0.42);
  roof.rotateX(-Math.PI / 2);
  frame.put(worn, roof, -L + 0.1, HIGH - 0.06, D - 0.1);
  const under = folded(LONG - 0.2, DEEP - 0.2, 0.04, 0.42);
  under.rotateX(Math.PI / 2);
  frame.put(inner, under, -L + 0.1, HIGH - 0.09, -D + 0.1);

  // Floor
  const boards = box(LONG - 0.2, 0.07, DEEP - 0.1);
  scaleUv(boards, 6, 1.4);
  frame.put(kit.ply, boards, 0, 0.15, 0);
  frame.put(kit.dark, box(LONG - 0.4, 0.1, DEEP - 0.2), 0, 0.06, 0);
  frame.done(g);

  // Everything only seen once it's open
  const inside = group(g);
  // Cream above, mint below, like half the classrooms in Bangkok, with the lamp's own light on it
  const wall = paint(512, 512, (c, w, h) => {
    c.fillStyle = '#f7efdc';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#a9d3bf';
    c.fillRect(0, h * 0.62, w, h * 0.38);
    c.fillStyle = '#4c8f78';
    c.fillRect(0, h * 0.612, w, h * 0.014);
    const pool = c.createRadialGradient(w / 2, h * 0.3, 0, w / 2, h * 0.42, w * 0.62);
    pool.addColorStop(0, 'rgba(255,214,130,.5)');
    pool.addColorStop(1, 'rgba(90,70,50,.16)');
    c.fillStyle = pool;
    c.fillRect(0, 0, w, h);
  });
  wall.map.wrapS = THREE.RepeatWrapping;
  wall.map.repeat.x = ROOMS;
  const lit = std({
    map: wall.map,
    emissiveMap: wall.map,
    emissive: '#ffffff',
    emissiveIntensity: 0.42,
    roughness: 0.85,
  });
  add(folded(LONG - POST * 2, HIGH - 0.26, 0.03), lit, inside, -L + POST, 0.14, -D + 0.05);
  const walls = new Pile();
  for (let i = 1; i < ROOMS; i++) {
    const wall = box(0.07, HIGH - 0.36, DEEP - 0.34);
    walls.put(kit.ply, wall, -L + ROOM * i, 0.18 + (HIGH - 0.36) / 2, -0.08);
  }
  walls.done(inside);

  // The side that folds down
  const front = group(g, 0, 0.1, D - 0.02);
  const sheet = folded(LONG - POST * 2, HIGH - 0.24);
  add(sheet, painted, front, -L + POST, 0.03, -0.03);
  const lining = box(LONG - POST * 2 - 0.02, HIGH - 0.26, 0.05);
  scaleUv(lining, 6, 1.4);
  add(lining, kit.ply, front, 0, (HIGH - 0.24) / 2 + 0.03, -0.07);
  // A straight rail along the folds, which is the edge you see once it lies on the ground
  add(box(LONG - POST * 2, 0.09, 0.15), kit.deep, front, 0, HIGH - 0.245, -0.03);

  // Doors at the right end, with their four locking rods
  const doors = [1, -1].map((s) => {
    const door = group(g, L - 0.03, 0.14, s * (D - 0.13));
    const pile = new Pile();
    const wide = D - 0.15;
    pile.put(worn, box(0.07, HIGH - 0.3, wide), 0, (HIGH - 0.3) / 2, (-s * wide) / 2);
    for (const at of [0.045, 0.955]) {
      pile.put(kit.steel, rod(0.03, HIGH - 0.34, 10), 0.09, (HIGH - 0.3) / 2, -s * wide * at);
      for (const y of [0.18, 1.0, 1.9, 2.5])
        pile.put(kit.deep, box(0.09, 0.07, 0.13), 0.07, y, -s * wide * at);
      pile.put(
        kit.steel,
        bar([0.12, 0.98, -s * wide * at], [0.12, 0.72, -s * wide * at], 0.028),
        0,
        0,
        0,
      );
    }
    for (const y of [0.3, 0.95, 1.7, 2.35]) pile.put(kit.deep, box(0.1, 0.16, 0.12), 0.02, y, 0);
    pile.done(door);
    const sign = decal(door, wide, HIGH - 0.3, s > 0 ? leftDoor : rightDoor, small ? 512 : 768);
    // The doors face away from the sun, so the paint gets some light of its own
    const ink = sign.mesh.material;
    ink.emissiveMap = ink.map;
    ink.emissive.set('#ffffff');
    ink.emissiveIntensity = 0.42;
    sign.mesh.rotation.y = Math.PI / 2;
    sign.mesh.position.set(0.037, (HIGH - 0.3) / 2, (-s * wide) / 2);
    return door;
  });

  // The lamp over the doors
  const lamp = group(g, L + 0.02, HIGH - 0.13, 0);
  add(bar([0, 0.1, 0], [0.34, 0.16, 0], 0.025), kit.dark, lamp);
  add(new THREE.ConeGeometry(0.19, 0.16, 20, 1, true), kit.red, lamp, 0.36, 0.1, 0);
  const bulb = add(new THREE.SphereGeometry(0.075, 14, 10), kit.lamp, lamp, 0.36, 0.02, 0);
  bulb.castShadow = false;

  // One lamp a room, on a cord, so they swing when the container does
  const lamps = Array.from({ length: ROOMS }, (_, i) => {
    // Off to the side, where it hides nothing
    const cord = group(inside, roomX(i) + [-0.95, 1, 0, 0.72, 1.28][i], HIGH - 0.12, 0.55);
    const pile = new Pile();
    pile.put(kit.dark, rod(0.012, 0.16, 6), 0, -0.08, 0);
    pile.put(kit.red, new THREE.ConeGeometry(0.2, 0.17, 22, 1, true), 0, -0.21, 0);
    pile.put(kit.lamp, new THREE.SphereGeometry(0.075, 12, 10), 0, -0.29, 0);
    pile.done(cord).forEach((m) => (m.castShadow = false));
    return cord;
  });

  const hit = new THREE.Mesh(box(LONG, HIGH, DEEP), new THREE.MeshBasicMaterial());
  hit.position.y = HIGH / 2;
  hit.visible = false;
  g.add(hit);

  return {
    group: g,
    inside,
    front,
    lamps,
    hit,
    fold(t) {
      front.rotation.x = (t * Math.PI) / 2;
      inside.visible = t > 0.001;
    },
    door(t) {
      doors[0].rotation.y = -t * 1.62;
    },
  };
}

function scaleUv(g: THREE.BufferGeometry, u: number, v: number) {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
}
