// The box: parts on the table, the wires, the night of the glue, a card on it.
import { lay, C, panel, type Sheet } from '../draw/sheet';
import { camera, type Look, type V } from '../draw/space';
import type { P } from '../draw/ink';
import { box, place } from '../things/box';
import { hand } from '../things/money';
import { all, block, curve, on, oval, slab, smooth } from '../things/shapes';
import { gun, lamp, pencil, scissors, wires } from '../things/table';

// A board full of holes, with the ESP32 on one end
export function breadboard(
  s: Sheet,
  look: Look,
  spot: Parameters<typeof block>[2],
  size: V,
  w: number,
) {
  const b = block(s, look, spot, size, { side: C.shade, front: C.shade, w });
  for (const v of [0.12, 0.88])
    s.line([b.top(0.03, v), b.top(0.97, v)], { w: w * 0.5, c: v < 0.5 ? C.pink : C.dusk });
  s.line([b.top(0, 0.5), b.top(1, 0.5)], { w: w * 0.9, c: C.shade, from: 1, to: 1 });
  const n = Math.round(size[0] * 20);
  for (let i = 1; i < n; i++)
    for (const v of [0.24, 0.62])
      s.line([b.top(i / n, v), b.top(i / n, v + 0.15)], { w: w * 0.35, c: C.dusk, from: 1, to: 1 });
  return b;
}

export function chip(s: Sheet, look: Look, spot: Parameters<typeof block>[2], size: V, w: number) {
  const b = block(s, look, spot, size, { top: C.ink, front: C.ink, w });
  const can = on(b.top, 0.4, 0.22, 0.5, 0.56);
  s.fill(can, C.white).edges(can, { w: w * 0.5 });
  for (let i = 0; i < 9; i++)
    for (const v of [0.07, 0.93])
      s.round(oval(...b.top(0.08 + i * 0.105, v), w * 0.35, w * 0.35, 6), C.white);
  return b;
}

const arc = (look: Look, a: V, b: V, up: number, lean = 0): P[] =>
  [0, 0.12, 0.32, 0.55, 0.8, 1].map((t) =>
    look([
      a[0] + (b[0] - a[0]) * t + Math.sin(t * 3.14) * lean,
      a[1] + (b[1] - a[1]) * t + Math.sin(t * 3.1416) * up,
      a[2] + (b[2] - a[2]) * t,
    ]),
  );
const cable = (s: Sheet, points: P[], w: number, c: string) => {
  curve(s, points, { w: w * 2, from: 1, to: 1 });
  if (c !== C.ink) curve(s, points, { w, from: 1, to: 1, c });
};

