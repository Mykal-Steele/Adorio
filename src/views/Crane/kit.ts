import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

let seed = 7;
export const rnd = (from = 0, to = 1) => {
  seed = (seed * 16807) % 2147483647;
  return from + (seed / 2147483647) * (to - from);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};
// How far `t` is between two marks, from 0 to 1
export const part = (t: number, from: number, till: number) =>
  Math.min(1, Math.max(0, (t - from) / (till - from)));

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

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

export function paint(w: number, h: number, draw: Draw, colour = true) {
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

export const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);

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
export const rod = (r: number, h: number, n = 16, top = r) =>
  new THREE.CylinderGeometry(top, r, h, n);

// A rod between two points
export function bar(a: number[], b: number[], r: number, n = 10) {
  const from = new THREE.Vector3(...a);
  const way = new THREE.Vector3(...b).sub(from);
  const g = rod(r, way.length(), n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, way.clone().normalize()));
  g.translate(from.x + way.x / 2, from.y + way.y / 2, from.z + way.z / 2);
  return g;
}
const UP = new THREE.Vector3(0, 1, 0);

// Collects everything that never moves on its own and makes one mesh per material out of it
export class Pile {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  put(material: THREE.Material, geometry: THREE.BufferGeometry, x = 0, y = 0, z = 0) {
    geometry.translate(x, y, z);
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const list = this.parts.get(material);
    if (list) list.push(flat);
    else this.parts.set(material, [flat]);
    return this;
  }
  done(to: THREE.Object3D) {
    return [...this.parts].map(([material, list]) => add(mergeGeometries(list)!, material, to));
  }
}

// Folded steel. Lies in the xy plane from 0,0 and faces +z, with the painting stretched over it.
export function folded(long: number, high: number, deep = 0.07, pitch = 0.3) {
  const n = Math.round(long / pitch);
  const p = long / n;
  const turns: [number, number][] = [];
  for (let i = 0; i < n; i++)
    for (const [at, z] of [
      [0, 0],
      [0.13, deep],
      [0.5, deep],
      [0.63, 0],
    ] as const)
      turns.push([(i + at) * p, z]);
  turns.push([long, 0]);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i < turns.length - 1; i++) {
    const [x, z] = turns[i];
    const [u, w] = turns[i + 1];
    const d = Math.hypot(u - x, w - z);
    const nx = -(w - z) / d;
    const nz = (u - x) / d;
    for (const [a, b, y] of [
      [x, z, 0],
      [u, w, 0],
      [u, w, high],
      [x, z, 0],
      [u, w, high],
      [x, z, high],
    ]) {
      pos.push(a, y, b);
      nor.push(nx, 0, nz);
      uv.push(a / long, y / high);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export const COBALT = '#2456e6';
export const DEEP = '#173fae';
export const RED = '#e2371f';
export const CREAM = '#f4efe4';

function ply() {
  const { map } = paint(512, 512, (g, w, h) => {
    g.fillStyle = '#d9b27c';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      g.strokeStyle = `rgba(${rnd() > 0.5 ? '148,96,48' : '240,209,160'}, ${rnd(0.03, 0.12)})`;
      g.lineWidth = rnd(1, 5);
      const y = rnd(0, h);
      const a = rnd(4, 18);
      const f = rnd(0.004, 0.012);
      g.beginPath();
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * f * 2 + i) * a);
      g.stroke();
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

export function createKit() {
  return {
    blue: std({ color: COBALT, roughness: 0.5, metalness: 0.1 }),
    deep: std({ color: DEEP, roughness: 0.55, metalness: 0.1 }),
    red: std({ color: RED, roughness: 0.5, metalness: 0.05 }),
    dark: std({ color: '#25282d', roughness: 0.6 }),
    rubber: std({ color: '#1b1c1f', roughness: 0.9 }),
    steel: std({ color: '#b9bec4', roughness: 0.32, metalness: 0.75 }),
    cable: std({ color: '#33363b', roughness: 0.5, metalness: 0.4 }),
    cream: std({ color: CREAM, roughness: 0.7 }),
    white: std({ color: '#ffffff', roughness: 0.55, emissive: '#fff4e0', emissiveIntensity: 0.16 }),
    ply: std({ map: ply(), roughness: 0.75 }),
    wood: std({ color: '#c08a4e', roughness: 0.75 }),
    yellow: std({ color: '#f6b91d', roughness: 0.5 }),
    green: std({ color: '#1f9d63', roughness: 0.6 }),
    lamp: new THREE.MeshBasicMaterial({ color: '#fff0c4', toneMapped: false }),
  };
}
export type Kit = ReturnType<typeof createKit>;

// A flat picture facing +z, not lit, for screens
export function screen(
  to: THREE.Object3D,
  w: number,
  h: number,
  draw: Draw,
  px = 512,
  round = false,
) {
  const { map, redraw } = paint(px, Math.round((px * h) / w), draw);
  const mesh = new THREE.Mesh(
    round ? new THREE.CircleGeometry(w / 2, 48) : new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map, toneMapped: false }),
  );
  to.add(mesh);
  return { mesh, redraw };
}

// Paint on a surface. Lit like everything else, a hair above what it lies on.
export function decal(to: THREE.Object3D, w: number, h: number, draw: Draw, px = 512) {
  const { map, redraw } = paint(px, Math.round((px * h) / w), draw);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    std({
      map,
      transparent: true,
      roughness: 0.8,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  mesh.receiveShadow = true;
  to.add(mesh);
  return { mesh, redraw };
}
