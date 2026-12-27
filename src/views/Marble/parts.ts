import * as THREE from 'three';
import { box, rod, type Pile } from './kit';
import { R, type Letter } from './layout';
import type { Look } from './look';
import type { Piece } from './track';

// What the marbles roll on. Every part follows the points of its piece, so what you see is
// always where they go.

const MID = 3;
const FRONT = 4.7;
export const THICK = 1.15;

const slab = (shape: THREE.Shape, from: number, to: number, soft = 0.14) => {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: to - from - soft * 2,
    bevelEnabled: soft > 0,
    bevelSize: soft,
    bevelThickness: soft,
    bevelSegments: 2,
    curveSegments: 40,
  });
  g.translate(0, 0, from + soft);
  return g;
};

// A straight plank under a marble, with a low edge in front
export function plank(
  pile: Pile,
  a: THREE.Vector3,
  b: THREE.Vector3,
  paint: THREE.Material,
  wood: THREE.Material,
  { from = 0, till = 0 } = {},
) {
  const way = b.clone().sub(a);
  const long = way.length() - from - till;
  if (long < 0.3) return;
  const angle = Math.atan2(way.y, way.x);
  // Under the marble whichever way it goes
  const up = Math.cos(angle) < 0 ? -1 : 1;
  const mid = a
    .clone()
    .addScaledVector(way.normalize(), from + long / 2)
    .add(
      new THREE.Vector3(Math.sin(angle) * up, -Math.cos(angle) * up, 0).multiplyScalar(
        R + THICK / 2,
      ),
    );
  const turned = (g: THREE.BufferGeometry, lift: number, z: number) => {
    g.translate(0, lift * up, 0);
    g.rotateZ(angle);
    return g.translate(mid.x, mid.y, z);
  };
  pile.put(wood, turned(box(long, THICK, FRONT - 0.5), 0, (FRONT - 0.5) / 2));
  pile.put(paint, turned(box(long, THICK + 0.42, 0.5), 0.21, FRONT - 0.25));
}

// The bent strip that catches a marble going over an edge
export function bend(pile: Pile, piece: Piece, material: THREE.Material) {
  const { points } = piece;
  const n = points.length;
  const [first, last] = [points[0], points[n - 1]];
  const middle = points[n >> 1];
  const side = Math.sign(middle.x - (first.x + last.x) / 2) || 1;
  const edge = (gap: number) =>
    points.map((p, i) => {
      const way = points[Math.min(n - 1, i + 1)]
        .clone()
        .sub(points[Math.max(0, i - 1)])
        .normalize();
      const out = new THREE.Vector2(-way.y, way.x);
      if (out.x * side < 0) out.negate();
      return new THREE.Vector2(p.x + out.x * gap, p.y + out.y * gap);
    });
  const inner = edge(R + 0.12);
  const outer = edge(R + 0.72).reverse();
  pile.put(material, slab(new THREE.Shape([...inner, ...outer]), 0, FRONT, 0.08));
}

// A clear tube held by white rings
export function pipe(pile: Pile, piece: Piece, look: Look) {
  const curve = new THREE.CatmullRomCurve3(piece.points, false, 'centripetal');
  const n = Math.max(24, Math.round(piece.long * 1.2));
  pile.put(look.tube, new THREE.TubeGeometry(curve, n, R + 0.42, 20));
  const many = Math.max(2, Math.round(piece.long / 9));
  for (let i = 0; i < many; i++) {
    const { at, way } = piece.at(((i + 0.5) / many) * piece.long);
    const ring = new THREE.TorusGeometry(R + 0.5, 0.24, 10, 32);
    ring.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), way),
    );
    pile.put(look.coat.white, ring, at.x, at.y, at.z);
    const arm = rod(0.34, MID - R - 0.4, 12);
    arm.rotateX(Math.PI / 2);
    pile.put(look.coat.white, arm, at.x, at.y, (MID - R - 0.4) / 2);
  }
}

export const post = (r: number, from: number, to: number, n = 28) =>
  rod(r, to - from, n)
    .rotateX(Math.PI / 2)
    .translate(0, 0, (from + to) / 2);

const ring = (x: number, y: number, big: number, hole: number) => {
  const s = new THREE.Shape().absarc(x, y, big, 0, Math.PI * 2, false) as THREE.Shape;
  s.holes.push(new THREE.Path().absarc(x, y, hole, 0, Math.PI * 2, true) as THREE.Path);
  return s;
};
const poly = (points: [number, number][]) =>
  new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));

// One letter of his name, cut from thick wood
export function letter({ letter: c, x, y, half, stroke }: Letter) {
  const cap = (half * 14) / 9.4;
  const shapes: THREE.Shape[] = [];
  const stem = (at: number, high: number) =>
    poly([
      [at, y],
      [at + stroke, y],
      [at + stroke, y + high],
      [at, y + high],
    ]);
  if (c === 'O') shapes.push(ring(x + cap, y + cap, cap, cap - stroke));
  if (c === 'o' || c === 'a') shapes.push(ring(x + half, y + half, half, half - stroke));
  if (c === 'a') shapes.push(stem(x + half * 2 + 0.3 - stroke, half * 2));
  if (c === 'r') {
    shapes.push(stem(x, half * 2));
    // A quarter of a ring for its arm
    const [cx, cy] = [x + stroke * 0.5 + half * 0.74, y + half * 1.08];
    const [r, q] = [half * 0.92, half * 0.92 - stroke];
    const s = new THREE.Shape();
    s.absarc(cx, cy, r, Math.PI * 0.86, Math.PI * 0.2, true);
    s.absarc(cx, cy, q, Math.PI * 0.2, Math.PI * 0.86, false);
    shapes.push(s);
  }
  if (c === 'k') {
    shapes.push(stem(x, cap * 2));
    const s = stroke;
    const top = half * 2;
    shapes.push(
      poly([
        [x + s * 0.8, y + half * 0.72],
        [x + s * 0.8, y + half * 0.72 + s * 1.25],
        [x + half * 1.62 - s * 1.05, y + top],
        [x + half * 1.62 + s * 0.35, y + top],
      ]),
      poly([
        [x + s * 1.25, y + half * 1.05],
        [x + s * 1.25 + s * 0.95, y + half * 1.05 + s * 0.62],
        [x + half * 1.68 + s * 0.35, y],
        [x + half * 1.68 - s * 1.1, y],
      ]),
    );
  }
  return shapes.map((s) => slab(s, 0, FRONT + 0.5, 0.22));
}
export { slab };
