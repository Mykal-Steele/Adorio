import { type } from './fonts';
import {
  box,
  clamp,
  colour,
  dot,
  fill,
  horse,
  line,
  pop,
  say,
  scaled,
  step,
  type Pen,
  type Scene,
} from './pen';

// The moving pictures on the board. Each one is drawn on 800 by 800 and says one thing. On a phone
// the top and bottom 100 are cut off. What they do under your hand is in hands.ts.

// ---------------------------------------------------------------- the box

// `done` is how long ago it said yes
export function reader(
  pen: Pen,
  done: number | null,
  card: { x: number; y: number; lean: number },
) {
  fill(pen, done !== null ? '#00ae31' : colour.light);
  // The lid leans towards you
  pen.fillStyle = done !== null ? '#04651f' : '#a9bba6';
  pen.beginPath();
  pen.moveTo(120, 690);
  pen.lineTo(165, 250);
  pen.lineTo(635, 250);
  pen.lineTo(680, 690);
  pen.fill();
  pen.fillStyle = colour.white;
  pen.beginPath();
  pen.moveTo(120, 640);
  pen.lineTo(165, 210);
  pen.lineTo(635, 210);
  pen.lineTo(680, 640);
  pen.fill();
  box(pen, 230, 255, 340, 225, 16, colour.ink);
  if (done !== null) {
    scaled(pen, 400, 368, pop(done, 0, 0.4), () =>
      line(pen, [335, 372, 382, 418, 470, 318], 34, colour.white),
    );
    // Two happy beeps
    for (const [i, x] of [250, 550].entries()) {
      const up = clamp((done - 0.05 - i * 0.16) / 0.8);
      if (up <= 0 || up >= 1) continue;
      pen.globalAlpha = 1 - up;
      const y = 235 - up * 130 - i * 30;
      dot(pen, x, y, 22, colour.white);
      line(pen, [x + 18, y, x + 18, y - 76, x + 46, y - 62], 9, colour.white);
      pen.globalAlpha = 1;
    }
  } else say(pen, 'Tap your card', 400, 382, 40, colour.white, { big: false });
  dot(pen, 400, 565, 30, '#cbd8c5');
  pen.save();
  pen.translate(card.x, card.y);
  pen.rotate(card.lean);
  box(pen, -150, -95, 300, 190, 22, colour.ink);
  box(pen, -126, -70, 74, 92, 8, colour.white);
  dot(pen, -89, -38, 17, colour.mid);
  box(pen, -116, -14, 54, 34, 14, colour.mid);
  line(pen, [-26, -46, 116, -46], 13, colour.white);
  line(pen, [-26, -10, 70, -10], 13, '#7f9688');
  pen.restore();
}

const boxTap: Scene = (pen, time) => {
  const t = time % 4.6;
  const near = step(t, 0.6, 1.45) - step(t, 2.6, 3.4);
  reader(pen, t > 1.5 && t < 4.2 ? t - 1.5 : null, {
    x: 610 - near * 90,
    y: 900 - near * 330,
    lean: 0.22 - near * 0.3,
  });
};

const boxNew: Scene = (pen, time) => {
  const t = time % 6;
  const done = step(t, 3.2, 3.35);
  fill(pen, colour.light);
  box(pen, 60, 190, 420, 420, 34, colour.ink);
  box(pen, 90, 220, 360, 360, 14, done ? '#00ae31' : colour.white);
  if (done) {
    scaled(pen, 270, 400, pop(t, 3.25, 3.7), () =>
      line(pen, [185, 405, 245, 465, 360, 335], 40, colour.white),
    );
  } else {
    code(pen, 120, 250, 30);
  }
  const phone = 540 + (1 - step(t, 0.3, 1)) * 320 + step(t, 5.2, 5.9) * 320;
  box(pen, phone, 270, 200, 360, 30, colour.ink);
  box(pen, phone + 14, 284, 172, 332, 18, colour.mid);
  const typed = Math.floor(step(t, 1.3, 2.4) * 9);
  box(pen, phone + 32, 360, 136, 40, 8, colour.white);
  say(pen, 'your name'.slice(0, typed), phone + 42, 388, 22, colour.ink, {
    big: false,
    align: 'left',
  });
  const press = step(t, 2.6, 2.75) - step(t, 2.85, 3);
  scaled(pen, phone + 100, 446, 1 - press * 0.12, () => {
    box(pen, phone + 32, 422, 136, 48, 10, colour.ink);
    say(pen, 'Register', phone + 100, 454, 24, colour.white, { big: false });
  });
};

// ---------------------------------------------------------------- the wallet

// Not a real code, only the three corners and some squares
function code(pen: Pen, left: number, top: number, cell: number) {
  for (const [x, y] of [
    [0, 0],
    [7, 0],
    [0, 7],
  ]) {
    const at = [left + x * cell, top + y * cell];
    const c = cell / 30;
    box(pen, at[0], at[1], 70 * c, 70 * c, 6 * c, colour.ink);
    box(pen, at[0] + 14 * c, at[1] + 14 * c, 42 * c, 42 * c, 3 * c, colour.white);
    box(pen, at[0] + 24 * c, at[1] + 24 * c, 22 * c, 22 * c, 2 * c, colour.ink);
  }
  pen.fillStyle = colour.ink;
  for (let i = 0; i < 100; i++) {
    const x = i % 10;
    const y = Math.floor(i / 10);
    const corner = (x < 3 && (y < 3 || y > 6)) || (x > 6 && y < 3);
    if (!corner && (x * 7 + y * 13 + x * y * 5) % 3 === 0)
      pen.fillRect(left + x * cell, top + y * cell, cell, cell);
  }
}

export interface Purse {
  balance: number;
  // How far the number has settled after the last change, from 0 to 1
  hit: number;
  // How far the code is scanned, and how far the train has gone. 0 when nothing happens.
  scan: number;
  ride: number;
  words?: string;
}

