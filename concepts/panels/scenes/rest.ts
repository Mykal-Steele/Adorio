// Shorter ones: the feed, the setup command, invite links, file links, the class, and seven small pictures.
import { C, lay, panel, type Sheet } from '../draw/sheet';
import { camera } from '../draw/space';
import type { P } from '../draw/ink';
import { bubble } from '../things/machines';
import { coin, hand } from '../things/money';
import { all, block, curve, on, oval, slab, smooth } from '../things/shapes';
import { move } from '../things/table';

// A photo with white edges and one simple thing on it
const photo = (s: Sheet, x: number, y: number, k: number, turn: number, kind: number, tall = 1) => {
  const at = (p: P[]) => move(p, x, y, k, turn);
  const [a, b] = [130, 112 * tall];
  s.fill(
    at([
      [-a + 14, -b + 16],
      [a + 14, -b + 16],
      [a + 14, b + 16],
      [-a + 14, b + 16],
    ]),
    C.ink,
  );
  const sheet = at([
    [-a, -b],
    [a, -b],
    [a, b],
    [-a, b],
  ]);
  s.fill(sheet, C.white).edges(sheet, { w: 8 });
  const c = [a - 18, b - 18];
  const view = at([
    [-c[0], -c[1]],
    [c[0], -c[1]],
    [c[0], c[1]],
    [-c[0], c[1]],
  ]);
  s.fill(view, [C.pink, C.dusk, C.shade, C.ink, C.pink, C.night][kind]);
  const o = (u: number, v: number, r: number, q = r) => at(oval(u, v, r, q, 16));
  if (kind === 0)
    s.round(o(30, -10, 36), C.white).fill(
      at([
        [-c[0], c[1]],
        [-c[0], 30],
        [-40, -14],
        [20, 50],
        [56, 20],
        [c[0], 60],
        [c[0], c[1]],
      ]),
      C.ink,
    );
  if (kind === 1)
    for (const [u, l] of [
      [-70, 90],
      [-22, 130],
      [28, 70],
      [72, 110],
    ])
      s.fill(
        at([
          [u - 22, c[1]],
          [u - 22, c[1] - l],
          [u + 20, c[1] - l],
          [u + 20, c[1]],
        ]),
        u === 28 ? C.pink : C.white,
      );
  if (kind === 2) {
    s.fill(
      at([
        [-46, -24],
        [34, -24],
        [26, 58],
        [-38, 58],
      ]),
      C.ink,
    );
    s.loop(o(44, 10, 22, 24), { w: 13 * k });
    for (const u of [-24, 12])
      curve(
        s,
        at([
          [u, -40],
          [u + 12, -56],
          [u, -72],
        ]),
        { w: 9 * k },
      );
  }
  if (kind === 3)
    s.round(o(26, -18, 44), C.pink)
      .round(o(6, -26, 38), C.ink)
      .round(o(-60, 30, 5), C.white)
      .round(o(-34, -50, 4), C.white)
      .round(o(70, 46, 5), C.white);
  if (kind === 4) {
    s.fill(
      at([
        [-8, c[1]],
        [-8, 0],
        [8, 0],
        [8, c[1]],
      ]),
      C.ink,
    );
    for (const [u, v, q] of [
      [-34, 6, -40],
      [34, -10, 40],
      [-26, -44, -30],
      [22, -54, 30],
    ])
      s.round(at(oval(u, v, 34, 15, 14, q)), C.ink);
  }
  if (kind === 5)
    curve(
      s,
      at([
        [-80, 30],
        [-40, -20],
        [0, 26],
        [40, -30],
        [84, 8],
      ]),
      { w: 16 * k, c: C.pink, from: 1, to: 1 },
    );
};
const tape = (s: Sheet, x: number, y: number, turn: number) => {
  const p = move(
    [
      [-44, -15],
      [44, -13],
      [40, 15],
      [-42, 14],
    ],
    x,
    y,
    1,
    turn,
  );
  s.fill(p, C.pink).edges(p, { w: 6 });
};