export const parts = (tall = false) => {
  const [w, h] = tall ? [1000, 1180] : [1500, 780];
  const look = tall
    ? camera({ at: [0.5, 4.4, -2.6], to: [-0.05, 0, 0.12], w, h, zoom: 1.55, tilt: -8, cy: 0.47 })
    : camera({ at: [0.5, 3.4, -2.5], to: [0.05, 0, 0.1], w, h, zoom: 0.92 });
  const at = (wide: [number, number], narrow: [number, number]) =>
    tall ? { x: narrow[0], z: narrow[1] } : { x: wide[0], z: wide[1] };
  return panel({
    w,
    h,
    label:
      'Seen from above, the parts on a table: a sheet of white plastic with a hole cut for the screen, a red screen board, a breadboard with an ESP32 and wires, a power bank, scissors and a pencil.',
    draw(s) {
      s.fill(all(w, h), C.pink);
      for (let i = -4; i < 6; i++)
        s.line([look([-4, 0, i * 0.62]), look([4, 0, i * 0.62 + 0.1])], { w: 5 });
      const shadow = (spot: { x: number; z: number; turn?: number }, [a, b]: [number, number]) => {
        const f = place({ x: spot.x - 0.07, z: spot.z - 0.07, turn: spot.turn }, [a / 2, 0, b / 2]);
        s.fill(
          (
            [
              [0, 0, 0],
              [a, 0, 0],
              [a, 0, b],
              [0, 0, b],
            ] as V[]
          ).map((p) => look(f(p))),
          C.ink,
        );
      };
      const lie = (spot: { x: number; z: number; turn?: number }, size: V, o = {}) => {
        shadow(spot, [size[0], size[2]]);
        return block(s, look, spot, size, { side: C.shade, w: 7, ...o });
      };
      // Plastic sheets
      lie({ ...at([-1.55, 0.62], [-0.62, 1.2]), turn: -16 }, [0.7, 0.03, 0.5]);
      const lid = lie({ ...at([-1.2, 0.05], [-0.5, 0.72]), turn: 9 }, [1.05, 0.03, 1.0]);
      for (let i = 1; i < 20; i++)
        s.line([lid.top(0.02, i / 20), lid.top(0.98, i / 20)], { w: 2, c: C.shade });
      const hole = on(lid.top, 0.34, 0.5, 0.38, 0.3);
      s.fill(hole, C.pink)
        .fill(
          [hole[3], hole[2], lid.top(0.72, 0.77), lid.top(0.36, 0.77), lid.top(0.36, 0.5), hole[0]],
          C.ink,
        )
        .edges(hole, { w: 6 });
      for (const v of [0.46, 0.84])
        s.line([lid.top(0.26, v), lid.top(0.8, v)], { w: 3, c: C.dusk });
      for (const u of [0.31, 0.75]) s.line([lid.top(u, 0.4), lid.top(u, 0.9)], { w: 3, c: C.dusk });
      s.words('C² = a² + b²', [0, 0], 100, {
        c: C.dusk,
        matrix: lay(lid.top(0.2, 0.2), lid.top(0.3, 0.2), lid.top(0.2, 0.1), 100),
      });
      lie({ ...at([1.62, 0.66], [0.72, 1.25]), turn: 24 }, [0.5, 0.03, 0.3]);

      // Breadboard, chip, screen board, and the wires between them
      const bb = at([0.42, -0.12], [0.1, -0.12]);
      lie({ ...bb, turn: -4 }, [1.36, 0.08, 0.42]);
      breadboard(s, look, { ...bb, turn: -4 }, [1.36, 0.08, 0.42], 6);
      chip(s, look, { x: bb.x + 0.42, z: bb.z + 0.03, y: 0.08, turn: -4 }, [0.4, 0.06, 0.26], 6);
      const tft = at([0.02, 0.62], [0.42, 0.62]);
      const red = lie({ ...tft, turn: 6 }, [0.66, 0.04, 0.44], { top: C.pink, front: C.ink });
      const slot = on(red.top, 0.32, 0.6, 0.34, 0.34);
      s.fill(slot, C.white).edges(slot, { w: 5 });
      for (let i = 0; i < 12; i++)
        s.round(oval(...red.top(0.95, 0.12 + i * 0.068), 4, 4, 6), C.ink);
      const paint = [
        C.pink,
        C.white,
        C.ink,
        C.dusk,
        C.pink,
        C.white,
        C.shade,
        C.ink,
        C.pink,
        C.dusk,
      ];
      paint.forEach((c, i) =>
        cable(
          s,
          arc(
            look,
            [tft.x + 0.33, 0.05, tft.z - 0.16 + i * 0.03],
            [bb.x + 0.25 + i * 0.04, 0.12, bb.z + 0.17 - (i % 3) * 0.03],
            0.5 + (i % 4) * 0.09,
            0.14 + (i % 3) * 0.12,
          ),
          8,
          c,
        ),
      );
      // Power bank
      const bank = at([-0.72, -0.78], [-0.72, -0.72]);
      const pb = lie({ ...bank, turn: 14 }, [0.56, 0.14, 0.86], {
        top: C.night,
        front: C.ink,
        side: C.ink,
      });
      s.words('25 50 75 100', [0, 0], 100, {
        c: C.white,
        matrix: lay(pb.top(0.12, 0.8), pb.top(0.25, 0.8), pb.top(0.12, 0.72), 100),
      });
      const shine = on(pb.top, 0.3, 0.3, 0.4, 0.3);
      s.fill(shine, C.dusk).fill([shine[0], shine[1], shine[3]], C.shade);
      cable(
        s,
        [
          pb.top(0.5, 1),
          ...[
            [-0.5, 0.02, -0.12],
            [-0.42, 0.02, 0.0],
            [-0.2, 0.02, -0.02],
          ].map(([x, y, z]) => look(tall ? [x - 0.12, y, z - 0.02] : [x + 0.05, y, z])),
          look([bb.x - 0.68, 0.08, bb.z]),
        ] as P[],
        12,
        C.ink,
      );
      const p = look(tall ? [-0.1, 0, -0.95] : [0.12, 0, -0.86]);
      pencil(s, p[0], p[1], 0.95, -7);
      const c = look(tall ? [0.72, 0, -0.62] : [1.55, 0, -0.35]);
      scissors(s, c[0], c[1], 1, tall ? 118 : 150);
    },
  });
};