export function purse(pen: Pen, { balance, hit, scan, ride, words = 'in the wallet' }: Purse) {
  fill(pen, colour.light);
  scaled(pen, 400, 220, 0.86 + 0.14 * hit, () =>
    say(pen, `฿${balance}`, 400, 262, 170, colour.ink),
  );
  say(pen, words, 400, 322, 40, '#3d5245', { big: false });

  box(pen, 70, 370, 315, 325, 24, colour.white);
  code(pen, 132, 392, 19);
  if (scan > 0 && scan < 1)
    line(pen, [112, 392 + scan * 190, 342, 392 + scan * 190], 9, colour.red);
  say(pen, 'Top up ฿100', 227, 655, 42, colour.ink);

  pen.save();
  pen.beginPath();
  pen.roundRect(415, 370, 315, 325, 24);
  pen.clip();
  fill(pen, colour.dark);
  // Out on the right, and back in from the left
  const x = 572 + (ride < 0.5 ? ride * ride * 1300 : -((1 - ride) ** 2) * 1300);
  box(pen, x - 105, 410, 210, 140, 30, colour.white);
  for (const side of [-68, 8]) box(pen, x + side, 438, 60, 50, 10, colour.mid);
  box(pen, x - 105, 508, 210, 14, 0, colour.red);
  dot(pen, x - 56, 556, 15, colour.ink);
  dot(pen, x + 56, 556, 15, colour.ink);
  line(pen, [400, 576, 750, 576], 7, '#8fc7a5');
  say(pen, 'Metro ฿25', 572, 655, 42, colour.white);
  pen.restore();
}

const wallet: Scene = (pen, time) => {
  const t = time % 7;
  const topped = t > 1.6;
  const paid = t > 4.2;
  purse(pen, {
    balance: paid ? 195 : topped ? 220 : 120,
    hit: paid ? pop(t, 4.15, 4.55) : topped ? pop(t, 1.55, 1.95) : 1,
    scan: clamp((t - 0.8) / 0.8),
    ride: step(t, 3.6, 4.8) % 1,
  });
};

// Two payments that come at the same moment, taken one after the other
export interface Queue {
  balance: number;
  hit: number;
  moving: { x: number; y: number }[];
  words: string;
  shown: number;
}

export function queue(pen: Pen, { balance, hit, moving, words, shown }: Queue) {
  fill(pen, colour.light);
  scaled(pen, 400, 480, 0.8 + 0.2 * hit, () => say(pen, `฿${balance}`, 400, 500, 220, colour.ink));
  for (const { x, y } of moving) {
    box(pen, x - 85, y - 55, 170, 100, 20, colour.red);
    say(pen, '−10', x, y + 18, 64, colour.white);
  }
  pen.globalAlpha = shown;
  say(pen, words, 400, 620, 50, colour.ink);
  pen.globalAlpha = 1;
}

const walletQueue: Scene = (pen, time) => {
  const t = time % 5;
  const first = step(t, 0.7, 1.4);
  const second = Math.max(step(t, 0.7, 1.2) * 0.25, step(t, 1.7, 2.4));
  const after1 = t > 1.4;
  const after2 = t > 2.4;
  queue(pen, {
    balance: after2 ? 80 : after1 ? 90 : 100,
    hit: after2 ? pop(t, 2.35, 2.75) : after1 ? pop(t, 1.35, 1.75) : 1,
    moving: (
      [
        [-1, first],
        [1, second],
      ] as const
    )
      .filter(([, going]) => going < 1)
      .map(([side, going]) => ({
        x: 400 + side * (110 + (1 - going) * 170),
        y: 400 - (1 - going) * 190,
      })),
    words: 'Both went through',
    shown: step(t, 2.9, 3.2),
  });
};

// ---------------------------------------------------------------- the server

export interface Machine {
  lazy: boolean;
  time: number;
  // 0 asleep, 1 wide awake
  awake: number;
  look: { x: number; y: number };
  // Somebody's code: how far in it is, and since when it has its tick
  page: { x: number; tick: number };
  // How far the bill has come down, from 60 to 6
  saved?: number;
}

// The nought drops off the bill
function bill(pen: Pen, saved: number) {
  const [size, y] = [76, 668];
  const at = { align: 'left' as const };
  pen.font = `880 ${size}px ${type.big}`;
  const six = pen.measureText('$6').width;
  const nought = pen.measureText('0').width;
  const rest = pen.measureText(' a month').width;
  const goes = step(saved, 0.25, 1);
  const left = 400 - (six + rest + nought * (1 - goes)) / 2;
  const ink = saved < 0.25 ? '#ffb4a8' : colour.white;
  say(pen, '$6', left, y, size, ink, at);
  say(pen, ' a month', left + six + nought * (1 - goes), y, size, ink, at);
  if (saved >= 1) return;
  pen.save();
  pen.translate(left + six + nought / 2, y - 26 + saved * saved * 190);
  pen.rotate(saved * 1.6);
  say(pen, '0', 0, 26, size, '#ffb4a8');
  pen.restore();
}

