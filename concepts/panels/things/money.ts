import type { P } from '../draw/ink';
import { C, lay, type Sheet } from '../draw/sheet';
import { curve, firm, oval, slab, smooth } from './shapes';
import { move } from './table';

// A coin seen a little from the side. flat 1 faces you, 0.2 lies nearly flat.
export function coin(
  s: Sheet,
  x: number,
  y: number,
  r: number,
  o: {
    flat?: number;
    turn?: number;
    words?: string;
    body?: string;
    edge?: string;
    line?: string;
    thick?: number;
  } = {},
) {
  const {
    flat = 0.8,
    turn = 0,
    words = '',
    body = C.white,
    edge = C.ink,
    line = C.ink,
    thick = 0.22,
  } = o;
  const w = Math.max(5, r * 0.085);
  const face = oval(x, y, r, r * flat, 26, turn);
  const a = ((turn + 90) * Math.PI) / 180;
  const [dx, dy] = [Math.cos(a) * r * thick, Math.sin(a) * r * thick];
  const under = face.map(([p, q]): P => [p + dx, q + dy]);
  s.round(under, edge).loop(under, { w, c: line });
  for (const i of [0, 13])
    s.fill([face[i], under[i], under[(i + 1) % 26], face[(i + 1) % 26]], edge);
  s.round(face, body).loop(face, { w, c: line });
  s.loop(oval(x, y, r * 0.8, r * 0.8 * flat, 24, turn), { w: w * 0.55, c: line });
  if (words) {
    const m = (p: P): P => {
      const t = (turn * Math.PI) / 180;
      const [u, v] = [p[0], p[1] * flat];
      return [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)];
    };
    const k = r * 0.01;
    const h = r * 0.27;
    s.words(words, [0, 0], 74, {
      font: 'a',
      anchor: 'middle',
      c: line,
      matrix: lay(m([0, h]), m([k, h]), m([0, h + k])),
    });
  }
}

// The city wallet, standing open at the top. x, y is the middle of its bottom edge.
export function wallet(
  s: Sheet,
  x: number,
  y: number,
  size: number,
  o: { turn?: number; body?: string; words?: string; back?: (at: (p: P[]) => P[]) => void } = {},
) {
  const { turn = 0, body = C.pink } = o;
  const at = (p: P[]) => move(p, x, y, size, turn);
  const w = 10 * Math.max(0.6, size);
  smooth(s, at(slab(-250, -356, 500, 340, 40)), C.dusk, { w });
  s.fill(
    at([
      [-224, -330],
      [224, -330],
      [224, -250],
      [-224, -250],
    ]),
    C.ink,
  );
  o.back?.(at);
  const front = at([
    [-262, -262],
    [-250, -280],
    [-100, -270],
    [0, -262],
    [100, -270],
    [250, -280],
    [262, -262],
    [262, -34],
    [246, -6],
    [222, 0],
    [-222, 0],
    [-246, -6],
    [-262, -34],
  ]);
  s.round(firm(front), body);
  s.fill(
    at([
      [150, -262],
      [256, -272],
      [260, -34],
      [244, -6],
      [222, 0],
      [-200, 0],
      [96, -44],
    ]),
    C.ink,
  );
  s.loop(firm(front), { w, from: 0.9, to: 0.9 });
  const stitch = at([
    [-232, -236],
    [-232, -34],
  ]);
  for (let i = 0; i < 8; i++) {
    const p = (t: number): P => [
      stitch[0][0] + (stitch[1][0] - stitch[0][0]) * t,
      stitch[0][1] + (stitch[1][1] - stitch[0][1]) * t,
    ];
    s.line([p(i / 8), p(i / 8 + 0.07)], { w: w * 0.45 });
  }
  smooth(s, at(slab(150, -178, 130, 78, 30)), body, { w: w * 0.9 });
  smooth(s, at(oval(196, -139, 15, 15, 10)), C.white, { w: w * 0.7 });
  if (o.words) {
    const [a, b, c] = at([
      [-50, -104],
      [-49, -104],
      [-50, -103],
    ]);
    s.words(o.words, [0, 0], 104, { font: 'a', anchor: 'middle', matrix: lay(a, b, c) });
  }
}

