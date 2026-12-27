// The check-in box, measured from the photos: two boxes on top of each other, the upper one a little wider,
// with a slanted lid. The front is the low side.
import type { P } from '../draw/ink';
import { C, lay, type Sheet } from '../draw/sheet';
import { between, ring, type Look, type V } from '../draw/space';

const D = 1.05;
const step = 0.03;
const floor = 0.5;
const front = 0.88;
const back = 1.2;

export type Place = (p: V) => V;

// Puts a thing somewhere, turned round itself (degrees) and leaning to its right
export const place =
  (
    { x = 0, y = 0, z = 0, turn = 0, lean = 0, size = 1 } = {},
    middle: V = [0.5, 0, D / 2],
  ): Place =>
  ([a, b, c]) => {
    const r = (turn * Math.PI) / 180;
    const l = (lean * Math.PI) / 180;
    const [u, v, w] = [(a - middle[0]) * size, (b - middle[1]) * size, (c - middle[2]) * size];
    const [u2, v2] = [u * Math.cos(l) + v * Math.sin(l), -u * Math.sin(l) + v * Math.cos(l)];
    return [x + u2 * Math.cos(r) + w * Math.sin(r), y + v2, z - u2 * Math.sin(r) + w * Math.cos(r)];
  };

const area = (p: P[]) =>
  p.reduce((sum, [x, y], i) => {
    const [a, b] = p[(i + 1) % p.length];
    return sum + x * b - a * y;
  }, 0);

// Hot glue: one fat uneven bead along a joint
export function bead(s: Sheet, a: P, b: P, r: number, line: string, seed = 0) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [nx, ny] = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
  const n = Math.max(4, Math.round(long / (r * 1.7)));
  const side = (sign: number) =>
    Array.from({ length: n + 1 }, (_, i): P => {
      const t = i / n;
      const thick = r * (0.45 + 0.75 * Math.abs(Math.sin(i * 2.4 + seed * 1.7 + sign)));
      const end = i === 0 || i === n ? 0.5 : 1;
      return [
        a[0] + (b[0] - a[0]) * t + nx * thick * sign * end,
        a[1] + (b[1] - a[1]) * t + ny * thick * sign * end,
      ];
    });
  const shape = [...side(1), ...side(-1).reverse()];
  s.round(shape, C.white).loop(shape, { w: r * 0.42, c: line });
}

export interface BoxLook {
  // The side that's left open to show the inside
  open?: boolean;
  screen?: (s: Sheet, corners: P[]) => void;
  sign?: boolean;
  pencil?: boolean;
  glue?: boolean;
  tones?: { lid: string; front: string; side: string; line: string };
  w?: number;
  inside?: (s: Sheet, at: Look) => void;
}

