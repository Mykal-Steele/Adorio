import type { Can, Good } from './goods';
import { type } from './fonts';
import { contactCode } from './contactCode';

export type G = CanvasRenderingContext2D;

export const LABEL = { w: 800, h: 1120 };
const TAU = Math.PI * 2;

export function paint(w: number, h: number, scale: number, fn: (g: G) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const g = canvas.getContext('2d')!;
  g.scale(scale, scale);
  fn(g);
  return canvas;
}

export const text = (size: number, weight = 700) => `${weight} ${size}px ${type.text}`;

const circle = (g: G, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
};
const dot = (g: G, x: number, y: number, r: number, color?: string) => {
  circle(g, x, y, r);
  if (color) g.fillStyle = color;
  g.fill();
};
export const round = (g: G, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};

// Writes a line as large as fits, up to a size
export function fit(
  g: G,
  line: string,
  x: number,
  y: number,
  width: number,
  size: number,
  font: (size: number) => string,
  align: CanvasTextAlign = 'center',
) {
  g.textAlign = align;
  let now = size;
  g.font = font(now);
  while (g.measureText(line).width > width && now > 20) {
    now -= 4;
    g.font = font(now);
  }
  g.fillText(line, x, y);
}

export function wrap(g: G, line: string, width: number) {
  const out: string[] = [];
  let now = '';
  for (const word of line.split(' ')) {
    const next = now ? `${now} ${word}` : word;
    if (g.measureText(next).width > width && now) {
      out.push(now);
      now = word;
    } else now = next;
  }
  out.push(now);
  return out;
}

const face = (family: string) => (size: number) => `400 ${size}px ${family}`;
const bagel = face(type.bagel);
const chango = face(type.chango);
const lilita = face(type.lilita);
const shrikhand = face(type.shrikhand);
const rammetto = face(type.rammetto);
const dela = face(type.dela);
const plain = (size: number) => text(size);

// Same specks every time, so a packet never changes between the shelf and your hand
const specks = (from: number) => {
  let seed = from;
  return (a: number, b: number) => {
    seed = (seed * 16807) % 2147483647;
    return a + (seed / 2147483647) * (b - a);
  };
};

const { w: W, h: H } = LABEL;

const net = (g: G, d: Good, y = 1010, size = 38) => {
  g.fillStyle = d.ink;
  fit(g, d.net, W / 2, y, 640, size, plain);
};

export function marshmallows(g: G, x: number, y: number, k: number) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  for (const [mx, my, tilt] of [
    [-80, 0, -0.15],
    [75, 15, 0.2],
  ]) {
    g.save();
    g.translate(mx, my);
    g.rotate(tilt);
    g.fillStyle = '#e8c9b4';
    round(g, -66, -56, 136, 126, 34);
    g.fill();
    g.fillStyle = '#fffaf2';
    round(g, -68, -64, 136, 122, 34);
    g.fill();
    dot(g, -22, -8, 8, '#4b2712');
    dot(g, 22, -8, 8);
    g.restore();
  }
  g.restore();
}

const mug = (g: G) => {
  g.strokeStyle = '#f7e7cc';
  g.lineWidth = 46;
  circle(g, 590, 780, 90);
  g.stroke();
  g.fillStyle = '#f7e7cc';
  round(g, 170, 620, 420, 360, 60);
  g.fill();
  g.fillStyle = '#4b2712';
  g.beginPath();
  g.ellipse(380, 630, 200, 52, 0, 0, TAU);
  g.fill();
};