export function machine(pen: Pen, { lazy, time, awake, look, page, saved = 1 }: Machine) {
  fill(pen, lazy ? colour.dark : colour.light);
  const breath = Math.sin(time * 1.6) * 6 * (1 - awake);
  box(pen, 210, 270 - breath, 380, 290 + breath, 30, colour.ink);
  for (const x of [325, 475]) {
    if (awake > 0.05) {
      pen.fillStyle = colour.white;
      pen.beginPath();
      pen.ellipse(x, 390, 38, 38 * awake, 0, 0, 7);
      pen.fill();
      dot(pen, x + look.x, 392 + look.y * awake, 15 * awake, colour.ink);
    } else
      line(pen, [x - 32, 396 - breath, x, 408 - breath, x + 32, 396 - breath], 11, colour.white);
  }
  for (let i = 0; i < 4; i++)
    line(pen, [270 + i * 76, 500, 300 + i * 76, 500], 12, i < awake * 4 ? '#5bd08a' : '#39453e');
  if (lazy) {
    const { x, tick } = page;
    box(pen, x, 300, 150, 190, 14, colour.white);
    for (let i = 0; i < 4; i++)
      line(pen, [x + 26, 338 + i * 30, x + [110, 80, 96, 60][i], 338 + i * 30], 9, colour.mid);
    scaled(pen, x + 110, 455, tick, () => {
      dot(pen, x + 110, 455, 34, '#00ae31');
      line(pen, [x + 94, 456, x + 106, 468, x + 128, 442], 9, colour.white);
    });
    if (awake < 0.1)
      for (let i = 0; i < 3; i++) {
        const up = (time * 0.35 + i / 3) % 1;
        pen.globalAlpha = Math.sin(up * Math.PI);
        say(pen, 'z', 600 + up * 70, 270 - up * 120, 44 + up * 40, colour.white);
      }
    pen.globalAlpha = 1;
  }
  if (lazy) bill(pen, saved);
  else say(pen, '$60 a month', 400, 668, 76, colour.red);
}

const server =
  (lazy: boolean): Scene =>
  (pen, time) => {
    // Awake for nothing at first. Then it nods off, and only somebody's code wakes it.
    const t = time % 10;
    machine(pen, {
      lazy,
      time,
      awake: lazy ? 1 - step(t, 1.5, 1.9) + step(t, 5.4, 5.6) - step(t, 8.6, 9.1) : 1,
      look: { x: lazy && t > 3 ? -12 : Math.sin(time * 0.9) * 16, y: 0 },
      page: { x: -230 + (step(t, 4.4, 5.3) - step(t, 7.5, 8.3)) * 280, tick: pop(t, 7.1, 7.5) },
      saved: clamp((t - 1.9) / 0.7),
    });
  };

export const tile = (n: number) => ({
  x: 140 + ((n - 1) % 5) * 130,
  y: 330 + Math.floor((n - 1) / 5) * 140,
});

// `lit` says how far a number has turned green, `wrong` which one was pressed by mistake
export function numbers(
  pen: Pen,
  lit: (n: number) => number,
  passed: number,
  wrong: { n: number; shake: number } | null = null,
) {
  fill(pen, colour.light);
  say(pen, 'Odd numbers up to 10', 400, 200, 48, colour.ink);
  for (let n = 1; n <= 10; n++) {
    const { x, y } = tile(n);
    const on = lit(n);
    const no = wrong?.n === n ? wrong.shake : 0;
    scaled(pen, x + no * 9, y, 0.75 + 0.25 * on, () => {
      box(pen, x - 56, y - 56, 112, 112, 20, no ? colour.red : on > 0 ? colour.mid : '#d3dfc8');
      say(pen, `${n}`, x, y + 23, 62, no || on > 0 ? colour.white : '#6f8274');
    });
  }
  scaled(pen, 400, 640, passed, () => say(pen, 'Passed', 400, 660, 64, '#0b7d2e'));
}

const odd: Scene = (pen, time) => {
  // It only shows how one is pressed. The rest is up to you.
  const t = time % 5;
  numbers(pen, (n) => (n === 1 ? pop(t, 0.8, 1.15) - step(t, 4.4, 4.7) : 0), 0);
};

// ---------------------------------------------------------------- the bot

export const banned = [
  { word: 'lol', half: 160, y: 285 },
  { word: 'bro', half: 190, y: 455 },
  { word: 'lmao', half: 260, y: 625 },
];

// `struck` says for each word how far the red line has come, `free` how long all of them have been
// allowed
export function rules(pen: Pen, struck: number[], time: number, free = -1) {
  fill(pen, colour.ink);
  banned.forEach(({ word, half, y: rests }, i) => {
    const up = free > i * 0.1 ? Math.abs(Math.sin((free - i * 0.1) * 7)) : 0;
    const y = rests - up * 34 * clamp(1.8 - free);
    const bar = struck[i];
    const shake = bar > 0 && bar < 0.999 ? Math.sin(time * 90) * 7 : 0;
    say(pen, word, 400 + shake, y, 170, bar > 0 ? '#6b776f' : colour.white);
    if (bar > 0) line(pen, [400 - half * bar, y - 40, 400 + half * bar, y - 62], 26, colour.red);
  });
}

const bot: Scene = (pen, time) => {
  const t = time % 6;
  rules(
    pen,
    [0, 1, 2].map((i) => pop(t, 0.7 + i * 0.6, 0.95 + i * 0.6)),
    time,
  );
};

// A real answer it gave, with the minute of the lecture it came from. `goes` is how far along the
// lecture the red line stands.
export function lecture(pen: Pen, asked: number, answered: number, rows: number, goes: number) {
  fill(pen, colour.light);
  const at = { big: false, align: 'left' as const };
  scaled(pen, 700, 170, asked, () => {
    box(pen, 250, 125, 480, 90, 30, colour.mid);
    say(pen, 'How is a file stored?', 490, 184, 42, colour.white, { big: false });
  });
  scaled(pen, 80, 260, answered, () => {
    box(pen, 70, 245, 500, 240, 30, colour.ink);
    ['Block A: 1, 2, 3', 'Block B: 4, 5, 6', 'Block C: 7, 8, 9'].forEach((row, i) => {
      if (i < rows) say(pen, row, 110, 315 + i * 62, 46, colour.white, at);
    });
  });
  const x = 80 + goes * 420;
  for (let i = 0; i < 40; i++) {
    const h = 14 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)) * 56;
    const bar = 86 + i * 16;
    line(pen, [bar, 592 - h / 2, bar, 592 + h / 2], 8, bar < x ? colour.mid : '#b9c9b4');
  }
  if (goes >= 0) {
    line(pen, [x, 560, x, 634], 10, colour.red);
    // Runs up to the minute it found
    const all = Math.round(goes * 6040);
    const two = (n: number) => `${n}`.padStart(2, '0');
    const clock = `${Math.floor(all / 3600)}:${two(Math.floor(all / 60) % 60)}:${two(all % 60)}`;
    say(pen, `Lecture, ${clock}`, 80, 538, 44, colour.ink, at);
  }
}