export function box(s: Sheet, look: Look, where: Place, o: BoxLook = {}) {
  const { tones = { lid: C.white, front: C.shade, side: C.shade, line: C.ink }, w = 8 } = o;
  const at = (x: number, y: number, z: number) => look(where([x, y, z]));
  const quad = (...p: V[]) => p.map((v) => at(...v));
  const line = { c: tones.line };
  const slope = (z: number) => front + ((back - front) * z) / D;
  // A point on the lid, u to the right, v from the front to the back
  const lid = (u: number, v: number): P => at(u, slope(v * D) + 0.012, v * D);

  const lowFront = quad(
    [step, 0, step],
    [step, floor, step],
    [1 - step, floor, step],
    [1 - step, 0, step],
  );
  const topFront = quad([0, floor, 0], [0, front, 0], [1, front, 0], [1, floor, 0]);

  for (const x of [0, 1]) {
    const inner = x ? 1 - step : step;
    const low = quad(
      [inner, 0, step],
      [inner, 0, D - step],
      [inner, floor, D - step],
      [inner, floor, step],
    );
    const top = quad([x, floor, 0], [x, floor, D], [x, back, D], [x, front, 0]);
    const seen = x ? area(top) < 0 : area(top) > 0;
    if (!seen) continue;
    if (!x && o.open) {
      for (const part of [low, top]) s.fill(part, C.ink);
      s.clip(low, () => {
        s.fill(
          quad([step, 0.01, step], [1 - step, 0.01, step], [1 - step, 0.01, D], [step, 0.01, D]),
          tones.side,
        );
        s.fill(
          quad(
            [1 - step, 0, step],
            [1 - step, 0, D],
            [1 - step, floor, D],
            [1 - step, floor, step],
          ),
          C.dusk,
        );
      });
      s.clip(top, () => {
        s.fill(quad([1, floor, 0], [1, floor, D], [1, back, D], [1, front, 0]), C.dusk);
        s.fill(quad([0, floor, 0], [1, floor, 0], [1, floor, D], [0, floor, D]), tones.side);
        s.line([at(1, floor, 0), at(1, floor, D)], { w: w * 0.5, ...line });
        o.inside?.(s, (p) => at(...p));
      });
    } else {
      s.fill(low, tones.side).fill(top, tones.side);
      if (x) {
        // The little door for the power bank
        const door = quad(
          [inner, 0.06, 0.12],
          [inner, 0.06, 0.48],
          [inner, 0.36, 0.48],
          [inner, 0.36, 0.12],
        );
        s.edges(door, { w: w * 0.6, ...line });
      }
    }
    s.edges(low, { w, ...line }).edges(top, { w, ...line });
  }

  s.fill(lowFront, tones.front).fill(topFront, tones.front);
  // The step throws a hard shadow
  s.fill(
    quad(
      [step, floor, step],
      [1 - step, floor, step],
      [1 - step, floor - 0.06, step],
      [step, floor - 0.09, step],
    ),
    tones.line,
  );
  s.edges(lowFront, { w, ...line }).edges(topFront, { w, ...line });

  const over = 0.025;
  const plate = [
    lid(-over, -over),
    lid(1 + over, -over),
    lid(1 + over, 1 + over),
    lid(-over, 1 + over),
  ];
  // The lid is a sheet with a cut edge: a row of tiny square tubes
  const down = (u: number, v: number): P => at(u, slope(v * D) - 0.035, v * D);
  const rim = [lid(-over, -over), lid(1 + over, -over), down(1 + over, -over), down(-over, -over)];
  const rimSide = [
    lid(-over, -over),
    lid(-over, 1 + over),
    down(-over, 1 + over),
    down(-over, -over),
  ];
  const rimRight = [
    lid(1 + over, -over),
    lid(1 + over, 1 + over),
    down(1 + over, 1 + over),
    down(1 + over, -over),
  ];
  const leftSeen = area(rimSide) < 0;
  s.fill(rim, C.white).fill(leftSeen ? rimSide : rimRight, C.white);
  const tubes = 30;
  for (let i = 0; i <= tubes; i++) {
    const u = -over + ((1 + 2 * over) * i) / tubes;
    s.line([lid(u, -over), down(u, -over)], { w: w * 0.3, ...line });
    if (leftSeen) s.line([lid(-over, u), down(-over, u)], { w: w * 0.3, ...line });
    else s.line([lid(1 + over, u), down(1 + over, u)], { w: w * 0.3, ...line });
  }
  s.edges(rim, { w: w * 0.6, ...line }).edges(leftSeen ? rimSide : rimRight, {
    w: w * 0.6,
    ...line,
  });

  s.fill(plate, tones.lid);
  for (let i = 1; i < 26; i++) {
    const v = i / 26;
    s.line([lid(0.01 + (i % 3) * 0.03, v), lid(0.99 - (i % 4) * 0.03, v)], {
      w: w * 0.22,
      c: C.shade,
    });
  }
  s.edges(plate, { w: w * 1.1, ...line });

  // The screen, in its hand-cut hole
  const sx = [0.33, 0.7];
  const sy = [0.5, 0.83];
  const screen = [lid(sx[0], sy[1]), lid(sx[1], sy[1]), lid(sx[1], sy[0]), lid(sx[0], sy[0])];
  if (o.pencil) {
    const p = { w: w * 0.28, c: C.dusk };
    const [a, b, c, d] = [sx[0] - 0.02, sx[1] + 0.02, sy[0] - 0.03, sy[1] + 0.03];
    s.line([lid(a - 0.05, c), lid(b + 0.05, c)], p).line([lid(a - 0.05, d), lid(b + 0.05, d)], p);
    s.line([lid(a, c - 0.05), lid(a, d + 0.05)], p).line([lid(b, c - 0.05), lid(b, d + 0.05)], p);
    const write = (t: string, u: number, v: number, size: number) =>
      s.words(t, [0, 0], 100, {
        c: C.dusk,
        matrix: lay(lid(u, v), lid(u + size, v), lid(u, v - size), 100),
      });
    write('slanted', 0.735, 0.6, 0.075);
    write('C² = a² + b²', 0.6, 0.905, 0.055);
  }
  s.fill(screen, C.ink);
  o.screen?.(s, screen);
  s.edges(screen, { w: w * 0.7, ...line });

  const button = (r: number, lift = 0) =>
    ring((p) => at(p[0], slope(p[2]) + 0.012 + lift, p[2]), [0.18, 0, 0.62 * D], r, 'y', 16);
  s.round(button(0.05), C.ink).round(button(0.05, 0.025), C.ink);
  s.loop(button(0.045, 0.027), { w: w * 0.3, c: C.shade });
  s.round(button(0.012, 0.027), C.shade);

  if (o.sign) {
    const oval = Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2;
      return lid(0.51 + Math.cos(a) * 0.17, 0.27 + Math.sin(a) * 0.12);
    });
    s.round(oval, C.white).loop(oval, { w: w * 0.55, ...line });
    for (const r of [0.03, 0.06, 0.09])
      s.line(
        [-0.9, -0.45, 0, 0.45, 0.9].map((a) =>
          lid(0.45 + Math.cos(a) * r * 1.2, 0.27 + Math.sin(a) * r),
        ),
        { w: w * 0.5, smooth: true, ...line },
      );
  }

  // Hot glue: fat, uneven, along every joint
  const seams: [V, V][] = [
    [
      [0, floor, 0],
      [1, floor, 0],
    ],
    [
      [0, floor, 0],
      [0, front, 0],
    ],
    [
      [1, floor, 0],
      [1, front, 0],
    ],
    [
      [step, 0, step],
      [step, floor, step],
    ],
    [
      [1 - step, 0, step],
      [1 - step, floor, step],
    ],
  ];
  for (const [i, [a, b]] of (o.glue === false ? [] : seams).entries())
    bead(s, look(where(a)), look(where(b)), w * 0.95, tones.line, i);
  return { lid, at };
}
