// The class bot: the chat, the rules it made up, the formal letter, the lectures it searched.
import { C, lay, panel } from '../draw/sheet';
import type { P } from '../draw/ink';
import { bot, bubble, paper } from '../things/machines';
import { all, curve, oval, slab, smooth } from '../things/shapes';
import { move } from '../things/table';

export const chat = (tall = false) => {
  const [w, h] = tall ? [1000, 1060] : [1300, 780];
  const at: P[] = tall
    ? [
        [250, 190],
        [700, 130],
        [230, 480],
        [790, 420],
        [800, 690],
        [180, 760],
      ]
    : [
        [230, 190],
        [600, 130],
        [180, 470],
        [1010, 170],
        [1090, 430],
        [880, 640],
      ];
  const [bx, by] = tall ? [500, 1000] : [560, 730];
  return panel({
    w,
    h,
    label:
      'A small printing clock leans back happily in the middle of chat bubbles. Three of them say lol, bro and lmao.',
    draw(s) {
      s.fill(all(w, h), C.shade);
      s.fill(
        [
          [0, by - 80],
          [w, by - 130],
          [w, h],
          [0, h],
        ],
        C.white,
      );
      s.line(
        [
          [0, by - 80],
          [w, by - 130],
        ],
        { w: 8 },
      );
      s.round(oval(bx + 40, by + 4, 230, 26), C.ink);
      const say = (i: number, bw: number, bh: number, o: object) =>
        bubble(
          s,
          at[i][0],
          at[i][1],
          bw,
          bh,
          [at[i][0] + (at[i][0] < bx ? 1 : -1) * bw * 0.36, at[i][1] + bh * 0.95],
          { w: 9, ...o },
        );
      say(0, 270, 140, { words: 'lol', size: 88, c: C.pink });
      say(1, 330, 130, { lines: 2 });
      say(2, 260, 130, { lines: 2 });
      say(3, 300, 150, { words: 'bro', size: 92 });
      say(4, 340, 150, { words: 'lmao', size: 88, c: C.pink });
      if (tall) say(5, 230, 120, { lines: 2 });
      bot(s, bx, by, tall ? 1.35 : 1.3, { lean: -11 });
    },
  });
};

export const rules = () => {
  const [w, h] = [760, 1420];
  return panel({
    w,
    h,
    label:
      'Night. The bot sits high on a shelf and prints a long strip of paper with lol, bro and lmao crossed out. The end of the strip runs up again and back into the bot.',
    draw(s) {
      s.fill(all(w, h), C.night);
      s.fill(
        [
          [0, 0],
          [w, 0],
          [w, 130],
          [0, 210],
        ],
        C.ink,
      );
      s.fill(
        [
          [560, 470],
          [w, 455],
          [w, h],
          [470, h],
        ],
        C.ink,
      );
      // Shelf
      s.fill(
        [
          [0, 526],
          [w, 502],
          [w, 542],
          [0, 568],
        ],
        C.dusk,
      ).line(
        [
          [0, 568],
          [w, 542],
        ],
        { w: 10 },
      );
      s.fill(
        [
          [60, 566],
          [110, 564],
          [60, 676],
        ],
        C.dusk,
      ).fill(
        [
          [660, 546],
          [712, 544],
          [712, 656],
        ],
        C.dusk,
      );
      // The end of the strip goes back up, behind everything, into the bot
      const [shape] = [
        [
          [300, 1180],
          [360, 1330],
          [520, 1350],
          [628, 1210],
          [650, 900],
          [648, 560],
          [634, 330],
          [570, 236],
          [470, 290],
        ] as P[],
      ];
      paper(s, shape, 92, 8);
      for (let i = 0; i < 9; i++) {
        const y = 1130 - i * 92;
        s.line(
          [
            [624, y],
            [674, y - 4],
          ],
          { w: 7, c: C.shade, from: 1, to: 1 },
        );
      }
      bot(s, 330, 540, 1.1, { mood: 'stiff', lean: 0, body: C.pink });
      const strip: P[] = [
        [316, 436],
        [314, 540],
        [306, 700],
        [300, 900],
        [298, 1080],
        [300, 1210],
      ];
      paper(s, strip, 318, 9);
      s.fill(
        [
          [180, 426],
          [452, 426],
          [452, 450],
          [180, 450],
        ],
        C.ink,
      );
      for (const [i, word] of ['lol', 'bro', 'lmao'].entries()) {
        const y = 640 + i * 208;
        s.words(word, [308 - i * 4, y + 40], 116, { font: 'a', anchor: 'middle' });
        s.line(
          [
            [180, y + 34 - i * 6],
            [312, y - 12],
            [440, y - 22 + i * 12],
          ],
          { w: 22, smooth: true, c: C.pink },
        );
      }
      s.line(
        [
          [190, 1150],
          [420, 1150],
        ],
        { w: 7, c: C.shade },
      );
    },
  });
};

