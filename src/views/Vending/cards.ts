import { boardAfter, game } from './chess';
import type { Drawn } from './goods';
import { fit, marshmallows, round, text, type G } from './labels';

export interface LiveCard {
  canvas: HTMLCanvasElement;
  // Draws the card as it is after this many seconds. False when nothing changed.
  at: (seconds: number) => boolean;
}

// ---------- chess, played with biscuits

const pieces: Record<string, (g: G) => void> = {
  p(g) {
    g.arc(50, 34, 15, 0, Math.PI * 2);
    g.moveTo(40, 44);
    g.quadraticCurveTo(40, 66, 28, 78);
    g.lineTo(72, 78);
    g.quadraticCurveTo(60, 66, 60, 44);
  },
  r(g) {
    for (const [x, y] of [
      [28, 78],
      [34, 44],
      [28, 38],
      [28, 20],
      [39, 20],
      [39, 28],
      [45, 28],
      [45, 20],
      [55, 20],
      [55, 28],
      [61, 28],
      [61, 20],
      [72, 20],
      [72, 38],
      [66, 44],
      [72, 78],
    ])
      g.lineTo(x, y);
  },
  n(g) {
    g.moveTo(30, 78);
    g.quadraticCurveTo(34, 62, 46, 54);
    g.quadraticCurveTo(38, 54, 32, 60);
    g.quadraticCurveTo(22, 60, 22, 50);
    g.quadraticCurveTo(30, 32, 44, 26);
    g.lineTo(48, 14);
    g.lineTo(55, 25);
    g.bezierCurveTo(78, 32, 78, 60, 72, 78);
  },
  b(g) {
    g.arc(50, 16, 6, 0, Math.PI * 2);
    g.moveTo(50, 20);
    g.bezierCurveTo(76, 42, 66, 54, 60, 58);
    g.lineTo(70, 78);
    g.lineTo(30, 78);
    g.lineTo(40, 58);
    g.bezierCurveTo(34, 54, 24, 42, 50, 20);
  },
  q(g) {
    for (const [x, y] of [
      [30, 78],
      [20, 30],
      [35, 46],
      [38, 20],
      [50, 42],
      [62, 20],
      [65, 46],
      [80, 30],
      [70, 78],
    ])
      g.lineTo(x, y);
  },
  k(g) {
    for (const [x, y] of [
      [46, 10],
      [54, 10],
      [54, 18],
      [62, 18],
      [62, 26],
      [54, 26],
      [54, 36],
    ])
      g.lineTo(x, y);
    g.bezierCurveTo(84, 28, 82, 52, 68, 64);
    g.lineTo(70, 78);
    g.lineTo(30, 78);
    g.lineTo(32, 64);
    g.bezierCurveTo(18, 52, 16, 28, 46, 36);
  },
};

