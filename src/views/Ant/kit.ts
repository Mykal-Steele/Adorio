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
