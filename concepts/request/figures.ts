import { text } from '../shared/page';
import { bend, type Point } from './line';

// Something next to the line. It shows up when the line has come this far (0 to 1) through the figure.
export interface Extra {
  at: number;
  svg: string;
}
export interface Figure {
  main: Point[];
  extras: Extra[];
}

const r = (v: number) => Math.round(v * 10) / 10;
const small = (w: number) => w < 480;

const other = (at: number, points: Point[], kind = '', bendBy = 26, more = ''): Extra => ({
  at,
  svg: `<path class="other ${kind}" pathLength="1" d="${bend(points, bendBy)}" ${more}/>`,
});
const word = (
  at: number,
  x: number,
  y: number,
  words: string,
  side = 'start',
  kind = '',
): Extra => ({
  at,
  svg: `<text class="word ${kind}" x="${r(x)}" y="${r(y)}" text-anchor="${side}">${text(words)}</text>`,
});
const box = (
  at: number,
  x: number,
  y: number,
  w: number,
  h: number,
  kind = '',
  round = 18,
): Extra => ({
  at,
  svg: `<rect class="box ${kind}" x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="${round}"/>`,
});
const dot = (at: number, x: number, y: number, size: number, kind = ''): Extra => ({
  at,
  svg: `<circle class="dot ${kind}" cx="${r(x)}" cy="${r(y)}" r="${r(size)}"/>`,
});
const mark = (at: number, d: string, kind = ''): Extra => ({
  at,
  svg: `<path class="mark ${kind}" d="${d}"/>`,
});
const tick = (at: number, x: number, y: number, s: number) =>
  mark(at, `M${r(x - s)} ${r(y)}l${r(s * 0.7)} ${r(s * 0.7)}l${r(s * 1.3)} ${r(-s * 1.4)}`);
const cross = (at: number, x: number, y: number, s: number) =>
  mark(
    at,
    `M${r(x - s)} ${r(y - s)}l${r(2 * s)} ${r(2 * s)}m0 ${r(-2 * s)}l${r(-2 * s)} ${r(2 * s)}`,
    'bad',
  );

type Draw = (w: number, h: number) => Figure;