const botSource: Scene = (pen, time) => {
  ask(pen, (time % 8) - 0.3);
};

// Somebody asks, it looks along the lecture, and answers from the minute it found
export function ask(pen: Pen, t: number) {
  const goes = step(t, 0.5, 1) * 1.35 - step(t, 1, 1.4) * 0.8 + step(t, 1.4, 1.9) * 0.45;
  lecture(pen, pop(t, 0, 0.3), pop(t, 2.1, 2.5), Math.floor((t - 2.2) / 0.3), t > 0.5 ? goes : -1);
}

const botRule: Scene = (pen, time) => {
  const t = time % 6;
  fill(pen, colour.dark);
  const said = pop(t, 0.5, 0.9);
  scaled(pen, 120, 300, said, () => {
    box(pen, 90, 190, 480, 130, 34, colour.white);
    say(pen, 'a real message', 330, 272, 52, colour.ink, { big: false });
    pen.fillStyle = colour.white;
    pen.beginPath();
    pen.moveTo(130, 310);
    pen.lineTo(110, 366);
    pen.lineTo(190, 316);
    pen.fill();
  });
  const rule = pop(t, 1.7, 2.1);
  if (rule > 0) line(pen, [330, 350, 330 + 60 * rule, 350 + 80 * rule], 12, '#8fc7a5');
  // Taken back later
  scaled(pen, 480, 520, rule - step(t, 4.3, 4.6), () => {
    box(pen, 250, 440, 460, 170, 24, colour.ink);
    say(pen, 'a rule', 480, 548, 76, colour.white);
  });
};

// ---------------------------------------------------------------- the chess engine

// Both dials are 4.4 seconds round, so one move of each can be compared
const chess: Scene = (pen, time) => {
  const t = time % 7.2;
  const lap = clamp(t / 4.4);
  fill(pen, colour.light);
  const clock = (y: number, name: string, seconds: string, part: number, moves: number) => {
    dot(pen, 230, y, 118, colour.ink);
    dot(pen, 230, y, 98, colour.white);
    const a = -Math.PI / 2 + part * Math.PI * 2;
    pen.fillStyle = colour.red;
    pen.beginPath();
    pen.moveTo(230, y);
    pen.arc(230, y, 98, -Math.PI / 2, a);
    pen.fill();
    line(pen, [230, y, 230 + Math.cos(a) * 76, y + Math.sin(a) * 76], 12, colour.ink);
    say(pen, name, 388, y - 58, 38, '#3d5245', { big: false, align: 'left' });
    say(pen, seconds, 385, y + 26, 86, colour.ink, { align: 'left' });
    say(pen, moves === 1 ? '1 move' : `${moves} moves`, 388, y + 82, 46, '#b3210f', {
      big: false,
      align: 'left',
    });
  };
  clock(265, 'CogniMax', '4.4 s', lap, lap === 1 ? 1 : 0);
  // Its hand has gone round this far for one move, and then it starts the next
  clock(545, 'Stockfish', '0.03 s', 0.03 / 4.4, Math.floor((lap * 4.4) / 0.03));
};

// What he took from it: the question and the goal come first, and it has to come out the same twice
const chessNotes: Scene = (pen, time) => {
  const t = time % 7;
  fill(pen, colour.mid);
  box(pen, 120, 110, 560, 580, 18, colour.white);
  const at = { big: false, align: 'left' as const };
  ['Question', 'Goal'].forEach((name, i) => {
    const y = 210 + i * 130;
    say(pen, name, 180, y, 50, colour.ink, at);
    const written = step(t, 0.3 + i * 0.9, 1.1 + i * 0.9);
    line(pen, [184, y + 42, 184 + 430 * written, y + 42], 9, colour.mid);
  });
  ['First run', 'Second run'].forEach((name, i) => {
    const y = 480 + i * 110;
    const on = 2.4 + i * 1.5;
    box(pen, 180, y, 320 * step(t, on, on + 1), 74, 12, colour.red);
    say(pen, name, 206, y + 50, 40, t > on + 0.5 ? colour.white : '#6f8274', at);
    scaled(pen, 575, y + 37, pop(t, on + 1.05, on + 1.4), () => {
      dot(pen, 575, y + 37, 40, '#00ae31');
      line(pen, [557, y + 38, 570, y + 52, 595, y + 22], 10, colour.white);
    });
  });
};

const squares = (pen: Pen, up = 0) => {
  for (let i = 0; i < 20; i++) {
    pen.fillStyle = (i + Math.floor(i / 4)) % 2 ? colour.mid : colour.light;
    pen.fillRect((i % 4) * 200, Math.floor(i / 4) * 200 - up, 200, 200);
  }
};

export const start = { x: 300, y: 600 };
export const goals = [
  { x: 100, y: 200 },
  { x: 500, y: 200 },
  { x: 700, y: 400 },
];

export interface Bets {
  // How likely each place looks to it. Thicker means more likely.
  odds: number[];
  grown?: number;
  // The one it has bet on, and how far that has come out
  bet: number;
  out: number;
  you: { x: number; y: number };
  // What came of it, under the board
  words?: string;
  count?: string;
}

