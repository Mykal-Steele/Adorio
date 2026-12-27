import * as THREE from 'three';
import { type } from './fonts';
import { add, box, group, paint, Pile, rnd, rod, std, type Draw } from './kit';
import { cut, holes, plastic, wood } from './look';
import {
  DEEP,
  FLOOR,
  HOLE,
  LEFT,
  LID,
  lid as onLid,
  parts,
  RIGHT,
  SLOPE,
  THICK,
  WIDE,
  type Part,
  type Wire,
} from './place';

const HALF = WIDE / 2;
const top = FLOOR + THICK / 2;

// The lid: pencil lines round the hole for the screen, and the printed sheet that's glued over
// the card reader. It's read from the low end.
function lettering() {
  const K = 2048 / LID.long;
  return paint(2048, Math.round(LID.deep * K), (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(-Math.PI / 2);
    // From here x goes to the reader's right and y down the slope, in centimetres
    g.scale(K, K);
    const line = (x: number, y: number, u: number, v: number, wide = 0.035) => {
      for (let i = 0; i < 2; i++) {
        g.strokeStyle = `rgba(62,64,74,${0.34 + i * 0.12})`;
        g.lineWidth = wide * rnd(0.7, 1.2);
        g.beginPath();
        g.moveTo(x + rnd(-0.03, 0.03), y + rnd(-0.03, 0.03));
        g.lineTo(u + rnd(-0.03, 0.03), v + rnd(-0.03, 0.03));
        g.stroke();
      }
    };
    // The sheet isn't quite straight, and the glue shows through along its edges
    g.save();
    g.translate(0, 7.6);
    g.rotate(-0.012);
    g.shadowColor = 'rgba(40,28,18,0.55)';
    g.shadowBlur = 0.22 * K;
    g.shadowOffsetY = 0.07 * K;
    g.fillStyle = '#ffffff';
    g.fillRect(-10.1, -3.9, 20.2, 7.8);
    g.shadowColor = 'transparent';
    g.strokeStyle = 'rgba(196,176,132,0.28)';
    g.lineWidth = 0.5;
    g.strokeRect(-9.7, -3.5, 19.4, 7);
    const name = 'Oakar Oo';
    const size = 5;
    g.font = `800 ${size}px ${type.text}`;
    const fits = Math.min(1, 18.2 / g.measureText(name).width);
    g.fillStyle = '#15161a';
    g.textAlign = 'center';
    g.save();
    g.scale(fits, fits);
    g.fillText(name, 0, 0.9 / fits);
    g.restore();
    g.font = `600 1.35px ${type.text}`;
    g.fillText('Tap your card here', 0, 2.95);
    g.restore();
    g.textAlign = 'left';
    // Guides for the screen's hole, and what was written next to it
    const s = parts.screen.size;
    const [cx, cy] = [2, -4];
    for (const k of [-1, 1]) {
      const a = s.z / 2 + 0.18;
      const b = s.x / 2 + 0.18;
      line(cx - a - 0.9, cy + k * b, cx + a + 0.9, cy + k * b);
      line(cx + k * a, cy - b - 0.9, cx + k * a, cy + b + 0.9);
    }
    const hand = (text: string, x: number, y: number, size: number, turn: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.fillStyle = 'rgba(62,64,74,0.62)';
      g.font = `400 ${size}px ${type.pencil}`;
      g.letterSpacing = '0.02px';
      g.fillText(text, 0, 0);
      g.restore();
    };
    hand('slanted', -9.4, -8.6, 1.5, -0.05);
    hand('c² = a² + b²', 3.4, -10, 1, 0.03);
    g.restore();
  });
}

