import { checks, oddNumbers, onePlace, rebalanced, walletSteps, winRates } from './demos';
import type { LiveCard } from './cards';
import { fit, round, text, type G } from './labels';

// Cards with something going on, in the colours of the packet they come out of

const mono = (size: number, weight = 600) =>
  `${weight} ${size}px ui-monospace, "JetBrains Mono", Menlo, Consolas, monospace`;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Asked for with less motion, a card shows how it ends
const STILL = 1e5;

function moving(
  w: number,
  h: number,
  length: number,
  end: number,
  draw: (g: G, now: number) => void,
): LiveCard {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  let last = -1;
  return {
    canvas,
    ends: end,
    at(seconds) {
      // Thirty pictures a second are plenty for a card
      const now = seconds > STILL ? end : Math.round((seconds % length) * 30) / 30;
      if (now === last) return false;
      last = now;
      g.save();
      g.textBaseline = 'middle';
      g.lineCap = g.lineJoin = 'round';
      draw(g, now);
      g.restore();
      return true;
    },
  };
}

const fill = (g: G, color: string, w: number, h: number) => {
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
};
const line = (g: G, words: string, x: number, y: number, font: string, color: string) => {
  g.font = font;
  g.fillStyle = color;
  g.fillText(words, x, y);
};

// ---------- Social: the same three pages, before and after

const HALF = 6.4;
const READING = 3;

