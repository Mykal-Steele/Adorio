import * as THREE from 'three';

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export interface BagSize {
  w: number;
  h: number;
  bulge: number;
}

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