const art: Record<string, (g: G, d: Good) => void> = {
  // Round snack rings, because the name sounds round
  adorio(g, d) {
    const rnd = specks(7);
    const ring = (x: number, y: number, r: number, w: number, turn: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.scale(1, 0.86);
      g.lineWidth = w;
      g.strokeStyle = '#7d3a05';
      circle(g, 8, 14, r);
      g.stroke();
      g.strokeStyle = '#e2701a';
      circle(g, 0, 0, r);
      g.stroke();
      g.lineWidth = w * 0.28;
      g.strokeStyle = '#ffb057';
      circle(g, -w * 0.1, -w * 0.16, r);
      g.stroke();
      g.fillStyle = '#8f3f06';
      for (let i = 0; i < 16; i++) {
        const t = i * 2.4;
        dot(
          g,
          Math.cos(t) * (r + rnd(-w * 0.3, w * 0.3)),
          Math.sin(t) * (r + rnd(-w * 0.3, w * 0.3)),
          5,
        );
      }
      g.restore();
    };
    dot(g, 400, 650, 360, '#ffd347');
    ring(610, 815, 122, 62, 0.4);
    ring(318, 640, 200, 96, 0.1);
    ring(655, 520, 62, 38, 0.8);
    ring(150, 915, 46, 30, 0);
    g.fillStyle = d.ink;
    fit(g, 'Adorio', W / 2, 305, 700, 240, bagel);
    net(g, d);
  },

  // A chocolate bar that is also a clock
  chronochunk(g, d) {
    const piece = (x: number, y: number, w: number, h: number, inset: number) => {
      g.fillStyle = '#8a4524';
      round(g, x, y, w, h, 18);
      g.fill();
      g.fillStyle = '#6d3218';
      round(g, x + inset, y + inset, w - inset * 2, h - inset * 2, 10);
      g.fill();
    };
    g.save();
    g.translate(400, 660);
    g.rotate(-0.09);
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 3; c++) {
        if (r === 0 && c === 2) continue;
        const x = -300 + c * 202;
        const y = -270 + r * 190;
        g.fillStyle = '#2b1008';
        round(g, x, y + 12, 192, 180, 18);
        g.fill();
        piece(x, y, 192, 176, 22);
      }
    g.save();
    g.translate(235, -240);
    g.rotate(0.5);
    piece(-70, -70, 150, 130, 20);
    g.restore();
    g.strokeStyle = '#ffe6c4';
    g.lineCap = 'round';
    g.lineWidth = 24;
    circle(g, -2, 16, 170);
    g.stroke();
    g.lineWidth = 26;
    g.beginPath();
    g.moveTo(-2, -84);
    g.lineTo(-2, 16);
    g.lineTo(78, 62);
    g.stroke();
    g.restore();
    g.fillStyle = d.ink;
    fit(g, 'Chrono', W / 2, 205, 690, 170, chango);
    fit(g, 'Chunk', W / 2, 340, 690, 150, chango);
    net(g, d);
  },

  // One card, one tap
  'nfc-attendance'(g, d) {
    g.fillStyle = '#0a7cff';
    g.fillRect(0, 0, W, 395);
    g.fillStyle = '#fff';
    fit(g, 'NFC', 60, 215, 520, 200, dela, 'left');
    fit(g, 'Attendance', 60, 330, 680, 100, dela, 'left');
    g.strokeStyle = '#0a7cff';
    g.lineCap = 'round';
    g.lineWidth = 34;
    for (let i = 1; i < 4; i++) {
      g.beginPath();
      g.arc(300, 860, 130 + i * 92, -1.15, -0.38);
      g.stroke();
    }
    g.save();
    g.translate(290, 800);
    g.rotate(-0.5);
    g.fillStyle = '#c9cbc8';
    round(g, -190, -106, 400, 250, 26);
    g.fill();
    g.fillStyle = '#14161a';
    round(g, -200, -125, 400, 250, 26);
    g.fill();
    g.fillStyle = '#ffb33e';
    round(g, -160, -60, 74, 58, 10);
    g.fill();
    g.fillStyle = '#f4f3ee';
    g.font = text(44);
    g.textAlign = 'left';
    g.fillText('One tap', -160, 84);
    g.restore();
    net(g, d, 1060, 40);
  },

  // A knight-shaped biscuit with a bite out of it
  cognimax(g, d) {
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 5; x++)
        if ((x + y) % 2) {
          g.fillStyle = '#195c40';
          g.fillRect(x * 160, y * 160, 160, 160);
        }
    const knight = () => {
      g.beginPath();
      g.moveTo(210, 960);
      g.lineTo(610, 960);
      g.quadraticCurveTo(622, 890, 560, 868);
      g.bezierCurveTo(640, 700, 610, 470, 420, 420);
      g.lineTo(395, 350);
      g.lineTo(345, 425);
      g.bezierCurveTo(270, 470, 215, 570, 175, 650);
      g.quadraticCurveTo(160, 725, 235, 735);
      g.quadraticCurveTo(300, 690, 375, 690);
      g.bezierCurveTo(380, 760, 270, 800, 262, 868);
      g.quadraticCurveTo(205, 890, 210, 960);
      g.closePath();
    };
    g.save();
    g.translate(8, 20);
    knight();
    g.fillStyle = '#0d3a28';
    g.fill();
    g.restore();
    knight();
    g.fillStyle = '#e0a052';
    g.fill();
    g.save();
    knight();
    g.clip();
    g.lineWidth = 40;
    g.strokeStyle = '#c27d33';
    knight();
    g.stroke();
    g.fillStyle = '#a8662a';
    const rnd = specks(41);
    for (let i = 0; i < 26; i++) dot(g, rnd(230, 590), rnd(470, 940), 8);
    g.restore();
    dot(g, 335, 560, 20, '#4a2a10');
    for (const [x, y, r] of [
      [628, 560, 62],
      [600, 655, 50],
      [655, 470, 50],
    ])
      dot(g, x, y, r, '#1e6b4a');
    g.fillStyle = d.ink;
    fit(g, 'CogniMax', W / 2, 260, 700, 190, shrikhand);
    net(g, d, 1036);
  },

  // Chocolate coins, stacked as a skyline
  'smartcity-financial'(g, d) {
    [4, 8, 6, 10, 5].forEach((n, i) => {
      const x = 130 + i * 135;
      for (let k = 0; k < n; k++) {
        const y = 930 - k * 44;
        g.fillStyle = '#a96a00';
        round(g, x - 60, y, 120, 42, 14);
        g.fill();
        g.fillStyle = '#ffc62e';
        round(g, x - 60, y, 120, 32, 12);
        g.fill();
        g.fillStyle = '#d99a0c';
        for (let q = 0; q < 6; q++) g.fillRect(x - 48 + q * 18, y + 6, 5, 20);
      }
    });
    dot(g, 620, 505, 78, '#a96a00');
    dot(g, 612, 497, 76, '#ffc62e');
    g.fillStyle = '#a96a00';
    g.font = text(96, 800);
    g.textAlign = 'center';
    g.fillText('฿', 612, 531);
    g.fillStyle = d.ink;
    fit(g, 'Smart City', W / 2, 235, 690, 170, lilita);
    fit(g, 'wallet', 80, 350, 400, 120, lilita, 'left');
    net(g, d, 1036);
  },

  // Sixteen sweets for sixteen problems
  'coding-challenges'(g, d) {
    g.fillStyle = d.ink;
    fit(g, 'Coding', W / 2, 205, 690, 170, rammetto);
    fit(g, 'Challenges', W / 2, 325, 690, 130, rammetto);
    const colors = ['#ffd23f', '#fff7ea', '#7fd8be'];
    for (let i = 0; i < 16; i++) {
      const x = 145 + (i % 4) * 170;
      const y = 450 + Math.floor(i / 4) * 145;
      const java = i > 10;
      dot(g, x + 5, y + 10, 62, '#a92c12');
      dot(g, x, y, 62, java ? '#5b2413' : colors[i % 3]);
      g.strokeStyle = java ? '#fff7ea' : '#5b2413';
      g.lineWidth = 15;
      g.lineCap = g.lineJoin = 'round';
      g.beginPath();
      if (i === 6) {
        g.moveTo(x - 20, y - 20);
        g.lineTo(x + 20, y + 20);
        g.moveTo(x + 20, y - 20);
        g.lineTo(x - 20, y + 20);
      } else {
        g.moveTo(x - 25, y + 2);
        g.lineTo(x - 6, y + 22);
        g.lineTo(x + 27, y - 18);
      }
      g.stroke();
    }
    net(g, d, 1030, 52);
  },

  // Instant noodles
  'create-adorex'(g, d) {
    g.fillStyle = '#e8321f';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(W, 0);
    g.lineTo(W, 330);
    g.quadraticCurveTo(400, 430, 0, 330);
    g.fill();
    g.fillStyle = '#fff3e2';
    fit(g, 'create-', 70, 170, 400, 130, lilita, 'left');
    fit(g, 'adorex', W / 2, 320, 690, 200, lilita);
    g.lineWidth = 22;
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const y = 560 + i * 26;
      g.strokeStyle = i % 2 ? '#f2b83c' : '#ffd873';
      g.beginPath();
      for (let x = 150; x <= 650; x += 10) g.lineTo(x, y + Math.sin(x / 26 + i * 1.7) * 20);
      g.stroke();
    }
    dot(g, 520, 600, 70, '#fffaf0');
    dot(g, 520, 606, 38, '#ffa11f');
    g.fillStyle = '#e8321f';
    g.beginPath();
    g.moveTo(90, 740);
    g.lineTo(710, 740);
    g.bezierCurveTo(690, 960, 560, 1000, 400, 1000);
    g.bezierCurveTo(240, 1000, 110, 960, 90, 740);
    g.fill();
    g.fillStyle = '#fff3e2';
    g.fillRect(118, 790, 564, 18);
    g.strokeStyle = '#5b150c';
    g.lineWidth = 16;
    g.beginPath();
    g.moveTo(600, 400);
    g.lineTo(380, 700);
    g.moveTo(670, 420);
    g.lineTo(420, 712);
    g.stroke();
    g.fillStyle = '#fff3e2';
    fit(g, 'Just add one command', W / 2, 900, 460, 48, plain);
    net(g, d, 1040);
  },

  // Liquorice laces, woven
  uniloom(g, d) {
    const colors = ['#e4572e', '#17352c', '#f3a712'];
    const step = 92;
    const x0 = 122;
    const y0 = 410;
    for (let i = 0; i < 6; i++) {
      g.fillStyle = colors[i % 3];
      round(g, x0 + i * step + 10, y0 - 40, 72, 640, 36);
      g.fill();
    }
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 6; i++) {
        if ((i + j) % 2) continue;
        const y = y0 + j * step + 10;
        const left = x0 + i * step - (i === 0 ? 40 : 0);
        const right = x0 + i * step + step + (i === 5 ? 40 : 0);
        g.fillStyle = '#2d7f6a';
        g.fillRect(left, y, right - left, 72);
        g.fillStyle = 'rgba(255,255,255,.28)';
        g.fillRect(left, y + 12, right - left, 10);
        g.fillStyle = 'rgba(0,0,0,.25)';
        g.fillRect(left - 6, y, 6, 72);
        g.fillRect(right, y, 6, 72);
      }
    g.fillStyle = d.ink;
    fit(g, 'Uniloom', W / 2, 270, 690, 210, bagel);
    net(g, d, 1040);
  },

  // Two gummy speech bubbles
  social(g, d) {
    const gummy = (x: number, y: number, r: number, color: string, edge: string, side: number) => {
      dot(g, x + 6, y + 14, r, edge);
      dot(g, x, y, r, color);
      g.beginPath();
      g.moveTo(x + side * r * 0.3, y + r * 0.8);
      g.lineTo(x + side * r * 0.95, y + r * 1.25);
      g.lineTo(x + side * r * 0.85, y + r * 0.4);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.beginPath();
      g.ellipse(x - r * 0.42, y - r * 0.55, r * 0.24, r * 0.12, -0.6, 0, TAU);
      g.fill();
      dot(g, x - r * 0.3, y - r * 0.05, r * 0.09, d.ink);
      dot(g, x + r * 0.3, y - r * 0.05, r * 0.09);
      g.strokeStyle = d.ink;
      g.lineWidth = 14;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(x, y + r * 0.1, r * 0.3, 0.3, 2.8);
      g.stroke();
    };
    gummy(300, 580, 205, '#e8173f', '#a30b2a', -1);
    gummy(535, 790, 180, '#ffcf3d', '#c98a00', 1);
    g.fillStyle = d.ink;
    fit(g, 'Social', W / 2, 290, 680, 230, chango);
    net(g, d, 1040);
  },

  // A string of sausage links
  hosting(g, d) {
    const links = [
      [-20, 520, 0.5],
      [185, 625, 0.45],
      [400, 690, 0.1],
      [610, 625, -0.5],
      [560, 830, 2.6],
      [330, 900, 3.1],
      [110, 850, 3.6],
    ];
    g.strokeStyle = '#6b1f12';
    g.lineWidth = 16;
    g.beginPath();
    links.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    for (const [x, y, turn] of links) {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.fillStyle = '#7e2415';
      round(g, -100, -42, 204, 104, 52);
      g.fill();
      g.fillStyle = '#c8462c';
      round(g, -104, -52, 204, 100, 50);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.4)';
      round(g, -64, -36, 110, 14, 7);
      g.fill();
      g.restore();
    }
    g.fillStyle = d.ink;
    fit(g, 'Hosting', W / 2, 300, 690, 220, shrikhand);
    net(g, d, 1040, 48);
  },

  // A mug, two marshmallows talking
  cozytalk(g, d) {
    mug(g);
    marshmallows(g, 380, 560, 1);
    g.fillStyle = '#ffb33e';
    g.beginPath();
    g.arc(380, 800, 60, 0, Math.PI);
    g.fill();
    g.fillStyle = d.ink;
    fit(g, 'CozyTalk', W / 2, 270, 690, 200, bagel);
    net(g, d, 1040);
  },

  // The print ran out half way
  mistbound(g, d) {
    g.save();
    g.beginPath();
    g.rect(0, 0, W, 640);
    g.clip();
    g.fillStyle = '#3b4a54';
    g.fillRect(0, 0, W, 640);
    g.fillStyle = '#5a6c77';
    g.beginPath();
    for (const [x, y] of [
      [0, 560],
      [220, 390],
      [400, 560],
      [590, 350],
      [800, 540],
      [800, 640],
      [0, 640],
    ])
      g.lineTo(x, y);
    g.fill();
    g.fillStyle = '#eef2f2';
    fit(g, 'Mistbound', W / 2, 280, 700, 190, dela);
    g.restore();
    const fade = g.createLinearGradient(0, 480, 0, 700);
    fade.addColorStop(0, 'rgba(174,182,187,0)');
    fade.addColorStop(0.75, d.bg);
    g.fillStyle = fade;
    g.fillRect(0, 480, W, 240);
    g.fillStyle = d.ink;
    round(g, 350, 700, 100, 130, 14);
    g.fill();
    dot(g, 378, 745, 9, '#fff');
    dot(g, 422, 745, 9, '#fff');
    g.fillStyle = d.ink;
    g.fillRect(358, 820, 26, 44);
    g.fillRect(418, 820, 26, 44);
    g.setLineDash([26, 22]);
    g.strokeStyle = d.ink;
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(80, 868);
    g.lineTo(720, 868);
    g.stroke();
    g.setLineDash([]);
    net(g, d, 1010, 60);
  },
};

