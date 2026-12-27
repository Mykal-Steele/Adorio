import { type } from './fonts';

// Everything the scenes on the board are drawn with

export const colour = {
  light: '#eef4e6',
  dark: '#1d5a3d',
  mid: '#2f7a55',
  ink: '#101713',
  red: '#e2321f',
  white: '#ffffff',
};

// The knight, 100 high, standing on 0, 0 and looking right
export const horse =
  'M-31 0 V-9 Q-31 -14 -26 -14 H-24 C-22 -22 -14 -28 -13 -38 C-24 -36 -30 -32 -33 -34 C-37 -24 -42 -44 -34 -60 C-29 -74 -18 -86 -3 -89 L-1 -99 L9 -89 C20 -86 27 -78 32 -68 L42 -55 C46 -49 43 -41 36 -40 C31 -39 28 -42 24 -43 C18 -44 13 -43 13 -38 C14 -29 22 -23 24 -14 H26 Q31 -14 31 -9 V0 Z';

export type Pen = CanvasRenderingContext2D;
export type Scene = (pen: Pen, t: number) => void;

export const clamp = (v: number) => Math.min(1, Math.max(0, v));
// 0 before a, 1 after b, and soft in between
export const step = (t: number, a: number, b: number) => {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
// Runs past its goal a little and comes back
export const pop = (t: number, a: number, b: number) => {
  const x = clamp((t - a) / (b - a));
  return x === 0 ? 0 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
};

export function fill(pen: Pen, background: string) {
  pen.fillStyle = background;
  pen.fillRect(0, 0, 800, 800);
}

export function say(
  pen: Pen,
  text: string,
  x: number,
  y: number,
  size: number,
  ink: string,
  { big = true, align = 'center' as CanvasTextAlign } = {},
) {
  pen.font = big ? `880 ${size}px ${type.big}` : `620 ${size}px ${type.text}`;
  pen.textAlign = align;
  pen.textBaseline = 'alphabetic';
  pen.fillStyle = ink;
  pen.fillText(text, x, y);
}

export function box(pen: Pen, x: number, y: number, w: number, h: number, r: number, ink: string) {
  pen.fillStyle = ink;
  pen.beginPath();
  pen.roundRect(x, y, w, h, r);
  pen.fill();
}

export function dot(pen: Pen, x: number, y: number, r: number, ink: string) {
  pen.fillStyle = ink;
  pen.beginPath();
  pen.arc(x, y, Math.max(0, r), 0, 7);
  pen.fill();
}

export function line(pen: Pen, points: number[], width: number, ink: string) {
  pen.strokeStyle = ink;
  pen.lineWidth = width;
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  pen.beginPath();
  for (let i = 0; i < points.length; i += 2) pen.lineTo(points[i], points[i + 1]);
  pen.stroke();
}

export function scaled(pen: Pen, x: number, y: number, s: number, draw: () => void) {
  if (s <= 0) return;
  pen.save();
  pen.translate(x, y);
  pen.scale(s, s);
  pen.translate(-x, -y);
  draw();
  pen.restore();
}