// You can go to three places. It bets on one before you move.
export function bets(pen: Pen, { odds, grown = 1, bet, out, you, words, count }: Bets) {
  squares(pen, 100);
  goals.forEach(({ x, y }, i) => {
    const bend = [start.x + (x - start.x) * 0.1, start.y + (y - start.y) * 0.75];
    pen.strokeStyle = colour.ink;
    pen.globalAlpha = Math.min(1, 0.35 + odds[i]);
    pen.lineWidth = 8 + odds[i] * 62;
    pen.lineCap = 'round';
    pen.beginPath();
    pen.moveTo(start.x, start.y);
    for (let k = 1; k <= 24; k++) {
      const u = (k / 24) * grown;
      pen.lineTo(
        (1 - u) ** 2 * start.x + 2 * u * (1 - u) * bend[0] + u * u * x,
        (1 - u) ** 2 * start.y + 2 * u * (1 - u) * bend[1] + u * u * y,
      );
    }
    pen.stroke();
    pen.globalAlpha = 1;
    dot(pen, x, y, 46, colour.ink);
  });
  const { x, y } = goals[bet];
  scaled(pen, x, y, out, () => {
    dot(pen, x, y, 88, colour.red);
    if (Math.hypot(you.x - x, you.y - y) > 60) say(pen, 'its bet', x, y + 13, 44, colour.white);
  });
  dot(pen, you.x, you.y, 66, colour.ink);
  dot(pen, you.x, you.y, 60, colour.white);
  say(pen, 'you', you.x, you.y + 13, 42, colour.ink);
  if (!words) return;
  box(pen, 410, 520, 370, count ? 160 : 110, 24, colour.ink);
  say(pen, words, 595, 590, 44, colour.white);
  if (count) say(pen, count, 595, 645, 34, colour.white, { big: false });
}

const chessGuess: Scene = (pen, time) => {
  const t = time % 6;
  const goes = step(t, 2.6, 2.9);
  bets(pen, {
    odds: [0.12, 0.64, 0.24],
    grown: step(t, 0.3, 1.1),
    bet: 1,
    out: pop(t, 1.5, 1.9) - step(t, 5.5, 5.8),
    you: {
      x: start.x + (goals[1].x - start.x) * goes,
      y: start.y + (goals[1].y - start.y) * goes,
    },
    words: t > 3.1 && t < 5.6 ? 'Saw it coming' : '',
  });
};

// ---------------------------------------------------------------- this site

// Every move from one home to the next is a knight's move
const homes = [
  { name: ['Render'], x: 0, y: 3 },
  { name: ['Digital-', 'Ocean'], x: 1, y: 1 },
  { name: ['Azure'], x: 3, y: 2 },
  { name: ['North-', 'flank'], x: 2, y: 0 },
  { name: ['Google', 'Cloud'], x: 0, y: 1 },
];

const little = (pen: Pen, x: number, y: number) => {
  box(pen, x - 52, y - 40, 104, 80, 14, colour.red);
  box(pen, x - 40, y - 16, 80, 44, 5, colour.white);
  for (let i = 0; i < 3; i++) dot(pen, x - 34 + i * 16, y - 28, 5, colour.white);
};

// The site stands on home number `at` and is `go` of the way to the next
export function moves(pen: Pen, at: number, go: number) {
  squares(pen);
  homes.forEach(({ name: [name, rest], x, y }, i) => {
    if (i > at + (go > 0.9 ? 1 : 0)) return;
    const isLight = (x + y) % 2 === 0;
    const ink = isLight ? colour.ink : colour.white;
    const now = i === at;
    pen.globalAlpha = now ? 1 : 0.88;
    say(pen, name, x * 200 + 100, y * 200 + (rest ? 158 : 178), 36, ink, { big: false });
    if (rest) say(pen, rest, x * 200 + 100, y * 200 + 190, 36, ink, { big: false });
    pen.globalAlpha = 1;
  });
  const a = homes[at];
  const b = homes[Math.min(4, at + 1)];
  const x = (a.x + (b.x - a.x) * go) * 200 + 100;
  little(pen, x, (a.y + (b.y - a.y) * go) * 200 + 74 - Math.sin(go * Math.PI) * 110);
}

const site: Scene = (pen, time) => {
  const t = time % 8;
  const at = Math.min(4, Math.floor(t / 1.2));
  moves(pen, at, at < 4 ? step((t % 1.2) / 1.2, 0.55, 1) : 0);
};

// `up` says how far each machine stands, `at` where the site is between the two
export function pair(pen: Pen, up: [number, number], at: number, high: number) {
  fill(pen, colour.light);
  ['Azure', 'The spare'].forEach((name, k) => {
    const x = k ? 580 : 220;
    pen.save();
    pen.translate(x, 520);
    // It falls away from the other one
    const over = (1 - up[k]) * (k ? 1 : -1);
    pen.translate(over * 130, 0);
    pen.rotate(over * 0.16);
    pen.translate(over * -130, 0);
    box(pen, -130, -230, 260, 230, 22, up[k] > 0.5 ? colour.ink : '#4d5a52');
    for (let i = 0; i < 3; i++) {
      line(pen, [-90, -180 + i * 62, 30, -180 + i * 62], 14, '#39453e');
      dot(pen, 84, -180 + i * 62, 13, up[k] > 0.5 ? '#5bd08a' : '#39453e');
    }
    pen.restore();
    say(pen, name, x, 610, 44, colour.ink);
  });
  const x = 220 + 360 * at;
  const y = 240 - high * 90;
  box(pen, x - 74, y - 56, 148, 104, 16, colour.red);
  box(pen, x - 58, y - 24, 116, 60, 6, colour.white);
  for (let i = 0; i < 3; i++) dot(pen, x - 50 + i * 20, y - 40, 6, colour.white);
}

const siteSpare: Scene = (pen, time) => {
  const t = time % 5;
  const go = step(t, 1.9, 2.3);
  pair(pen, [1 - step(t, 1.2, 1.5), step(t, 1.6, 1.8)], go, Math.sin(go * Math.PI));
};

// The last checks, the newest on the right, and what they add up to
export function strip(pen: Pen, seen: { ok: boolean; size: number }[], state: string) {
  fill(pen, colour.dark);
  seen.forEach(({ ok, size }, i) => {
    const x = 125 + i * 110;
    scaled(pen, x, 340, size, () => {
      dot(pen, x, 340, 46, ok ? '#00ae31' : colour.red);
      if (ok) line(pen, [x - 20, 341, x - 5, 357, x + 22, 325], 11, colour.white);
      else line(pen, [x - 16, 324, x + 16, 356], 11, colour.white);
      if (!ok) line(pen, [x + 16, 324, x - 16, 356], 11, colour.white);
    });
  });
  say(pen, state, 400, 560, 130, state === 'Out' ? '#ffb4a8' : colour.white);
}