export const front = (d: Good, scale: number) =>
  paint(W, H, scale, (g) => {
    g.fillStyle = d.bg;
    g.fillRect(0, 0, W, H);
    art[d.id](g, d);
    if (d.kind === 'box') return;
    for (const y of [0, H - 46]) {
      g.fillStyle = 'rgba(255,255,255,.22)';
      g.fillRect(0, y, W, 46);
      g.fillStyle = 'rgba(0,0,0,.2)';
      for (let x = 0; x < W; x += 14) g.fillRect(x, y, 6, 46);
    }
  });

const INK = '#16181b';

// A Code 39 barcode, so a scanner reads the project's name off the packet
const CODE39: Record<string, string> = {
  '*': 'nwnnwnwnn',
  '-': 'nwnnnnwnw',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnnwnnww',
  O: 'wnnnwnnwn',
  P: 'nnwnwnnwn',
  Q: 'nnnnnnwww',
  R: 'wnnnnnwwn',
  S: 'nnwnnnwwn',
  T: 'nnnnwnwwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn',
};

function bars(g: G, line: string, x: number, y: number) {
  const signs = `*${line.toUpperCase()}*`;
  const thin = 400 / (signs.length * 16);
  for (const sign of signs) {
    [...CODE39[sign]].forEach((kind, i) => {
      const w = thin * (kind === 'w' ? 3 : 1);
      if (i % 2 === 0) g.fillRect(x, y, w, 104);
      x += w;
    });
    x += thin;
  }
}