export const loose = () => {
  const [w, h] = [1000, 900];
  const look = camera({
    at: [-2.7, 1.15, 0.12],
    to: [0.4, 0.78, 0.5],
    w,
    h,
    zoom: 1.28,
    cx: 0.27,
    cy: 0.5,
  });
  const spill: [P[], string][] = [];
  return panel({
    w,
    h,
    label:
      'Inside the box: two breadboards, the ESP32 and a thick tangle of coloured wires going up to the lid. A few wires hang out of the picture.',
    draw(s) {
      s.fill(all(w, h), C.pink);
      s.fill(
        [
          [0, 640],
          [w, 600],
          [w, h],
          [0, h],
        ],
        C.ink,
      );
      box(s, look, place(), {
        open: true,
        w: 10,
        inside(_, at) {
          const inner: Look = (p) => at(p);
          const plug = [
            at([0.3, 1.13, 0.84]),
            at([0.3, 1.06, 0.5]),
            at([0.3, 0.92, 0.5]),
            at([0.3, 0.98, 0.84]),
          ];
          breadboard(s, inner, { x: 0.5, z: 0.66, y: 0.5, turn: 90 }, [0.52, 0.06, 0.3], 7);
          breadboard(s, inner, { x: 0.5, z: 0.18, y: 0.5, turn: 90 }, [0.26, 0.06, 0.3], 7);
          chip(s, inner, { x: 0.34, z: 0.38, y: 0.57, turn: 90 }, [0.32, 0.05, 0.24], 7);
          const paint = [
            C.pink,
            C.dusk,
            C.white,
            C.ink,
            C.pink,
            C.shade,
            C.white,
            C.pink,
            C.dusk,
            C.ink,
            C.white,
            C.pink,
          ];
          paint.forEach((c, i) => {
            const z = 0.82 - i * 0.027;
            const a = at([0.3, 0.99, z]);
            const b = at([0.24, 0.57, 0.86 - (i % 6) * 0.045]);
            const k = Math.sin(i * 2.7) * 62;
            cable(
              s,
              [
                a,
                [a[0] + k * 0.6 - 12, a[1] + 60],
                [(a[0] + b[0]) / 2 + k, (a[1] + b[1]) / 2 + 20],
                [b[0] + k * 0.4, b[1] - 70],
                b,
              ],
              11,
              c,
            );
          });
          [C.shade, C.dusk, C.pink, C.white, C.ink, C.pink].forEach((c, i) => {
            const a = at([0.26, 0.58, 0.74 - i * 0.02]);
            const b = at([0.26, 0.6, 0.25 + i * 0.012]);
            cable(
              s,
              [
                a,
                [a[0] + 50, a[1] - 90 - i * 13],
                [(a[0] + b[0]) / 2, a[1] - 128 - i * 16],
                [b[0] - 34, b[1] - 80 - i * 10],
                b,
              ],
              11,
              c,
            );
          });
          s.fill(plug, C.ink).edges(plug, { w: 8 });
          const start = at([0.22, 0.6, 0.3]);
          spill.push([
            [
              start,
              [start[0] + 60, start[1] - 150],
              [start[0] + 200, start[1] - 190],
              [start[0] + 330, start[1] - 40],
              [start[0] + 380, start[1] + 130],
              [start[0] + 330, start[1] + 330],
            ],
            C.ink,
          ]);
          const low = at([0.05, 0.6, 0.8]);
          spill.push([
            [
              low,
              [low[0] - 90, low[1] + 60],
              [low[0] - 190, low[1] + 40],
              [low[0] - 290, low[1] - 70],
              [low[0] - 340, low[1] - 10],
            ],
            C.pink,
          ]);
          const mid = at([0.05, 0.58, 0.6]);
          spill.push([
            [
              mid,
              [mid[0] - 30, mid[1] + 130],
              [mid[0] + 60, mid[1] + 270],
              [mid[0] + 20, mid[1] + 420],
              [mid[0] + 90, mid[1] + 520],
            ],
            C.white,
          ]);
        },
      });
    },
    over(s) {
      for (const [line, c] of spill) {
        cable(s, line, 13, c);
        const [a, b] = line.slice(-2);
        const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const [x, y] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
        s.line([b, [b[0] + x * 46, b[1] + y * 46]], { w: 26, from: 1, to: 1 });
        s.line(
          [
            [b[0] + x * 40, b[1] + y * 40],
            [b[0] + x * 74, b[1] + y * 74],
          ],
          { w: 9, from: 1, to: 1, c: C.dusk },
        );
      }
    },
  });
};

