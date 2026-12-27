// What a panel is drawn on. Collects flat shapes and ink lines and hands back one SVG.
import { flat, ink, soft, thin, type P, type Stroke } from './ink';

export const C = {
  ink: '#12143a',
  white: '#ffffff',
  pink: '#ff8fae',
  shade: '#c5cff5',
  dusk: '#34429b',
  night: '#1f2668',
  green: '#35d18e',
};

let count = 0;

export class Sheet {
  private out = '';
  private open = '';
  private d = '';

  private width = 0;

  private path(d: string, fill: string, width = 0) {
    if (width !== this.width || fill !== this.open) this.close();
    this.width = width;
    this.open = fill;
    this.d += d;
  }
  private close() {
    if (this.d)
      this.out += this.width
        ? `<path fill="none" stroke="${this.open}" stroke-width="${this.width}" d="${this.d}"/>`
        : `<path fill="${this.open}" d="${this.d}"/>`;
    this.width = 0;
    this.d = '';
    this.open = '';
  }
  fill(points: P[], colour: string) {
    // Shapes that overlap in one path would punch holes in each other
    this.close();
    this.path(flat(points), colour);
    this.close();
    return this;
  }
  round(points: P[], colour: string) {
    this.close();
    this.path(soft(points), colour);
    this.close();
    return this;
  }
  line(points: P[], { c = C.ink, ...stroke }: Stroke & { c?: string } = {}) {
    const w = stroke.w ?? 7;
    if (w < 5.5) this.path(thin(points, stroke.smooth), c, Math.round(w * 8) / 10);
    else this.path(ink(points, stroke), c);
    return this;
  }
  // All the sides of a shape, one stroke each, a hair too long like a hand does it
  edges(points: P[], { closed = true, ...rest }: Stroke & { c?: string; closed?: boolean } = {}) {
    const n = points.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const [a, b] = [points[i], points[(i + 1) % n]];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const over = Math.min(3, long * 0.02) / long;
      this.line(
        [
          [a[0] - (b[0] - a[0]) * over, a[1] - (b[1] - a[1]) * over],
          [b[0] + (b[0] - a[0]) * over, b[1] + (b[1] - a[1]) * over],
        ],
        { from: 0.8, to: 0.7, ...rest },
      );
    }
    return this;
  }
  loop(points: P[], stroke: Stroke & { c?: string } = {}) {
    return this.line([...points, points[0], points[1]], {
      smooth: true,
      from: 0.5,
      to: 0.4,
      ...stroke,
    });
  }
  raw(svg: string) {
    this.close();
    this.out += svg;
    return this;
  }
  group(attributes: string, draw: (s: Sheet) => void) {
    this.raw(`<g ${attributes}>`);
    draw(this);
    return this.raw('</g>');
  }
  clip(points: P[], draw: (s: Sheet) => void) {
    const id = `k${count++}`;
    this.raw(`<clipPath id="${id}"><path d="${flat(points)}"/></clipPath>`);
    return this.group(`clip-path="url(#${id})"`, draw);
  }
  // Words lying on a surface: at is where they start, along and down are one letter-height each way
  words(
    text: string,
    [x, y]: P,
    size: number,
    {
      c = C.ink,
      font = 'b',
      anchor = 'start',
      matrix = '',
    }: { c?: string; font?: 'a' | 'b'; anchor?: string; matrix?: string } = {},
  ) {
    const place = matrix ? `transform="${matrix}"` : `x="${Math.round(x)}" y="${Math.round(y)}"`;
    return this.raw(
      `<text class="${font}" ${place} font-size="${size}" text-anchor="${anchor}" fill="${c}">${text}</text>`,
    );
  }
  get svg() {
    this.close();
    return this.out;
  }
}

// Turns three points of a surface into the matrix that lays flat words on it, one unit = one unit of the sheet
export const lay = (o: P, x: P, y: P, unit = 1) =>
  `matrix(${[(x[0] - o[0]) / unit, (x[1] - o[1]) / unit, (y[0] - o[0]) / unit, (y[1] - o[1]) / unit, o[0], o[1]].map((v) => Math.round(v * 1000) / 1000).join(' ')})`;

export interface Panel {
  w: number;
  h: number;
  // What it shows, for people who can't see it
  label: string;
  // The four corners, when it isn't a plain rectangle
  frame?: P[];
  draw: (s: Sheet) => void;
  // Drawn last, over the frame
  over?: (s: Sheet) => void;
  id?: string;
  line?: string;
}

export function panel({ w, h, label, frame, draw, over, line = C.ink }: Panel, extra = '') {
  const m = Math.max(3, w / 200);
  const edge: P[] = frame ?? [
    [m, m],
    [w - m, m],
    [w - m, h - m],
    [m, h - m],
  ];
  const s = new Sheet();
  s.clip(edge, draw);
  s.edges(edge, { w: Math.min(10, Math.max(7, w / 100)), from: 0.85, to: 0.8, c: line });
  over?.(s);
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" ${extra}>${s.svg}</svg>`;
}
