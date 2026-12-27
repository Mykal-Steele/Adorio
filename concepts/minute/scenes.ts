import { disc, part, poly, rect, till, word, type Key, type Part, type Point } from './cut';

export const paper = {
  red: '#ee4423',
  ink: '#1b1512',
  white: '#f7f1e3',
  sun: '#f6b12d',
  sea: '#1f7a83',
  sky: '#a9cfd0',
};
const { red, ink, white, sun, sea, sky } = paper;

export interface Made {
  id: string;
  long: number;
  ground: string;
  // Colour of the words on that ground
  words: string;
  title: string;
  line: string;
  parts: Part[];
}

// The picture is 1000 by 800
const heart = (x: number, y: number, k: number, fill: string) =>
  poly(
    [
      [0, 0.9],
      [-0.95, -0.05],
      [-0.95, -0.55],
      [-0.6, -0.85],
      [-0.2, -0.8],
      [0, -0.5],
      [0.2, -0.8],
      [0.6, -0.85],
      [0.95, -0.55],
      [0.95, -0.05],
    ].map(([a, b]): Point => [x + a * k, y + b * k]),
    fill,
    k * 0.06,
  );
const tick = (x: number, y: number, k: number, fill: string) =>
  poly(
    [
      [-1, 0],
      [-0.65, -0.35],
      [-0.25, 0.1],
      [0.7, -0.95],
      [1.05, -0.6],
      [-0.22, 0.8],
    ].map(([a, b]): Point => [x + a * k, y + b * k]),
    fill,
    k * 0.07,
  );
const moon = (x: number, y: number, k: number, fill: string) =>
  poly(
    [
      [0.3, -1],
      [-0.35, -0.95],
      [-0.9, -0.4],
      [-0.95, 0.35],
      [-0.45, 0.95],
      [0.3, 1],
      [0.8, 0.65],
      [0.2, 0.55],
      [-0.25, 0.1],
      [-0.25, -0.4],
    ].map(([a, b]): Point => [x + a * k, y + b * k]),
    fill,
    k * 0.05,
  );
const person = (fill: string) =>
  disc(0, -46, 24, fill, 11) +
  poly(
    [
      [-32, 60],
      [-26, -10],
      [0, -22],
      [26, -10],
      [32, 60],
    ],
    fill,
    5,
  );
const sheet = (fill: string, lines: string) =>
  rect(-90, -118, 180, 236, fill) +
  [-70, -32, 6, 44].map((y, i) => rect(-62, y, i % 2 ? 92 : 124, 13, lines, 3)).join('');
// A tower with a face, for everything that's a server
const server = (w: number, h: number, fill: string, slot: string, eyes: string) =>
  rect(-w / 2, -h, w, h, fill) +
  [0.16, 0.28].map((y) => rect(-w * 0.32, -h * (1 - y), w * 0.64, h * 0.05, slot, 3)).join('') +
  eyes;
const open = (w: number, h: number, fill: string) =>
  disc(-w * 0.17, -h * 0.5, w * 0.075, fill, 10) + disc(w * 0.17, -h * 0.5, w * 0.075, fill, 10);
const shut = (w: number, h: number, fill: string) =>
  rect(-w * 0.27, -h * 0.5, w * 0.2, h * 0.026, fill, 3) +
  rect(w * 0.07, -h * 0.5, w * 0.2, h * 0.026, fill, 3);

// The font has no baht sign, so a B gets its line
const baht = (sum: string) =>
  word('B', 325, 508, 130, ink) + rect(319, 392, 13, 138, ink, 2) + word(sum, 490, 518, 165, ink);

const drop = (t: number, x: number, y: number, r = 0): Key[] => [
  [t, x, y - 620, r - 18],
  [t + 0.45, x, y, r],
];

const name = 'OakarOo'.split('');
const spots = [170, 345, 500, 655, 815, 300, 560];

const knight: Point[] = [
  [-120, 230],
  [-105, 120],
  [-40, 20],
  [-60, -10],
  [-150, 40],
  [-190, 5],
  [-175, -50],
  [-80, -150],
  [-60, -225],
  [-20, -180],
  [70, -150],
  [130, -40],
  [135, 110],
  [130, 230],
];