export const glueNight = () => {
  const [w, h] = [1000, 1300];
  const look = camera({
    at: [-1.75, 2.1, -2.7],
    to: [0, 0.55, 0],
    w,
    h,
    zoom: 0.92,
    cx: 0.4,
    cy: 0.67,
  });
  return panel({
    w,
    h,
    label:
      'Night. The white box stands under a desk lamp with one side open and wires inside, and a hand runs hot glue down its edge.',
    draw(s) {
      s.fill(all(w, h), C.night);
      // Window
      s.fill(
        [
          [70, 70],
          [400, 70],
          [400, 470],
          [70, 470],
        ],
        C.ink,
      );
      s.group('class="m moon"', () => {
        s.round(oval(300, 190, 46, 46), C.white).round(oval(280, 180, 42, 42), C.ink);
        for (const [x, y, r] of [
          [130, 150, 4],
          [200, 260, 3],
          [150, 330, 4],
          [340, 330, 3],
          [110, 250, 3],
        ])
          s.round(oval(x, y, r, r, 6), C.shade);
      });
      // Morning comes while you pass
      s.group('class="m dawn"', () => {
        s.fill(
          [
            [70, 70],
            [400, 70],
            [400, 470],
            [70, 470],
          ],
          C.pink,
        );
        s.clip(
          [
            [70, 70],
            [400, 70],
            [400, 470],
            [70, 470],
          ],
          () => s.round(oval(170, 392, 74, 74), C.white),
        );
      });
      s.fill(
        [
          [70, 400],
          [140, 400],
          [140, 370],
          [210, 370],
          [210, 420],
          [280, 420],
          [280, 385],
          [340, 385],
          [340, 410],
          [400, 410],
          [400, 470],
          [70, 470],
        ],
        C.night,
      );
      s.edges(
        [
          [70, 70],
          [400, 70],
          [400, 470],
          [70, 470],
        ],
        { w: 14, c: C.dusk },
      );
      s.line(
        [
          [235, 70],
          [235, 470],
        ],
        { w: 10, c: C.dusk, from: 1, to: 1 },
      ).line(
        [
          [70, 270],
          [400, 270],
        ],
        { w: 10, c: C.dusk, from: 1, to: 1 },
      );
      s.fill(
        [
          [40, 470],
          [430, 470],
          [430, 500],
          [40, 500],
        ],
        C.dusk,
      );
      // Light, table
      s.fill(
        [
          [0, 830],
          [w, 790],
          [w, h],
          [0, h],
        ],
        C.ink,
      );
      s.fill(
        [
          [560, 250],
          [790, 300],
          [1010, 1000],
          [1010, 1180],
          [-10, 1180],
          [-10, 1010],
        ],
        C.dusk,
      );
      s.fill(
        [
          [0, 830],
          [w, 790],
          [w, 815],
          [0, 855],
        ],
        C.ink,
      );
      s.clip(
        [
          [0, 855],
          [w, 815],
          [w, h],
          [0, h],
        ],
        () => {
          s.fill(
            [
              [0, 800],
              [w, 800],
              [w, h],
              [0, h],
            ],
            C.ink,
          );
          s.round(oval(500, 1090, 640, 190), C.pink);
          for (const y of [960, 1040, 1130, 1210])
            s.line(
              [
                [-20, y + 12],
                [w + 20, y - 26],
              ],
              { w: 6 },
            );
        },
      );
      // Shadow of the box
      s.fill(
        [
          [455, 1258],
          [150, 1130],
          [60, 1050],
          [120, 1000],
          [320, 1000],
          [600, 1100],
        ],
        C.ink,
      );
      box(s, look, place(), {
        open: true,
        pencil: true,
        w: 9,
        inside(_, at) {
          const top = Array.from(
            { length: 15 },
            (_, i): P => at([0.36 + (i % 8) * 0.045, 1.0, 0.72 + (i % 3) * 0.05]),
          );
          const low = Array.from(
            { length: 15 },
            (_, i): P => at([0.2 + (i % 5) * 0.08, 0.52, 0.25 + (i % 7) * 0.09]),
          );
          wires(s, top, low, 46, 5);
        },
      });
      const seam = look([1, 0.72, 0]);
      s.line(
        [
          [seam[0] + 2, seam[1] + 6],
          [seam[0] + 10, seam[1] + 16],
          [seam[0] + 24, seam[1] - 14],
        ],
        { w: 9, smooth: true, c: C.white },
      );
      gun(s, seam[0] + 20, seam[1] - 18, 0.86, 4);
      pencil(s, 90, 1215, 0.8, 9);
      scissors(s, 760, 1200, 0.8, 24);
      lamp(s, 690, 285, 1.1, [
        [1010, 90],
        [840, 40],
        [735, 130],
      ]);
    },
  });
};

