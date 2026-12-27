// The threads, and how one cross-stitch looks up close
export const threads = {
  red: '#c4162f',
  navy: '#22357f',
  green: '#14733f',
  pink: '#d63a7d',
  orange: '#dc5a14',
  black: '#26222b',
  violet: '#6b3da3',
  sky: '#2f86c4',
  yellow: '#e2a006',
  pale: '#b9c4d6',
  // For dark cloth
  white: '#f4f1ea',
  lemon: '#ffd045',
  rose: '#ff9dba',
  ice: '#8fc9f2',
  mint: '#86d6a4',
  peach: '#ffb07c',
  lilac: '#c3a6f5',
};
export type Thread = keyof typeof threads;

// The blue print on cloth that isn't sewn yet
export const print = '#5b86c8';

const mix = (hex: string, to: number, share: number) => {
  const n = parseInt(hex.slice(1), 16);
  const part = (s: number) => Math.round(((n >> s) & 255) * (1 - share) + to * share);
  return `rgb(${part(16)} ${part(8)} ${part(0)})`;
};

const kinds = 4;
const drawn = new Map<string, HTMLCanvasElement>();

// A small sheet for one thread at one size: the print, the first leg, then four slightly different crosses, and
// how it looks on the back of the cloth
export function sheet(thread: Thread, px: number) {
  const name = `${thread} ${px}`;
  const old = drawn.get(name);
  if (old) return old;
  const canvas = document.createElement('canvas');
  canvas.width = px * (kinds + 3);
  canvas.height = px;
  const pen = canvas.getContext('2d')!;
  const colour = threads[thread];

  const leg = (left: number, side: 1 | -1, shift: number) => {
    const a = px * 0.17;
    const b = px * 0.83;
    const [x1, y1, x2, y2] = side === 1 ? [a, b, b, a] : [a, a, b, b];
    const line = (width: number, style: string, dx = 0, dy = 0) => {
      pen.lineWidth = width;
      pen.strokeStyle = style;
      pen.beginPath();
      pen.moveTo(left + x1 + dx + shift, y1 + dy);
      pen.lineTo(left + x2 + dx + shift, y2 + dy);
      pen.stroke();
    };
    pen.lineCap = 'round';
    line(px * 0.36, 'rgb(40 25 20 / 0.28)', px * 0.02, px * 0.07);
    line(px * 0.36, mix(colour, 0, 0.3));
    line(px * 0.29, colour, -px * 0.015, -px * 0.02);
    if (px < 7) return;
    // Light on the upper edge, and the twist of the thread
    line(px * 0.08, mix(colour, 255, 0.38), -px * 0.05, -px * 0.055);
    if (px < 12) return;
    pen.lineWidth = Math.max(0.6, px * 0.035);
    pen.strokeStyle = mix(colour, 0, 0.34);
    pen.lineCap = 'butt';
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      const x = left + shift + x1 + (x2 - x1) * t;
      const y = y1 + (y2 - y1) * t;
      pen.beginPath();
      pen.moveTo(x - px * 0.1 * (side === 1 ? 0.2 : 1), y - px * 0.1);
      pen.lineTo(x + px * 0.1 * (side === 1 ? 0.2 : 1), y + px * 0.1);
      pen.stroke();
    }
  };

  // Printed marks
  pen.strokeStyle = print;
  pen.globalAlpha = 0.8;
  pen.lineWidth = Math.max(1, px * 0.1);
  pen.beginPath();
  pen.moveTo(px * 0.24, px * 0.24);
  pen.lineTo(px * 0.76, px * 0.76);
  pen.moveTo(px * 0.76, px * 0.24);
  pen.lineTo(px * 0.24, px * 0.76);
  pen.stroke();
  pen.globalAlpha = 1;

  leg(px, 1, 0);
  for (let i = 0; i < kinds; i++) {
    const shift = (i - 1.5) * px * 0.018;
    pen.save();
    pen.beginPath();
    pen.rect(px * (i + 2), 0, px, px);
    pen.clip();
    leg(px * (i + 2), 1, -shift);
    leg(px * (i + 2), -1, shift);
    pen.restore();
  }
  for (const x of [0.28, 0.72]) {
    const at = px * (kinds + 2 + x);
    const bar = (width: number, style: string, dx: number) => {
      pen.lineWidth = width;
      pen.strokeStyle = style;
      pen.beginPath();
      pen.moveTo(at + dx, px * 0.2);
      pen.lineTo(at + dx, px * 0.84);
      pen.stroke();
    };
    bar(px * 0.28, mix(colour, 0, 0.3), 0);
    bar(px * 0.2, colour, -px * 0.02);
  }
  drawn.set(name, canvas);
  return canvas;
}

export const parts = {
  print: 0,
  half: 1,
  wrong: kinds + 2,
  cross: (x: number, y: number) => 2 + ((x * 7 + y * 13) % kinds),
};