export const feedCard = () =>
  moving(1250, 1000, HALF * 2, HALF * 2 - 0.1, (g, now) => {
    const after = now >= HALF;
    const t = now % HALF;
    const layout = after ? onePlace : rebalanced;
    const second = smooth((t - 1.7) / 0.6);
    const third = smooth((t - 3.8) / 0.6);
    fill(g, '#ff8fa8', 1250, 1000);
    g.textAlign = 'left';
    line(g, after ? 'Now' : 'Before', 60, 92, text(84, 800), '#4a0719');
    g.textAlign = 'right';
    line(g, `Page ${third ? 3 : second ? 2 : 1}`, 1190, 96, text(60, 600), '#4a0719');
    g.textAlign = 'left';

    const place = (post: number, count: number) => {
      const { column, row } = layout(post, count);
      return [60 + column * 580, 172 + row * 134];
    };
    const order = Array.from({ length: 12 }, (_, i) => i).filter((i) => i !== READING);
    for (const post of [...order, READING]) {
      const page = Math.floor(post / 4);
      const shown = page === 0 ? 1 : page === 1 ? second : third;
      if (!shown) continue;
      const [ax, ay] = place(post, 4 * Math.max(1, page + 1));
      const [bx, by] = place(post, 8);
      const [cx, cy] = place(post, 12);
      const x = page === 2 ? cx : mix(page === 1 ? bx : mix(ax, bx, second), cx, third);
      const y =
        (page === 2 ? cy : mix(page === 1 ? by : mix(ay, by, second), cy, third)) +
        (page ? (1 - shown) * 160 : 0);
      const mine = post === READING;
      g.globalAlpha = shown;
      g.fillStyle = 'rgba(90,5,30,.28)';
      round(g, x + 4, y + 8, 550, 118, 26);
      g.fill();
      g.fillStyle = mine ? '#4a0719' : ['#fff4ee', '#ffcf3d', '#fff4ee', '#ffb0c2'][post % 4];
      round(g, x, y, 550, 118, 26);
      g.fill();
      if (mine) {
        line(g, 'Same post', x + 36, y + 61, text(50), '#ffffff');
      } else {
        g.fillStyle = '#e8173f';
        g.beginPath();
        g.arc(x + 62, y + 59, 32, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(74,7,25,.5)';
        round(g, x + 118, y + 34, 210 + ((post * 53) % 130), 18, 9);
        g.fill();
        round(g, x + 118, y + 68, 120 + ((post * 37) % 150), 18, 9);
        g.fill();
      }
      g.globalAlpha = 1;
    }
  });

// ---------- Smart City: top up by QR code, send some, pay for the metro

const START = 100;
const EACH = 3;

// A made-up code with the three corners every QR code has. The real ones came from the bank.
const qr = (g: G, x: number, y: number, size: number) => {
  const cells = 21;
  const c = size / cells;
  g.fillStyle = '#ffffff';
  round(g, x - c * 1.6, y - c * 1.6, size + c * 3.2, size + c * 3.2, 18);
  g.fill();
  g.fillStyle = '#0b1d3f';
  const corner = (i: number, j: number) =>
    [
      [0, 0],
      [14, 0],
      [0, 14],
    ].find(([a, b]) => i >= a && i < a + 7 && j >= b && j < b + 7);
  for (let j = 0; j < cells; j++)
    for (let i = 0; i < cells; i++) {
      const at = corner(i, j);
      const ring = at && Math.max(Math.abs(i - at[0] - 3), Math.abs(j - at[1] - 3));
      const dark = at ? ring !== 2 : (i * 7 + j * 11 + ((i * j) % 5) * 3) % 13 < 6;
      if (dark) g.fillRect(x + i * c, y + j * c, c + 0.5, c + 0.5);
    }
};

const person = (g: G, x: number, y: number) => {
  g.fillStyle = '#ffb33e';
  g.beginPath();
  g.arc(x, y - 78, 74, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(x, y + 150, 132, Math.PI, 0);
  g.fill();
};

const train = (g: G, x: number, y: number) => {
  g.fillStyle = '#fff3cf';
  round(g, x - 190, y - 130, 380, 230, 44);
  g.fill();
  g.fillStyle = '#e8412c';
  g.fillRect(x - 190, y + 18, 380, 30);
  g.fillStyle = '#0d3f8f';
  for (const dx of [-150, -46, 58]) {
    round(g, x + dx, y - 90, 88, 80, 14);
    g.fill();
  }
  g.fillStyle = '#07265a';
  for (const dx of [-110, 110]) {
    g.beginPath();
    g.arc(x + dx, y + 108, 30, 0, Math.PI * 2);
    g.fill();
  }
};

const saying = {
  'top up': 'Top up with PromptPay',
  send: 'Send to a friend',
  metro: 'Pay for the metro',
} as const;

const coin = (g: G, x: number, y: number, amount: number, size: number) => {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  g.fillStyle = '#a96a00';
  g.beginPath();
  g.arc(5, 12, 104, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffc62e';
  g.beginPath();
  g.arc(0, 0, 104, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#d99a0c';
  g.lineWidth = 9;
  g.beginPath();
  g.arc(0, 0, 84, 0, Math.PI * 2);
  g.stroke();
  g.textAlign = 'center';
  line(g, `${Math.abs(amount)}`, 0, 6, text(84, 800), '#5b3900');
  g.restore();
};

export const paymentsCard = () => {
  const steps = walletSteps(START);
  return moving(1250, 1000, steps.length * EACH + 0.8, steps.length * EACH + 0.7, (g, now) => {
    const at = Math.min(steps.length - 1, Math.floor(now / EACH));
    const { does, amount, balance } = steps[at];
    const t = now - at * EACH;
    const way = smooth((t - 0.8) / 0.75);
    const there = way >= 1;
    const before = balance - amount;
    fill(g, '#0d3f8f', 1250, 1000);
    g.textAlign = 'center';
    line(g, saying[does], 625, 100, text(86, 800), '#fff3cf');

    // Who the money comes from or goes to, on the right
    if (does === 'top up') qr(g, 778, 250, 310);
    else if (does === 'send') person(g, 933, 400);
    else train(g, 933, 410);

    // The wallet on the left
    const jump = there ? Math.max(0, 1 - (t - 1.55) / 0.25) * 16 : 0;
    g.fillStyle = '#07265a';
    round(g, 90, 280, 480, 280, 44);
    g.fill();
    g.fillStyle = '#fff3cf';
    round(g, 90, 264 - jump, 480, 280, 44);
    g.fill();
    g.textAlign = 'center';
    line(g, 'My wallet', 330, 334 - jump, text(54), '#3d5a8f');
    line(g, `฿${there ? balance : before}`, 330, 446 - jump, text(140, 800), '#0d3f8f');

    if (way > 0 && !there) {
      const [from, to] = amount > 0 ? [933, 330] : [330, 933];
      coin(g, mix(from, to, way), 405 - Math.sin(way * Math.PI) * 150, amount, 1);
    }

    // What has happened so far, like the list in the app
    steps.forEach((step, i) => {
      if (i > at || (i === at && !there)) return;
      const y = 676 + i * 108;
      g.fillStyle = 'rgba(255,243,207,.13)';
      round(g, 90, y - 46, 1070, 92, 22);
      g.fill();
      g.textAlign = 'left';
      line(g, saying[step.does], 130, y + 3, text(52), '#fff3cf');
      g.textAlign = 'right';
      line(
        g,
        `${step.amount > 0 ? '+' : '-'}${Math.abs(step.amount)}`,
        1120,
        y + 3,
        text(60, 800),
        step.amount > 0 ? '#8fe3b0' : '#ffc62e',
      );
    });
  });
};

// ---------- Coding Challenges: one that's nearly right, and really runs

const CODE = (fixed: boolean) => [
  'function printOddNumbers(n) {',
  '  const odd = [];',
  `  for (let i = 1; i ${fixed ? '<=' : '<'} n; i += 2)`,
  '    odd.push(i);',
  '  return odd;',
  '}',
];

export function problemCard(): LiveCard {
  const canvas = document.createElement('canvas');
  canvas.width = 1250;
  canvas.height = 1000;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.textBaseline = 'middle';
  // Keeps < and = apart, some fonts join them into one sign
  g.letterSpacing = '0.5px';
  let step = 0;
  let clock = 0;
  let since = 0;
  let last = '';
  return {
    canvas,
    press() {
      step = (step + 1) % 3;
      since = clock;
      return step;
    },
    reset() {
      step = 0;
    },
    at(seconds) {
      clock = seconds;
      const waited = seconds > STILL ? 9 : seconds - since;
      const results = checks(oddNumbers(step === 2));
      const shown = step ? Math.min(3, Math.floor(waited / 0.32)) : 0;
      const key = `${step}:${shown}`;
      if (key === last) return false;
      last = key;
      fill(g, '#2b1008', 1250, 1000);
      g.textAlign = 'left';
      CODE(step === 2).forEach((words, i) => {
        const y = 82 + i * 80;
        if (i === 2 && step) {
          g.fillStyle = step === 2 ? 'rgba(127,216,190,.2)' : 'rgba(239,78,43,.34)';
          g.fillRect(0, y - 40, 1250, 80);
        }
        line(g, `${i + 1}`, 40, y, mono(44, 500), '#a3765f');
        line(g, words, 100, y, mono(50), '#fff7ea');
      });
      g.fillStyle = '#ef4e2b';
      g.fillRect(0, 556, 1250, 444);
      results.forEach(({ n, got, wanted, passed }, i) => {
        const y = 634 + i * 142;
        const ran = i < shown;
        g.fillStyle = ran ? (passed ? '#7fd8be' : '#fff7ea') : '#d13d1d';
        g.beginPath();
        g.arc(96, y, 46, 0, Math.PI * 2);
        g.fill();
        if (ran) {
          g.strokeStyle = passed ? '#174f40' : '#c22b0c';
          g.lineWidth = 13;
          g.lineCap = g.lineJoin = 'round';
          g.beginPath();
          const mark = passed
            ? [
                [-19, 2],
                [-5, 16],
                [20, -14],
              ]
            : [
                [-15, -15],
                [15, 15],
              ];
          mark.forEach(([dx, dy]) => g.lineTo(96 + dx, y + dy));
          if (!passed) {
            g.moveTo(111, y - 15);
            g.lineTo(81, y + 15);
          }
          g.stroke();
        }
        const list = (all: number[]) => `[${all.join(', ')}]`;
        line(g, `n = ${n}`, 176, y, mono(50), '#fff7ea');
        const says = !ran ? `wants ${list(wanted)}` : passed ? list(got) : `got ${list(got)}`;
        fit(g, says, 480, y, 730, 50, (s) => mono(s), 'left');
        if (ran && !passed)
          line(g, `wanted ${list(wanted)}`, 480, y + 54, mono(40, 500), '#ffe1d2');
      });
      return true;
    },
  };
}

// ---------- CogniMax: both win, and what a move costs, in real time

export const honestCard = () =>
  moving(1250, 1000, 8, 7.9, (g, now) => {
    fill(g, '#1e6b4a', 1250, 1000);
    g.textAlign = 'left';
    line(g, 'Games won, by rating', 60, 74, text(62, 800), '#f7f1dc');
    winRates.forEach(({ rating, stockfish, cognimax }, i) => {
      const x = 60 + i * 144;
      const bar = (dx: number, share: number, color: string) => {
        const h = share * 2.9;
        g.fillStyle = color;
        round(g, x + dx, 440 - h, 54, h, 10);
        g.fill();
      };
      bar(0, cognimax, '#f0b45c');
      bar(60, stockfish, '#0f3f2b');
      g.textAlign = 'center';
      line(g, `${rating}`, x + 57, 480, text(42, 600), '#cfe3d3');
    });
    g.textAlign = 'left';
    line(g, 'Time for one move', 60, 604, text(62, 800), '#f7f1dc');
    const spent = Math.min(4.4, Math.max(0, now - 0.8));
    const row = (y: number, name: string, share: number, color: string, says: string) => {
      line(g, name, 60, y, text(54), '#f7f1dc');
      g.textAlign = 'right';
      line(g, says, 1190, y, text(54, 800), '#f7f1dc');
      g.textAlign = 'left';
      g.fillStyle = '#175539';
      round(g, 60, y + 38, 1130, 50, 12);
      g.fill();
      if (!share) return;
      g.fillStyle = color;
      round(g, 60, y + 38, Math.max(8, 1130 * share), 50, share < 0.03 ? 4 : 12);
      g.fill();
    };
    row(702, 'CogniMax', spent / 4.4, '#f0b45c', `${spent.toFixed(1)} seconds`);
    row(850, 'Stockfish', now > 0.8 ? 0.03 / 4.4 : 0, '#0a2a1c', now > 0.8 ? '0.03 seconds' : '');
  });

// ---------- Uniloom: how someone new gets in

const way = [
  ['Opens the invite link', ''],
  ['Asks to join, gets a yes', ''],
  ['Sets it all up', 'bun run setup'],
  ['Runs the whole app', 'bun run dev:local'],
];

export const joinCard = () =>
  moving(1250, 1000, 9, 8.9, (g, now) => {
    fill(g, '#dfe6df', 1250, 1000);
    const y = (i: number) => 130 + i * 245;
    const reach = clamp01((now - 0.5) / 5) * 3;
    const lace = (to: number, color: string, w: number, off: number) => {
      g.strokeStyle = color;
      g.lineWidth = w;
      g.beginPath();
      for (let k = 0; k <= to * 40; k++) {
        const at = k / 40;
        g.lineTo(150 + Math.sin(at * Math.PI * 2) * 44 + off, y(at));
      }
      g.stroke();
    };
    lace(3, '#c3cec4', 46, 0);
    if (reach > 0) {
      lace(reach, '#e4572e', 46, 0);
      lace(reach, '#f08a68', 9, -11);
    }
    g.textAlign = 'left';
    way.forEach(([says, command], i) => {
      const there = smooth((reach - i + 0.12) / 0.12) * (now > 0.3 ? 1 : 0);
      g.fillStyle = there > 0.5 ? '#17352c' : '#b3c0b5';
      g.beginPath();
      g.arc(150, y(i), 52 + Math.sin(there * Math.PI) * 8, 0, Math.PI * 2);
      g.fill();
      g.textAlign = 'center';
      line(g, `${i + 1}`, 150, y(i) + 4, text(56, 800), '#ffffff');
      g.textAlign = 'left';
      g.globalAlpha = mix(0.42, 1, there);
      line(g, says, 270, y(i) + (command ? -30 : 2), text(76, 800), '#17352c');
      if (command) line(g, command, 270, y(i) + 50, mono(56), '#2d7f6a');
      g.globalAlpha = 1;
    });
  });

// ---------- Hosting: a file goes in, a link comes out, people look

const LINK = 'oakar.dev/h/my-page';

export const linkCard = () =>
  moving(1280, 1000, 9, 8.9, (g, now) => {
    fill(g, '#b9d3c4', 1280, 1000);
    const drop = smooth((now - 0.6) / 0.9);
    g.save();
    g.beginPath();
    g.rect(0, 0, 1280, 470);
    g.clip();
    g.translate(640, mix(230, 520, drop * drop));
    g.rotate(mix(-0.1, 0, drop));
    g.fillStyle = '#5b150c';
    round(g, -130, -160, 260, 330, 26);
    g.fill();
    g.fillStyle = '#e59a83';
    g.beginPath();
    g.moveTo(48, -162);
    g.lineTo(48, -78);
    g.lineTo(132, -78);
    g.fill();
    g.fillStyle = '#b9d3c4';
    g.beginPath();
    g.moveTo(50, -164);
    g.lineTo(134, -164);
    g.lineTo(134, -80);
    g.fill();
    g.textAlign = 'center';
    line(g, 'my-page', 0, 40, text(54), '#ffe3d6');
    g.restore();
    g.fillStyle = '#5b150c';
    round(g, 390, 454, 500, 34, 17);
    g.fill();

    const typed = Math.floor(clamp01((now - 1.7) / 1.1) * LINK.length);
    g.textAlign = 'center';
    if (typed) {
      g.fillStyle = '#c8462c';
      round(g, 90, 560, 1100, 170, 85);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)';
      round(g, 170, 580, 780, 16, 8);
      g.fill();
      fitCentre(g, LINK.slice(0, typed), 640, 652);
    }
    const looks = [3.6, 4.4, 4.8, 5.7, 6, 6.2, 7.1].filter((at) => now > at).length;
    if (now > 3.2)
      line(
        g,
        looks === 1 ? '1 person looked' : `${looks || 'Nobody'} looked${looks ? '' : ' yet'}`,
        640,
        850,
        text(76, 800),
        '#5b150c',
      );
  });

function fitCentre(g: G, words: string, x: number, y: number) {
  g.font = text(92, 800);
  // Keeps its place while it's being typed
  const wide = g.measureText(LINK).width;
  g.textAlign = 'left';
  g.fillStyle = '#fff4ee';
  g.fillText(words, x - wide / 2, y);
  g.textAlign = 'center';
}