const siteChecks: Scene = (pen, time) => {
  const t = time % 7;
  strip(
    pen,
    [true, true, false, false, true, true].map((ok, i) => ({
      ok,
      size: pop(t, 0.4 + i * 0.75, 0.75 + i * 0.75),
    })),
    t < 3.0 ? 'In' : t < 4.5 ? 'Out' : 'Back in',
  );
};

// ---------------------------------------------------------------- the smaller things

const uniloom: Scene = (pen, time) => {
  const t = time % 5;
  fill(pen, colour.light);
  const inside = step(t, 2.6, 3.2);
  box(pen, 400, 200, 320, 400, 40, colour.mid);
  for (const [x, y] of [
    [500, 320],
    [620, 320],
    [500, 460],
  ])
    dot(pen, x, y, 44, colour.white);
  const x = 60 + step(t, 0.2, 0.9) * 130 + inside * 430;
  dot(pen, x, 460, 44, colour.ink);
  scaled(pen, 190, 330, pop(t, 1, 1.35) - inside, () => {
    box(pen, 80, 280, 260, 96, 26, colour.ink);
    say(pen, 'Let me in?', 210, 342, 42, colour.white, { big: false });
  });
  scaled(pen, 560, 230, pop(t, 1.9, 2.2) * (1 - step(t, 4.4, 4.8)), () => {
    box(pen, 480, 170, 160, 90, 26, colour.red);
    say(pen, 'Yes', 560, 232, 48, colour.white);
  });
};

const adorex: Scene = (pen, time) => {
  const t = time % 6;
  fill(pen, colour.ink);
  const command = 'npm create adorex';
  const typed = command.slice(0, Math.floor(step(t, 0.3, 1.8) * command.length));
  const at = { big: false, align: 'left' as const };
  say(pen, `$ ${typed}${time % 1 < 0.5 && t < 2.2 ? '_' : ''}`, 90, 260, 62, colour.white, at);
  ['Express', 'TypeScript', 'Prisma', 'SQLite'].forEach((name, i) => {
    if (t > 2.3 + i * 0.25) say(pen, `+ ${name}`, 90, 345 + i * 62, 46, '#5bd08a', at);
  });
  if (t > 3.6) say(pen, 'Good luck! XD', 90, 650, 72, colour.white, { align: 'left' });
};

const social: Scene = (pen, time) => {
  const t = time % 5;
  fill(pen, colour.dark);
  const tall = [170, 230, 250, 150, 170, 220, 190, 230];
  const y = [40, 40];
  const slide = step(t, 1.6, 2.6) * 190;
  tall.forEach((h, i) => {
    const column = i % 2;
    const late = i > 3 ? pop(t, 0.6 + i * 0.12, 1 + i * 0.12) : 1;
    const x = 130 + column * 280;
    scaled(pen, x + 130, y[column] + h / 2 - slide, late, () => {
      box(pen, x, y[column] - slide, 260, h, 18, i > 3 ? colour.white : '#a9cdb2');
      say(pen, `${i + 1}`, x + 130, y[column] + h / 2 + 26 - slide, 74, colour.dark);
    });
    y[column] += h + 20;
  });
};

const hosting: Scene = (pen, time) => {
  const t = time % 5;
  fill(pen, colour.light);
  const drop = step(t, 0.3, 1);
  const page = 1 - step(t, 1, 1.25);
  scaled(pen, 400, 480, page, () => {
    const y = -140 + drop * 420;
    box(pen, 310, y, 180, 230, 16, colour.white);
    for (let i = 0; i < 4; i++)
      line(pen, [345, y + 60 + i * 36, 455, y + 60 + i * 36], 10, colour.mid);
  });
  scaled(pen, 400, 400, pop(t, 1.2, 1.6), () => {
    box(pen, 90, 330, 620, 140, 70, colour.ink);
    say(pen, 'oakar.dev/h/notes', 400, 418, 58, colour.white, { big: false });
  });
  const views = Math.floor(step(t, 2, 4.2) * 18);
  if (t > 1.9) say(pen, `${views} views`, 400, 610, 66, colour.ink);
};

const rhythm: Scene = (pen, time) => {
  fill(pen, colour.ink);
  const beat = (time * 1.6) % 1;
  'QWERUIOP'.split('').forEach((key, i) => {
    const x = 106 + i * 84;
    const lane = (time * 0.8 + ((i * 5) % 8) / 8) % 1;
    const y = 90 + lane * 500;
    const hit = lane > 0.9;
    pen.globalAlpha = hit ? 1 - (lane - 0.9) * 10 : 1;
    dot(
      pen,
      x,
      Math.min(y, 550),
      27 + (hit ? (lane - 0.9) * 260 : 0),
      hit ? colour.white : '#5bd08a',
    );
    pen.globalAlpha = 1;
    box(pen, x - 34, 600 + (hit ? 8 : 0), 68, 68, 14, hit ? colour.white : '#39453e');
    say(pen, key, x, 648 + (hit ? 8 : 0), 40, hit ? colour.ink : colour.white, { big: false });
  });
  line(pen, [70, 550, 730, 550], 5 + (1 - beat) * 4, '#39453e');
};

const cozy: Scene = (pen, time) => {
  const t = time % 6;
  fill(pen, colour.mid);
  const meet = step(t, 0.3, 1.3);
  const bubble = (x: number, y: number, side: 1 | -1, ink: string, dots: string, on: number) => {
    scaled(pen, x, y, on, () => {
      box(pen, x - 150, y - 90, 300, 170, 60, ink);
      pen.fillStyle = ink;
      pen.beginPath();
      pen.moveTo(x - side * 100, y + 50);
      pen.lineTo(x - side * 150, y + 130);
      pen.lineTo(x - side * 20, y + 70);
      pen.fill();
      for (let i = 0; i < 3; i++)
        dot(pen, x - 56 + i * 56, y - 6 - Math.max(0, Math.sin(time * 6 - i)) * 14, 17, dots);
    });
  };
  bubble(80 + meet * 200, 300, 1, colour.white, colour.ink, 1);
  bubble(720 - meet * 200, 500, -1, colour.ink, colour.white, 1);
};