// A clock with a slice of it used up. part 0 to 1.
export function clock(
  s: Sheet,
  x: number,
  y: number,
  r: number,
  part: number,
  o: { body?: string; slice?: string; line?: string; stem?: boolean } = {},
) {
  const { body = C.white, slice = C.pink, line = C.ink, stem = true } = o;
  const w = Math.max(5, r * 0.07);
  if (stem) {
    s.fill(
      [
        [x - r * 0.13, y - r * 1.28],
        [x + r * 0.13, y - r * 1.28],
        [x + r * 0.13, y - r * 0.9],
        [x - r * 0.13, y - r * 0.9],
      ],
      line,
    );
    smooth(s, slab(x - r * 0.24, y - r * 1.42, r * 0.48, r * 0.2, r * 0.07), body, {
      w: w * 0.8,
      c: line,
    });
  }
  s.round(oval(x + r * 0.07, y + r * 0.07, r * 1.03, r * 1.03, 28), line);
  s.round(oval(x, y, r, r, 28), body);
  const n = Math.max(2, Math.round(30 * part));
  if (part > 0)
    s.fill(
      [
        [x, y],
        ...Array.from({ length: n + 1 }, (_, i): P => {
          const a = -Math.PI / 2 + (i / n) * part * Math.PI * 2;
          return [x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84];
        }),
      ],
      slice,
    );
  s.loop(oval(x, y, r, r, 28), { w, c: line, from: 0.9, to: 0.9 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const k = i % 3 ? 0.88 : 0.8;
    s.line(
      [
        [x + Math.cos(a) * r * 0.96, y + Math.sin(a) * r * 0.96],
        [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k],
      ],
      { w: w * 0.6, c: line },
    );
  }
  const a = -Math.PI / 2 + part * Math.PI * 2;
  s.line(
    [
      [x, y],
      [x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8],
    ],
    { w: w * 1.1, from: 1, to: 0.6, c: line },
  );
  s.round(oval(x, y, r * 0.08, r * 0.08, 10), line);
}

// A hand coming from the right, pinching something flat between thumb and fingers. x, y is where the thumb holds.
export function hand(
  s: Sheet,
  x: number,
  y: number,
  size: number,
  turn: number,
  hold?: () => void,
  way: 1 | -1 = 1,
) {
  const at = (p: P[]) =>
    move(
      p.map(([a, b]): P => [a, b * way]),
      x,
      y,
      size,
      turn,
    );
  const w = 8 * Math.max(0.7, size);
  // Fingers behind what it holds
  for (const [a, b, l] of [
    [-34, 30, 150],
    [-20, 64, 138],
    [4, 96, 112],
  ] as const) {
    const f = at([
      [a, b],
      [a + 14, b - 14],
      [a + l, b - 18],
      [a + l + 40, b + 4],
      [a + l, b + 24],
      [a + 14, b + 20],
    ]);
    s.round(f, C.dusk).loop(f, { w });
  }
  hold?.();
  s.fill(
    at([
      [330, -40],
      [900, -10],
      [900, 220],
      [330, 170],
    ]),
    C.ink,
  );
  const palm = at([
    [92, 4],
    [150, -40],
    [240, -64],
    [350, -56],
    [360, 60],
    [352, 178],
    [260, 176],
    [170, 150],
    [120, 110],
    [96, 60],
  ]);
  s.round(palm, C.shade);
  s.round(
    at([
      [180, 156],
      [260, 120],
      [352, 96],
      [354, 178],
      [260, 178],
    ]),
    C.dusk,
  );
  s.loop(palm, { w });
  const thumb = at([
    [-40, -14],
    [-28, -34],
    [40, -42],
    [130, -52],
    [220, -58],
    [236, -16],
    [170, 6],
    [100, 12],
    [20, 14],
    [-30, 8],
  ]);
  s.round(thumb, C.shade);
  curve(
    s,
    at([
      [214, 0],
      [150, 10],
      [80, 14],
      [10, 14],
      [-32, 6],
      [-42, -14],
      [-24, -34],
      [40, -42],
      [130, -52],
      [200, -58],
    ]),
    { w },
  );
  curve(
    s,
    at([
      [-36, -16],
      [-20, -26],
      [4, -26],
      [8, -12],
      [-4, -2],
      [-26, -2],
    ]),
    { w: w * 0.5 },
  );
  const cuff = at([
    [332, -72],
    [372, -76],
    [380, 188],
    [334, 190],
  ]);
  s.fill(cuff, C.white).edges(cuff, { w });
}
