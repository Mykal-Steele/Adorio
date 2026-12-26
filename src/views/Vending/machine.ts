import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cans, goods, type Can, type Good } from './goods';
import {
  canWrap,
  creases,
  fit,
  front,
  stickerBack,
  stickerFront,
  text,
  LABEL,
  STICKER,
  prizeSticker,
} from './labels';
import { type as faces } from './fonts';
import { sealedBag, type BagSize } from './packet';
import { box, drawn, standard, texture } from './street';

// The machine stands with its feet at 0 and its front at FRONT_Z
export const FRONT_Z = 0.75;
export const WINDOW = { left: -1.8, right: 0.85, bottom: 1.05, top: 4.32 };
export const MIDDLE = (WINDOW.left + WINDOW.right) / 2;
export const GLASS_Z = 0.715;
export const PITCH = 0.34;
export const SHELF: Record<string, number> = { A: 3.42, B: 2.5, C: 1.78, D: 1.1 };
export const PANEL_X = 1.4;
export const TRAY_X = -0.52;
const CREAM = '#f3f1ea';
const BLACK = '#14161a';

export const PACKET_W = 0.52;
export const PACKET_H = (PACKET_W * LABEL.h) / LABEL.w;
const sizes: Record<Good['kind'], BagSize> = {
  bag: { w: PACKET_W, h: PACKET_H, bulge: 0.085 },
  small: { w: PACKET_W * 0.8, h: PACKET_H * 0.8, bulge: 0.075 },
  box: { w: PACKET_W * 0.96, h: PACKET_H * 0.96, bulge: 0.17 },
};
export const CAN = { r: 0.145, h: 0.5 };
export const STICKER_SIZE = { w: 0.5, h: 0.7 };

export type Item = Good | Can | 'sticker';

export const bagSize = (good: Good) => sizes[good.kind];
export const heightOf = (item: Item) =>
  item === 'sticker' ? STICKER_SIZE.h : item.kind === 'can' ? CAN.h : sizes[item.kind].h;
export const depthOf = (item: Item) =>
  item === 'sticker'
    ? 0.006
    : item.kind === 'can'
      ? CAN.r * 2
      : item.kind === 'box'
        ? sizes.box.bulge
        : sizes[item.kind].bulge * 1.8;

export interface Skins {
  front: THREE.MeshStandardMaterial;
  back: THREE.MeshStandardMaterial;
  side: THREE.MeshStandardMaterial;
  // Lines are only readable up close once this has been drawn at full size
  sharp: boolean;
}

export interface Key {
  mesh: THREE.Mesh;
  pressed: number;
}

export interface Slot {
  item: Good | Can;
  x: number;
  y: number;
  packs: THREE.Group[];
  coil: THREE.Mesh;
  off: number;
  lift: number;
  over: number;
  wobble: number;
  wobbleV: number;
  turns: number;
}

// One loop of the coil, seen from the front, holds the packet up from behind
class Coil extends THREE.Curve<THREE.Vector3> {
  getPoint(t: number, out = new THREE.Vector3()) {
    const angle = t * Math.PI * 2 * 2.3 - 1.2;
    return out.set(Math.cos(angle) * 0.15, Math.sin(angle) * 0.15, -0.71 + t * 0.74);
  }
}

export class Machine {
  readonly group = new THREE.Group();
  readonly slots: Slot[] = [];
  readonly hits: THREE.Object3D[] = [];
  readonly keys: Record<string, Key> = {};
  readonly flap = new THREE.Group();
  readonly sticker: THREE.Group;
  readonly display: THREE.Mesh;
  private readonly skins = new Map<Item, Skins>();
  private readonly crumple = new THREE.CanvasTexture(creases());
  private readonly geometries: Record<Good['kind'], THREE.BufferGeometry>;
  private readonly canSide = new THREE.CylinderGeometry(
    CAN.r,
    CAN.r,
    0.43,
    44,
    1,
    true,
    -Math.PI / 2,
    Math.PI * 2,
  );
  private readonly canEnds: THREE.BufferGeometry[];
  private readonly steel: THREE.MeshStandardMaterial;
  private readonly screen = document.createElement('canvas');
  private readonly screenMap: THREE.CanvasTexture;
  private shown = '';

