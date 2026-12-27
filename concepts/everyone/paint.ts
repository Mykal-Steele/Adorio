import { heart, queue, steps } from './places';

type Pen = CanvasRenderingContext2D;
const white = '#ffffff';
const navy = '#12305a';
const coral = '#ff6b57';
const yellow = '#ffc93c';
const deep = '#8cc3da';

const path = (c: Pen, dots: [number, number][], shut = false) => {
  c.beginPath();
  dots.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (shut) c.closePath();
};
const line = (c: Pen, dots: [number, number][], color = white, wide = 0.014) => {
  path(c, dots);
  c.strokeStyle = color;
  c.lineWidth = wide;
  c.stroke();
};
const box = (c: Pen, x: number, y: number, w: number, h: number, color: string, r = 0.02) => {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
const disc = (c: Pen, x: number, y: number, r: number, color: string) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
const circle = (c: Pen, x: number, y: number, r: number, color = white, wide = 0.014) => {
  c.strokeStyle = color;
  c.lineWidth = wide;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.stroke();
};
const word = (c: Pen, s: string, x: number, y: number, size: number, color: string) => {
  // Small numbers and canvas text don't go together, so it's drawn big and scaled
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  c.font = '800 100px Parkinsans, sans-serif';
  c.textAlign = 'center';
  c.fillStyle = color;
  c.fillText(s, 0, 0);
  c.restore();
};

// What's painted on the floor, in a square from 0 to 1
export const paint: Record<string, (c: Pen) => void> = {
  'nfc-attendance': (c) => {
    line(c, queue, deep, 0.11);
    box(c, 0.24, 0.02, 0.5, 0.36, white, 0.03);
    box(c, 0.31, 0.07, 0.36, 0.2, navy, 0.015);
    word(c, 'Tap', 0.49, 0.205, 0.12, white);
    disc(c, 0.32, 0.325, 0.018, navy);
    line(
      c,
      [
        [0.42, 0.325],
        [0.67, 0.325],
      ],
      navy,
      0.018,
    );
  },
  'smartcity-financial': (c) => {
    disc(c, 0.5, 0.48, 0.5, deep);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.16;
      line(c, [
        [0.5 + Math.cos(a) * 0.15, 0.48 + Math.sin(a) * 0.15],
        [0.5 + Math.cos(a) * 0.5, 0.48 + Math.sin(a) * 0.5],
      ]);
    }
    circle(c, 0.5, 0.48, 0.36);
    disc(c, 0.5, 0.48, 0.15, yellow);
  },
  adorio: (c) => {
    box(c, 0.02, 0.08, 0.4, 0.4, deep, 0.03);
    line(
      c,
      [
        [0.12, 0.18],
        [0.32, 0.38],
      ],
      navy,
      0.04,
    );
    line(
      c,
      [
        [0.32, 0.18],
        [0.12, 0.38],
      ],
      navy,
      0.04,
    );
    box(c, 0.55, 0.08, 0.42, 0.4, yellow, 0.03);
    line(
      c,
      [
        [0.2, 0.98],
        [0.2, 0.69],
        [0.74, 0.69],
        [0.74, 0.56],
      ],
      white,
      0.014,
    );
    line(
      c,
      [
        [0.69, 0.6],
        [0.74, 0.545],
        [0.79, 0.6],
      ],
      white,
      0.014,
    );
  },
  chronochunk: (c) => {
    path(
      c,
      [
        [0.3, 0.6],
        [0.3, 0.75],
        [0.46, 0.6],
      ],
      true,
    );
    c.fillStyle = white;
    c.fill();
    box(c, 0.08, 0.1, 0.84, 0.52, white, 0.06);
    for (const [i, w] of [0.62, 0.5].entries())
      box(c, 0.16, 0.18 + i * 0.075, w, 0.036, deep, 0.01);
    box(c, 0.16, 0.36, 0.5, 0.17, coral, 0.02);
    word(c, '1:39:19', 0.41, 0.485, 0.115, white);
  },
  'coding-challenges': (c) => {
    box(c, 0.1, 0, 0.8, 0.12, navy, 0.015);
    word(c, 'Java', 0.5, 0.093, 0.09, white);
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 6; i++)
        box(
          c,
          0.04 + i * 0.16,
          0.355 + r * 0.23,
          0.12,
          0.055,
          i === 3 && r === 1 ? yellow : white,
          0.01,
        );
  },
  cognimax: (c) => {
    box(c, 0.035, 0.015, 0.93, 0.93, white, 0.02);
    for (let i = 0; i < 64; i++)
      if ((i + (i >> 3)) % 2)
        box(c, 0.0571 + (i % 8) * 0.1107, 0.037 + (i >> 3) * 0.1107, 0.1107, 0.1107, deep, 0);
  },
  uniloom: (c) => {
    for (const [i, color] of [coral, yellow, white].entries()) {
      line(
        c,
        [
          [[0.22, 0.5, 0.78][i], -0.02],
          [[0.22, 0.5, 0.78][i], 1],
        ],
        color,
        0.13,
      );
    }
    for (const [i, color] of [yellow, white, coral].entries()) {
      const y = [0.2, 0.48, 0.76][i];
      line(
        c,
        [
          [-0.02, y],
          [1.02, y],
        ],
        color,
        0.13,
      );
    }
    for (const [x, y, color] of [
      [0.22, 0.48, coral],
      [0.5, 0.2, yellow],
      [0.5, 0.76, yellow],
      [0.78, 0.48, white],
    ] as [number, number, string][])
      line(
        c,
        [
          [x, y - 0.066],
          [x, y + 0.066],
        ],
        color,
        0.13,
      );
  },
  'create-adorex': (c) => {
    for (let i = 0; i <= 7; i++)
      line(c, [
        [0.045 + i * 0.13, 0.44],
        [0.045 + i * 0.13, 0.98],
      ]);
    box(c, 0.02, 0.42, 0.96, 0.05, coral, 0);
    word(c, 'npm create adorex', 0.5, 0.33, 0.092, navy);
  },
  social: (c) => {
    path(c, heart, true);
    c.fillStyle = coral;
    c.fill();
  },
  hosting: (c) => {
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      line(c, [
        [0.5, 0.48],
        [0.5 + Math.cos(a) * 0.46, 0.48 + Math.sin(a) * 0.46],
      ]);
    }
    box(c, 0.39, 0.34, 0.22, 0.28, white, 0.015);
    for (let i = 0; i < 3; i++) box(c, 0.425, 0.385 + i * 0.045, 0.15, 0.018, deep, 0.004);
  },
  smaller: (c) => {
    [coral, white, yellow, navy, white, coral, yellow].forEach((color, i) =>
      disc(c, 0.08 + i * 0.14, 0.545, 0.062, color),
    );
  },
  work: (c) => {
    for (let r = 0; r < 5; r++) {
      c.strokeStyle = r % 2 ? white : deep;
      c.lineWidth = 0.055;
      c.beginPath();
      c.ellipse(0.5, 0.01, (0.42 + r * 0.115) * 0.56, 0.42 + r * 0.115, 0, 0.18, Math.PI - 0.18);
      c.stroke();
    }
    box(c, 0.32, 0.03, 0.36, 0.16, navy, 0.015);
    word(c, '60', 0.5, 0.158, 0.13, white);
  },
  skills: (c) => {
    for (let i = 0; i < 27; i++)
      box(
        c,
        0.012 + (i % 9) * 0.11,
        0.245 + Math.floor(i / 9) * 0.2,
        0.096,
        0.075,
        [white, yellow, coral, deep][(i * 3 + Math.floor(i / 9)) % 4],
        0.012,
      );
  },
  certificates: (c) => {
    steps.forEach((h, i) =>
      box(
        c,
        0.018 + i * 0.14,
        0.75 - h,
        0.124,
        h + 0.06,
        [white, yellow, coral, white, coral, yellow, white][i],
        0.01,
      ),
    );
  },
  contact: (c) => {
    line(
      c,
      [
        [0, 0.68],
        [1, 0.68],
      ],
      white,
      0.014,
    );
  },
};
