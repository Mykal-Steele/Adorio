// The city wallet: two payments at the same moment.
import { C, lay, panel } from '../draw/sheet';
import type { P } from '../draw/ink';
import { coin, hand, wallet } from '../things/money';
import { all, oval } from '../things/shapes';
import { move } from '../things/table';

export const together = (tall = false) => {
  const [w, h] = tall ? [1000, 1060] : [1400, 800];
  const m = w / 2;
  return panel({
    w,
    h,
    label:
      'A wallet that holds 100. From the left a hand brings a coin worth 100, from the right another hand brings one worth 50, both at the same moment.',
    draw(s) {
      s.fill(all(w, h), C.white);
      s.fill(
        [
          [0, h - 130],
          [w, h - 170],
          [w, h],
          [0, h],
        ],
        C.shade,
      ).line(
        [
          [0, h - 130],
          [w, h - 170],
        ],
        { w: 8 },
      );
      s.round(oval(m + 30, h - 66, 330, 34), C.ink);
      wallet(s, m, h - 70, tall ? 1.12 : 1.1, { words: '100' });
      const y = tall ? 320 : 210;
      const d = tall ? 215 : 330;
      // The left hand is the right one, turned over. Its number is written afterwards, so it stays readable.
      const holding = (r: number, colour: string) => () =>
        coin(s, m + d - 34, y - 14, r, { turn: 8, flat: 0.92, body: colour });
      s.group(`transform="matrix(-1 0 0 1 ${w} 0)"`, () =>
        hand(s, m + d + 56, y + 16, 0.95, -14, holding(112, C.pink)),
      );
      hand(s, m + d + 56, y + 16, 0.95, -14, holding(100, C.white));
      s.words('100', [m - d + 22, y + 4], 62, { font: 'a', anchor: 'middle' });
      s.words('50', [m + d - 48, y + 6], 68, { font: 'a', anchor: 'middle' });
    },
  });
};

export const overwritten = () => {
  const [w, h] = [1100, 900];
  return panel({
    w,
    h,
    label:
      'What can go wrong: one slip says 100 plus 100 is 200, a second slip on top says 100 plus 50 is 150. The coin worth 100 has rolled away into the dark.',
    draw(s) {
      s.fill(all(w, h), C.night);
      s.fill(
        [
          [0, 640],
          [w, 600],
          [w, h],
          [0, h],
        ],
        C.ink,
      );
      s.fill(
        [
          [120, 0],
          [600, 0],
          [820, h],
          [-60, h],
        ],
        C.dusk,
      );
      const slip = (x: number, y: number, turn: number, lines: string[], colour: string) => {
        const at = (p: P[]) => move(p, x, y, 1, turn);
        s.fill(
          at([
            [-186, -206],
            [226, -206],
            [226, 232],
            [-186, 232],
          ]),
          C.ink,
        );
        const sheet = at([
          [-206, -220],
          [206, -220],
          [206, 214],
          [170, 196],
          [136, 216],
          [100, 196],
          [66, 216],
          [30, 196],
          [-6, 216],
          [-40, 196],
          [-76, 216],
          [-110, 196],
          [-146, 216],
          [-180, 196],
          [-206, 214],
        ]);
        s.fill(sheet, colour).edges(sheet, { w: 8 });
        lines.forEach((t, i) => {
          const [a, b, c] = at([
            [160, -112 + i * 122],
            [161, -112 + i * 122],
            [160, -111 + i * 122],
          ]);
          s.words(t, [0, 0], 104, { font: 'a', anchor: 'end', matrix: lay(a, b, c) });
        });
        s.line(
          at([
            [-160, 44],
            [170, 40],
          ]),
          { w: 9, from: 1, to: 1 },
        );
      };
      slip(300, 330, -9, ['100', '+100', '200'], C.shade);
      slip(470, 480, 5, ['100', '+50', '150'], C.white);
      s.group('class="m roll"', () =>
        coin(s, 930, 742, 108, { words: '100', turn: 22, flat: 0.86, body: C.pink }),
      );
    },
  });
};

export const added = () => {
  const [w, h] = [900, 1240];
  return panel({
    w,
    h,
    label:
      'Now the wallet does the adding itself. The two coins drop in one after the other and it says 250.',
    draw(s) {
      s.fill(all(w, h), C.pink);
      s.fill(
        [
          [0, h - 170],
          [w, h - 210],
          [w, h],
          [0, h],
        ],
        C.white,
      ).line(
        [
          [0, h - 170],
          [w, h - 210],
        ],
        { w: 8 },
      );
      s.round(oval(490, h - 84, 370, 38), C.ink);
      for (const [x, a, b] of [
        [330, 60, 330],
        [470, 30, 250],
        [610, 80, 360],
      ])
        s.line(
          [
            [x, a],
            [x, b],
          ],
          { w: 9, from: 0.2, to: 1, c: C.white },
        );
      wallet(s, 450, h - 90, 1.32, {
        body: C.green,
        words: '250',
        back: () => {
          s.group('class="m drop one"', () =>
            coin(s, 370, h - 540, 128, { words: '100', turn: -8, flat: 0.94, body: C.pink }),
          );
          s.group('class="m drop two"', () =>
            coin(s, 560, h - 580, 112, { words: '50', turn: 9, flat: 0.94 }),
          );
        },
      });
    },
  });
};