  constructor(
    private readonly env: THREE.Texture,
    private readonly phone: boolean,
  ) {
    this.steel = standard('#c9ced2', {
      metalness: 1,
      roughness: 0.28,
      envMap: env,
      envMapIntensity: 1.1,
    });
    this.geometries = {
      bag: sealedBag(sizes.bag),
      small: sealedBag(sizes.small),
      box: new THREE.BoxGeometry(sizes.box.w, sizes.box.h, sizes.box.bulge),
    };
    const lathe = (points: [number, number][], y: number) =>
      new THREE.LatheGeometry(
        points.map(([r, h]) => new THREE.Vector2(r, h + y)),
        36,
      );
    this.canEnds = [
      lathe(
        [
          [0, 0.012],
          [0.11, 0.012],
          [0.12, 0],
          [0.13, 0.006],
          [0.145, 0.035],
        ],
        -0.25,
      ),
      lathe(
        [
          [0.145, 0],
          [0.125, 0.03],
          [0.12, 0.036],
          [0.115, 0.026],
          [0, 0.026],
        ],
        0.215,
      ),
    ];
    this.screen.width = 640;
    this.screen.height = 230;
    this.screenMap = texture(this.screen);
    this.shell();
    this.sign();
    this.shelves();
    this.display = this.panel();
    this.sticker = this.make('sticker');
    this.sticker.position.set(PANEL_X, 1.32, FRONT_Z + 0.012);
    this.sticker.rotation.z = -0.05;
    this.sticker.scale.setScalar(1.18);
    this.group.add(this.sticker);
    this.tray();
    this.glass();
    this.prize();
  }

  // Stuck on by hand, the way these things are
  private prize() {
    const sticker = new THREE.Mesh(
      new THREE.CircleGeometry(0.235, 40),
      standard('#ffffff', { map: texture(prizeSticker()), roughness: 0.55 }),
    );
    sticker.position.set(-1.57, 0.6, FRONT_Z + 0.004);
    sticker.rotation.z = 0.14;
    sticker.userData = { prize: true };
    this.group.add(sticker);
    this.hits.push(sticker);
  }

