import * as THREE from 'three';
import { type } from './fonts';
import { outOf, pulled, type Wall } from './rules';

// What everything on the table is made of: white fluted plastic sheet, hot glue, pencil,
// orange wire. The same things the check-in box was made of.

export const ORANGE = '#ff5a12';
export const THICK = 0.0625;
const FLUTES = 0.34;

let seed = 11;
export const rnd = (from = 0, to = 1) => {
  seed = (seed * 16807) % 2147483647;
  return from + (seed / 2147483647) * (to - from);
};

// A spring that can take a slow frame: long steps are split instead of cut short
export class Spring {
  value: number;
  to: number;
  speed = 0;
  constructor(
    value = 0,
    private stiff = 170,
    private damp = 15,
  ) {
    this.value = this.to = value;
  }
  step(dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.012));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.speed += ((this.to - this.value) * this.stiff - this.speed * this.damp) * h;
      this.value += this.speed * h;
    }
    return this.value;
  }
  set(value: number) {
    this.value = this.to = value;
    this.speed = 0;
  }
}

export class Spring3 {
  readonly at = new THREE.Vector3();
  private parts: Spring[];
  constructor(at: THREE.Vector3, stiff = 120, damp = 16) {
    this.at.copy(at);
    this.parts = [at.x, at.y, at.z].map((v) => new Spring(v, stiff, damp));
  }
  go(x: number, y: number, z: number) {
    [x, y, z].forEach((v, i) => (this.parts[i].to = v));
  }
  set(x: number, y: number, z: number) {
    [x, y, z].forEach((v, i) => this.parts[i].set(v));
    this.at.set(x, y, z);
  }
  step(dt: number) {
    const [x, y, z] = this.parts.map((p) => p.step(dt));
    return this.at.set(x, y, z);
  }
}

export function paint(
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  colour = true,
) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas);
  if (colour) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const redraw = () => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    draw(g, w, h);
    map.needsUpdate = true;
  };
  redraw();
  return { map, redraw };
}

function flutes() {
  // Eight ridges, as a normal map
  const { map } = paint(
    128,
    4,
    (g, w, h) => {
      for (let x = 0; x < w; x++) {
        const t = ((x / w) * 8) % 1;
        const slope = (t < 0.14 ? -1 : t > 0.86 ? 1 : 0) * 0.34;
        g.fillStyle = `rgb(${128 + slope * 127}, 128, ${128 + Math.sqrt(1 - slope * slope) * 127})`;
        g.fillRect(x, 0, 1, h);
      }
    },
    false,
  );
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1 / FLUTES, 1 / FLUTES);
  return map;
}