function biscuit(g: G, piece: string, x: number, y: number, size: number) {
  const white = piece === piece.toUpperCase();
  g.save();
  g.translate(x, y);
  g.scale(size / 100, size / 100);
  const shape = () => {
    g.beginPath();
    pieces[piece.toLowerCase()](g);
    g.closePath();
    g.roundRect(24, 74, 52, 13, 5);
  };
  g.lineJoin = 'round';
  g.save();
  g.translate(2, 5);
  shape();
  g.fillStyle = 'rgba(0,0,0,.34)';
  g.fill();
  g.restore();
  shape();
  g.lineWidth = 6;
  g.strokeStyle = white ? '#b8772f' : '#1c0a04';
  g.stroke();
  g.fillStyle = white ? '#f3cf8e' : '#5b2b17';
  g.fill();
  g.fillStyle = white ? '#cf9145' : '#2f1209';
  for (const [dx, dy] of [
    [44, 66],
    [56, 70],
    [51, 56],
  ]) {
    g.beginPath();
    g.arc(dx, dy, 2.2, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

const PLY = 1.05;
const CELL = 112;
const EDGE = 64;

function chessCard(): LiveCard {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext('2d')!;
  let last = '';
  const spot = (square: string) => [
    EDGE + 'abcdefgh'.indexOf(square[0]) * CELL,
    20 + (8 - Number(square[1])) * CELL,
  ];
  return {
    canvas,
    at(seconds) {
      const total = game.moves.length;
      // A pause at the start, a longer one on the mate, then again from the beginning
      const loop = (total + 6) * PLY;
      const now = Math.max(0, (seconds % loop) - 1);
      const done = Math.min(total, Math.floor(now / PLY));
      const slide = done < total ? Math.min(1, ((now / PLY) % 1) / 0.42) : 0;
      const key = `${done}:${slide.toFixed(2)}`;
      if (key === last) return false;
      last = key;
      g.fillStyle = '#12251c';
      g.fillRect(0, 0, 1024, 1024);
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
          g.fillStyle = (x + y) % 2 ? '#2f7a56' : '#a9cfa9';
          g.fillRect(EDGE + x * CELL, 20 + y * CELL, CELL, CELL);
        }
      const before = game.moves[done - 1];
      if (before) {
        g.fillStyle = 'rgba(255,190,70,.5)';
        for (const square of [before.from, before.to]) {
          const [x, y] = spot(square);
          g.fillRect(x, y, CELL, CELL);
        }
      }
      const moving = slide > 0 && done < total ? game.moves[done] : null;
      for (const [square, piece] of boardAfter(done)) {
        if (moving?.from === square) continue;
        const [x, y] = spot(square);
        biscuit(g, piece, x + 4, y + 6, CELL - 8);
      }
      if (moving) {
        const [ax, ay] = spot(moving.from);
        const [bx, by] = spot(moving.to);
        const e = slide * slide * (3 - 2 * slide);
        const piece = boardAfter(done).get(moving.from)!;
        biscuit(g, piece, ax + (bx - ax) * e + 4, ay + (by - ay) * e + 6, CELL - 8);
      }
      g.textBaseline = 'middle';
      g.fillStyle = '#ffc64a';
      const name = game.moves[done - 1]?.name;
      const line =
        done === game.trap.after
          ? game.trap.text
          : done === total
            ? 'Checkmate, move 11'
            : name
              ? `${Math.ceil(done / 2)}${done % 2 ? '.' : '...'} ${name}`
              : 'CogniMax has white';
      fit(g, line, 512, 970, 900, 60, (s) => text(s));
      return true;
    },
  };
}

// ---------- the one command

const COMMAND = 'npm create adorex my-app';
// What its template really puts in the folder
const FILES = [
  'my-app/',
  '  src/index.ts',
  '  src/lib/prisma.ts',
  '  prisma/schema.prisma',
  '  prisma.config.ts',
  '  package.json',
  '  tsconfig.json',
];

function terminalCard(): LiveCard {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 800;
  const g = canvas.getContext('2d')!;
  let last = '';
  return {
    canvas,
    at(seconds) {
      const now = seconds % 11;
      const typed = Math.max(0, Math.min(COMMAND.length, Math.floor((now - 0.9) * 13)));
      const files = Math.max(0, Math.min(FILES.length, Math.floor((now - 3.5) * 5)));
      const key = `${typed}:${files}`;
      if (key === last) return false;
      last = key;
      g.fillStyle = '#17120f';
      g.fillRect(0, 0, 1200, 800);
      g.textAlign = 'left';
      g.textBaseline = 'alphabetic';
      g.font = '500 50px ui-monospace, "JetBrains Mono", Menlo, Consolas, monospace';
      g.fillStyle = '#e8321f';
      g.fillText('$', 70, 120);
      g.fillStyle = '#fff3e2';
      const line = COMMAND.slice(0, typed);
      g.fillText(line, 120, 120);
      if (files === 0) g.fillRect(126 + g.measureText(line).width, 80, 26, 50);
      FILES.slice(0, files).forEach((file, i) => {
        g.fillStyle = i ? '#ffd9c7' : '#ffd873';
        g.fillText(file, 120, 230 + i * 76);
      });
      return true;
    },
  };
}

// ---------- cards that stand still

const still = (w: number, h: number, draw: (g: G) => void): LiveCard => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  let drawn = false;
  return {
    canvas,
    at() {
      if (drawn) return false;
      drawn = true;
      draw(canvas.getContext('2d')!);
      return true;
    },
  };
};

const homes = [
  ['Render', 'Feb 2025'],
  ['DigitalOcean', 'May 2026'],
  ['Azure', 'Aug 2026'],
  ['Northflank', 'Nov 2026'],
  ['Google Cloud', 'Dec 2026'],
];

const homesCard = () =>
  still(1250, 1000, (g) => {
    g.fillStyle = '#ffd347';
    g.fillRect(0, 0, 1250, 1000);
    g.strokeStyle = '#1b1405';
    g.lineWidth = 12;
    g.lineCap = 'round';
    homes.forEach(([name, since], i) => {
      const x = 150;
      const y = 140 + i * 180;
      const last = i === homes.length - 1;
      if (!last) {
        g.beginPath();
        g.moveTo(x, y + 50);
        g.lineTo(x, y + 130);
        g.stroke();
      }
      // Rings from the packet. The one it lives in now is whole, the old ones are bitten.
      g.save();
      g.strokeStyle = last ? '#e2701a' : '#c79a1d';
      g.lineWidth = 30;
      g.beginPath();
      g.arc(x, y, 34, last ? 0 : -0.35, last ? Math.PI * 2 : 4.6);
      g.stroke();
      g.restore();
      g.fillStyle = '#1b1405';
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      g.font = text(82, 800);
      g.fillText(name, 260, y + 4);
      g.textAlign = 'right';
      g.font = text(54, 500);
      g.fillText(since, 1150, y + 6);
    });
  });

const linkCard = () =>
  still(1280, 800, (g) => {
    g.fillStyle = '#b9d3c4';
    g.fillRect(0, 0, 1280, 800);
    g.fillStyle = '#5b150c';
    round(g, 520, 90, 240, 300, 26);
    g.fill();
    g.fillStyle = '#b9d3c4';
    g.beginPath();
    g.moveTo(680, 88);
    g.lineTo(762, 88);
    g.lineTo(762, 170);
    g.fill();
    g.fillStyle = '#e59a83';
    g.beginPath();
    g.moveTo(680, 92);
    g.lineTo(680, 170);
    g.lineTo(758, 170);
    g.fill();
    g.fillStyle = '#c8462c';
    for (const [y, w] of [
      [220, 150],
      [262, 170],
      [304, 110],
    ]) {
      round(g, 555, y, w, 18, 9);
      g.fill();
    }
    g.strokeStyle = '#5b150c';
    g.lineWidth = 18;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(640, 430);
    g.lineTo(640, 520);
    g.moveTo(604, 486);
    g.lineTo(640, 522);
    g.lineTo(676, 486);
    g.stroke();
    g.fillStyle = '#5b150c';
    g.textBaseline = 'middle';
    fit(g, 'oakar.dev/h/your-file', 640, 640, 1100, 110, (s) => text(s, 800));
  });

const chatCard = () =>
  still(1250, 1000, (g) => {
    g.fillStyle = '#7a4b2b';
    g.fillRect(0, 0, 1250, 1000);
    const bubble = (x: number, y: number, w: number, line: string, right: boolean) => {
      g.fillStyle = right ? '#ffb33e' : '#fff0d8';
      round(g, x, y, w, 130, 60);
      g.fill();
      g.beginPath();
      const tail = right ? x + w - 80 : x + 80;
      g.moveTo(tail - 30, y + 110);
      g.lineTo(tail + 30, y + 110);
      g.lineTo(tail + (right ? 30 : -30), y + 190);
      g.fill();
      g.fillStyle = '#3a1f0d';
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      g.font = text(64);
      g.fillText(line, x + w / 2, y + 68);
    };
    bubble(120, 120, 480, 'Hi stranger', false);
    bubble(700, 250, 420, 'Oh, hi', true);
    marshmallows(g, 620, 720, 2.7);
  });

export const drawnCard: Record<Drawn, () => LiveCard> = {
  game: chessCard,
  terminal: terminalCard,
  homes: homesCard,
  link: linkCard,
  chat: chatCard,
};