export const tapped = () => {
  const [w, h] = [1200, 940];
  const look = camera({
    at: [1.0, 3.0, -2.3],
    to: [0, 0.62, 0],
    w,
    h,
    zoom: 1.24,
    cx: 0.42,
    cy: 0.5,
  });
  return panel({
    w,
    h,
    label:
      'The finished box with a hand holding a card over the sign on its lid. The screen is green and says OK, checked in.',
    draw(s) {
      s.fill(all(w, h), C.shade);
      s.fill(
        [
          [0, 440],
          [w, 350],
          [w, h],
          [0, h],
        ],
        C.ink,
      );
      const { lid } = box(s, look, place(), {
        sign: true,
        w: 10,
        tones: { lid: C.white, front: C.white, side: C.dusk, line: C.ink },
        screen(_, c) {
          const spot = (u: number, v: number): P => {
            const m = (a: P, b: P, t: number): P => [
              a[0] + (b[0] - a[0]) * t,
              a[1] + (b[1] - a[1]) * t,
            ];
            return m(m(c[3], c[2], u), m(c[0], c[1], u), v);
          };
          const say = (words: string, v: number, size: number, colour: string) =>
            s.words(words, [0, 0], 100, {
              anchor: 'middle',
              c: colour,
              matrix: lay(spot(0.5, v), spot(0.5 + size * 0.75, v), spot(0.5, v - size), 100),
            });
          s.fill(c, C.dusk);
          say('Ready to Scan', 0.42, 0.17, C.white);
          s.group('class="m ok"', () => {
            s.fill(c, C.green);
            const badge = Array.from({ length: 16 }, (_, i) =>
              spot(0.5 + Math.cos(i * 0.3927) * 0.21, 0.64 + Math.sin(i * 0.3927) * 0.27),
            );
            s.round(badge, C.white);
            say('OK', 0.56, 0.24, C.ink);
            say('CHECKED IN', 0.12, 0.18, C.ink);
          });
        },
      });
      // Two rings from the buzzer
      const [bx, by] = lid(0.18, 0.62);
      s.group('class="m beep"', () => {
        for (const r of [58, 92])
          s.line(
            [2.5, 2.9, 3.3, 3.7].map((a): P => [bx + Math.cos(a) * r, by + Math.sin(a) * r]),
            { smooth: true, w: 9 },
          );
      });
      s.group('class="m tap"', () => {
        const [x, y] = lid(0.8, -0.06);
        hand(s, x + 40, y - 6, 0.94, 24, () => {
          const c = lid(0.56, 0.1);
          const card = slab(-150, -95, 300, 190, 26).map(([a, b]): P => {
            const t = 0.36;
            return [
              c[0] + 34 + a * Math.cos(t) - b * Math.sin(t),
              c[1] - 14 + (a * Math.sin(t) + b * Math.cos(t)) * 0.92,
            ];
          });
          smooth(
            s,
            card.map(([a, b]): P => [a - 12, b + 22]),
            C.ink,
          );
          smooth(s, card, C.pink, { w: 9 });
          const spot = (a: number, b: number): P => [
            c[0] + 34 + a * Math.cos(0.36) - b * Math.sin(0.36),
            c[1] - 14 + (a * Math.sin(0.36) + b * Math.cos(0.36)) * 0.92,
          ];
          s.fill([spot(-112, -50), spot(-60, -50), spot(-60, 8), spot(-112, 8)], C.white).edges(
            [spot(-112, -50), spot(-60, -50), spot(-60, 8), spot(-112, 8)],
            { w: 5 },
          );
          for (const [y2, l] of [
            [-34, 90],
            [-4, 60],
          ])
            s.line([spot(-34, y2), spot(-34 + l, y2)], { w: 9, from: 1, to: 1 });
        });
      });
    },
  });
};
