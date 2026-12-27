import * as THREE from 'three';
import { crates, papers } from './content';
import { type } from './fonts';
import { Loose } from './loose';
import { BOARD, CAB, CRATES, TRUCK } from './places';
import { stack, under } from './stack';
import { add, box, COBALT, group, paint, Pile, rnd, rod, Spring, std, type Kit } from './kit';

// What stands to the right of the container: crates with the smaller things, a board with certificates, then the truck.
// Positions are counted from the middle of the container.
export const BED = 1.32;

function planks(word: string) {
  const { map } = paint(512, 512, (g, w, h) => {
    g.fillStyle = '#d6a866';
    g.fillRect(0, 0, w, h);
    const n = 5;
    for (let i = 0; i < n; i++) {
      g.fillStyle = `rgba(${rnd() > 0.5 ? '120,74,34' : '255,226,176'}, ${rnd(0.05, 0.2)})`;
      g.fillRect(0, (i * h) / n, w, h / n);
      for (let k = 0; k < 14; k++) {
        g.fillStyle = `rgba(104,62,28,${rnd(0.05, 0.2)})`;
        g.fillRect(0, (i * h) / n + rnd(0, h / n), w, rnd(1, 3));
      }
      g.fillStyle = 'rgba(60,34,14,.75)';
      g.fillRect(0, (i * h) / n - 3, w, 6);
    }
    g.fillStyle = '#b98747';
    for (const x of [0, w - 62]) {
      g.fillRect(x, 0, 62, h);
      g.fillStyle = 'rgba(60,34,14,.35)';
      g.fillRect(x ? x - 5 : 62, 0, 5, h);
      g.fillStyle = '#b98747';
    }
    g.fillStyle = '#5b3a1c';
    for (const x of [31, w - 31])
      for (let i = 0; i < n; i++)
        for (const y of [0.25, 0.75]) {
          g.beginPath();
          g.arc(x, ((i + y) * h) / n, 5, 0, 7);
          g.fill();
        }
    if (!word) return;
    let size = 150;
    g.font = `700 ${size}px ${type.paint}`;
    size = Math.min(size, (size * (w - 160)) / g.measureText(word).width);
    g.font = `700 ${size}px ${type.paint}`;
    g.textAlign = 'center';
    g.fillStyle = COBALT;
    g.globalAlpha = 0.94;
    g.fillText(word, w / 2, h / 2 + size * 0.34);
  });
  return std({ map, roughness: 0.8 });
}

export interface Yard {
  group: THREE.Group;
  crates: { mesh: THREE.Mesh; hop: Spring; loose: Loose }[];
  cab: THREE.Group;
  papers: THREE.Mesh[];
  load(): void;
  honk(): void;
  step(dt: number, time: number): void;
  lights(on: boolean): void;
}