export const scenes: Made[] = [
  {
    id: 'open',
    long: 4,
    ground: red,
    words: white,
    title: 'I build backends.',
    line: 'I’m Oakar Oo. Here are ten projects in one minute.',
    parts: [
      part(rect(-600, -46, 1200, 92, ink), [0, -700, 60, -3], [0.5, 380, 60, -3]),
      part(rect(-600, -30, 1200, 60, sun), [0.25, 1700, 760, 2], [0.75, 640, 760, 2]),
      ...name.map((l, i) =>
        part(
          rect(-86, -132, 172, 250, i > 4 ? sun : i % 2 ? ink : white) +
            word(l, 0, 76, 230, i > 4 ? ink : i % 2 ? white : ink),
          [0.3 + i * 0.12, spots[i], -200, 30],
          [0.75 + i * 0.12, spots[i], i > 4 ? 550 : 265, [-5, 4, -3, 6, -4, 5, -6][i]],
        ),
      ),
    ],
  },
  {
    id: 'nfc-attendance',
    long: 5,
    ground: sun,
    words: ink,
    title: 'NFC Attendance',
    line: 'Tap your card on the box and you’re checked in. 2nd place at a KMUTT hackathon.',
    parts: [
      part(
        poly(
          [
            [170, 700],
            [170, 420],
            [330, 300],
            [830, 300],
            [690, 420],
            [690, 700],
          ],
          white,
        ) +
          poly(
            [
              [690, 700],
              [690, 420],
              [830, 300],
              [830, 575],
            ],
            '#dccfb0',
          ) +
          poly(
            [
              [330, 385],
              [400, 330],
              [690, 330],
              [620, 385],
            ],
            ink,
          ),
        [0, 0, 0],
        [1.25, 0, 0],
        [1.33, 0, 14],
        [1.5, 0, 0],
      ),
      part(
        poly(
          [
            [330, 385],
            [400, 330],
            [690, 330],
            [620, 385],
          ],
          '#2f9e5b',
        ) + tick(510, 358, 26, white),
        [1.4, 0, 0],
      ),
      part(
        rect(-150, -95, 300, 190, red) +
          [38, 66, 94]
            .map(
              (r) =>
                `<path d="M${-50 + r} ${-r * 0.55}q${r * 0.5} ${r * 0.55} 0 ${r * 1.1}" fill="none" stroke="${white}" stroke-width="12"/>`,
            )
            .join(''),
        [0.3, 1250, -80, 40],
        [1.25, 560, 215, -8],
        [1.7, 760, 130, 12],
      ),
      part(
        rect(-190, -50, 380, 100, ink) + word('Checked in', 0, 24, 74, white),
        [1.6, 300, 560, -4, 0.2],
        [1.8, 430, 560, -4],
      ),
      part(
        disc(0, 0, 118, red) +
          poly(
            [
              [-60, 90],
              [-96, 250],
              [-40, 215],
              [0, 250],
              [0, 100],
            ],
            red,
          ) +
          poly(
            [
              [60, 90],
              [96, 250],
              [40, 215],
              [0, 250],
              [0, 100],
            ],
            '#c93417',
          ) +
          word('2nd', 0, 34, 104, white),
        [3, 860, 980, 30],
        [3.4, 850, 520, 8],
      ),
    ],
  },
  {
    id: 'smartcity-financial',
    long: 5,
    ground: sea,
    words: white,
    title: 'Smart City wallet',
    line: 'Two payments at the same moment, and both count. I led the team of three.',
    parts: [
      part(
        rect(220, 260, 560, 400, ink) + rect(250, 295, 500, 330, white) + baht('274'),
        [0, 0, 0],
      ),
      part(rect(250, 295, 500, 330, white) + baht('424'), [1.75, 0, 0]),
      part(
        poly(
          [
            [640, 410],
            [830, 410],
            [830, 540],
            [640, 540],
          ],
          red,
        ) + disc(700, 475, 26, white),
        [0, 0, 0],
      ),
      till(
        1.75,
        part(
          disc(0, 0, 122, sun) + word('+100', 0, 34, 98, ink),
          [0.4, -200, 90, -160],
          [1.6, 380, 200, 0],
          [1.8, 400, 420, 20, 0.05],
        ),
      ),
      till(
        1.75,
        part(
          disc(0, 0, 100, sky) + word('+50', 0, 32, 90, ink),
          [0.4, 1200, 90, 160],
          [1.6, 640, 200, 0],
          [1.8, 600, 420, -20, 0.05],
        ),
      ),
      part(
        rect(-240, -52, 480, 104, sun) + word('Both arrived', 0, 28, 82, ink),
        [2.4, 500, 930, 6],
        [2.8, 500, 712, -3],
      ),
    ],
  },
  {
    id: 'adorio',
    long: 5,
    ground: red,
    words: white,
    title: 'Adorio',
    line: 'When my server goes down, the spare takes over. You still get the page.',
    parts: [
      part(rect(-600, 0, 1200, 90, ink), [0, 500, 715]),
      till(
        2.4,
        part(
          server(250, 440, white, ink, open(250, 440, ink)),
          [0, 480, 722],
          [1.6, 480, 722],
          [1.75, 480, 722, 7],
          [1.95, 480, 722, -5],
          [2.4, 470, 604, -88],
        ),
      ),
      part(server(250, 440, white, ink, shut(250, 440, red)), [2.4, 470, 604, -88]),
      part(server(210, 330, sun, ink, shut(210, 330, ink)), [0, 850, 722]),
      part(
        server(210, 330, sun, ink, open(210, 330, ink)),
        [2.5, 850, 722],
        [2.6, 850, 722, 0, 1.12],
        [2.85, 850, 722],
      ),
      ...[0, 1, 2].map((i) =>
        part(
          person(ink),
          [0.2 + i * 0.2, -160, 660],
          [0.8 + i * 0.2, 130 + i * 72, 660],
          [2.05 - i * 0.08, 130 + i * 72, 660],
          [2.35 - i * 0.08, 400 + i * 40, 330, 14],
          [2.75 - i * 0.08, 560 + i * 72, 660],
        ),
      ),
    ],
  },
  {
    id: 'chronochunk',
    long: 5,
    ground: sky,
    words: ink,
    title: 'ChronoChunk',
    line: 'A Discord bot that answered from our own lectures, with the exact minute.',
    parts: [
      ...Array.from({ length: 10 }, (_, i) =>
        part(
          sheet(i === 6 ? sun : white, ink),
          ...drop(
            0.1 + i * 0.09,
            150 + (i % 5) * 175,
            i < 5 ? 220 : 520,
            [-7, 5, -3, 8, -5, 4, -8, 3, 6, -4][i],
          ),
        ),
      ),
      part(
        disc(0, 0, 132, ink, 18) +
          disc(0, 0, 100, '#dff0ee', 18) +
          poly(
            [
              [82, 104],
              [112, 78],
              [260, 236],
              [222, 270],
            ],
            ink,
          ),
        [1.2, 1200, 300],
        [1.8, 800, 230],
        [2.4, 420, 260],
        [2.9, 335, 505],
      ),
      part(sheet(sun, ink), [3, 325, 520, -8], [3.4, 500, 380, 3, 2.1]),
      part(
        rect(-190, -58, 380, 116, red) + word('1:39:19', 0, 36, 106, white),
        [3.4, 500, 420, -4, 0.3],
        [3.6, 500, 420, -4],
      ),
    ],
  },
  {
    id: 'coding-challenges',
    long: 5,
    ground: ink,
    words: white,
    title: 'Coding Challenges',
    line: 'The server slept until a student needed it. $60 a month became $6.',
    parts: [
      till(1.9, part(moon(780, 170, 92, sun), [0, 0, 0], [1.5, 0, 0], [1.9, 0, -400])),
      till(
        4.1,
        part(disc(780, 200, 150, sun, 18), [1.6, 0, 700], [2, 0, 0], [3.7, 0, 0], [4.1, 0, 760]),
      ),
      part(moon(780, 170, 92, sun), [4.1, 0, -400], [4.5, 0, 0]),
      part(
        server(330, 470, sea, white, shut(330, 470, white)),
        [0, 330, 730],
        [0.7, 330, 730, 0, 1.03],
        [1.4, 330, 730],
      ),
      part(
        server(330, 470, sea, white, open(330, 470, white)),
        [1.6, 330, 730, 0, 1.12],
        [1.85, 330, 730],
      ),
      part(server(330, 470, sea, white, shut(330, 470, white)), [3.8, 330, 730]),
      till(1.5, part(word('z', 0, 0, 120, white), [0.2, 560, 330], [1.5, 640, 200, 12])),
      till(1.5, part(word('z', 0, 0, 80, white), [0.6, 530, 380], [1.5, 575, 300, -8])),
      till(
        2.2,
        part(
          rect(-190, -64, 380, 128, white) + word('Run my code', 0, 26, 74, ink),
          [0.9, 1300, 540, 8],
          [1.35, 735, 540, -3],
        ),
      ),
      part(
        rect(-190, -64, 380, 128, '#2f9e5b') + word('It passes', 0, 28, 82, white),
        [2.2, 735, 540, -3],
      ),
      till(
        3.6,
        part(
          poly(
            [
              [-150, -80],
              [110, -80],
              [170, 0],
              [110, 80],
              [-150, 80],
            ],
            red,
          ) +
            disc(118, 0, 14, ink, 9) +
            word('$60', -30, 40, 118, white),
          [2.8, 1300, 680, 20],
          [3.1, 735, 680, 4],
        ),
      ),
      part(
        poly(
          [
            [-150, -80],
            [110, -80],
            [170, 0],
            [110, 80],
            [-150, 80],
          ],
          sun,
        ) +
          disc(118, 0, 14, ink, 9) +
          word('$6', -30, 40, 118, ink),
        [3.6, 735, 680, -4, 1.2],
        [3.8, 735, 680, -4],
      ),
    ],
  },
  {
    id: 'cognimax',
    long: 5,
    ground: white,
    words: ink,
    title: 'CogniMax',
    line: 'A chess engine that guesses your next move. My research internship at KMUTT.',
    parts: [
      part(
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
          .filter((i) => (i + Math.floor(i / 4)) % 2)
          .map((i) => rect(60 + (i % 4) * 220, 80 + Math.floor(i / 4) * 215, 220, 215, sky))
          .join(''),
        [0, 0, 0],
      ),
      part(
        poly(knight, red) + disc(-70, -75, 13, white, 9),
        [0.1, 270, -300, -20],
        [0.6, 270, 490, 0],
      ),
      ...(
        [
          [530, 175, 0],
          [750, 400, 1],
          [530, 605, 2],
        ] as const
      ).map(([x, y, i]) =>
        part(
          disc(0, 0, 62, i === 1 ? sun : 'none', 14) +
            `<circle r="58" fill="none" stroke="${ink}" stroke-width="12" stroke-dasharray="26 20"/>` +
            word('?', 0, 32, 96, ink),
          [1.1 + i * 0.25, x, y, 0, 0.2],
          [1.35 + i * 0.25, x, y],
        ),
      ),
      part(
        poly(
          [
            [-60, 90],
            [-44, 30],
            [-22, -10],
            [-40, -40],
            [-30, -84],
            [0, -100],
            [30, -84],
            [40, -40],
            [22, -10],
            [44, 30],
            [60, 90],
          ],
          ink,
        ),
        [0.7, 1180, 170],
        [1.1, 860, 170],
        [2.7, 860, 170],
        [3.05, 750, 392],
      ),
      part(
        rect(-150, -50, 300, 100, sun) + word('Guessed', 0, 28, 84, ink),
        [3.3, 770, 575, 5, 0.3],
        [3.5, 770, 575, 5],
      ),
    ],
  },
  {
    id: 'uniloom',
    long: 4.5,
    ground: sun,
    words: ink,
    title: 'Uniloom',
    line: 'A work tracker for teams with coding agents. The invites and setup are mine.',
    parts: [
      ...[0, 1, 2, 3, 4].map((i) =>
        part(
          rect(-45, -400, 90, 760, i % 2 ? red : ink),
          [0.1 + i * 0.12, 230 + i * 135, -500],
          [0.55 + i * 0.12, 230 + i * 135, 420],
        ),
      ),
      ...[0, 1, 2, 3].map((i) =>
        part(
          rect(-420, -42, 840, 84, i % 2 ? white : sea) +
            [0, 1, 2, 3, 4]
              .filter((c) => (c + i) % 2)
              .map((c) => rect(-315 + c * 135, -47, 90, 94, c % 2 ? red : ink, 3))
              .join(''),
          [1.1 + i * 0.3, i % 2 ? 1700 : -700, 170 + i * 160],
          [1.65 + i * 0.3, 500, 170 + i * 160],
        ),
      ),
    ],
  },
  {
    id: 'create-adorex',
    long: 4.5,
    ground: sea,
    words: white,
    title: 'create-adorex',
    line: 'One command and a backend is ready. 30 to 40 students started with it.',
    parts: [
      part(
        rect(-380, -54, 760, 108, ink) + word('npm create adorex', 0, 30, 88, white),
        [0.1, 500, -120, 4],
        [0.5, 500, 110, -2],
      ),
      ...(['Express', 'TypeScript', 'Prisma', 'SQLite'] as const).map((w, i) =>
        part(
          rect(-215 + i * 14, -58, 430 - i * 28, 116, [red, sun, white, sky][i]) +
            word(w, 0, 32, 90, i ? ink : white),
          ...drop(1.1 + i * 0.32, 500 + [0, -14, 10, -6][i], 722 - i * 112, [1, -2, 2, -1][i]),
        ),
      ),
      part(
        poly(
          [
            [-190, 60],
            [0, -70],
            [190, 60],
          ],
          red,
        ) + word('README', 0, 44, 60, white),
        ...drop(2.45, 500, 276),
      ),
    ],
  },
  {
    id: 'social',
    long: 4.5,
    ground: white,
    words: ink,
    title: 'Social',
    line: 'Tap the heart as fast as you like. It leaves as one request.',
    parts: [
      part(
        heart(0, 0, 225, red),
        [0, 340, 380],
        ...[0.6, 0.85, 1.1, 1.35, 1.6].flatMap((t): Key[] => [
          [t, 340, 380],
          [t + 0.08, 340, 380, -4, 0.88],
          [t + 0.17, 340, 380],
        ]),
      ),
      ...[0, 1, 2, 3, 4].map((i) =>
        till(
          2.45,
          part(
            heart(0, 0, 50, i % 2 ? sun : red),
            [0.62 + i * 0.25, 420, 240],
            [1.1 + i * 0.25, 600 + (i % 3) * 110, 110 + (i % 2) * 90, 20 - i * 9],
            [2.15, 600 + (i % 3) * 110, 110 + (i % 2) * 90, 20 - i * 9],
            [2.45, 760, 520, 0, 0.1],
          ),
        ),
      ),
      till(
        2.75,
        part(
          poly(
            [
              [-60, 210],
              [-50, 70],
              [-90, 30],
              [-70, 0],
              [-28, 30],
              [-28, -110],
              [-4, -130],
              [22, -110],
              [24, 0],
              [92, 26],
              [84, 120],
              [58, 210],
            ],
            ink,
          ),
          [0.2, 420, 900],
          [0.55, 380, 560],
          ...[0.6, 0.85, 1.1, 1.35, 1.6].flatMap((t): Key[] => [
            [t, 380, 545],
            [t + 0.08, 368, 505],
            [t + 0.17, 380, 545],
          ]),
          [2.4, 380, 545],
          [2.8, 420, 950],
        ),
      ),
      part(
        rect(-150, -100, 300, 200, sea) +
          poly(
            [
              [-150, -100],
              [0, 30],
              [150, -100],
            ],
            sky,
          ) +
          rect(-128, 34, 256, 78, white) +
          word('1 request', 0, 92, 62, ink),
        [2.1, 760, 530, 0, 0.3],
        [2.4, 760, 530, -4],
        [3.4, 760, 530, -4],
        [3.9, 830, 250, -14],
      ),
    ],
  },
  {
    id: 'hosting',
    long: 4.5,
    ground: red,
    words: white,
    title: 'Hosting',
    line: 'Drop in a file, get a link. Every visit is counted.',
    parts: [
      part(rect(270, 470, 460, 210, ink), [0, 0, 0]),
      part(
        sheet(white, ink),
        [0.2, 500, -200, 14, 1.15],
        [0.9, 500, 360, -3, 1.15],
        [1.3, 500, 520, 0, 1.15],
      ),
      part(
        rect(270, 560, 460, 130, ink) +
          rect(320, 520, 360, 22, sun, 3) +
          word('/h/hello', 500, 650, 84, white),
        [0, 0, 0],
      ),
      ...Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * 6.283 + 0.4;
        return part(
          person(i % 2 ? sun : white),
          [1.7 + i * 0.2, 500 + Math.cos(a) * 760, 330 + Math.sin(a) * 640],
          [
            2.2 + i * 0.2,
            i % 2 ? 860 + ((i >> 1) % 2) * 80 : 140 - ((i >> 1) % 2) * 80,
            160 + (i >> 1) * 150,
          ],
        );
      }),
      ...Array.from({ length: 9 }, (_, i) =>
        part(
          disc(0, 0, 92, sun) + word(String(i), 0, 44, 128, ink),
          [i ? 1.9 + i * 0.2 : 1.3, 500, 200, 0, i ? 1.12 : 0.2],
          [i ? 2 + i * 0.2 : 1.5, 500, 200],
        ),
      ),
    ].map((p, i, all) =>
      i > 10 && i < all.length - 1 ? { ...p, until: all[i + 1].keys[0][0] } : p,
    ),
  },
  {
    id: 'end',
    long: 8,
    ground: ink,
    words: white,
    title: 'Free from June 2027',
    line: 'Software engineer intern at Issa Compass now, looking for my next internship in backend, infra or DevOps.',
    parts: [
      part(rect(-420, -80, 840, 160, red), [0.1, -600, 210, -4], [0.6, 480, 210, -4]),
      part(rect(-360, -80, 720, 160, sun), [0.4, 1700, 420, 3], [0.9, 540, 420, 3]),
      part(word('me@', 0, 50, 150, white), [0.7, 480, 210, -4]),
      part(word('oakar.dev', 0, 52, 160, ink), [1, 540, 420, 3]),
      part(rect(-600, -26, 1200, 52, sea), [1.4, -700, 640, -1], [1.9, 480, 640, -1]),
    ],
  },
];