export const jumping = () => {
  const [w, h] = [900, 900];
  return panel({
    w,
    h,
    label: 'Photos fly around in no order. The same picture of a hill shows up twice.',
    draw(s) {
      s.fill(all(w, h), C.night);
      for (const [x, y, l] of [
        [90, 640, 180],
        [820, 170, 160],
        [470, 60, 120],
        [60, 260, 130],
      ])
        s.line(
          [
            [x, y],
            [x - 60, y + l],
          ],
          { w: 9, c: C.dusk },
        );
      photo(s, 640, 190, 0.9, 19, 2);
      photo(s, 205, 720, 0.86, -28, 1);
      photo(s, 250, 280, 1.12, -14, 0);
      photo(s, 700, 690, 1.0, 26, 4);
      photo(s, 520, 480, 1.12, 9, 0);
    },
  });
};

export const pinned = () => {
  const [w, h] = [900, 900];
  return panel({
    w,
    h,
    label:
      'The photos hang in two straight columns, each held by a strip of tape, and every picture is there once.',
    draw(s) {
      s.fill(all(w, h), C.shade);
      const cards: [number, number, number, number][] = [
        [270, 190, 0, 1.1],
        [640, 220, 1, 1.4],
        [270, 530, 2, 1.35],
        [640, 570, 4, 1.05],
        [270, 880, 3, 1.1],
        [640, 880, 5, 1.1],
      ];
      cards.forEach(([x, y, kind, t], i) => {
        s.group(`class="m pin p${i}"`, () => {
          photo(s, x, y, 1.12, i % 2 ? 1 : -1, kind, t);
          tape(s, x + (i % 2 ? 20 : -14), y - 112 * t * 1.12, i % 2 ? -6 : 5);
        });
      });
    },
  });
};

export const command = (tall = false) => {
  const [w, h] = tall ? [1000, 1060] : [1400, 760];
  const look = tall
    ? camera({ at: [-1.5, 2.0, -4.2], to: [0, 0.4, 0], w, h, zoom: 0.86, cx: 0.56, cy: 0.68 })
    : camera({ at: [-1.5, 2.0, -4.2], to: [0, 0.4, 0], w, h, zoom: 0.72, cx: 0.75, cy: 0.52 });
  return panel({
    w,
    h,
    label:
      'A terminal with the command npm create adorex and its answer, my-app is ready. Next to it stands a neat stack of four blocks: Express, TypeScript, Prisma and SQLite.',
    draw(s) {
      s.fill(all(w, h), C.pink);
      const edge = look([0, 0, 1.3])[1];
      s.fill(
        [
          [0, edge + 30],
          [w, edge - 10],
          [w, h],
          [0, h],
        ],
        C.white,
      ).line(
        [
          [0, edge + 30],
          [w, edge - 10],
        ],
        { w: 8 },
      );
      s.fill(
        [look([-0.75, 0, -0.5]), look([0.65, 0, -0.5]), look([1.6, 0, 0.6]), look([0.6, 0, 0.6])],
        C.ink,
      );
      ['SQLite', 'Prisma', 'Express', 'TypeScript'].forEach((name, i) => {
        const b = block(s, look, { y: i * 0.34, turn: (i % 2 ? 1 : -1) * 2 }, [1.35, 0.34, 0.95], {
          top: C.white,
          front: i % 2 ? C.white : C.shade,
          side: C.ink,
          w: 9,
        });
        s.words(name, [0, 0], 100, {
          font: 'a',
          anchor: 'middle',
          matrix: lay(b.front(0.5, 0.3), b.front(0.65, 0.3), b.front(0.5, -0.3), 100),
        });
      });
      const [x, y, tw, th] = tall ? [70, 70, 860, 360] : [70, 130, 730, 440];
      smooth(s, slab(x + 16, y + 20, tw, th, 28), C.dusk);
      smooth(s, slab(x, y, tw, th, 28), C.ink, { w: 9 });
      const size = tall ? 62 : 56;
      s.words('npm create adorex', [x + 56, y + (tall ? 120 : 150)], size, { c: C.white });
      s.words('"my-app" is ready!', [x + 56, y + (tall ? 230 : 280)], size, { c: C.green });
      s.fill(
        [
          [x + 56, y + th - 86],
          [x + 86, y + th - 86],
          [x + 86, y + th - 36],
          [x + 56, y + th - 36],
        ],
        C.white,
      );
    },
  });
};