export const back = (d: Good) =>
  paint(1000, 1400, 1, (g) => {
    g.fillStyle = d.bg;
    g.fillRect(0, 0, 1000, 1400);
    let size = 60;
    const left = 96;
    const width = 808;
    // Measured once without drawing, then drawn at the largest size that fits
    const lay = (real: boolean) => {
      let y = 160;
      g.textAlign = 'left';
      const say = (line: string, font: string, leading: number) => {
        g.font = font;
        for (const part of wrap(g, line, width)) {
          if (real) g.fillText(part, left, y);
          y += leading;
        }
      };
      const head = (line: string) => {
        y += size * 0.55;
        say(line, text(size, 800), size * 1.22);
      };
      y += size * 0.8;
      say('Ingredients', text(size * 1.5, 800), size * 1.7);
      say(`${d.stack.join(', ')}.`, text(size, 500), size * 1.26);
      y += size * 0.7;
      let tooWide = false;
      for (const [a, b] of d.facts) {
        g.font = text(size, 800);
        if (g.measureText(a + b).width > width - 40) tooWide = true;
        if (real) {
          g.fillRect(left, y - size * 0.95, width, 4);
          g.font = text(size, 500);
          g.fillText(a, left, y + size * 0.22);
          g.font = text(size, 800);
          g.textAlign = 'right';
          g.fillText(b, left + width, y + size * 0.22);
          g.textAlign = 'left';
        }
        y += size * 1.5;
      }
      if (d.note) {
        y -= size * 0.35;
        head(d.note.head);
        say(d.note.text, text(size, 500), size * 1.26);
      }
      return tooWide || y > 1110;
    };
    while (lay(false) && size > 32) size -= 1;
    g.fillStyle = '#f6f4ed';
    round(g, 54, 100, 892, 1200, 26);
    g.fill();
    g.fillStyle = INK;
    lay(true);
    bars(g, d.id, left, 1150);
    g.textAlign = 'right';
    g.font = text(38);
    g.fillText('Packed in Bangkok', left + width, 1200);
    g.font = text(38, 500);
    g.fillText(`Slot ${d.code}`, left + width, 1250);
    g.fillStyle = 'rgba(0,0,0,.18)';
    for (const y of [0, 1354]) for (let x = 0; x < 1000; x += 17) g.fillRect(x, y, 7, 46);
  });

