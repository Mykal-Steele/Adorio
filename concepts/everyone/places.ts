// Where everybody stands in each scene. Plain numbers, no drawing.
export type Face = 'front' | 'back' | 'left' | 'right';
export interface Spot {
  x: number;
  y: number;
  face: Face;
}
export interface Size {
  w: number;
  h: number;
}
type Dot = [number, number];

export const isPhone = (z: Size) => z.w < 860;

// How much of a phone the crowd has, at the top. --crowd in style.css says the same
export const zone = (z: Size) => Math.min(z.h * 0.45, z.h - 420);

// The square the crowd uses next to the words, or above them on a phone
export function room(z: Size) {
  if (isPhone(z)) {
    const top = 52;
    const q = Math.min(z.w - 24, zone(z) - top - 6);
    return { x: (z.w - q) / 2, y: top, q, tall: Math.min(21, q * 0.068) };
  }
  const left = z.w * 0.46;
  const q = Math.min(z.w - left - 40, z.h - 110);
  return {
    x: left + (z.w - left - q) / 2,
    y: 84 + (z.h - 110 - q) / 2,
    q,
    tall: Math.max(34, q * 0.062),
  };
}

const round = (cx: number, cy: number, rx: number, ry: number, from = -90, to = 270): Dot[] =>
  Array.from({ length: 49 }, (_, i) => {
    const a = ((from + ((to - from) * i) / 48) * Math.PI) / 180;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
// Capitals are 1 high, and y is 0 on the line they stand on
const signs: Record<string, { w: number; strokes: Dot[][] }> = {
  O: { w: 0.84, strokes: [round(0.42, -0.5, 0.42, 0.5)] },
  a: {
    w: 0.6,
    strokes: [
      round(0.28, -0.32, 0.28, 0.32),
      [
        [0.6, -0.66],
        [0.6, 0],
      ],
    ],
  },
  k: {
    w: 0.5,
    strokes: [
      [
        [0, -1],
        [0, 0],
      ],
      [
        [0.46, -0.64],
        [0.12, -0.33],
        [0.5, 0],
      ],
    ],
  },
  r: {
    w: 0.36,
    strokes: [
      [
        [0, -0.64],
        [0, 0],
      ],
      round(0.3, -0.34, 0.2, 0.3, -150, -60),
    ],
  },
  o: { w: 0.64, strokes: [round(0.32, -0.32, 0.32, 0.32)] },
  2: { w: 0.58, strokes: [[...round(0.29, -0.7, 0.28, 0.3, -170, 40), [0.02, 0], [0.6, 0]]] },
  0: { w: 0.6, strokes: [round(0.3, -0.5, 0.3, 0.5)] },
  7: {
    w: 0.56,
    strokes: [
      [
        [0, -1],
        [0.56, -1],
        [0.18, 0],
      ],
    ],
  },
};
const GAP = 0.26;

function along(stroke: Dot[], step: number): Dot[] {
  const long: number[] = [0];
  for (let i = 1; i < stroke.length; i++)
    long.push(
      long[i - 1] + Math.hypot(stroke[i][0] - stroke[i - 1][0], stroke[i][1] - stroke[i - 1][1]),
    );
  const all = long.at(-1)!;
  const n = Math.max(1, Math.round(all / step));
  return Array.from({ length: n + 1 }, (_, i) => {
    const at = (all * i) / n;
    const k = Math.max(
      1,
      long.findIndex((l) => l >= at - 1e-9),
    );
    const part = (at - long[k - 1]) / (long[k] - long[k - 1] || 1);
    return [
      stroke[k - 1][0] + (stroke[k][0] - stroke[k - 1][0]) * part,
      stroke[k - 1][1] + (stroke[k][1] - stroke[k - 1][1]) * part,
    ] as Dot;
  });
}
function spell(word: string, step: number) {
  const dots: Dot[] = [];
  let x = 0;
  for (const c of word) {
    const { w, strokes } = signs[c];
    for (const s of strokes)
      for (const [px, py] of along(s, step))
        if (!dots.some(([a, b]) => Math.hypot(a - x - px, b - py) < step * 0.72))
          dots.push([x + px, py]);
    x += w + GAP;
  }
  return { dots, wide: x - GAP };
}
const oakar = spell('Oakar', 0.112);
const oo = spell('Oo', 0.112);
const year = spell('2027', 0.128);
export const people = oakar.dots.length + oo.dots.length;

const spot = (x: number, y: number, face: Face = 'front'): Spot => ({ x, y, face });
const grid = (cols: number, rows: number, x: number, y: number, w: number, h: number, face: Face) =>
  Array.from({ length: cols * rows }, (_, i) =>
    spot(
      x + ((i % cols) * w) / Math.max(cols - 1, 1),
      y + (Math.floor(i / cols) * h) / Math.max(rows - 1, 1),
      face,
    ),
  );
const towards = (x: number, y: number, cx: number, cy: number): Face =>
  Math.abs(x - cx) > Math.abs(y - cy) ? (x > cx ? 'left' : 'right') : y > cy ? 'back' : 'front';
const ring = (n: number, r: number, cx = 0.5, cy = 0.5, turn = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + turn) / n) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    return spot(x, y, towards(x, y, cx, cy));
  });

export const heart: Dot[] = Array.from({ length: 81 }, (_, i) => {
  const a = (i / 80) * Math.PI * 2;
  const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
  return [0.5 + (16 * Math.sin(a) ** 3) / 40, 0.47 - y / 38];
});
export const queue: Dot[] = [
  [0.5, 0.42],
  [0.5, 0.56],
  [0.12, 0.56],
  [0.12, 0.76],
  [0.9, 0.76],
  [0.9, 0.94],
  [0.1, 0.94],
];