export const door = () => {
  const [w, h] = [900, 900];
  return panel({
    w,
    h,
    label:
      'A closed door. An invite has been pushed halfway under it, and on this side a hand reaches for the handle.',
    draw(s) {
      s.fill(all(w, h), C.shade);
      s.fill(
        [
          [0, 700],
          [w, 680],
          [w, h],
          [0, h],
        ],
        C.white,
      ).line(
        [
          [0, 700],
          [w, 680],
        ],
        { w: 8 },
      );
      s.fill(
        [
          [150, 60],
          [590, 60],
          [590, 706],
          [150, 712],
        ],
        C.ink,
      );
      s.fill(
        [
          [186, 96],
          [556, 96],
          [556, 690],
          [186, 694],
        ],
        C.pink,
      ).edges(
        [
          [186, 96],
          [556, 96],
          [556, 690],
          [186, 694],
        ],
        { w: 8 },
      );
      for (const y of [140, 400])
        s.edges(
          [
            [232, y],
            [510, y],
            [510, y + 210],
            [232, y + 210],
          ],
          { w: 7 },
        );
      s.fill(
        [
          [176, 694],
          [570, 690],
          [570, 708],
          [176, 712],
        ],
        C.white,
      );
      const ticket = move(
        [
          [-150, -64],
          [150, -64],
          [120, 74],
          [-190, 74],
        ],
        380,
        786,
        1,
        -4,
      );
      s.fill(
        ticket.map(([a, b]): P => [a + 12, b + 16]),
        C.ink,
      )
        .fill(ticket, C.white)
        .edges(ticket, { w: 8 });
      // Two links of a chain
      for (const k of [-34, 26])
        s.loop(move(oval(k, 4, 50, 24, 18), 372, 786, 1, -4), { w: 13, from: 1, to: 1 });
      smooth(s, oval(520, 372, 26), C.white, { w: 9 });
      hand(s, 560, 392, 0.78, 12);
    },
  });
};

