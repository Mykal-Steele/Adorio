import * as THREE from 'three';
import { jagged, liftAt } from './tear';

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export interface BagSize {
  w: number;
  h: number;
  bulge: number;
}

// Where the tear runs, measured from the bottom of the packet
const TEAR = 0.885;

// The shape of a sealed foil bag. side is 1 for the front and -1 for the back, u and v run
// across and up.
function bagPoint({ w, h, bulge }: BagSize, side: number, u: number, v: number, zigzag: number) {
  const end = Math.min(v, 1 - v);
  const seam = clamp((end - 0.035) / 0.06, 0, 1);
  const across = Math.sin(Math.PI * u);
  let z = 0;
  if (seam > 0) {
    const up = Math.sin(Math.PI * clamp((v - 0.03) / 0.94, 0, 1));
    z = bulge * Math.pow(Math.max(across, 0), 0.55) * Math.pow(Math.max(up, 0), 0.5);
  }
  // Creases that run down from the seal, and a few soft dents
  z += seam * across * Math.sin(u * 58 + side * 2) * 0.006 * Math.exp(-(end - 0.04) * 16);
  z += seam * Math.sin(u * 7 + v * 9 * side + side) * 0.005;
  z += seam * across * Math.sin(u * 3.1 + 1) * Math.sin(v * 13 + side) * 0.004;
  return [
    side * (u - 0.5) * w * (1 - 0.05 * Math.sin(Math.PI * v)),
    (v - 0.5) * h + (end === 0 ? zigzag : 0),
    side * Math.max(z, 0.0015),
  ];
}

function sheet(nx: number, ny: number) {
  const index: number[] = [];
  const row = nx + 1;
  const count = row * (ny + 1);
  for (let s = 0; s < 2; s++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = s * count + j * row + i;
        const b = a + row;
        index.push(a, a + 1, b, a + 1, b + 1, b);
      }
  return index;
}

function twoSided(nx: number, ny: number) {
  const geometry = new THREE.BufferGeometry();
  const count = (nx + 1) * (ny + 1) * 2;
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(count * 3, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(count * 2, 2));
  const index = sheet(nx, ny);
  geometry.setIndex(index);
  geometry.addGroup(0, index.length / 2, 0);
  geometry.addGroup(index.length / 2, index.length / 2, 1);
  return geometry;
}

export function sealedBag(size: BagSize, nx = 26, ny = 30) {
  const geometry = twoSided(nx, ny);
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
  let n = 0;
  for (const side of [1, -1])
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const u = i / nx;
        const v = j / ny;
        const [x, y, z] = bagPoint(size, side, u, v, i % 2 ? 0.005 : -0.005);
        position.setXYZ(n, x, y, z);
        uv.setXY(n, u, v);
        n++;
      }
  geometry.computeVertexNormals();
  return geometry;
}

const NX = 26;
const BODY = 26;
const STRIP = 4;

// The same bag in two pieces, so the top can be torn off
export class TornBag extends THREE.Group {
  readonly strip: THREE.Mesh;
  private readonly body: THREE.Mesh;
  private torn = -1;

  constructor(
    private readonly size: BagSize,
    front: THREE.Material,
    back: THREE.Material,
    silver: THREE.Material,
  ) {
    super();
    const inside = [silver, silver];
    this.body = new THREE.Mesh(twoSided(NX, BODY), [front, back]);
    this.strip = new THREE.Mesh(twoSided(NX, STRIP), [front, back]);
    for (const mesh of [this.body, this.strip]) {
      // The inside of the bag is the same sheet seen from behind
      const lining = new THREE.Mesh(mesh.geometry, inside);
      lining.frustumCulled = mesh.frustumCulled = false;
      mesh.add(lining);
      this.add(mesh);
    }
    this.fill(this.body, BODY, (v, edge) => v * edge);
    this.fill(this.strip, STRIP, (v, edge) => edge + v * (1 - edge));
    this.tear(0);
  }

  private edge(i: number) {
    return TEAR + jagged(i) * 0.012;
  }