// ---------- cans

const WRAP = { w: 1824, h: 860 };
// The front of the can takes this much of the way around, the skills share the rest
const FRONT = 0.31;

const pictures: Record<string, (g: G, ink: string) => void> = {
  languages(g, ink) {
    g.fillStyle = ink;
    g.font = chango(330);
    g.textAlign = 'center';
    g.fillText('{ }', 0, 110);
  },
  'web-and-backend'(g, ink) {
    g.strokeStyle = ink;
    g.lineWidth = 34;
    g.lineCap = 'round';
    for (const r of [70, 140, 210]) {
      circle(g, 0, 0, r);
      g.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const x = Math.cos((i * TAU) / 8) * 230;
      const y = Math.sin((i * TAU) / 8) * 230;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(-x, -y);
      g.stroke();
    }
  },
  databases(g, ink) {
    for (let i = 0; i < 3; i++) {
      const y = -150 + i * 125;
      const color = i % 2 ? '#e8412c' : ink;
      const disc = (dy: number, rx: number, ry: number, fill: string) => {
        g.fillStyle = fill;
        g.beginPath();
        g.ellipse(0, y + dy, rx, ry, 0, 0, TAU);
        g.fill();
      };
      g.fillStyle = color;
      g.fillRect(-170, y, 340, 88);
      disc(88, 170, 40, color);
      disc(0, 176, 46, '#f0ede4');
      disc(0, 160, 34, color);
    }
  },
  'tools-and-infra'(g, ink) {
    g.rotate(0.7);
    g.fillStyle = ink;
    round(g, -42, -90, 84, 330, 40);
    g.fill();
    dot(g, 0, -140, 118, ink);
    g.fillStyle = '#20242b';
    g.fillRect(-44, -290, 88, 170);
  },
};