export function createBox(scene: THREE.Scene, wires: Wire[]) {
  const root = group(scene);
  const edge = { x: cut(WIDE), z: cut(DEEP), y: cut(LEFT), lid: cut(LID.long) };
  const black = std({ color: '#17181b', roughness: 0.42 });
  const steel = std({ color: '#c3c6c9', metalness: 0.85, roughness: 0.34 });
  const gold = std({ color: '#d9a441', metalness: 0.8, roughness: 0.35 });

  // Sheets
  const sheet = (p: Part, m: THREE.Material[]) => {
    const mesh = add(box(p.size.x, p.size.y, p.size.z), m, root, p.mid.x, p.mid.y, p.mid.z);
    if (p.turn) mesh.rotation.set(p.turn.x, p.turn.y, p.turn.z);
    return mesh;
  };
  const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const byX = plastic('x');
  const byZ = plastic('z');
  sheet({ mid: at(0, THICK / 2, 0), size: at(WIDE, THICK, DEEP) }, [
    edge.z,
    edge.z,
    byX,
    byX,
    edge.x,
    edge.x,
  ]);
  for (const [x, high] of [
    [-HALF, LEFT],
    [HALF, RIGHT],
  ])
    sheet({ mid: at(x, high / 2, 0), size: at(THICK, high, DEEP) }, [
      byZ,
      byZ,
      edge.z,
      edge.z,
      edge.y,
      edge.y,
    ]);

  // The floor upstairs, with the hole for the cable
  {
    const s = new THREE.Shape();
    const d = DEEP / 2;
    s.moveTo(-HALF, -d);
    s.lineTo(HALF, -d);
    s.lineTo(HALF, d);
    s.lineTo(-HALF, d);
    s.closePath();
    const hole = new THREE.Path();
    hole.absarc(HOLE.x, -HOLE.z, HOLE.wide, 0, Math.PI * 2);
    s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: THICK,
      bevelEnabled: false,
      curveSegments: 40,
    });
    g.rotateX(-Math.PI / 2);
    add(g, [byX, byX], root, 0, FLOOR - THICK / 2, 0);
    add(box(WIDE, THICK, 0.02), edge.x, root, 0, FLOOR, d + 0.005);
  }
  // The back
  {
    const s = new THREE.Shape();
    s.moveTo(-HALF, 0);
    s.lineTo(HALF, 0);
    s.lineTo(HALF, RIGHT);
    s.lineTo(-HALF, LEFT);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: THICK, bevelEnabled: false });
    add(g, [byX, byX], root, 0, 0, -DEEP / 2 - THICK / 2);
  }
  // The uneven strip downstairs
  {
    const s = new THREE.Shape();
    const { size, mid } = parts.low;
    s.moveTo(-size.x / 2, 0);
    s.lineTo(size.x / 2, 0);
    s.lineTo(size.x / 2, size.y);
    s.lineTo(1, size.y - 0.12);
    s.lineTo(-2.5, size.y);
    s.lineTo(-size.x / 2, size.y);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: THICK, bevelEnabled: false });
    add(g, [byX, byX], root, 0, THICK, mid.z - THICK / 2);
  }

  // The lid. Its own right is down the slope, its own up is off the surface.
  const lid = group(root);
  lid.position.copy(onLid(0, 0, 0));
  lid.rotation.z = -SLOPE;
  const name = lettering();
  add(
    box(LID.long, THICK, LID.deep),
    [edge.z, edge.z, plastic('z', name.map), byZ, edge.lid, edge.lid],
    lid,
  );
  // Things that are read from the low end: right is to the back, down is down the slope
  const reader = group(lid);
  reader.rotation.y = Math.PI / 2;
  const flatIn = (p: Part) => {
    // A part's place in that frame
    const own = lid.worldToLocal(p.mid.clone());
    return { x: -own.z, y: own.y, z: own.x };
  };
  lid.updateMatrixWorld(true);

  // What's on the screen is drawn by the stop that uses it
  const draw: { screen: Draw } = { screen() {} };
  const screen = paint(960, 720, (g, w, h) => draw.screen(g, w, h));
  let glass!: THREE.Mesh;
  const shine = new THREE.MeshStandardMaterial({
    color: '#050607',
    roughness: 0.16,
    emissive: '#ffffff',
    emissiveMap: screen.map,
    emissiveIntensity: 1,
  });
  {
    const p = flatIn(parts.screen);
    const { x: tall, z: wide } = parts.screen.size;
    add(box(wide, 0.3, tall), std({ color: '#0b0c0d', roughness: 0.3 }), reader, p.x, p.y, p.z);
    glass = add(
      new THREE.PlaneGeometry(wide - 0.7, tall - 0.45),
      shine,
      reader,
      p.x,
      p.y + 0.156,
      p.z,
    );
    glass.rotation.x = -Math.PI / 2;
    glass.castShadow = false;
    for (let i = 0; i < 5; i++)
      add(
        box(0.05, 0.02, 0.28),
        gold,
        reader,
        p.x - wide / 2 + 0.12,
        p.y + 0.15,
        p.z + tall / 2 - 0.4 - i * 0.12,
      );
  }
  const buzzer = (() => {
    const p = flatIn(parts.buzzer);
    const b = add(rod(0.75, 0.6, 40), black, reader, p.x, p.y, p.z);
    const dot = add(new THREE.CircleGeometry(0.13, 20), std({ color: '#000000' }), b, 0, 0.302, 0);
    dot.rotation.x = -Math.PI / 2;
    return b;
  })();

  // Under the lid
  const still = new Pile();
  const put = (p: Part, m: THREE.Material, size = p.size) => {
    const mesh = add(box(size.x, size.y, size.z), m, root, p.mid.x, p.mid.y, p.mid.z);
    if (p.turn) mesh.rotation.set(p.turn.x, p.turn.y, p.turn.z);
    return mesh;
  };
  put(parts.board, std({ map: redBoard(), roughness: 0.42 }));
  const slot = put(parts.slot, steel);
  put(parts.plug, black);
  put(parts.reader, std({ map: coil(), roughness: 0.4 }));

  // Upstairs
  put(parts.long, holes(parts.long.size.x, parts.long.size.z, 'abcdefghij'));
  put(parts.small, holes(parts.small.size.x, parts.small.size.z, 'abcdefghi'));
  put(parts.chip, std({ map: chip(), roughness: 0.38 }));
  put(parts.can, [
    steel,
    steel,
    std({ map: canTop(), metalness: 0.55, roughness: 0.4 }),
    steel,
    steel,
    steel,
  ] as never);
  for (const legs of [parts.legsLeft, parts.legsRight])
    for (let i = 0; i < 19; i++) {
      const z = legs.mid.z - legs.size.z / 2 + 0.13 + (i * (legs.size.z - 0.26)) / 18;
      still.put(black, box(0.25, 0.26, 0.24), legs.mid.x, top + 1.78, z);
      still.put(gold, box(0.065, 1.2, 0.065), legs.mid.x, top + 1.3, z);
    }

  // Downstairs
  {
    const { mid, size } = parts.bank;
    const bank = group(root, mid.x, mid.y, mid.z);
    const r = 0.55;
    const s = new THREE.Shape();
    const [a, b] = [size.x / 2 - r, size.y / 2 - r];
    for (const [x, y, from] of [
      [a, b, 0],
      [-a, b, 1],
      [-a, -b, 2],
      [a, -b, 3],
    ])
      s.absarc(x, y, r, (from * Math.PI) / 2, ((from + 1) * Math.PI) / 2, false);
    const shell = new THREE.ExtrudeGeometry(s, { depth: size.z, bevelEnabled: false });
    add(shell, std({ color: '#26282e', roughness: 0.55 }), bank, 0, 0, -size.z / 2);
    for (let i = 0; i < 4; i++) {
      const on = i < 3;
      const m = new THREE.MeshStandardMaterial({
        color: on ? '#bfe6ff' : '#4a4d55',
        emissive: on ? '#7ecbff' : '#000000',
        emissiveIntensity: 1.6,
      });
      add(new THREE.SphereGeometry(0.1, 12, 8), m, bank, -0.9 + i * 0.42, size.y / 2, 3.6);
    }
    const g = group(root, parts.usb.mid.x, parts.usb.mid.y, parts.usb.mid.z);
    add(
      new THREE.CapsuleGeometry(0.47, 1.9, 6, 16).rotateZ(Math.PI / 2).scale(1, 1, 1.7),
      black,
      g,
      -0.4,
    );
    add(box(1.3, 0.45, 1.2), steel, g, 1.35);
    const label = add(
      new THREE.CircleGeometry(0.42, 32),
      std({ map: round(), roughness: 0.6 }),
      g,
      -0.7,
      0.475,
    );
    label.rotation.x = -Math.PI / 2;
  }

  // Wires, each with a little black sleeve at both ends
  const strands = wires.map((w) => {
    const m = std({ color: w.colour, roughness: 0.36 });
    const curve = new THREE.CatmullRomCurve3(w.points, false, 'centripetal');
    const mesh = add(new THREE.TubeGeometry(curve, w.points.length * 2, w.thick, 8), m, root);
    if (w.name !== 'power')
      for (const k of [0, 1]) {
        const way = curve.getTangentAt(k);
        const sleeve = box(0.25, 1.25, 0.25);
        sleeve.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(at(0, 1, 0), way));
        const p = curve.getPointAt(k ? 0.985 : 0.015);
        still.put(black, sleeve, p.x, p.y, p.z);
      }
    return { ...w, mesh, material: m };
  });
  still.done(root);

  // Hot glue along the seams
  {
    const glue = new THREE.MeshPhysicalMaterial({
      color: '#fbfaf5',
      roughness: 0.14,
      transparent: true,
      opacity: 0.55,
      clearcoat: 1,
    });
    const blobs: THREE.Matrix4[] = [];
    const q = new THREE.Quaternion();
    const seam = (a: THREE.Vector3, b: THREE.Vector3) => {
      const way = b.clone().sub(a);
      const n = Math.round(way.length() / 0.9);
      q.setFromUnitVectors(at(0, 1, 0), way.clone().normalize());
      for (let i = 0; i < n; i++) {
        const s = rnd(0.13, 0.27);
        const p = a.clone().addScaledVector(way, (i + rnd(-0.3, 0.3)) / n);
        p.add(at(rnd(-0.07, 0.07), rnd(-0.07, 0.07), rnd(-0.05, 0.07)));
        blobs.push(new THREE.Matrix4().compose(p, q, at(s, rnd(0.35, 0.8), s * rnd(0.7, 1.1))));
      }
    };
    const f = DEEP / 2;
    for (const [x, high] of [
      [-HALF, LEFT],
      [HALF, RIGHT],
    ]) {
      seam(at(x, 0.2, f), at(x, high - 0.4, f));
      seam(at(x * 0.982, 0.5, -f + 0.3), at(x * 0.982, high - 0.6, -f + 0.3));
      seam(at(x * 0.982, top, -f), at(x * 0.982, top, f));
      seam(at(x * 0.982, THICK, -f), at(x * 0.982, THICK, f));
    }
    seam(at(-HALF, top, -f + 0.25), at(HALF, top, -f + 0.25));
    seam(at(-HALF, THICK, -f + 0.25), at(HALF, THICK, -f + 0.25));
    seam(at(-HALF, FLOOR, f), at(HALF, FLOOR, f));
    seam(onLid(LID.long / 2 - 0.4, -0.2, -f), onLid(LID.long / 2 - 0.4, -0.2, f));
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), glue, blobs.length);
    blobs.forEach((m, i) => mesh.setMatrixAt(i, m));
    root.add(mesh);
  }

  const table = add(new THREE.PlaneGeometry(260, 260), wood(), scene);
  table.rotation.x = -Math.PI / 2;

  return { root, lid, screen, draw, glass: { mesh: glass }, buzzer, slot, strands };
}