export const link = () => {
  const [w, h] = [900, 900];
  const look = camera({
    at: [-1.4, 1.7, -4.4],
    to: [0, 0.72, 0],
    w,
    h,
    zoom: 1.06,
    cx: 0.5,
    cy: 0.56,
  });
  return panel({
    w,
    h,
    label:
      'A sheet of paper slides into the top of a small machine. Out of the front comes a tag on a string that says oakar.dev/h/, and a counter on the machine turns.',
    draw(s) {
      s.fill(all(w, h), C.pink);
      const edge = look([0, 0, 1.4])[1];
      s.fill(
        [
          [0, edge + 20],
          [w, edge - 14],
          [w, h],
          [0, h],
        ],
        C.white,
      ).line(
        [
          [0, edge + 20],
          [w, edge - 14],
        ],
        { w: 8 },
      );
      s.fill(
        [look([-0.8, 0, -0.5]), look([0.7, 0, -0.5]), look([1.6, 0, 0.6]), look([0.6, 0, 0.6])],
        C.ink,
      );
      const sheet = move(
        [
          [-150, -330],
          [90, -330],
          [150, -262],
          [150, 80],
          [-150, 80],
        ],
        462,
        330,
        1,
        7,
      );
      const b = (() => {
        const body = block(s, look, {}, [1.5, 0.95, 0.95], {
          top: C.shade,
          front: C.shade,
          side: C.ink,
          w: 9,
        });
        const mouth = on(body.top, 0.16, 0.42, 0.68, 0.16);
        s.fill(mouth, C.ink);
        s.clip([[0, 0], [w, 0], [w, mouth[1][1]], mouth[1], mouth[0], [0, mouth[0][1]]], () => {
          s.fill(sheet, C.white).edges(sheet, { w: 9 });
          const f = move(
            [
              [90, -330],
              [90, -262],
              [150, -262],
            ],
            462,
            330,
            1,
            7,
          );
          s.fill(f, C.dusk).edges(f, { w: 7 });
          for (const [v, l] of [
            [-250, 130],
            [-206, 210],
            [-162, 180],
            [-118, 210],
          ])
            s.line(
              move(
                [
                  [-108, v],
                  [-108 + l, v],
                ],
                462,
                330,
                1,
                7,
              ),
              { w: 9, from: 1, to: 1, c: C.shade },
            );
        });
        return body;
      })();
      const win = on(b.front, 0.56, 0.52, 0.34, 0.3);
      s.fill(win, C.white).edges(win, { w: 8 });
      s.words('+1', [0, 0], 100, {
        font: 'a',
        anchor: 'middle',
        matrix: lay(b.front(0.73, 0.59), b.front(0.86, 0.59), b.front(0.73, 0.39), 100),
      });
      const slot = on(b.front, 0.1, 0.3, 0.38, 0.08);
      s.fill(slot, C.ink);
      const [x, y] = b.front(0.24, 0.33);
      curve(
        s,
        [
          [x, y],
          [x + 20, y + 70],
          [x - 30, y + 110],
          [x + 6, y + 152],
        ],
        { w: 9, from: 1, to: 1 },
      );
      const at = (p: P[]) => move(p, x + 6, y + 156, 1, -6);
      const tag = at([
        [-24, -28],
        [0, -40],
        [330, -40],
        [330, 66],
        [0, 66],
        [-24, 54],
      ]);
      s.fill(
        tag.map(([a, c]): P => [a + 10, c + 14]),
        C.ink,
      )
        .fill(tag, C.green)
        .edges(tag, { w: 8 });
      s.round(at(oval(6, 13, 11)), C.ink);
      const [p, q, r] = at([
        [36, 30],
        [37, 30],
        [36, 31],
      ]);
      s.words('oakar.dev/h/', [0, 0], 48, { matrix: lay(p, q, r) });
    },
  });
};