function tubes() {
  // The cut edge: a row of small square holes between two skins
  const { map } = paint(256, 32, (g, w, h) => {
    g.fillStyle = '#f3f2ee';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const x = i * 32;
      const shade = g.createLinearGradient(0, 0, 0, h);
      shade.addColorStop(0, '#8f8d88');
      shade.addColorStop(1, '#c4c2bc');
      g.fillStyle = shade;
      g.fillRect(x + 4, 6, 24, 20);
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1 / FLUTES, 1 / THICK);
  return map;
}

export interface Kit {
  skin: THREE.MeshStandardMaterial;
  edge: THREE.MeshStandardMaterial;
  plain: THREE.MeshStandardMaterial;
  glue: THREE.MeshStandardMaterial;
  orange: THREE.MeshStandardMaterial;
  black: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  tape: THREE.MeshStandardMaterial;
  coin: THREE.MeshStandardMaterial;
  red: THREE.MeshStandardMaterial;
}

export function createKit(): Kit {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const glow = { emissive: '#ffffff', emissiveIntensity: 0.045 };
  return {
    skin: std({
      color: '#f6f5f1',
      roughness: 0.5,
      normalMap: flutes(),
      normalScale: new THREE.Vector2(0.55, 0.55),
      ...glow,
    }),
    edge: std({ map: tubes(), roughness: 0.6, ...glow }),
    plain: std({ color: '#f6f5f1', roughness: 0.52, ...glow }),
    glue: std({
      color: '#ffffff',
      roughness: 0.12,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
    orange: std({ color: ORANGE, roughness: 0.42 }),
    black: std({ color: '#1c1b1b', roughness: 0.6 }),
    metal: std({ color: '#c9cbce', roughness: 0.28, metalness: 0.9 }),
    copper: std({ color: '#e39a5c', roughness: 0.35, metalness: 0.85 }),
    tape: std({ color: '#3a3a3d', roughness: 0.48 }),
    coin: std({ color: '#f0bf4c', roughness: 0.36, metalness: 0.35 }),
    red: std({ color: '#c4151c', roughness: 0.4 }),
  };
}

export function add(
  geometry: THREE.BufferGeometry,
  material: THREE.Material | THREE.Material[],
  to: THREE.Object3D,
  x = 0,
  y = 0,
  z = 0,
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  to.add(mesh);
  return mesh;
}

export function group(to: THREE.Object3D, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  to.add(g);
  return g;
}

export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const rod = (r: number, h: number, n = 24, top = r) =>
  new THREE.CylinderGeometry(top, r, h, n);

// A piece cut from the sheet, standing in the xy plane. Nobody here cuts perfectly straight.
export function sheet(points: [number, number][], holes: [number, number][][] = [], off = 0.012) {
  const cut = (list: [number, number][]) =>
    list.map(([x, y]) => new THREE.Vector2(x + rnd(-off, off), y + rnd(-off, off)));
  const shape = new THREE.Shape(cut(points));
  for (const hole of holes) shape.holes.push(new THREE.Path(cut(hole)));
  return new THREE.ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: false });
}

export const rect = (w: number, h: number, x = 0, y = 0): [number, number][] => [
  [x - w / 2, y - h / 2],
  [x + w / 2, y - h / 2],
  [x + w / 2, y + h / 2],
  [x - w / 2, y + h / 2],
];

export function panel(
  kit: Kit,
  to: THREE.Object3D,
  points: [number, number][],
  holes?: [number, number][][],
) {
  const mesh = add(sheet(points, holes), [kit.skin, kit.edge], to);
  return mesh;
}

// Hot glue along a line, thick in some places and stringy in others
export function bead(kit: Kit, to: THREE.Object3D, a: number[], b: number[], r = 0.035) {
  const from = new THREE.Vector3(...a);
  const till = new THREE.Vector3(...b);
  const long = from.distanceTo(till);
  const steps = Math.max(6, Math.round(long * 14));
  const ring = 6;
  const geometry = new THREE.TubeGeometry(new THREE.LineCurve3(from, till), steps, r, ring, false);
  const at = geometry.attributes.position as THREE.BufferAttribute;
  const p = new THREE.Vector3();
  const mid = new THREE.Vector3();
  let fat = 1;
  for (let i = 0; i <= steps; i++) {
    fat += (rnd(0.35, 1.75) - fat) * 0.55;
    mid.lerpVectors(from, till, i / steps);
    for (let j = 0; j <= ring; j++) {
      const k = i * (ring + 1) + j;
      p.fromBufferAttribute(at, k).sub(mid).multiplyScalar(fat).add(mid);
      at.setXYZ(k, p.x, p.y, p.z);
    }
  }
  geometry.computeVertexNormals();
  const mesh = add(geometry, kit.glue, to);
  mesh.castShadow = false;
  return mesh;
}

// A box glued together from sheets, standing on the table, with its middle at the bottom
export function crate(
  kit: Kit,
  to: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  { open = false, lid = true } = {},
) {
  const g = group(to);
  const T = THICK;
  if (!open) panel(kit, g, rect(w, h, 0, h / 2)).position.z = d / 2 - T;
  panel(kit, g, rect(w, h, 0, h / 2)).position.z = -d / 2;
  for (const side of [-1, 1]) {
    const wall = panel(kit, g, rect(d - T * 2, h, 0, h / 2));
    wall.rotation.y = Math.PI / 2;
    wall.position.x = side > 0 ? w / 2 - T : -w / 2;
  }
  if (lid) {
    const top = panel(kit, g, rect(w + 0.05, d + 0.05));
    top.rotation.x = -Math.PI / 2;
    top.position.y = h;
  }
  const x = w / 2;
  const z = d / 2;
  for (const side of [-1, 1]) {
    bead(kit, g, [side * x, 0.02, z], [side * x, h, z]);
    bead(kit, g, [side * x, h, -z], [side * x, h, z], 0.028);
  }
  bead(kit, g, [-x, h, z], [x, h, z]);
  return g;
}

// Pencil writing on the plastic. Returns a flat piece facing +z.
export function pencil(
  to: THREE.Object3D,
  text: string,
  size: number,
  { colour = '#55555c', align = 'left' as CanvasTextAlign, tilt = rnd(-0.03, 0.03) } = {},
) {
  const lines = text.split('\n');
  const S = 88;
  const measure = document.createElement('canvas').getContext('2d')!;
  measure.font = `${S}px ${type.pencil}`;
  const wide = Math.ceil(Math.max(...lines.map((l) => measure.measureText(l).width))) + 16;
  const { map } = paint(wide, lines.length * S * 0.9 + 26, (g, w, h) => {
    g.font = `${S}px ${type.pencil}`;
    g.fillStyle = colour;
    g.textAlign = align;
    lines.forEach((line, i) => {
      const x = align === 'left' ? 6 : w / 2;
      g.globalAlpha = 0.9;
      g.fillText(line, x, S * 0.78 + i * S * 0.9);
      g.globalAlpha = 0.5;
      g.fillText(line, x + 1.2, S * 0.78 + i * S * 0.9 + 0.6);
    });
    // The point skips over the ridges
    g.globalAlpha = 0.28;
    g.globalCompositeOperation = 'destination-out';
    for (let x = 0; x < w; x += 9) g.fillRect(x, 0, 2, h);
    g.globalCompositeOperation = 'source-over';
  });
  const k = size / S;
  const w = wide * k;
  const h = (lines.length * S * 0.9 + 26) * k;
  const geometry = new THREE.PlaneGeometry(w, h);
  if (align === 'left') geometry.translate(w / 2, 0, 0);
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      map,
      transparent: true,
      roughness: 0.75,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  mesh.receiveShadow = true;
  mesh.rotation.z = tilt;
  to.add(mesh);
  return mesh;
}

// A roll of tape, lying down
export function tapeRoll(kit: Kit, to: THREE.Object3D, r: number) {
  const wall = [
    [r * 0.62, 0],
    [r, 0],
    [r, r * 0.62],
    [r * 0.62, r * 0.62],
    [r * 0.62, 0],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  add(new THREE.LatheGeometry(wall, 40), kit.tape, to);
  const core = add(
    new THREE.CylinderGeometry(r * 0.615, r * 0.615, r * 0.63, 40, 1, true),
    new THREE.MeshStandardMaterial({ color: '#c9a77c', roughness: 0.8, side: THREE.DoubleSide }),
    to,
  );
  core.position.y = r * 0.315;
}

// A lit screen. `draw` gets called again whenever `redraw` is.
export function screen(
  to: THREE.Object3D,
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  px = 512,
) {
  const { map, redraw } = paint(px, Math.round((px * h) / w), draw);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map, toneMapped: false }),
  );
  to.add(mesh);
  return { mesh, redraw };
}