function redBoard() {
  return paint(860, 600, (g, w, h) => {
    g.fillStyle = '#c0221e';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,150,120,0.35)';
    g.lineWidth = 3;
    for (let i = 0; i < 26; i++) {
      const x = rnd(0, w);
      const y = rnd(0, h);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + rnd(-120, 120), y);
      g.lineTo(x + rnd(-160, 160), y + rnd(-120, 120));
      g.stroke();
    }
    g.fillStyle = '#ffe9e2';
    g.font = '600 34px sans-serif';
    g.fillText('TFT 240xRGBx320', 40, h - 34);
  }).map;
}
function coil() {
  return paint(640, 640, (g, w, h) => {
    g.fillStyle = '#123f9c';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e7b75a';
    g.lineWidth = 9;
    for (let i = 0; i < 6; i++)
      g.strokeRect(34 + i * 21, 34 + i * 21, w - 68 - i * 42, h - 68 - i * 42);
  }).map;
}
function chip() {
  return paint(560, 1100, (g, w, h) => {
    g.fillStyle = '#16181b';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#d9a441';
    for (let i = 0; i < 19; i++)
      for (const x of [28, w - 28]) {
        g.beginPath();
        g.arc(x, 60 + i * 54.5, 15, 0, 7);
        g.fill();
      }
    g.fillStyle = '#e9e8e2';
    g.font = '500 21px sans-serif';
    for (let i = 0; i < 19; i++) {
      g.textAlign = 'left';
      g.fillText(`${[36, 39, 34, 35, 32, 33, 25, 26, 27, 14, 12, 13][i % 12]}`, 52, 67 + i * 54.5);
      g.textAlign = 'right';
      g.fillText(`${[23, 22, 1, 3, 21, 19, 18, 5, 17, 16, 4, 0][i % 12]}`, w - 52, 67 + i * 54.5);
    }
    g.fillStyle = '#c9ccce';
    for (const x of [130, w - 220]) g.fillRect(x, h - 130, 90, 70);
    g.fillStyle = '#0a0b0c';
    for (const x of [175, w - 175]) {
      g.beginPath();
      g.arc(x, h - 95, 22, 0, 7);
      g.fill();
    }
  }).map;
}
function canTop() {
  return paint(540, 720, (g, w, h) => {
    g.fillStyle = '#c9cbcd';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(60,62,66,0.5)';
    g.lineWidth = 5;
    g.strokeRect(16, 16, w - 32, h - 32);
    g.fillStyle = '#4b4e52';
    g.textAlign = 'center';
    g.font = '700 62px sans-serif';
    g.fillText('ESP32', w / 2, h * 0.44);
    g.font = '500 30px sans-serif';
    g.fillText('WROOM-32', w / 2, h * 0.52);
  }).map;
}
function round() {
  return paint(128, 128, (g, w, h) => {
    g.fillStyle = '#f4f3ef';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a2b2e';
    g.textAlign = 'center';
    g.font = '700 44px sans-serif';
    g.fillText('QC', w / 2, h / 2 + 16);
  }).map;
}
