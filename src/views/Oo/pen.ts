import { roundFont } from './fonts';

export const INK = '#17140f';
export const CREAM = '#f7f1e3';
export const TOMATO = '#f2553a';
export const LEAF = '#0e7a50';
export const SKY = '#a9d5ee';
export const NIGHT = '#1b2450';
export const OK = '#00ae31';

export type Pen = CanvasRenderingContext2D;

export const TURN = Math.PI * 2;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const part = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const ease = (t: number) => t * t * (3 - 2 * t);

export function dot(g: Pen, x: number, y: number, r: number, colour: string) {
  if (r <= 0) return;
  g.fillStyle = colour;
  g.beginPath();
  g.arc(x, y, r, 0, TURN);
  g.fill();
}

export function ring(g: Pen, x: number, y: number, r: number, thick: number, colour: string) {
  if (r <= 0 || thick <= 0) return;
  g.strokeStyle = colour;
  g.lineWidth = thick;
  g.beginPath();
  g.arc(x, y, r, 0, TURN);
  g.stroke();
}

export function line(g: Pen, points: [number, number][], thick: number, colour: string) {
  g.strokeStyle = colour;
  g.lineWidth = thick;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
}

export function write(
  g: Pen,
  text: string,
  x: number,
  y: number,
  size: number,
  colour: string,
  align: CanvasTextAlign = 'center',
) {
  g.font = `700 ${size}px ${roundFont}`;
  g.textAlign = align;
  g.fillStyle = colour;
  g.fillText(text, x, y);
}

// Follows a value with some weight behind it
export class Spring {
  speed = 0;
  to: number;
  constructor(
    public value: number,
    private stiff: number,
    private damp: number,
  ) {
    this.to = value;
  }
  step(dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.speed += ((this.to - this.value) * this.stiff - this.speed * this.damp) * h;
      this.value += this.speed * h;
    }
    return this.value;
  }
  set(v: number) {
    this.value = this.to = v;
    this.speed = 0;
  }
}

export interface Gaze {
  // -1 to 1, where the pupil sits
  x: number;
  y: number;
  // 0 closed, 1 open
  open: number;
}

// An eye is still only a circle, with one more circle in it
export function eye(g: Pen, r: number, k: number, gaze: Gaze, lid: string, pupil = INK) {
  const p = r * 0.46;
  const far = r - p - r * 0.07;
  const long = Math.max(1, Math.hypot(gaze.x, gaze.y));
  dot(g, (gaze.x / long) * far, (gaze.y / long) * far, p * k, pupil);
  const shut = (1 - gaze.open) * k;
  if (shut < 0.01) return;
  g.save();
  g.beginPath();
  g.arc(0, 0, r + 1, 0, TURN);
  g.clip();
  g.fillStyle = lid;
  // The lid is the edge of a much bigger circle coming down
  const low = -r + r * 2.04 * shut;
  g.beginPath();
  g.moveTo(-r * 1.1, -r * 1.1);
  g.lineTo(r * 1.1, -r * 1.1);
  g.lineTo(r * 1.1, low - r * 0.22);
  g.quadraticCurveTo(0, low + r * 0.24, -r * 1.1, low - r * 0.22);
  g.fill();
  g.restore();
}
