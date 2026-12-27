// The first picture and the last one.
import { C, panel } from '../draw/sheet';
import { camera } from '../draw/space';
import type { P } from '../draw/ink';
import { box, place } from '../things/box';
import { knight } from '../things/chess';
import { bot, server, sign } from '../things/machines';
import { coin } from '../things/money';
import { all, oval } from '../things/shapes';
import { lamp, pencil, wires } from '../things/table';

export const opening = (tall = false) => {
  const [w, h] = tall ? [1000, 900] : [1100, 1000];
  const look = camera({
    at: [-1.75, 2.3, -3.6],
    to: [0, 0.5, 0],
    w,
    h,
    zoom: tall ? 1.1 : 1.02,
    cx: 0.5,
    cy: 0.57,
  });
  const [kx, ky, ks] = tall ? [856, 860, 1.12] : [930, 940, 1.2];
  return panel({
    w,
    h,
    label:
      'A table at night under a pink lamp. The white check-in box stands in the middle, with a small printing clock, a server that carries the sign Adorio, a chess knight and a coin around it.',
    draw(s) {
      s.fill(all(w, h), C.night);
      const y = h * 0.5;
      s.fill(
        [
          [0, y],
          [w, y - 40],
          [w, h],
          [0, h],
        ],
        C.ink,
      );
      s.fill(
        [
          [w * 0.44, 130],
          [w * 0.66, 150],
          [w + 120, h * 0.78],
          [-120, h * 0.78],
        ],
        C.dusk,
      );
      s.fill(
        [
          [0, y],
          [w, y - 40],
          [w, y - 22],
          [0, y + 18],
        ],
        C.ink,
      );
      s.clip(
        [
          [0, y + 18],
          [w, y - 22],
          [w, h],
          [0, h],
        ],
        () => {
          s.fill(
            [
              [0, y - 40],
              [w, y - 40],
              [w, h],
              [0, h],
            ],
            C.ink,
          );
          s.round(oval(w / 2, h * 0.8, w * 0.62, h * 0.24), C.pink);
          for (const k of [0.64, 0.74, 0.84, 0.94])
            s.line(
              [
                [-20, h * k + 14],
                [w + 20, h * k - 24],
              ],
              { w: 6 },
            );
        },
      );
      // Behind: the spare with the sign
      const sx = w * (tall ? 0.79 : 0.8);
      const sy = h * (tall ? 0.62 : 0.6);
      const back = camera({
        at: [0.9, 1.4, -5],
        to: [0, 0.4, 0],
        w,
        h,
        zoom: 0.66,
        cx: sx / w,
        cy: (sy - 90) / h,
      });
      s.fill(
        [
          [sx - 90, sy],
          [sx + 90, sy],
          [sx + 250, sy + 40],
          [sx + 60, sy + 50],
        ],
        C.ink,
      );
      server(s, back, {}, [0.72, 0.95, 0.55], { rows: 3, w: 8 });
      const t = back([0, 0.95, 0]);
      sign(s, t[0], t[1] + 4, 0.72, 3);
      const f = look([0, 0, -0.5]);
      s.fill(
        [
          [f[0] - 40, f[1] + 26],
          [f[0] - 330, f[1] - 70],
          [f[0] - 400, f[1] - 150],
          [f[0] - 190, f[1] - 240],
          [f[0] + 120, f[1] - 60],
        ],
        C.ink,
      );
      box(s, look, place(), {
        open: true,
        pencil: true,
        w: 8,
        inside(_, at) {
          wires(
            s,
            Array.from({ length: 10 }, (_v, i): P => at([0.36 + (i % 8) * 0.045, 1.0, 0.72])),
            Array.from(
              { length: 10 },
              (_v, i): P => at([0.2 + (i % 5) * 0.08, 0.52, 0.25 + (i % 7) * 0.09]),
            ),
            34,
            4,
          );
        },
      });
      const [bx, by] = tall ? [140, 800] : [160, 800];
      s.round(oval(bx - 10, by + 4, 150, 20), C.ink);
      bot(s, bx, by, tall ? 0.8 : 0.9, { lean: -7 });
      lamp(s, w * 0.55, 150, 1.0, [
        [w * 0.98, -40],
        [w * 0.72, 20],
        [w * 0.585, 10],
      ]);
      s.round(oval(kx + 40, ky + 4, 150, 26), C.ink);
    },
    over(s) {
      knight(s, kx, ky, ks, { way: -1 });
      coin(s, tall ? 350 : 380, h - 14, 62, { words: '50', flat: 0.62, turn: -8 });
    },
  });
};

export const blank = (tall = false) => {
  const [w, h] = tall ? [1000, 900] : [1300, 780];
  return panel({
    w,
    h,
    label:
      'An empty panel. Only faint pencil guide lines are on it, and the pencil from the workshop table lies across its corner.',
    draw(s) {
      s.fill(all(w, h), C.white);
      const p = { w: 3, c: C.shade };
      s.line(
        [
          [w * 0.33, -10],
          [w * 0.33, h + 10],
        ],
        p,
      ).line(
        [
          [w * 0.66, -10],
          [w * 0.66, h + 10],
        ],
        p,
      );
      s.line(
        [
          [-10, h * 0.33],
          [w + 10, h * 0.33],
        ],
        p,
      ).line(
        [
          [-10, h * 0.66],
          [w + 10, h * 0.66],
        ],
        p,
      );
      s.line(
        [
          [0, h],
          [w, 0],
        ],
        p,
      ).line(
        [
          [0, 0],
          [w, h],
        ],
        p,
      );
    },
    over(s) {
      pencil(s, w * 0.74, h - 56, 1.15, 203);
    },
  });
};