export const steps = [0.1, 0.17, 0.24, 0.32, 0.24, 0.17, 0.1];
// How big people are, next to the ones who spell his name
export const near = (id: string) =>
  id === 'top' || id === 'contact' ? 1 : id === 'work' || id === 'smartcity-financial' ? 1.2 : 1.5;
export const NEAREST = 1.5;

// In the square, from 0 to 1. Feet are at y.
const plans: Record<string, Spot[]> = {
  // The three who built it stand by the box, the class waits in line
  'nfc-attendance': [
    ...along(queue, 0.094).map(([x, y]) => spot(x, y, 'back')),
    spot(0.82, 0.2, 'left'),
    spot(0.9, 0.3, 'left'),
    spot(0.8, 0.38, 'left'),
  ],
  // The money team in the middle, the rest of the class around them
  'smartcity-financial': [
    ...ring(3, 0.07, 0.5, 0.5, 0.25),
    ...ring(20, 0.29),
    ...ring(29, 0.45, 0.5, 0.5, 0.5),
  ],
  // Nobody at the closed door, everybody goes to the spare
  adorio: [
    ...[0.22, 0.29, 0.36, 0.43].flatMap((y, i) =>
      [0.62, 0.7, 0.78, 0.86].map((x) => spot(x + (i % 2) * 0.03, y, 'back' as Face)),
    ),
    ...along(
      [
        [0.2, 0.94],
        [0.2, 0.7],
        [0.74, 0.7],
        [0.74, 0.5],
      ],
      0.085,
    ).map(([x, y]) => spot(x, y, y > 0.75 ? 'back' : 'right')),
  ],
  chronochunk: [
    spot(0.2, 0.86, 'back'),
    spot(0.36, 0.92, 'back'),
    spot(0.52, 0.86, 'back'),
    spot(0.68, 0.92, 'back'),
    spot(0.84, 0.86, 'back'),
  ],
  'coding-challenges': [...grid(6, 3, 0.1, 0.45, 0.8, 0.46, 'back'), spot(0.5, 0.2, 'front')],
  cognimax: [
    ...grid(8, 2, 0.1125, 0.125, 0.775, 0.1107, 'front'),
    ...grid(8, 2, 0.1125, 0.7893, 0.775, 0.1107, 'back').map((s, i) =>
      i === 4 ? { ...s, y: s.y - 0.2214 } : s,
    ),
  ],
  uniloom: [0.22, 0.5, 0.78].flatMap((at, i) => [
    ...[0.08, 0.36, 0.64, 0.92].map((t) => spot(at, t, i % 2 ? ('front' as Face) : 'back')),
    ...[0.08, 0.36, 0.64, 0.92].map((t) => spot(t, at, i % 2 ? ('left' as Face) : 'right')),
  ]),
  'create-adorex': grid(7, 5, 0.11, 0.56, 0.78, 0.38, 'back'),
  social: along([...heart], 0.13)
    .slice(0, 20)
    .map(([x, y]) => spot(x, y)),
  hosting: [
    spot(0.5, 0.56, 'front'),
    ...ring(8, 0.3, 0.5, 0.5, 0.5),
    ...ring(8, 0.44, 0.5, 0.5, 0.5),
  ],
  smaller: grid(7, 1, 0.08, 0.55, 0.84, 0, 'front'),
  work: Array.from({ length: 5 }, (_, r) =>
    Array.from({ length: 12 }, (_, i) => {
      const a = Math.PI * (0.1 + (0.8 * i) / 11);
      const far = 0.42 + r * 0.115;
      return spot(0.5 + Math.cos(a) * far * 0.56, 0.02 + Math.sin(a) * far, 'back');
    }),
  ).flat(),
  skills: grid(9, 3, 0.06, 0.3, 0.88, 0.4, 'front'),
  certificates: steps.map((h, i) => spot(0.08 + i * 0.14, 0.76 - h)),
};
export const scenes = ['top', ...Object.keys(plans), 'contact'];

export function stand(id: string, z: Size): Spot[] {
  const { x, y, q } = room(z);
  let here: Spot[];
  if (id === 'top') {
    if (isPhone(z)) {
      const k = Math.min((z.w - 48) / oakar.wide, (zone(z) - 84) / 2.24);
      const left = (z.w - k * oakar.wide) / 2;
      here = [
        ...oakar.dots.map(([a, b]) => spot(left + a * k, 74 + k + b * k)),
        ...oo.dots.map(([a, b]) => spot(left + a * k, 74 + k * 2.24 + b * k)),
      ];
    } else {
      const space = 0.62;
      const wide = oakar.wide + space + oo.wide;
      const k = Math.min((z.w - 130) / wide, z.h * 0.3);
      const left = (z.w - wide * k) / 2;
      const base = 130 + k;
      here = [
        ...oakar.dots.map(([a, b]) => spot(left + a * k, base + b * k)),
        ...oo.dots.map(([a, b]) => spot(left + (oakar.wide + space + a) * k, base + b * k)),
      ];
    }
  } else if (id === 'contact') {
    const k = (q * 0.96) / year.wide;
    here = year.dots.map(([a, b]) => spot(x + q * 0.02 + a * k, y + q * 0.62 + b * k));
  } else here = plans[id].map((s) => ({ x: x + s.x * q, y: y + s.y * q, face: s.face }));

  // Everybody who isn't in this scene waits outside, on the right
  const rest = people - here.length;
  for (let i = 0; i < rest; i++)
    here.push(
      spot(z.w + 50 + (i % 5) * 26, ((isPhone(z) ? zone(z) : z.h) * (i + 0.5)) / rest, 'left'),
    );
  return here;
}