// Eighteen hands up, one for each first-year he mentored
const raised = (s: Sheet, x: number, y: number, k: number, turn: number, colour: string) => {
  const at = (p: P[]) => move(p, x, y, k, turn);
  s.fill(
    at([
      [-26, 300],
      [-22, 20],
      [22, 20],
      [30, 300],
    ]),
    colour,
  ).edges(
    at([
      [-26, 300],
      [-22, 20],
      [22, 20],
      [30, 300],
    ]),
    { w: 6 },
  );
  s.round(
    at([
      [-40, -10],
      [-34, -34],
      [34, -36],
      [40, -10],
      [34, 34],
      [18, 48],
      [-18, 48],
      [-34, 32],
    ]),
    colour,
  );
  s.loop(
    at([
      [-40, -10],
      [-34, -34],
      [34, -36],
      [40, -10],
      [34, 34],
      [18, 48],
      [-18, 48],
      [-34, 32],
    ]),
    { w: 6 },
  );
  for (const [a, l, q] of [
    [-30, 66, -9],
    [-10, 80, -2],
    [11, 76, 4],
    [31, 60, 12],
  ]) {
    const f = at(
      move(
        [
          [-9, 6],
          [-9, -l + 10],
          [0, -l],
          [9, -l + 10],
          [9, 6],
        ],
        a,
        -28,
        1,
        q,
      ),
    );
    s.round([f[0], f[1], f[1], f[2], f[3], f[3], f[4]], colour);
    curve(s, f, { w: 6, from: 1, to: 1 });
  }
  const t = at([
    [34, 26],
    [62, -4],
    [72, -16],
    [76, -4],
    [50, 34],
    [32, 42],
  ]);
  s.round(t, colour);
  curve(s, t, { w: 6, from: 1, to: 1 });
};
export const handsUp = (tall = false) => {
  const [w, h] = tall ? [1000, 760] : [1500, 560];
  return panel({
    w,
    h,
    label: 'Eighteen hands go up in front of a board.',
    draw(s) {
      s.fill(all(w, h), C.shade);
      const [bx, bw] = tall ? [130, 740] : [380, 740];
      s.fill(
        [
          [bx, 40],
          [bx + bw, 40],
          [bx + bw, 330],
          [bx, 330],
        ],
        C.ink,
      ).edges(
        [
          [bx, 40],
          [bx + bw, 40],
          [bx + bw, 330],
          [bx, 330],
        ],
        { w: 12, c: C.dusk },
      );
      for (const [i, l] of [260, 420, 340].entries())
        s.line(
          [
            [bx + 60 + (i ? 50 : 0), 96 + i * 52],
            [bx + 60 + (i ? 50 : 0) + l, 94 + i * 52],
          ],
          { w: 11, c: C.white, from: 1, to: 1 },
        );
      const gap = w / 6;
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < 6; i++) {
          const x = gap * (i + 0.5) + (r - 1) * gap * 0.3 + Math.sin(i * 5 + r * 3) * 14;
          const y =
            h - (tall ? 330 : 236) + r * (tall ? 108 : 84) + Math.sin(i * 3.1 + r * 1.7) * 26;
          raised(s, x, y, 0.86 + r * 0.12, Math.sin(i * 2.2 + r) * 9, [C.dusk, C.white, C.pink][r]);
        }
    },
  });
};

const small = (label: string, colour: string, draw: (s: Sheet) => void) => () =>
  panel({
    w: 320,
    h: 320,
    label,
    draw(s) {
      s.fill(all(320, 320), colour);
      draw(s);
    },
  });