const vexta: Scene = (pen, time) => {
  fill(pen, colour.light);
  const x = Math.sin(time * 1.3);
  const smile = (cx: number, cy: number, s: number) => {
    dot(pen, cx, cy, 60 * s, colour.red);
    dot(pen, cx - 20 * s, cy - 14 * s, 8 * s, colour.white);
    dot(pen, cx + 20 * s, cy - 14 * s, 8 * s, colour.white);
    pen.strokeStyle = colour.white;
    pen.lineWidth = 8 * s;
    pen.beginPath();
    pen.arc(cx, cy + 6 * s, 26 * s, 0.3, Math.PI - 0.3);
    pen.stroke();
  };
  box(pen, 80, 260, 170, 310, 28, colour.ink);
  box(pen, 94, 276, 142, 278, 16, colour.white);
  smile(165 + x * 28, 415, 0.65);
  box(pen, 330, 240, 400, 270, 22, colour.ink);
  box(pen, 348, 258, 364, 234, 10, colour.white);
  box(pen, 480, 510, 100, 50, 0, colour.ink);
  box(pen, 430, 552, 200, 22, 11, colour.ink);
  const late = Math.sin((time - 0.12) * 1.3);
  smile(530 + late * 72, 380, 1.35);
};

const mist: Scene = (pen, time) => {
  fill(pen, colour.dark);
  const t = (time * 0.32) % 1;
  for (let i = 0; i < 5; i++) {
    const x = ((((i * 260 - time * 60) % 1300) + 1300) % 1300) - 250;
    box(pen, x, 400 - (i % 2) * 90, 170, 400, 0, '#26704c');
  }
  box(pen, 0, 610, 800, 190, 0, colour.ink);
  box(pen, 330 - ((time * 256) % 800) + 500, 540, 70, 70, 6, colour.red);
  // Jumps each time the block comes by
  const u = (t * 800 - 330) / 140;
  const jump = u > 0 && u < 1 ? Math.sin(u * Math.PI) * 170 : 0;
  const run = jump ? 0 : Math.sin(time * 16);
  const y = 610 - jump;
  box(pen, 270, y - 150, 80, 100, 16, colour.white);
  dot(pen, 326, y - 116, 8, colour.ink);
  line(pen, [292, y - 50, 292 + run * 22, y - 8], 18, colour.white);
  line(pen, [328, y - 50, 328 - run * 22, y - 8], 18, colour.white);
};

// ---------------------------------------------------------------- where he worked

const piece = (pen: Pen, x: number, y: number, size: number, ink: string) => {
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  pen.fillStyle = ink;
  pen.fill(new Path2D(horse));
  dot(pen, 13, -68, 6, ink === colour.white ? colour.ink : colour.white);
  pen.restore();
};

const pawn = (pen: Pen, x: number, y: number, ink: string) => {
  dot(pen, x, y - 70, 21, ink);
  pen.fillStyle = ink;
  pen.beginPath();
  pen.moveTo(x - 13, y - 62);
  pen.lineTo(x + 13, y - 62);
  pen.lineTo(x + 27, y - 10);
  pen.lineTo(x - 27, y - 10);
  pen.fill();
  box(pen, x - 33, y - 14, 66, 14, 7, ink);
};

// Eighteen pawns, and by the end each of them is something more
const mentor: Scene = (pen, time) => {
  const t = time % 9;
  fill(pen, colour.dark);
  for (let i = 0; i < 18; i++) {
    const x = 105 + (i % 6) * 118;
    const y = 290 + Math.floor(i / 6) * 170;
    // Not in the order they stand in
    const when = 0.8 + ((i * 7) % 18) * 0.27;
    const up = Math.sin(clamp((t - when) / 0.36) * Math.PI) * 46;
    if (t < when + 0.18) pawn(pen, x, y - up, '#8fc7a5');
    else piece(pen, x, y - up, 1.02, colour.white);
  }
};

// A passport, and the stamp that comes down on it
const passport: Scene = (pen, time) => {
  const t = time % 5;
  fill(pen, colour.light);
  box(pen, 150, 190, 500, 420, 26, colour.dark);
  box(pen, 172, 212, 456, 376, 12, colour.white);
  box(pen, 206, 250, 150, 190, 10, '#b9c9b4');
  dot(pen, 281, 320, 34, colour.mid);
  box(pen, 231, 366, 100, 74, 34, colour.mid);
  [170, 120, 150].forEach((w, i) =>
    line(pen, [395, 275 + i * 46, 395 + w, 275 + i * 46], 13, '#b9c9b4'),
  );
  for (let i = 0; i < 2; i++) line(pen, [212, 500 + i * 40, 588, 500 + i * 40], 13, '#b9c9b4');
  const down = step(t, 0.9, 1.15) - step(t, 1.45, 1.9);
  const inked = t > 1.15 && t < 4.7;
  if (inked) {
    pen.save();
    pen.translate(500, 480);
    pen.rotate(-0.2);
    pen.strokeStyle = colour.red;
    pen.lineWidth = 12;
    pen.beginPath();
    pen.arc(0, 0, 82, 0, 7);
    pen.stroke();
    line(pen, [-34, 4, -8, 30, 40, -28], 17, colour.red);
    pen.restore();
  }
  const y = 120 + down * 270;
  const away = step(t, 1.5, 2) * 380;
  box(pen, 470 + away, y - 150, 60, 170, 24, colour.ink);
  box(pen, 410 + away, y, 180, 60, 16, colour.ink);
};