  private fill(mesh: THREE.Mesh, ny: number, at: (v: number, edge: number) => number) {
    const uv = mesh.geometry.getAttribute('uv') as THREE.BufferAttribute;
    let n = 0;
    for (const side of [1, -1])
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= NX; i++) {
          const across = side > 0 ? i : NX - i;
          uv.setXY(n, i / NX, at(j / ny, this.edge(across)));
          n++;
        }
  }

  // torn runs from 0 to 1, from the left of the packet to the right
  tear(torn: number) {
    if (torn === this.torn) return;
    this.torn = torn;
    const { size } = this;
    const body = this.body.geometry.getAttribute('position') as THREE.BufferAttribute;
    const strip = this.strip.geometry.getAttribute('position') as THREE.BufferAttribute;
    let n = 0;
    let m = 0;
    for (const side of [1, -1]) {
      const column = (i: number) => {
        const u = i / NX;
        const across = side > 0 ? u : 1 - u;
        const edge = this.edge(side > 0 ? i : NX - i);
        return { u, across, edge, zigzag: i % 2 ? 0.005 : -0.005 };
      };
      for (let j = 0; j <= BODY; j++)
        for (let i = 0; i <= NX; i++) {
          const { u, across, edge, zigzag } = column(i);
          const v = (j / BODY) * edge;
          const [x, y, z] = bagPoint(size, side, u, v, zigzag);
          // The mouth opens where the tear has passed
          const open = liftAt(across, torn) * Math.exp((v - edge) * 11) * Math.sin(Math.PI * u);
          body.setXYZ(n++, x, y - open * 0.012, z + side * open * size.w * 0.085);
        }
      for (let j = 0; j <= STRIP; j++)
        for (let i = 0; i <= NX; i++) {
          const { u, across, edge, zigzag } = column(i);
          const v = edge + (j / STRIP) * (1 - edge);
          const [x, y, z] = bagPoint(size, side, u, v, zigzag);
          const lift = liftAt(across, torn);
          if (!lift) {
            strip.setXYZ(m++, x, y, z);
            continue;
          }
          // The loose end curls up and towards you, around the point still attached
          const pivot = (torn - 0.5) * size.w;
          const away = (torn - across) * size.w;
          const radius = size.w * 0.62;
          const angle = Math.min(2.1, away / radius);
          strip.setXYZ(
            m++,
            pivot - Math.sin(angle) * radius,
            y + away * 0.22 * lift,
            z * Math.cos(angle) + (1 - Math.cos(angle)) * radius * 0.9,
          );
        }
    }
    body.needsUpdate = strip.needsUpdate = true;
    this.body.geometry.computeVertexNormals();
    this.strip.geometry.computeVertexNormals();
  }

  // Once it's off, only the bag is left
  dropStrip() {
    this.remove(this.strip);
  }

  dispose() {
    this.body.geometry.dispose();
    this.strip.geometry.dispose();
  }
}

// A carton with a lid. Same way of opening it as the bag.
export class LiddedBox extends THREE.Group {
  private readonly lid = new THREE.Group();

  constructor(
    { w, h, bulge: depth }: BagSize,
    front: THREE.Material,
    back: THREE.Material,
    side: THREE.Material,
    inside: THREE.Material,
  ) {
    super();
    const face = (
      fw: number,
      fh: number,
      outer: THREE.Material,
      place: (m: THREE.Object3D) => void,
    ) => {
      const both = new THREE.Group();
      const geometry = new THREE.PlaneGeometry(fw, fh);
      both.add(new THREE.Mesh(geometry, outer), new THREE.Mesh(geometry, inside));
      place(both);
      return both;
    };
    this.add(
      face(w, h, front, (m) => m.position.set(0, 0, depth / 2)),
      face(w, h, back, (m) => {
        m.position.set(0, 0, -depth / 2);
        m.rotation.y = Math.PI;
      }),
      face(depth, h, side, (m) => {
        m.position.set(w / 2, 0, 0);
        m.rotation.y = Math.PI / 2;
      }),
      face(depth, h, side, (m) => {
        m.position.set(-w / 2, 0, 0);
        m.rotation.y = -Math.PI / 2;
      }),
      face(w, depth, side, (m) => {
        m.position.set(0, -h / 2, 0);
        m.rotation.x = Math.PI / 2;
      }),
    );
    this.lid.position.set(0, h / 2, -depth / 2);
    this.lid.add(
      face(w, depth, side, (m) => {
        m.position.set(0, 0, depth / 2);
        m.rotation.x = -Math.PI / 2;
      }),
      face(w * 0.96, depth * 0.5, side, (m) => m.position.set(0, -depth * 0.25, depth - 0.002)),
    );
    this.add(this.lid);
  }

  tear(torn: number) {
    this.lid.rotation.x = -torn * 2.1;
  }

  dropStrip() {
    this.tear(1);
  }
}

export type Openable = TornBag | LiddedBox;