export const talk = small('Two chat bubbles facing each other.', C.pink, (s) => {
  bubble(s, 120, 108, 180, 96, [76, 196], { lines: 2, w: 8 });
  bubble(s, 208, 206, 170, 90, [262, 290], { lines: 1, w: 8, c: C.dusk, line: C.ink });
});
export const camera2 = small(
  'A phone, and the same picture on a computer screen.',
  C.shade,
  (s) => {
    const pic = (x: number, y: number, k: number) =>
      s.round(oval(x, y, 26 * k), C.pink).fill(
        [
          [x - 46 * k, y + 46 * k],
          [x - 6 * k, y + 4 * k],
          [x + 18 * k, y + 28 * k],
          [x + 30 * k, y + 16 * k],
          [x + 50 * k, y + 46 * k],
        ],
        C.ink,
      );
    smooth(s, slab(110, 66, 190, 134, 12), C.white, { w: 8 });
    pic(204, 128, 1);
    s.fill(
      [
        [180, 204],
        [232, 204],
        [244, 246],
        [168, 246],
      ],
      C.ink,
    );
    smooth(s, slab(26, 116, 88, 162, 16), C.ink, { w: 8 });
    s.fill(
      [
        [38, 138],
        [102, 138],
        [102, 250],
        [38, 250],
      ],
      C.white,
    );
    pic(70, 194, 0.62);
  },
);
export const dots = small('A row of dots, one of them inside a ring.', C.ink, (s) => {
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 4; i++)
      s.round(
        oval(58 + i * 68, 90 + r * 70, 17, 17, 14),
        r === 1 && i === 2 ? C.pink : (i + r) % 3 ? C.dusk : C.white,
      );
  s.loop(oval(194, 160, 40, 40, 20), { w: 9, c: C.pink });
  for (const [x, y] of [
    [144, 112],
    [246, 110],
    [142, 210],
    [246, 212],
  ])
    s.round(oval(x, y, 6, 6, 8), C.pink);
});
export const steps = small('A small block jumps from one ledge to the next.', C.dusk, (s) => {
  for (const [x, y, l] of [
    [0, 244, 130],
    [186, 190, 134],
  ])
    s.fill(
      [
        [x, y],
        [x + l, y],
        [x + l, 320],
        [x, 320],
      ],
      C.ink,
    ).line(
      [
        [x, y],
        [x + l, y],
      ],
      { w: 9, c: C.white },
    );
  curve(
    s,
    [
      [80, 180],
      [120, 84],
      [196, 70],
      [236, 118],
    ],
    { w: 8, c: C.pink },
  );
  s.fill(
    [
      [44, 192],
      [92, 192],
      [92, 240],
      [44, 240],
    ],
    C.night,
  ).edges(
    [
      [44, 192],
      [92, 192],
      [92, 240],
      [44, 240],
    ],
    { w: 6, c: C.pink },
  );
  s.fill(
    [
      [218, 134],
      [266, 134],
      [266, 184],
      [218, 184],
    ],
    C.pink,
  ).edges(
    [
      [218, 134],
      [266, 134],
      [266, 184],
      [218, 184],
    ],
    { w: 8 },
  );
});
export const core = small('A processor with its pins.', C.white, (s) => {
  for (let i = 0; i < 5; i++)
    for (const k of [0, 1]) {
      const v = 88 + i * 36;
      s.line(
        [
          [k ? 244 : 34, v],
          [k ? 286 : 76, v],
        ],
        { w: 13, from: 1, to: 1 },
      ).line(
        [
          [v, k ? 244 : 34],
          [v, k ? 286 : 76],
        ],
        { w: 13, from: 1, to: 1 },
      );
    }
  smooth(s, slab(66, 66, 188, 188, 18), C.pink, { w: 9 });
  smooth(s, slab(112, 112, 96, 96, 12), C.ink);
});
export const jar = small('A jar with coins in it.', C.shade, (s) => {
  for (const [x, y] of [
    [118, 246],
    [196, 250],
    [156, 212],
    [208, 206],
    [116, 200],
  ])
    coin(s, x, y, 38, { flat: 0.4, body: C.pink, thick: 0.34 });
  s.line(
    [
      [72, 100],
      [72, 262],
      [96, 284],
      [224, 284],
      [248, 262],
      [248, 100],
      [226, 74],
      [94, 74],
      [72, 100],
    ],
    { w: 10, smooth: true, from: 1, to: 1 },
  );
  smooth(s, slab(84, 44, 152, 34, 10), C.dusk, { w: 8 });
  s.line(
    [
      [92, 118],
      [92, 220],
    ],
    { w: 9, c: C.white },
  );
});
export const guide = small('An open booklet with a small QR square.', C.pink, (s) => {
  s.fill(
    [
      [44, 82],
      [164, 106],
      [288, 82],
      [288, 258],
      [164, 284],
      [44, 258],
    ],
    C.ink,
  );
  const [l, r]: P[][] = [
    [
      [34, 70],
      [156, 94],
      [156, 270],
      [34, 246],
    ],
    [
      [156, 94],
      [278, 70],
      [278, 246],
      [156, 270],
    ],
  ];
  s.fill(l, C.white).fill(r, C.white).edges(l, { w: 8 }).edges(r, { w: 8 });
  for (let i = 0; i < 4; i++)
    s.line(
      [
        [54, 112 + i * 34],
        [136, 128 + i * 34],
      ],
      { w: 9, from: 1, to: 1, c: C.dusk },
    );
  for (let a = 0; a < 5; a++)
    for (let b = 0; b < 5; b++)
      if ((a * 3 + b * 5 + a * b) % 3 !== 1)
        s.fill(
          [
            [180 + a * 16, 124 + b * 17 - a * 3],
            [196 + a * 16, 121 + b * 17 - a * 3],
            [196 + a * 16, 138 + b * 17 - a * 3],
            [180 + a * 16, 141 + b * 17 - a * 3],
          ],
          C.ink,
        );
});
