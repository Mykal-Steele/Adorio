// What lies around: lamp, glue gun, hand, pencil, scissors, wires.
import type { P } from '../draw/ink';
import { C, type Sheet } from '../draw/sheet';

export const move = (points: P[], x: number, y: number, size = 1, turn = 0): P[] => {
  const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  return points.map(([a, b]) => [x + (a * c - b * s) * size, y + (a * s + b * c) * size]);
};

// A desk lamp hanging into the picture. x, y is the middle of its opening.
export function lamp(s: Sheet, x: number, y: number, size: number, arm: P[]) {
  s.line(arm, { w: 20 * size, from: 1, to: 1 });
  const at = (p: P[]) => move(p, x, y, size, 14);
  const head = at([
    [-120, 0],
    [-104, -44],
    [-62, -92],
    [-26, -112],
    [-24, -150],
    [24, -150],
    [26, -112],
    [62, -92],
    [104, -44],
    [120, 0],
  ]);
  s.fill(head, C.pink);
  s.fill(
    at([
      [10, -112],
      [26, -112],
      [62, -92],
      [104, -44],
      [120, 0],
      [58, 0],
      [48, -52],
    ]),
    C.ink,
  );
  s.edges(head, { w: 8 });
  const mouth = at(
    Array.from(
      { length: 18 },
      (_, i): P => [Math.cos((i / 18) * 6.283) * 120, Math.sin((i / 18) * 6.283) * 24],
    ),
  );
  s.round(mouth, C.white).loop(mouth, { w: 7 });
}

// A fist round a glue gun, pointing left. x, y is the tip.
export function gun(s: Sheet, x: number, y: number, size: number, turn = 0) {
  const at = (p: P[]) => move(p, x, y, size, turn);
  const body = at([
    [40, -16],
    [74, -44],
    [250, -50],
    [282, -30],
    [284, 22],
    [236, 40],
    [82, 34],
    [44, 14],
  ]);
  const grip = at([
    [190, 30],
    [262, 26],
    [296, 176],
    [232, 190],
  ]);
  s.fill(
    at([
      [236, -36],
      [330, -30],
      [330, -8],
      [240, -10],
    ]),
    C.white,
  ).edges(
    at([
      [236, -36],
      [330, -30],
      [330, -8],
      [240, -10],
    ]),
    { w: 5 },
  );
  s.fill(grip, C.pink).edges(grip, { w: 7 });
  s.fill(body, C.pink).edges(body, { w: 8 });
  s.fill(
    at([
      [82, 10],
      [280, 6],
      [284, 22],
      [236, 40],
      [82, 34],
    ]),
    C.ink,
  );
  s.fill(
    at([
      [0, -6],
      [42, -16],
      [44, 14],
      [0, 6],
    ]),
    C.shade,
  ).edges(
    at([
      [0, -6],
      [42, -16],
      [44, 14],
      [0, 6],
    ]),
    { w: 6 },
  );
  // The hand comes from the right, four fingers round the grip
  const sleeve = at([
    [404, 40],
    [800, 110],
    [800, 330],
    [396, 232],
  ]);
  s.fill(sleeve, C.ink);
  const back = at([
    [232, 44],
    [300, 4],
    [352, 2],
    [420, 44],
    [414, 226],
    [340, 218],
    [262, 214],
    [236, 190],
  ]);
  s.round(back, C.shade).loop(back, { w: 7 });
  s.round(
    at([
      [330, 60],
      [404, 60],
      [414, 226],
      [340, 216],
      [300, 214],
    ]),
    C.dusk,
  );
  for (const [i, long] of [70, 78, 74, 60].entries()) {
    const y = 44 + i * 38;
    const f = at([
      [262 - long + i * 9, y + 4],
      [262 - long + 12 + i * 9, y - 4],
      [290 + i * 6, y - 2],
      [300 + i * 6, y + 18],
      [286 + i * 6, y + 34],
      [262 - long + 12 + i * 9, y + 34],
      [262 - long + i * 9, y + 26],
    ]);
    s.round(f, C.shade).loop(f, { w: 6 });
  }
}

export function pencil(s: Sheet, x: number, y: number, size: number, turn: number) {
  const at = (p: P[]) => move(p, x, y, size, turn);
  s.fill(
    at([
      [-46, -15],
      [280, -15],
      [280, 15],
      [-46, 15],
    ]),
    C.pink,
  );
  s.fill(
    at([
      [-46, 4],
      [280, 4],
      [280, 15],
      [-46, 15],
    ]),
    C.ink,
  );
  s.fill(
    at([
      [280, -15],
      [326, 0],
      [280, 15],
    ]),
    C.white,
  );
  s.fill(
    at([
      [312, -5],
      [328, 0],
      [312, 5],
    ]),
    C.ink,
  );
  s.fill(
    at([
      [-80, -15],
      [-46, -15],
      [-46, 15],
      [-80, 15],
    ]),
    C.ink,
  );
  s.edges(
    at([
      [-80, -15],
      [280, -15],
      [328, 0],
      [280, 15],
      [-80, 15],
    ]),
    { w: 6 },
  );
  s.line(
    at([
      [280, -15],
      [274, 0],
      [280, 15],
    ]),
    { w: 4 },
  );
}

export function scissors(s: Sheet, x: number, y: number, size: number, turn: number) {
  const at = (p: P[]) => move(p, x, y, size, turn);
  for (const m of [1, -1]) {
    const blade = at([
      [0, -9 * m],
      [170, -26 * m],
      [176, -18 * m],
      [10, 10 * m],
    ]);
    s.fill(blade, C.white).edges(blade, { w: 5 });
    const grip = at(
      Array.from(
        { length: 14 },
        (_, i): P => [
          -56 + Math.cos((i / 14) * 6.283) * 50,
          34 * m + Math.sin((i / 14) * 6.283) * 26,
        ],
      ),
    );
    s.line([...grip, grip[0], grip[1]], { w: 17, smooth: true, from: 1, to: 1, c: C.ink });
    s.line([...grip, grip[0], grip[1]], { w: 8, smooth: true, from: 1, to: 1, c: C.pink });
  }
  s.round(
    at([
      [-6, -6],
      [6, -6],
      [6, 6],
      [-6, 6],
    ]),
    C.ink,
  );
}

// A bundle of loose wires from one row of pins to another
export function wires(s: Sheet, from: P[], to: P[], sag: number, w: number, wild = 1) {
  const paint = [C.pink, C.white, C.ink, C.green === '' ? C.white : C.shade, C.pink, C.dusk];
  from.forEach((a, i) => {
    const b = to[i % to.length];
    const k = Math.sin(i * 12.9) * wild;
    const mid: P[] = [
      [a[0] + (b[0] - a[0]) * 0.2 + k * sag * 0.5, a[1] + (b[1] - a[1]) * 0.35],
      [
        a[0] + (b[0] - a[0]) * 0.55 - Math.cos(i * 7) * sag * wild * 0.7,
        a[1] + (b[1] - a[1]) * 0.7 + sag * 0.2 * k,
      ],
    ];
    const path = [a, ...mid, b];
    s.line(path, { w: w * 2, smooth: true, from: 1, to: 1 });
    if (paint[i % 6] !== C.ink) s.line(path, { w, smooth: true, from: 1, to: 1, c: paint[i % 6] });
  });
}