  private shell() {
    // Enamel that has been wiped, bumped and rained on
    const wear = drawn(512, 512, (g) => {
      g.fillStyle = '#6a6a6a';
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 260; i++) {
        const x = (i * 197) % 512;
        const y = (i * 331) % 512;
        g.fillStyle = `rgba(${i % 3 ? 190 : 40},${i % 3 ? 190 : 40},${i % 3 ? 190 : 40},.10)`;
        g.fillRect(x, y, 1 + (i % 3), 30 + ((i * 53) % 170));
      }
      for (let i = 0; i < 40; i++) {
        g.strokeStyle = 'rgba(230,230,230,.28)';
        g.lineWidth = 1;
        g.beginPath();
        const x = (i * 149) % 512;
        const y = (i * 223) % 512;
        g.moveTo(x, y);
        g.lineTo(x + ((i * 31) % 60) - 30, y + ((i * 17) % 24));
        g.stroke();
      }
    });
    wear.colorSpace = THREE.NoColorSpace;
    wear.wrapS = wear.wrapT = THREE.RepeatWrapping;
    // The green and yellow of a Bangkok taxi
    const green = standard('#0b6b4c', {
      roughness: 0.62,
      metalness: 0.15,
      roughnessMap: wear,
      envMap: this.env,
      envMapIntensity: 0.5,
    });
    const dark = standard('#15181b', { roughness: 0.5 });
    const inside = standard('#aab3b7', { roughness: 0.7 });
    const bent = (w: number, h: number, d: number, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.035), green);
      mesh.position.set(x, y, z);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    };
    const wide = WINDOW.right - WINDOW.left;
    bent(0.15, 4.95, 1.5, -1.875, 2.575, 0);
    bent(1.1, 4.95, 1.5, 1.4, 2.575, 0);
    box(this.group, [3.8, 0.08, 1.46], green, [0, 5.02, 0]);
    box(this.group, [wide, 0.7, 1.4], green, [MIDDLE, 4.68, 0]);
    box(this.group, [wide, 0.2, 0.1], green, [MIDDLE, 0.95, FRONT_Z - 0.05]);
    box(this.group, [wide, 0.2, 1.5], green, [MIDDLE, 0.2, 0]);
    box(this.group, [0.52, 0.56, 0.1], green, [-1.56, 0.58, FRONT_Z - 0.05]);
    box(this.group, [0.62, 0.56, 0.1], green, [0.56, 0.58, FRONT_Z - 0.05]);
    box(this.group, [wide, 4.7, 0.06], inside, [MIDDLE, 2.5, -0.72]);
    box(this.group, [0.03, 3.3, 1.4], inside, [WINDOW.left, 2.68, 0]);
    box(this.group, [0.03, 3.3, 1.4], inside, [WINDOW.right + 0.01, 2.68, 0]);
    box(this.group, [wide, 0.05, 1], dark, [MIDDLE, 1, -0.2]);
    for (const x of [-1.6, 1.6]) box(this.group, [0.3, 0.12, 1.2], dark, [x, 0.05, 0]);
    box(this.group, [1.6, 0.03, 1.1], standard('#7d868b', { roughness: 0.4 }), [TRAY_X, 0.3, 0.15]);
    box(this.group, [1.6, 0.6, 0.03], dark, [TRAY_X, 0.6, -0.35]);

    const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.7, 1.75) });
    box(this.group, [2.5, 0.03, 0.05], led, [MIDDLE, WINDOW.top - 0.02, 0.62]);
    for (const x of [WINDOW.left + 0.035, WINDOW.right - 0.03])
      box(this.group, [0.025, 3.1, 0.025], led, [x, 2.7, 0.66]);

    // A frame round the window, screws and a lock, so the door reads as a door
    const steel = this.steel;
    const y = (WINDOW.top + WINDOW.bottom) / 2;
    const tall = WINDOW.top - WINDOW.bottom;
    for (const x of [WINDOW.left, WINDOW.right])
      box(this.group, [0.035, tall + 0.06, 0.03], steel, [x, y, FRONT_Z + 0.005]);
    for (const at of [WINDOW.bottom, WINDOW.top])
      box(this.group, [wide + 0.035, 0.035, 0.03], steel, [MIDDLE, at, FRONT_Z + 0.005]);
    const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 20), steel);
    lock.rotation.x = Math.PI / 2;
    lock.position.set(PANEL_X + 0.42, 2.45, FRONT_Z + 0.02);
    this.group.add(lock);
    box(this.group, [0.012, 0.05, 0.012], dark, [PANEL_X + 0.42, 2.45, FRONT_Z + 0.046]);
    for (const sx of [-1.86, 1.86])
      for (const sy of [0.25, 4.2]) {
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 12), steel);
        screw.rotation.x = Math.PI / 2;
        screw.position.set(sx, sy, FRONT_Z + 0.004);
        this.group.add(screw);
      }
    for (let i = 0; i < 5; i++)
      box(this.group, [0.62, 0.022, 0.012], dark, [PANEL_X, 0.36 + i * 0.062, FRONT_Z + 0.002]);

    const body = new THREE.Mesh(new THREE.BoxGeometry(3.9, 5, 1.46), new THREE.MeshBasicMaterial());
    body.visible = false;
    body.position.y = 2.5;
    body.userData = { body: true };
    this.group.add(body);
    this.hits.push(body);
  }

  private sign() {
    const phone = this.phone;
    const map = drawn(1560, 260, (g) => {
      g.fillStyle = '#ffc93a';
      g.fillRect(0, 0, 1560, 260);
      g.fillStyle = '#17130a';
      g.textBaseline = 'middle';
      fit(
        g,
        'Oakar Oo',
        54,
        134,
        phone ? 1040 : 690,
        phone ? 200 : 140,
        (s) => `400 ${s}px ${faces.dela}`,
        'left',
      );
      if (phone) return;
      g.textAlign = 'right';
      g.font = text(50);
      g.fillText('Backend developer, Bangkok', 1502, 100);
      g.fillText('Internship from June 2027', 1502, 168);
    });
    box(this.group, [3.8, 0.68, 0.12], standard('#15181b', { roughness: 0.5 }), [0, 4.68, FRONT_Z]);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(3.7, 0.617),
      new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.12, 1.1, 1.05) }),
    );
    face.position.set(0, 4.68, FRONT_Z + 0.066);
    this.group.add(face);
  }

  skin(item: Item): Skins {
    const known = this.skins.get(item);
    if (known) return known;
    // Behind the glass the names have to stay readable, so the shine waits for your hand
    const foil = { roughness: 0.55, metalness: 0.1, envMap: this.env, envMapIntensity: 0.25 };
    const paper = { roughness: 0.5, metalness: 0, envMap: this.env, envMapIntensity: 0.4 };
    const matt = item === 'sticker' || item.kind === 'box';
    const folds =
      item !== 'sticker' && (item.kind === 'bag' || item.kind === 'small')
        ? { bumpMap: this.crumple, bumpScale: 2.5 }
        : {};
    const scale = this.phone ? 0.4 : 0.55;
    const canvas =
      item === 'sticker'
        ? stickerFront(0.8)
        : item.kind === 'can'
          ? canWrap(item, 0.5)
          : front(item, scale);
    const map = texture(canvas);
    const color = item === 'sticker' ? STICKER.bg : item.bg;
    const skins: Skins = {
      front: standard('#ffffff', {
        ...(matt ? paper : foil),
        ...folds,
        map,
        emissive: '#ffffff',
        emissiveMap: map,
        emissiveIntensity: 0.12,
      }),
      back:
        item === 'sticker'
          ? standard('#ffffff', { ...paper, map: texture(stickerBack(0.8)) })
          : standard(color, { ...paper, ...folds, roughness: 0.85, envMapIntensity: 0.25 }),
      side: standard(item !== 'sticker' && item.kind === 'box' ? '#0a7cff' : color, paper),
      sharp: false,
    };
    this.skins.set(item, skins);
    return skins;
  }

  // Full size drawing, for something that's about to be held
  sharpen(item: Item) {
    const skins = this.skin(item);
    if (skins.sharp || item === 'sticker') return skins;
    skins.sharp = true;
    const map = texture(item.kind === 'can' ? canWrap(item, 1) : front(item, 1));
    skins.front.map?.dispose();
    skins.front.map = skins.front.emissiveMap = map;
    if (item.kind !== 'box') {
      skins.front.roughness = 0.34;
      skins.front.metalness = 0.25;
      skins.front.envMapIntensity = 0.55;
      skins.front.bumpScale = 5;
    }
    return skins;
  }

  make(item: Item) {
    const group = new THREE.Group();
    const { front: face, back, side } = this.skin(item);
    let shell: THREE.Mesh;
    if (item === 'sticker') {
      shell = new THREE.Mesh(new THREE.BoxGeometry(STICKER_SIZE.w, STICKER_SIZE.h, 0.006), [
        side,
        side,
        side,
        side,
        face,
        back,
      ]);
    } else if (item.kind === 'can') {
      shell = new THREE.Mesh(this.canSide, face);
      for (const end of this.canEnds) {
        const cap = new THREE.Mesh(end, this.steel);
        cap.castShadow = true;
        shell.add(cap);
      }
    } else {
      const flat = item.kind === 'box';
      shell = new THREE.Mesh(
        this.geometries[item.kind],
        flat ? [side, side, side, side, face, back] : [face, back],
      );
    }
    shell.castShadow = shell.receiveShadow = true;
    shell.userData = { product: group };
    group.add(shell);
    group.rotation.order = 'ZXY';
    group.userData = { item, shell };
    return group;
  }

  private shelves() {
    const inside = standard('#aab3b7', { roughness: 0.7 });
    const dark = standard('#15181b', { roughness: 0.5 });
    const wire = standard('#8b9298', {
      metalness: 1,
      roughness: 0.35,
      envMap: this.env,
      envMapIntensity: 0.9,
    });
    const coil = new THREE.TubeGeometry(new Coil(), 130, 0.01, 5);
    for (const row in SHELF) {
      box(this.group, [2.62, 0.035, 1], inside, [MIDDLE, SHELF[row], -0.2]).castShadow = true;
      box(this.group, [2.62, 0.1, 0.02], dark, [MIDDLE, SHELF[row] - 0.035, 0.3]);
    }
    for (const item of [...goods, ...cans]) {
      const row = SHELF[item.code[0]];
      const x = WINDOW.left + 0.33 + (Number(item.code[1]) - 1) * 0.663;
      const y = row + 0.02;
      const spiral = new THREE.Mesh(coil, wire);
      spiral.position.set(x, y + 0.17, 0);
      this.group.add(spiral);
      const slot: Slot = {
        item,
        x,
        y,
        packs: [],
        coil: spiral,
        off: 0,
        lift: 0,
        over: 0,
        wobble: 0,
        wobbleV: 0,
        turns: 0,
      };
      for (let i = 0; i < 3; i++) {
        const pack = this.make(item);
        this.group.add(pack);
        slot.packs.push(pack);
      }
      const code = drawn(200, 88, (g) => {
        g.fillStyle = CREAM;
        g.fillRect(0, 0, 200, 88);
        g.fillStyle = BLACK;
        g.font = text(74, 800);
        g.textAlign = 'center';
        g.fillText(item.code, 100, 70);
      });
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(0.2, 0.088),
        new THREE.MeshBasicMaterial({ map: code }),
      );
      plate.position.set(x, row - 0.035, 0.312);
      this.group.add(plate);
      const height = heightOf(item);
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, height + 0.16, 0.8),
        new THREE.MeshBasicMaterial(),
      );
      hit.visible = false;
      hit.position.set(x, y + height / 2 - 0.03, 0.1);
      hit.userData = { slot };
      this.group.add(hit);
      this.hits.push(hit);
      this.slots.push(slot);
      this.settle(slot);
    }
  }

  // Puts a row of packets where the coil has pushed them
  settle(slot: Slot, except: THREE.Group | null = null) {
    slot.packs.forEach((pack, i) => {
      if (pack === except) return;
      const lift = i ? 0 : slot.lift;
      pack.position.set(
        slot.x,
        slot.y + heightOf(slot.item) / 2 + lift * 0.035,
        0.02 + (slot.off - i) * PITCH + lift * 0.05,
      );
      pack.rotation.set(lift * 0.05 + slot.wobble * (i + 1) * 0.4, 0, 0);
    });
    slot.coil.rotation.z = -slot.turns * Math.PI * 2;
  }

  private panel() {
    const dark = standard('#15181b', { roughness: 0.5 });
    box(this.group, [0.92, 0.4, 0.04], dark, [PANEL_X, 3.98, FRONT_Z + 0.01]);
    const display = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.309),
      new THREE.MeshBasicMaterial({ map: this.screenMap }),
    );
    display.position.set(PANEL_X, 3.98, FRONT_Z + 0.032);
    display.userData = { display: true };
    this.group.add(display);
    this.hits.push(display);

    box(this.group, [0.74, 1.36, 0.02], dark, [PANEL_X, 3, FRONT_Z + 0.005]);
    const edge = standard('#8f9699');
    ['A1', 'B2', 'C3', 'D4'].forEach((pair, j) =>
      [...pair].forEach((letter, i) => {
        const map = drawn(160, 150, (g) => {
          g.fillStyle = '#d9dcda';
          g.fillRect(0, 0, 160, 150);
          g.fillStyle = BLACK;
          g.font = text(92, 800);
          g.textAlign = 'center';
          g.fillText(letter, 80, 108);
        });
        const face = standard('#ffffff', {
          map,
          emissive: '#ffffff',
          emissiveMap: map,
          emissiveIntensity: 0.22,
        });
        const mesh = box(
          this.group,
          [0.3, 0.28, 0.07],
          [edge, edge, edge, edge, face, edge],
          [PANEL_X - 0.175 + i * 0.35, 3.5 - j * 0.333, FRONT_Z + 0.045],
        );
        mesh.userData = { key: letter };
        this.keys[letter] = { mesh, pressed: 0 };
        this.hits.push(mesh);
      }),
    );
    const coin = box(this.group, [0.42, 0.3, 0.03], this.steel, [PANEL_X, 2.02, FRONT_Z + 0.01]);
    coin.userData = { coin: true };
    this.hits.push(coin);
    box(this.group, [0.2, 0.025, 0.012], dark, [PANEL_X, 2.05, FRONT_Z + 0.03]);
    return display;
  }

  say(line: string) {
    if (line === this.shown) return;
    this.shown = line;
    const g = this.screen.getContext('2d')!;
    const lines = line.split('\n');
    g.fillStyle = '#120b02';
    g.fillRect(0, 0, 640, 230);
    g.fillStyle = '#ffb33e';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = 92;
    const widest = () => Math.max(...lines.map((l) => g.measureText(l).width));
    g.font = text(size);
    while (widest() > 580 && size > 30) {
      size -= 4;
      g.font = text(size);
    }
    lines.forEach((l, i) => g.fillText(l, 320, 120 + (i - (lines.length - 1) / 2) * 92));
    this.screenMap.needsUpdate = true;
  }

  private tray() {
    this.flap.position.set(TRAY_X, 0.85, FRONT_Z + 0.005);
    const map = drawn(800, 280, (g) => {
      g.fillStyle = '#23282c';
      g.fillRect(0, 0, 800, 280);
      g.fillStyle = '#c3cacd';
      g.font = text(64);
      g.textAlign = 'center';
      g.fillText('Push', 400, 162);
    });
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.52, 0.025),
      standard('#ffffff', {
        map,
        transparent: true,
        opacity: 0.46,
        roughness: 0.2,
        envMap: this.env,
        envMapIntensity: 0.8,
      }),
    );
    door.position.y = -0.27;
    door.userData = { flap: true };
    this.flap.add(door);
    this.group.add(this.flap);
    this.hits.push(door);
  }

  private glass() {
    const map = drawn(512, 640, (g) => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 512, 640);
      for (const [x, width, alpha] of [
        [60, 90, 0.07],
        [175, 26, 0.06],
      ]) {
        g.fillStyle = `rgba(190,215,225,${alpha})`;
        g.beginPath();
        g.moveTo(x + 150, 0);
        g.lineTo(x + 150 + width, 0);
        g.lineTo(x + width - 60, 640);
        g.lineTo(x - 60, 640);
        g.fill();
      }
    });
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(WINDOW.right - WINDOW.left, WINDOW.top - WINDOW.bottom),
      new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        map,
      }),
    );
    pane.position.set(MIDDLE, (WINDOW.top + WINDOW.bottom) / 2, FRONT_Z - 0.02);
    this.group.add(pane);
  }
}