// Where around the can a skill is printed, from 0 to 1. The front is at 0.25.
export const placeOf = (can: Can, i: number) =>
  0.25 + FRONT / 2 + ((i + 0.5) / can.skills.length) * (1 - FRONT);

export const canWrap = (can: Can, scale: number) =>
  paint(WRAP.w, WRAP.h, scale, (g) => {
    g.fillStyle = can.bg;
    g.fillRect(0, 0, WRAP.w, WRAP.h);
    const middle = WRAP.w * 0.25;
    g.save();
    g.translate(middle, 560);
    pictures[can.id](g, can.ink);
    g.restore();
    g.fillStyle = can.ink;
    const [first, second] = can.name.split(/(?<=&) /);
    fit(g, first, middle, second ? 150 : 220, WRAP.w * 0.28, 150, lilita);
    if (second) fit(g, second, middle, 280, WRAP.w * 0.28, 150, lilita);
    const each = (WRAP.w * (1 - FRONT)) / can.skills.length;
    const size = Math.min(150, each * 0.8);
    can.skills.forEach((skill, i) => {
      const x = ((placeOf(can, i) % 1) + 1) % 1;
      g.save();
      g.translate(x * WRAP.w, WRAP.h - 60);
      g.rotate(-Math.PI / 2);
      g.textBaseline = 'middle';
      fit(g, skill.name, 0, 4, WRAP.h - 120, size, (s) => text(s, 800), 'left');
      g.restore();
    });
  });