export function createYard(kit: Kit, scene: THREE.Scene, calm: boolean): Yard {
  const yard = group(scene);
  const blank = planks('');

  const list = crates.map(({ word }, i) => {
    const [x, y, z, size, turn] = stack[i];
    const face = planks(word);
    const mesh = add(
      box(size, size, size),
      [blank, blank, blank, blank, face, blank],
      yard,
      CRATES + x,
      y + size / 2,
      z,
    );
    mesh.rotation.y = turn;
    return {
      mesh,
      hop: new Spring(0, 260, 11),
      lean: new Spring(0, 70, 7),
      loose: new Loose(CRATES + x, y + size / 2, z, size),
    };
  });
  const pallet = new Pile();
  for (let i = 0; i < 5; i++)
    pallet.put(kit.wood, box(8.6, 0.05, 0.3), CRATES + 0.8, -0.02, -0.9 + i * 0.5);
  pallet.done(yard);

  // The notice board. The papers are only fetched once the page itself is up.
  const board = group(yard, BOARD, 0, 0);
  const posts = new Pile();
  for (const x of [-2.35, 2.35]) posts.put(kit.wood, box(0.16, 3.7, 0.16), x, 1.85, -0.05);
  posts.put(kit.wood, box(5.1, 0.12, 0.34), 0, 3.72, 0.02);
  for (const y of [1.06, 3.56]) posts.put(kit.wood, box(4.7, 0.1, 0.14), 0, y, 0.03);
  posts.done(board);
  const cork = std({ color: '#3a5f4d', roughness: 0.95 });
  add(box(4.6, 2.5, 0.08), cork, board, 0, 2.31, 0);
  const pin = std({ color: '#e2371f', roughness: 0.4 });
  const sheets = papers.map(({ photo }, i) => {
    const row = i < 4 ? 0 : 1;
    const col = row ? i - 4 : i;
    const high = Math.min(0.98, (1.02 * photo.high) / photo.wide);
    const wide = (high * photo.wide) / photo.high;
    const print = new THREE.MeshBasicMaterial({ color: '#f4efe4' });
    const sheet = add(
      box(wide, high, 0.012),
      print,
      board,
      (col - (row ? 1 : 1.5)) * 1.12,
      2.9 - row * 1.16,
      0.06,
    );
    sheet.rotation.z = [0.03, -0.02, 0.015, -0.03, -0.015, 0.03, -0.025][i];
    add(new THREE.SphereGeometry(0.035, 12, 10), pin, sheet, 0, high / 2 - 0.07, 0.02);
    return { mesh: sheet, print, src: photo.src };
  });

  // The truck, waiting with its engine on
  const truck = group(yard, TRUCK, 0, 0);
  const chassis = new Pile();
  chassis.put(kit.dark, box(16.2, 0.22, 0.9), 0, BED - 0.3, 0);
  for (const z of [-1.2, 1.2]) chassis.put(kit.red, box(16.2, 0.24, 0.24), 0, BED - 0.13, z);
  for (let x = -7.6; x <= 7.7; x += 1.9)
    chassis.put(kit.red, box(0.2, 0.16, 2.5), x, BED - 0.14, 0);
  chassis.put(kit.yellow, box(0.1, 0.26, 2.7), -8.1, BED - 0.13, 0);
  const wheel = (x: number, z: number, r = 0.52) => {
    const tyre = rod(r, 0.4, 26);
    tyre.rotateX(Math.PI / 2);
    chassis.put(kit.rubber, tyre, x, r, z);
    const rim = rod(r * 0.55, 0.42, 18);
    rim.rotateX(Math.PI / 2);
    chassis.put(kit.steel, rim, x, r, z);
  };
  for (const x of [-6.6, -5.3, -4, 7.3, 8.5, 12.4]) for (const z of [-1.1, 1.1]) wheel(x, z);
  for (const z of [-1, 1]) {
    chassis.put(kit.steel, box(0.1, 0.8, 0.1), 3.2, 0.7, z);
    chassis.put(kit.dark, box(2.2, 0.6, 0.12), 0.4, 0.68, z * 1.2);
  }
  chassis.done(truck);

  const cab = group(truck, CAB - TRUCK, 0, 0);
  const body = new Pile();
  body.put(kit.dark, box(6, 0.32, 1.7), -0.3, 0.72, 0);
  // Side view of the cab, cut out and given its width
  const side = new THREE.Shape();
  side.moveTo(-0.9, 0);
  side.lineTo(2.55, 0);
  side.quadraticCurveTo(2.72, 0, 2.72, 0.2);
  side.lineTo(2.66, 1.18);
  side.lineTo(2.28, 2.5);
  side.quadraticCurveTo(2.22, 2.72, 1.98, 2.74);
  side.lineTo(-0.7, 2.86);
  side.quadraticCurveTo(-0.9, 2.86, -0.9, 2.66);
  const shell = new THREE.ExtrudeGeometry(side, {
    depth: 2.3,
    bevelEnabled: true,
    bevelSize: 0.09,
    bevelThickness: 0.09,
    bevelSegments: 4,
    curveSegments: 8,
  });
  body.put(kit.cream, shell, 0, 0.72, -1.15);
  const glass = std({ color: '#26343f', roughness: 0.12, metalness: 0.2 });
  for (const z of [-1.26, 1.26]) {
    const pane = new THREE.Shape();
    pane.moveTo(0.5, 1.35);
    pane.lineTo(2.36, 1.35);
    pane.lineTo(2.06, 2.42);
    pane.lineTo(0.5, 2.46);
    body.put(
      glass,
      new THREE.ExtrudeGeometry(pane, { depth: 0.03, bevelEnabled: false }),
      0,
      0.72,
      z - 0.015,
    );
    body.put(kit.dark, box(0.34, 0.06, 0.06), 0.8, 1.86, z);
    body.put(kit.dark, box(0.03, 1.95, 0.02), 0.4, 1.95, z);
    body.put(kit.dark, box(0.26, 0.55, 0.12), 2.62, 2.75, z * 1.16);
    body.put(kit.red, box(3.56, 0.2, 0.03), 0.88, 1.5, z);
  }
  const front = box(0.05, 1.12, 2);
  front.rotateZ(0.28);
  body.put(glass, front, 2.62, 2.62, 0);
  body.put(kit.dark, box(0.1, 0.5, 1.5), 2.8, 1.2, 0);
  body.put(kit.red, box(0.22, 0.3, 2.46), 2.76, 0.72, 0);
  body.put(kit.steel, rod(0.09, 2.6, 12), -1.15, 2.6, 0.9);
  body.done(cab);
  const beam = new THREE.MeshBasicMaterial({ color: '#fff3cf', toneMapped: false });
  for (const z of [-0.88, 0.88]) add(box(0.06, 0.2, 0.36), beam, cab, 2.86, 1.12, z);

  // Press it and it answers
  const shake = new Spring(0, 420, 9);
  let flash = 0;

  // Warm air out of the pipe
  const cloud = std({
    color: '#ffffff',
    roughness: 1,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const puffs = Array.from({ length: calm ? 0 : 5 }, (_, i) => {
    const puff = add(new THREE.IcosahedronGeometry(0.2, 2), cloud, cab);
    puff.castShadow = puff.receiveShadow = false;
    return { puff, off: i / 5 };
  });

  return {
    group: yard,
    crates: list,
    cab,
    papers: sheets.map(({ mesh }) => mesh),
    load() {
      for (const { print, src } of sheets)
        new THREE.TextureLoader().load(src, (map) => {
          map.colorSpace = THREE.SRGBColorSpace;
          map.anisotropy = 8;
          print.map = map;
          print.color.set('#ffffff');
          print.needsUpdate = true;
        });
    },
    honk() {
      shake.speed = 1.5;
      flash = 0.7;
    },
    lights(on) {
      beam.color.set(on ? '#fff3cf' : '#9a968c');
    },
    step(dt, time) {
      list.forEach(({ mesh, hop, lean, loose }, i) => {
        loose.step(dt);
        // Take one away from under it and it leans over there, but it holds on
        const [left, right] = under[i] ?? [i, i];
        lean.to = (list[left].loose.away ? 0.1 : 0) - (list[right].loose.away ? 0.1 : 0);
        const tip = under[i] && !loose.away ? lean.step(dt) : 0;
        mesh.position.set(
          loose.x - tip * 0.6,
          loose.y + Math.max(0, hop.step(dt)) - Math.abs(tip) * 0.35,
          loose.z,
        );
        mesh.rotation.z = loose.turn + tip;
      });
      cab.position.y = (calm ? 0 : Math.sin(time * 34) * 0.006) + shake.step(dt);
      if (flash > 0) {
        flash -= dt;
        beam.color.set(flash > 0 && Math.sin(flash * 20) > 0 ? '#f6b91d' : '#fff3cf');
      }
      for (const { puff, off } of puffs) {
        const t = (time * 0.35 + off) % 1;
        puff.position.set(-1.15 - t * 1.1, 4 + t * 1.5, 0.9);
        puff.scale.setScalar(Math.sin(Math.min(1, t * 1.05) * Math.PI) * (0.7 + t * 1.3) + 0.001);
      }
    },
  };
}