const hi: Scene = (pen, time) => {
  const t = time % 4;
  fill(pen, colour.light);
  const wave = t > 0.6 && t < 1.8 ? Math.sin(t * 16) * 0.07 : 0;
  pen.save();
  pen.translate(400, 430);
  pen.rotate(wave);
  pen.translate(-400, -430);
  scaled(pen, 300, 560, pop(time, 0.1, 0.6), () => {
    box(pen, 150, 220, 500, 320, 80, colour.ink);
    pen.fillStyle = colour.ink;
    pen.beginPath();
    pen.moveTo(230, 520);
    pen.lineTo(190, 640);
    pen.lineTo(360, 530);
    pen.fill();
    say(pen, 'hi', 400, 460, 230, colour.white);
  });
  pen.restore();
};

// Third year of four
const degree: Scene = (pen, time) => {
  fill(pen, colour.light);
  for (let i = 0; i < 4; i++) {
    const x = 90 + i * 160;
    const h = 110 + i * 80;
    box(pen, x, 560 - h, 140, h, 14, '#c4d3bf');
    const full = i < 2 ? 1 : i === 2 ? 0.5 : 0;
    const now = full * step(time, 0.2 + i * 0.35, 0.8 + i * 0.35) * h;
    if (now > 1)
      box(pen, x, 560 - now, 140, now, Math.min(14, now / 2), i === 2 ? colour.red : colour.dark);
    say(pen, `${i + 1}`, x + 70, 625, 54, colour.ink);
  }
  say(pen, 'Third year', 90, 220, 76, colour.ink, { align: 'left' });
};

// ---------------------------------------------------------------- made for class, or for himself

const arch: Scene = (pen, time) => {
  const t = time % 6;
  fill(pen, colour.dark);
  say(pen, '1011 = ?', 400, 290, 130, colour.white);
  const picked = t > 2 && t < 5.6;
  [9, 11, 13].forEach((n, i) => {
    const x = 110 + i * 200;
    const right = picked && n === 11;
    const size = n === 11 && picked ? 0.9 + 0.1 * pop(t, 2, 2.35) : 1;
    scaled(pen, x + 90, 470, size, () => {
      box(pen, x, 385, 180, 170, 22, right ? '#00ae31' : colour.white);
      say(pen, `${n}`, x + 90, 502, 90, right ? colour.white : colour.ink);
    });
  });
  if (picked) say(pen, 'Right', 400, 650, 62, colour.white);
};

// What's left of today is there tomorrow
const runway: Scene = (pen, time) => {
  const t = time % 7;
  fill(pen, colour.light);
  const spent = step(t, 0.6, 1.8);
  const over = step(t, 2.6, 3.4);
  const row = (y: number, name: string, amount: number) => {
    say(pen, name, 90, y, 50, '#3d5245', { big: false, align: 'left' });
    say(pen, `฿${Math.round(amount)}`, 710, y, 76, colour.ink, { align: 'right' });
    box(pen, 90, y + 32, 620, 76, 18, '#c4d3bf');
  };
  row(240, 'Today', 300 - 220 * spent);
  box(pen, 90, 272, Math.max(36, 490 - 360 * spent), 76, 18, colour.dark);
  row(480, 'Tomorrow', 300 + 80 * over);
  box(pen, 90, 512, 490, 76, 18, colour.dark);
  if (over > 0) {
    const y = 272 + 240 * over;
    const x = 90 + 490 * over;
    box(pen, x, y, 130, 76, 18, colour.red);
  }
};

const guides: Scene = (pen, time) => {
  const t = time % 7;
  fill(pen, colour.mid);
  box(pen, 130, 130, 540, 620, 20, colour.white);
  const at = { align: 'left' as const };
  const rows = (top: number, name: string, from: number) => {
    say(pen, name, 180, top, 62, colour.ink, at);
    [380, 300, 420].forEach((w, i) => {
      const on = step(t, from + i * 0.25, from + 0.4 + i * 0.25);
      if (on > 0)
        line(pen, [186, top + 48 + i * 42, 186 + w * on, top + 48 + i * 42], 14, '#a9cdb2');
    });
  };
  rows(230, 'DeepLink', 0.3);
  rows(470, 'Direct Debit', 1.4);
};

// People who listen, and somebody at the front
const meetup: Scene = (pen, time) => {
  fill(pen, colour.dark);
  box(pen, 210, 130, 380, 220, 16, colour.white);
  [240, 300, 180].forEach((w, i) =>
    line(pen, [250, 185 + i * 52, 250 + w, 185 + i * 52], 14, '#a9cdb2'),
  );
  for (let i = 0; i < 12; i++) {
    const x = 125 + (i % 6) * 110;
    const y = 470 + Math.floor(i / 6) * 130;
    const nod = Math.max(0, Math.sin(time * 1.4 + i * 2.1) - 0.86) * 60;
    dot(pen, x, y + nod, 34, i === 8 ? colour.red : '#8fc7a5');
    box(pen, x - 44, y + 44, 88, 70, 30, i === 8 ? colour.red : '#8fc7a5');
  }
};

const blank: Scene = (pen) => fill(pen, colour.dark);

export const scenes: Record<string, Scene> = {
  box: boxTap,
  'box-new': boxNew,
  wallet,
  'wallet-queue': walletQueue,
  server: server(true),
  'server-idle': server(false),
  'server-odd': odd,
  bot,
  'bot-rule': botRule,
  'bot-source': botSource,
  chess,
  'chess-notes': chessNotes,
  'chess-guess': chessGuess,
  site,
  'site-spare': siteSpare,
  'site-checks': siteChecks,
  uniloom,
  'create-adorex': adorex,
  social,
  hosting,
  'rhythm-dots': rhythm,
  cozytalk: cozy,
  vexta,
  mistbound: mist,
  archmaster: arch,
  runway,
  'scb-guides': guides,
  meetup,
  degree,
  passport,
  mentor,
  hi,
  blank,
};