// ---------- the sticker

export const STICKER = { bg: '#ffb33e', ink: '#17130a' };

export const stickerFront = (scale: number) =>
  paint(W, H, scale, (g) => {
    g.fillStyle = STICKER.bg;
    g.fillRect(0, 0, W, H);
    g.fillStyle = STICKER.ink;
    const strong = (s: number) => text(s, 800);
    fit(g, 'Something wrong?', 70, 150, 660, 82, strong, 'left');
    fit(g, 'Or right? Tell me.', 70, 240, 660, 82, strong, 'left');
    g.fillStyle = '#fff';
    round(g, 100, 320, 600, 600, 20);
    g.fill();
    g.fillStyle = '#000';
    const cell = 600 / (contactCode.length + 6);
    contactCode.forEach((row, j) =>
      [...row].forEach((bit, i) => {
        if (bit === '1')
          g.fillRect(100 + (i + 3) * cell, 320 + (j + 3) * cell, cell + 0.6, cell + 0.6);
      }),
    );
    g.fillStyle = STICKER.ink;
    fit(g, 'me@oakar.dev', W / 2, 1040, 660, 90, strong);
  });

// From the hackathon the check-in box was built at
export const prizeSticker = () =>
  paint(400, 400, 1, (g) => {
    dot(g, 200, 200, 200, '#fbfaf5');
    dot(g, 200, 200, 184, '#0a7cff');
    g.fillStyle = '#fff';
    fit(g, '2nd', 200, 178, 300, 150, dela);
    fit(g, 'place', 200, 238, 300, 64, dela);
    fit(g, 'KMUTT IoT', 200, 292, 270, 44, plain);
    fit(g, 'Hackathon', 200, 336, 230, 44, plain);
  });

export const stickerBack = (scale: number) =>
  paint(W, H, scale, (g) => {
    g.fillStyle = '#ece7da';
    g.fillRect(0, 0, W, H);
    g.fillStyle = STICKER.ink;
    g.textAlign = 'left';
    g.font = text(62, 500);
    const line = "Nothing on the back. If you check the back of things, I'd like to work with you.";
    wrap(g, line, 640).forEach((part, i) => g.fillText(part, 80, 200 + i * 82));
  });

// How foil looks once it's been handled: every fold is a line the sheet bends at
export function creases(size = 160) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d')!;
  const image = g.createImageData(size, size);
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const folds = Array.from({ length: 60 }, () => {
    const angle = next() * Math.PI;
    return {
      x: next(),
      y: next(),
      nx: Math.cos(angle),
      ny: Math.sin(angle),
      long: 0.08 + next() * 0.22,
      wide: 0.008 + next() * 0.045,
      deep: next() - 0.4,
    };
  });
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      let h = 0;
      for (const f of folds) {
        const dx = i / size - f.x;
        const dy = j / size - f.y;
        const across = Math.abs(dx * f.nx + dy * f.ny) / f.wide;
        const along = Math.abs(dy * f.nx - dx * f.ny) / f.long;
        if (across < 1 && along < 1) h += f.deep * (1 - across) * (1 - along * along);
      }
      const v = Math.max(0, Math.min(255, 128 + h * 90));
      image.data.set([v, v, v, 255], (j * size + i) * 4);
    }
  g.putImageData(image, 0, 0);
  return canvas;
}