export const figures: Record<string, Draw> = {
  // The main server doesn't answer, so the line turns round and goes to the spare
  adorio: (w, h) => {
    const s = small(w);
    const [left, wide, high] = [w * 0.42, w * 0.54, h * 0.25];
    const x = w * 0.16;
    const [one, two] = [h * 0.1, h * 0.62];
    const back = one + high * 0.5;
    return {
      main: [
        [x, 0],
        [x, back],
        [left - 26, back],
        [left - 26, h * 0.49],
        [x, h * 0.49],
        [x, two + high * 0.5],
        [w * 0.69, two + high * 0.5],
        [w * 0.69, h],
      ],
      extras: [
        box(0, left, one, wide, high, 'gone'),
        word(0, left + 22, one + high / 2 + 6, s ? 'Main server' : 'The main server'),
        cross(0.22, left + wide - 34, one + high / 2, s ? 8 : 12),
        word(0.26, left + 2, one + high + (s ? 24 : 32), 'No answer, twice'),
        box(0, left, two, wide, high),
        word(0, left + 22, two + (s ? 24 : 36), 'The spare'),
        tick(0.82, left + wide - 34, two + (s ? 18 : 30), s ? 8 : 12),
      ],
    };
  },

  // The first tap goes round and gets its tick. The second one stops at the edge
  'nfc-attendance': (w, h) => {
    const s = small(w);
    const size = Math.min(w * 0.5, h * 0.62);
    const [cx, cy] = [w * 0.42, h * 0.5];
    const a = size / 2;
    const b = a * 0.56;
    return {
      main: [
        [cx, 0],
        [cx, cy - b],
        [cx + b, cy - b],
        [cx + b, cy + b],
        [cx - b, cy + b],
        [cx - b, cy - b * 0.2],
        [cx - b * 0.1, cy - b * 0.2],
        [cx - b * 0.1, h],
      ],
      extras: [
        box(0, cx - a, cy - a, size, size, '', 30),
        word(0, cx - a, cy - a - 14, 'The box', 'start'),
        tick(0.66, cx + b * 0.5, cy - b * 0.42, s ? 9 : 15),
        word(0.68, cx + a + 16, cy - a * 0.55, 'First tap: in'),
        other(
          0.74,
          [
            [w - 14, cy + a * 0.45],
            [cx + a + 18, cy + a * 0.45],
          ],
          'bad',
        ),
        mark(0.86, `M${r(cx + a + 13)} ${r(cy + a * 0.45 - 20)}v40`, 'bad'),
        word(0.86, cx + a + 16, cy + a * 0.45 + 46, s ? 'Second: no' : 'Second tap: not counted'),
      ],
    };
  },

  // Two payments at the same moment. One waits for the other, and both get added
  'smartcity-financial': (w, h) => {
    const s = small(w);
    const x = w * 0.36;
    const x2 = w * 0.84;
    const join = h * 0.72;
    return {
      main: [
        [x, 0],
        [x, h],
      ],
      extras: [
        word(0, x - 24, h * 0.14, '฿274', 'end', 'sum'),
        word(0.02, x + 24, h * 0.14, '+100'),
        other(
          0.02,
          [
            [x2, 0],
            [x2, h * 0.34],
            [w * 0.62, h * 0.34],
            [w * 0.62, h * 0.54],
            [x2, h * 0.54],
            [x2, join],
            [x + 8, join],
          ],
          'warm',
        ),
        word(0.02, x2 - 22, h * 0.14, s ? '+50' : '+50, same moment', 'end'),
        box(0, x - (s ? 34 : 50), h * 0.38, s ? 68 : 100, h * 0.12, 'full', 12),
        word(0.45, x - (s ? 48 : 70), h * 0.38 + h * 0.06 + 7, '฿374', 'end', 'sum'),
        word(0.4, w * 0.62 + (s ? 14 : 22), h * 0.44 + 6, 'waits'),
        word(0.86, x - 24, h * 0.92, '฿424', 'end', 'sum'),
        word(0.86, x + 24, h * 0.92, 'Both got added'),
      ],
    };
  },

  // Hours of lectures cut into pieces. The line goes through all of them and one lights up
  chronochunk: (w, h) => {
    const s = small(w);
    const rows = 5;
    const cols = s ? 11 : 20;
    const [left, right] = [w * 0.05 + 14, w * 0.95 - 14];
    const [top, low] = [h * 0.14, h * 0.8];
    const gap = (low - top) / rows;
    const step = (right - left - 60) / (cols - 1);
    const main: Point[] = [[left, 0]];
    for (let i = 0; i < rows; i++) {
      const y = top + gap * (i + 0.5) + gap * 0.3;
      main.push([i % 2 ? right : left, y], [i % 2 ? left : right, y]);
    }
    main.push([right, h]);
    const found = [Math.round(cols * 0.6), 2];
    const extras: Extra[] = [];
    for (let row = 0; row < rows; row++)
      for (let c = 0; c < cols; c++) {
        const hit = c === found[0] && row === found[1];
        const x = left + 30 + c * step;
        const y = top + gap * row + gap * 0.14;
        extras.push(
          box(
            hit ? 0.55 : 0,
            x - step * 0.36,
            y,
            step * 0.72,
            gap * 0.34,
            hit ? 'hit' : 'piece',
            4,
          ),
        );
      }
    extras.push(
      word(0.9, left, h - 10, s ? 'Found at 1:39:19' : 'Found, 1 hour 39 minutes into the lecture'),
    );
    return { main, extras };
  },

  // Low is asleep, high is awake. It only costs money while it's high
  'coding-challenges': (w, h) => {
    const s = small(w);
    const [low, high] = [h * 0.74, h * 0.26];
    const [a, b, c, d] = [w * 0.08, w * 0.4, w * 0.74, w * 0.93];
    return {
      main: [
        [a, 0],
        [a, low],
        [b, low],
        [b, high],
        [c, high],
        [c, low],
        [d, low],
        [d, h],
      ],
      extras: [
        word(0.1, a + 26, low - 20, 'Asleep'),
        word(
          0.42,
          (b + c) / 2,
          high - 22,
          s ? 'You open a problem' : 'You open a problem, it wakes up',
          'middle',
        ),
        word(0.6, (b + c) / 2, high + (s ? 34 : 44), 'Awake', 'middle'),
        word(
          0.8,
          c - 6,
          low + (s ? 30 : 40),
          s ? 'Quiet for 30 min' : 'Quiet for 30 minutes, back to sleep',
          s ? 'end' : 'end',
        ),
      ],
    };
  },

  // What the engine expected after Bb2, move 5 of a real game
  cognimax: (w, h) => {
    const s = small(w);
    const x = w * 0.14;
    const split = h * 0.36;
    const to = w * (s ? 0.62 : 0.66);
    const guesses: [string, number][] = [
      ['f6', 28],
      ['Qxb4', 41],
      ['Qh4', 16],
      ['Nf6', 15],
    ];
    const y = (i: number) => h * (0.12 + i * 0.235);
    const extras: Extra[] = guesses.flatMap(([move, share], i) => [
      ...(i === 1
        ? []
        : [
            other(
              0.24,
              [
                [x, split],
                [w * 0.36, split],
                [w * 0.36, y(i)],
                [to, y(i)],
              ],
              'thin',
              26,
              `style="stroke-width:${r((share / 41) * (s ? 10 : 16))}px"`,
            ),
          ]),
      word(i === 1 ? 0.5 : 0.34, to + 20, y(i) + 6, `${move}, ${share}%`),
    ]);
    extras.push(dot(0.2, x, split, s ? 13 : 20), word(0, x + 28, h * 0.09, 'Bb2'));
    extras.push(word(0.6, to + 20, y(1) + (s ? 27 : 34), 'and it was', 'start', 'soft'));
    return {
      main: [
        [x, 0],
        [x, split],
        [w * 0.36, split],
        [w * 0.36, y(1)],
        [to, y(1)],
        [to, h * 0.47],
        [w * 0.5, h * 0.47],
        [w * 0.5, h],
      ],
      extras,
    };
  },

  // Over one, under the next
  uniloom: (w, h) => {
    const s = small(w);
    const rows = s ? 4 : 5;
    const cols = s ? 7 : 10;
    const [left, right] = [w * 0.05 + 12, w * 0.95 - 12];
    const [top, low] = [h * 0.12, h * 0.88];
    const y = (i: number) => top + ((low - top) * (i + 0.5)) / rows;
    const main: Point[] = [[left, 0]];
    for (let i = 0; i < rows; i++)
      main.push([i % 2 ? right : left, y(i)], [i % 2 ? left : right, y(i)]);
    main.push([rows % 2 ? right : left, h]);
    const extras: Extra[] = [];
    for (let c = 0; c < cols; c++) {
      const x = left + ((right - left) * (c + 1)) / (cols + 1);
      extras.push({
        at: 0,
        svg: `<path class="thread" d="M${r(x)} ${r(top - 8)}V${r(low + 8)}"/>`,
      });
      for (let i = c % 2; i < rows; i += 2)
        extras.push({ at: 0, svg: `<path class="thread over" d="M${r(x)} ${r(y(i) - 17)}v34"/>` });
    }
    return { main, extras };
  },

  // One command, and the folder fills itself
  'create-adorex': (w, h) => {
    const s = small(w);
    const x = w * 0.12;
    const files = ['Express', 'TypeScript', 'Prisma', 'SQLite', 'README'];
    const extras: Extra[] = [word(0, x + 26, h * 0.09, 'npm create adorex', 'start', 'sum')];
    files.forEach((f, i) => {
      const y = h * (0.24 + i * 0.155);
      const at = 0.24 + i * 0.15;
      const x2 = w * 0.3 + (i % 2) * w * 0.12;
      extras.push(
        other(
          at,
          [
            [x, y - 24],
            [x, y],
            [x2, y],
          ],
          'thin',
          20,
        ),
        box(at + 0.06, x2, y - (s ? 15 : 24), s ? 124 : 210, s ? 30 : 48, 'full', 10),
        word(at + 0.06, x2 + (s ? 14 : 22), y + (s ? 5 : 7), f, 'start', 'dark'),
      );
    });
    return {
      main: [
        [x, 0],
        [x, h],
      ],
      extras,
    };
  },

  // Five taps on a heart go in, one request comes out
  social: (w, h) => {
    const s = small(w);
    const mid = w * 0.5;
    const neck = h * 0.56;
    const at = [-2, -1, 1, 2];
    const step = w * 0.17;
    const heart = (x: number, y: number, k: number) =>
      `M${r(x)} ${r(y + k)}C${r(x - k * 2)} ${r(y - k * 0.3)} ${r(x - k * 0.9)} ${r(y - k * 1.5)} ${r(x)} ${r(y - k * 0.5)}C${r(x + k * 0.9)} ${r(y - k * 1.5)} ${r(x + k * 2)} ${r(y - k * 0.3)} ${r(x)} ${r(y + k)}Z`;
    return {
      main: [
        [mid, 0],
        [mid, h],
      ],
      extras: [
        ...at.map((k) =>
          other(
            0.1 + Math.abs(k) * 0.05,
            [
              [mid + k * step, h * 0.2],
              [mid + k * step, neck - Math.abs(k) * h * 0.09],
              [mid + Math.sign(k) * 6, neck],
            ],
            'thin',
            40,
          ),
        ),
        ...[0, ...at].map((k) =>
          mark(0.02 + Math.abs(k) * 0.05, heart(mid + k * step, h * 0.14, s ? 11 : 19), 'heart'),
        ),
        word(
          0.2,
          mid - step * 2.2,
          h * 0.36,
          s ? '' : 'Five quick taps',
          'start',
          s ? 'none' : 'none',
        ),
        word(0.7, mid + 28, h * 0.72, 'One request'),
        word(
          0.7,
          mid + 28,
          h * 0.72 + (s ? 22 : 28),
          s ? 'after 0.1 s' : 'after a tenth of a second',
          'start',
          'soft',
        ),
      ].filter((e) => !e.svg.includes('word none')),
    };
  },

  // One file, one link, and everybody who opens it
  hosting: (w, h) => {
    const s = small(w);
    const x = w * 0.2;
    const [a, b] = [s ? 34 : 56, s ? 42 : 70];
    const cy = h * 0.42;
    const people = 6;
    const extras: Extra[] = [
      box(0, x - a, cy - b, a * 2, b * 2, 'full', 10),
      word(0.4, x, cy + 6, 'file', 'middle', 'dark'),
    ];
    for (let i = 0; i < people; i++) {
      const y = h * (0.1 + (i * 0.7) / (people - 1));
      const end = w * (i % 2 ? 0.92 : 0.82);
      const at = 0.45 + i * 0.06;
      extras.push(
        other(
          at,
          [
            [x + a, cy],
            [w * 0.5, cy],
            [w * 0.5, y],
            [end, y],
          ],
          'thin',
          30,
        ),
        dot(at + 0.08, end, y, s ? 9 : 14),
      );
    }
    extras.push(word(0.9, w * 0.5, h * 0.96, 'Every visit gets counted', s ? 'middle' : 'start'));
    return {
      main: [
        [x, 0],
        [x, h],
      ],
      extras,
    };
  },
};