const POINTS = 26;
const RING = 9;
const FINE = 3;
const UP = new THREE.Vector3(0, 1, 0);

// After this many frames a cable starts to wind down, and after this many it sleeps
const SLOWS = 50;
const ASLEEP = 105;

// A cable you can cut and tape. Points held together by distance, lying on the table.
export class Cable {
  private p: THREE.Vector3[] = [];
  private o: THREE.Vector3[] = [];
  private rest: number;
  private full: number;
  private n = (POINTS - 1) * FINE + 1;
  private geometry = new THREE.BufferGeometry();
  private pos: Float32Array;
  private nor: Float32Array;
  private ends: THREE.Group[];
  private tapes: { mesh: THREE.Group; at: number }[] = [];
  private smooth: THREE.Vector3[];
  private last: THREE.Vector3[];
  // Frames since something last moved it. It winds down and then sleeps until it's touched again.
  private age = ASLEEP;
  private held: { at: number; x: number; z: number } | null = null;
  cutAt = -1;
  readonly mesh: THREE.Mesh;

  constructor(
    private kit: Kit,
    private to: THREE.Object3D,
    readonly a: THREE.Vector3,
    readonly b: THREE.Vector3,
    long: number,
    private r: number,
    sag = new THREE.Vector3(0, -0.1, 0.6),
    material?: THREE.Material,
    private walls: readonly Wall[] = [],
  ) {
    this.full = this.rest = long / (POINTS - 1);
    for (let i = 0; i < POINTS; i++) {
      const t = i / (POINTS - 1);
      const v = new THREE.Vector3()
        .lerpVectors(a, b, t)
        .addScaledVector(sag, Math.sin(t * Math.PI));
      this.p.push(v);
      this.o.push(v.clone());
    }
    this.smooth = this.p.map((v) => v.clone());
    this.last = this.p.map((v) => v.clone());
    this.pos = new Float32Array(this.n * RING * 3);
    this.nor = new Float32Array(this.n * RING * 3);
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geometry.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3));
    this.index();
    this.mesh = add(this.geometry, material ?? kit.orange, to);
    this.mesh.frustumCulled = false;
    this.ends = [0, 1].map(() => {
      const end = group(to);
      for (let i = 0; i < 6; i++) {
        const strand = add(
          rod(r * 0.14, r * 2.6, 5),
          kit.copper,
          end,
          i ? Math.cos(i) * r * 0.5 : 0,
          r,
          i ? Math.sin(i) * r * 0.5 : 0,
        );
        strand.rotation.set(rnd(-0.35, 0.35), 0, rnd(-0.35, 0.35));
      }
      end.visible = false;
      return end;
    });
    this.settle();
  }

  settle() {
    for (let k = 0; k < 220; k++) this.solve(1 / 60);
    this.age = ASLEEP;
    this.draw();
  }

  point(t: number, out: THREE.Vector3) {
    return out.copy(this.p[Math.round(t * (POINTS - 1))]);
  }

  private index() {
    const list: number[] = [];
    for (let i = 0; i < this.n - 1; i++) {
      if (this.cutAt >= 0 && i >= this.cutAt * FINE && i < (this.cutAt + 1) * FINE) continue;
      for (let j = 0; j < RING; j++) {
        const k = i * RING + j;
        const l = i * RING + ((j + 1) % RING);
        list.push(k, k + RING, l, l, k + RING, l + RING);
      }
    }
    this.geometry.setIndex(list);
  }

  // Held somewhere along it by a hand. Says where it broke when that was too much.
  pull(x: number, z: number): number | null {
    const fresh = !this.held;
    if (!this.held) {
      let near = 9;
      this.p.forEach((v, i) => {
        const away = Math.hypot(v.x - x, v.z - z);
        if (i < 3 || i > POINTS - 4 || away > near) return;
        near = away;
        this.held = { at: i, x, z };
      });
    }
    const { held } = this;
    if (!held) return null;
    const { x: wasX, z: wasZ } = held;
    const { a, b, full } = this;
    const to = pulled(
      { x: a.x, z: a.z, long: held.at * full * 1.04 },
      { x: b.x, z: b.z, long: (POINTS - 1 - held.at) * full * 1.04 },
      x,
      z,
    );
    held.x = to.x;
    held.z = to.z;
    // A hand that holds still lets the rest of it come to rest too
    if (fresh || Math.hypot(to.x - wasX, to.z - wasZ) > 0.004) this.age = 0;
    return to.snap ? Math.min(POINTS - 9, Math.max(7, held.at)) : null;
  }

  letGo() {
    this.held = null;
    this.age = 0;
  }

  cut(at: number, calm: boolean) {
    this.held = null;
    this.cutAt = at;
    this.index();
    this.age = 0;
    if (calm) return this.settle();
    const { p, o } = this;
    const way = p[at + 1].clone().sub(p[at]).normalize();
    for (let j = 0; j < 7; j++) {
      const f = (1 - j / 7) * 0.06;
      if (p[at - j]) o[at - j].copy(p[at - j]).addScaledVector(way, f).y -= f;
      if (p[at + 1 + j]) o[at + 1 + j].copy(p[at + 1 + j]).addScaledVector(way, -f).y -= f;
    }
  }

  mend(calm: boolean) {
    const at = this.cutAt;
    if (at < 0) return;
    this.cutAt = -1;
    this.index();
    this.age = 0;
    const mesh = group(this.to);
    for (let k = -2; k < 3; k++)
      add(
        rod(this.r * rnd(1.25, 1.55), this.r * 1.5, 12),
        this.kit.tape,
        mesh,
        0,
        k * this.r * 1.05,
        0,
      ).rotation.z = rnd(-0.16, 0.16);
    this.tapes.push({ mesh, at });
    if (this.tapes.length > 4) this.to.remove(this.tapes.shift()!.mesh);
    if (calm) this.settle();
  }

  private solve(dt: number) {
    const { p, o, cutAt: c, r } = this;
    this.rest += (this.full * (c < 0 ? 1 : 0.72) - this.rest) * 0.12;
    for (let i = 1; i < POINTS - 1; i++) {
      const v = p[i];
      const q = o[i];
      const { x, y, z } = v;
      const f = y <= r + 0.004 ? 0.8 : 0.975;
      v.x += (x - q.x) * f;
      v.y += (y - q.y) * 0.975 - 9 * dt * dt;
      v.z += (z - q.z) * f;
      q.set(x, y, z);
    }
    for (let k = 0; k < 12; k++) {
      p[0].copy(this.a);
      p[POINTS - 1].copy(this.b);
      for (let i = 0; i < POINTS - 1; i++) {
        if (i === c) continue;
        const u = p[i];
        const v = p[i + 1];
        t1.subVectors(v, u);
        const d = t1.length() || 1e-4;
        const f = (d - this.rest) / d;
        const share = i === 0 ? 0 : i === POINTS - 2 ? 1 : 0.5;
        u.addScaledVector(t1, f * share);
        v.addScaledVector(t1, -f * (1 - share));
      }
      if (this.held) {
        const v = p[this.held.at];
        v.x += (this.held.x - v.x) * 0.5;
        v.y = Math.max(v.y, r * 3);
        v.z += (this.held.z - v.z) * 0.5;
      }
      for (let i = 1; i < POINTS - 1; i++) {
        if (i !== c && i !== c + 1) {
          t1.addVectors(p[i - 1], p[i + 1])
            .multiplyScalar(0.5)
            .sub(p[i]);
          p[i].addScaledVector(t1, c < 0 ? 0.25 : 0.1);
        }
        if (p[i].y < r) p[i].y = r;
        if (this.walls.length) [p[i].x, p[i].z] = outOf(this.walls, p[i].x, p[i].z, r * 1.2);
      }
    }
  }

  // Lying still costs nothing
  step(moved = false) {
    if (moved) this.age = 0;
    if (this.age >= ASLEEP) return;
    this.age++;
    this.p.forEach((v, i) => this.last[i].copy(v));
    this.solve(1 / 60);
    // The last part of every move gets smaller and smaller until there's nothing left of it
    const go = Math.min(1, (ASLEEP - this.age) / (ASLEEP - SLOWS));
    if (go < 1)
      this.p.forEach((v, i) => {
        v.lerpVectors(this.last[i], v, go);
        this.o[i].copy(this.last[i]);
      });
    this.draw();
  }

  private draw() {
    const { pos, nor, n, r, cutAt: c, p, smooth: q } = this;
    p.forEach((v, i) => q[i].copy(v));
    for (let k = 0; k < 3; k++) {
      t1.copy(q[0]);
      for (let i = 1; i < POINTS - 1; i++) {
        t2.copy(q[i]);
        if (i !== c && i !== c + 1)
          q[i]
            .multiplyScalar(0.5)
            .addScaledVector(t1, 0.25)
            .addScaledVector(q[i + 1], 0.25);
        t1.copy(t2);
      }
    }
    for (let i = 0; i < n; i++) {
      const f = i / FINE;
      const k = Math.min(POINTS - 2, Math.floor(f));
      const t = f - k;
      const b = q[k];
      const d = q[k + 1];
      const a = k === 0 || k - 1 === c ? b : q[k - 1];
      const e = k === POINTS - 2 || k + 1 === c ? d : q[k + 2];
      for (const x of ['x', 'y', 'z'] as const) {
        const [A, B, C, D] = [a[x], b[x], d[x], e[x]];
        const two = 2 * A - 5 * B + 4 * C - D;
        const three = 3 * B - A - 3 * C + D;
        P[x] = 0.5 * (2 * B + (C - A) * t + two * t * t + three * t * t * t);
        V[x] = 0.5 * (C - A + 2 * two * t + 3 * three * t * t);
      }
      V.normalize();
      W.set(0, 0, 1);
      if (Math.abs(V.z) > 0.92) W.set(0, 1, 0);
      S.crossVectors(V, W).normalize();
      W.crossVectors(S, V);
      for (let j = 0; j < RING; j++) {
        const h = (j / RING) * Math.PI * 2;
        const cos = Math.cos(h);
        const sin = Math.sin(h);
        const m = (i * RING + j) * 3;
        for (let axis = 0; axis < 3; axis++) {
          const key = (['x', 'y', 'z'] as const)[axis];
          const normal = S[key] * cos + W[key] * sin;
          nor[m + axis] = normal;
          pos[m + axis] = P[key] + normal * r;
        }
      }
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.normal.needsUpdate = true;
    this.ends.forEach((end, side) => {
      end.visible = c >= 0;
      if (c < 0) return;
      const i = c + side;
      end.position.copy(p[i]);
      t1.subVectors(p[i], p[side ? i + 1 : i - 1]).normalize();
      end.quaternion.setFromUnitVectors(UP, t1);
    });
    for (const { mesh, at } of this.tapes) {
      mesh.visible = at !== c;
      mesh.position.addVectors(p[at], p[at + 1]).multiplyScalar(0.5);
      t1.subVectors(p[at + 1], p[at]).normalize();
      mesh.quaternion.setFromUnitVectors(UP, t1);
    }
  }
}

const t1 = new THREE.Vector3();
const t2 = new THREE.Vector3();
const P = new THREE.Vector3();
const V = new THREE.Vector3();
const W = new THREE.Vector3();
const S = new THREE.Vector3();