export const letter = () => {
  const [w, h] = [1000, 900];
  return panel({
    w,
    h,
    label:
      'The bot stands bolt upright next to a large formal letter with ruled lines and a wax seal, between the loose chat bubbles of everyone else.',
    draw(s) {
      s.fill(all(w, h), C.night);
      s.fill(
        [
          [0, 760],
          [w, 740],
          [w, h],
          [0, h],
        ],
        C.ink,
      );
      s.fill(
        [
          [470, 0],
          [900, 0],
          [1060, h],
          [330, h],
        ],
        C.dusk,
      );
      s.round(oval(680, 842, 330, 34), C.ink);
      bubble(s, 170, 170, 250, 140, [250, 300], { lines: 2, c: C.shade, w: 9 });
      bubble(s, 150, 420, 220, 120, [240, 540], { lines: 1, c: C.shade, w: 9 });
      bubble(s, 190, 650, 270, 130, [300, 770], { lines: 2, c: C.shade, w: 9 });
      // The letter
      const at = (p: P[]) => move(p, 545, 420, 1, -3);
      s.fill(
        at([
          [-190, -330],
          [244, -330],
          [244, 330],
          [-190, 330],
        ]),
        C.ink,
      );
      const sheet = at([
        [-210, -346],
        [224, -346],
        [224, 306],
        [-210, 306],
      ]);
      s.fill(sheet, C.white).edges(sheet, { w: 10 });
      const inner = at([
        [-184, -320],
        [198, -320],
        [198, 280],
        [-184, 280],
      ]);
      s.edges(inner, { w: 4, c: C.dusk });
      const row = (y: number, a: number, b: number) =>
        s.line(
          at([
            [a, y],
            [b, y],
          ]),
          { w: 9, from: 1, to: 1 },
        );
      row(-268, 60, 168);
      row(-238, 60, 130);
      row(-170, -150, -20);
      for (let i = 0; i < 6; i++) row(-112 + i * 42, -150, 168 - (i === 5 ? 170 : 0));
      row(176, -150, -40);
      curve(
        s,
        at([
          [-150, 226],
          [-110, 196],
          [-96, 240],
          [-60, 206],
          [-30, 226],
          [20, 214],
        ]),
        { w: 7 },
      );
      s.round(at(oval(120, 214, 58, 54, 11)), C.pink)
        .loop(at(oval(120, 214, 58, 54, 11)), { w: 9 })
        .loop(at(oval(120, 214, 36, 34, 14)), { w: 6 });
      bot(s, 868, 842, 0.88, { mood: 'stiff', body: C.pink });
    },
    over() {},
  });
};

export const lectures = (tall = false) => {
  const [w, h] = tall ? [1000, 1080] : [1500, 760];
  return panel({
    w,
    h,
    label:
      'A long strip of film cut into pieces. Two pieces are lifted out and marked with the lecture times 1:39:19 and 1:40:40. Next to it the bot prints an answer.',
    draw(s) {
      s.fill(all(w, h), C.white);
      s.fill(
        [
          [0, h * 0.78],
          [w, h * 0.72],
          [w, h],
          [0, h],
        ],
        C.pink,
      );
      s.line(
        [
          [0, h * 0.78],
          [w, h * 0.72],
        ],
        { w: 8 },
      );
      const piece = (x: number, y: number, turn: number, k: number, picked = '') => {
        const at = (p: P[]) => move(p, x, y, k, turn);
        s.fill(
          at([
            [-62, -86],
            [76, -86],
            [76, 100],
            [-62, 100],
          ]),
          C.ink,
        );
        const body = at([
          [-70, -92],
          [66, -92],
          [66, 92],
          [-70, 92],
        ]);
        s.fill(body, picked ? C.pink : C.dusk).edges(body, { w: 8 });
        for (const v of [-78, 78])
          for (let i = 0; i < 4; i++) s.fill(at(slab(-58 + i * 32, v - 7, 18, 14, 4)), C.white);
        const frame = at([
          [-56, -58],
          [52, -58],
          [52, 58],
          [-56, 58],
        ]);
        s.fill(frame, picked ? C.white : C.shade).edges(frame, { w: 5 });
        if (!picked)
          s.line(
            at([
              [-40, 20],
              [-10, -14],
              [14, 10],
              [38, -24],
            ]),
            { w: 6, c: C.dusk },
          );
        if (picked) {
          const [a, b, c] = at([
            [-2, 13],
            [-1, 13],
            [-2, 14],
          ]);
          s.words(picked, [0, 0], 27, { font: 'b', anchor: 'middle', matrix: lay(a, b, c) });
        }
      };
      if (tall) {
        for (let i = 0; i < 6; i++)
          if (i !== 2 && i !== 4)
            piece(90 + i * 166, 170 + Math.sin(i * 0.9) * 26, Math.cos(i * 0.9) * 8, 1.02);
        piece(270, 420, -9, 1.75, '1:39:19');
        piece(700, 440, 7, 1.75, '1:40:40');
        bot(s, 270, 1010, 1.15, { lean: -5, body: C.pink });
        paper(
          s,
          [
            [262, 900],
            [300, 990],
            [480, 1000],
            [640, 900],
            [840, 880],
          ],
          190,
          8,
        );
        for (const [i, l] of [230, 190, 210].entries())
          s.line(
            [
              [600, 850 + i * 46],
              [600 + l, 832 + i * 42],
            ],
            { w: 11, from: 1, to: 1 },
          );
      } else {
        for (let i = 0; i < 10; i++)
          if (i !== 4 && i !== 7)
            piece(60 + i * 158, 130 + Math.sin(i * 0.8) * 34, Math.cos(i * 0.8) * 9, 1);
        piece(690, 420, -8, 1.65, '1:39:19');
        piece(1160, 400, 7, 1.65, '1:40:40');
        bot(s, 240, 700, 1.15, { lean: -5, body: C.pink });
        paper(
          s,
          [
            [232, 592],
            [262, 686],
            [420, 700],
            [560, 690],
            [800, 690],
          ],
          170,
          8,
        );
        for (const [i, l] of [300, 230, 270].entries())
          s.line(
            [
              [430, 652 + i * 38],
              [430 + l, 650 + i * 38],
            ],
            { w: 10, from: 1, to: 1 },
          );
      }
    },
  });
};
