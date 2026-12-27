import { CELL, distances } from './water';

const BAND = 256; // Cells in one band of the page, top to bottom
const EDGE = 10; // Cells more on every side, so a band knows what's just outside it

interface Solid {
  top: number;
  bottom: number;
  draw: (c: CanvasRenderingContext2D) => void;
}

const rad = Math.PI / 180;

/** The real letters of a heading, each where the browser put it */
function letters(el: HTMLElement): Solid {
  const style = getComputedStyle(el);
  const size = parseFloat(style.fontSize);
  const font = `${size}px ${style.fontFamily}`;
  const list: { l: string; x: number; y: number }[] = [];
  const range = document.createRange();
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode() as Text | null; node; node = walk.nextNode() as Text | null)
    for (let i = 0; i < node.length; i++) {
      if (/\s/.test(node.data[i])) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect();
      list.push({ l: node.data[i], x: r.left, y: r.top + scrollY });
    }
  const box = el.getBoundingClientRect();
  return {
    top: box.top + scrollY - size * 0.3,
    bottom: box.bottom + scrollY + size * 0.3,
    draw(c) {
      c.font = font;
      c.textBaseline = 'alphabetic';
      const up = c.measureText('O').fontBoundingBoxAscent;
      for (const { l, x, y } of list) c.fillText(l, x, y + up);
    },
  };
}

function box(el: HTMLElement): Solid {
  const r = el.getBoundingClientRect();
  const [w, h] = [el.offsetWidth, el.offsetHeight];
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2 + scrollY;
  return {
    top: r.top + scrollY,
    bottom: r.bottom + scrollY,
    draw(c) {
      c.save();
      c.translate(x, y);
      c.rotate(Number(el.dataset.tilt ?? 0) * rad);
      c.beginPath();
      c.roundRect(-w / 2, -h / 2, w, h, 18);
      c.fill();
      c.restore();
    },
  };
}

/** Words get a low roof nobody sees, so the water runs off them */
function roof(el: HTMLElement): Solid {
  const r = el.getBoundingClientRect();
  const [l, t, w, h] = [r.left - 10, r.top + scrollY, r.width + 20, r.height + 10];
  const peak = Math.min(44, w * 0.09);
  return {
    top: t - peak - 8,
    bottom: t + h,
    draw(c) {
      c.beginPath();
      c.moveTo(l, t - 2);
      c.lineTo(l + w * 0.5, t - peak);
      c.lineTo(l + w, t - 2);
      c.lineTo(l + w, t + h);
      c.lineTo(l, t + h);
      c.fill();
    },
  };
}

/** Open at the top */
function cup(el: HTMLElement): Solid {
  const r = el.getBoundingClientRect();
  const wall = 16;
  const [l, t, w, h] = [r.left + wall / 2, r.top + scrollY, r.width - wall, r.height - wall / 2];
  const bend = Math.min(62, w / 2);
  return {
    top: t,
    bottom: t + h + wall,
    draw(c) {
      c.lineWidth = wall;
      c.beginPath();
      c.moveTo(l, t);
      c.arcTo(l, t + h, l + bend, t + h, bend);
      c.arcTo(l + w, t + h, l + w, t + h - bend, bend);
      c.lineTo(l + w, t);
      c.stroke();
    },
  };
}
const kinds: Record<string, (el: HTMLElement) => Solid> = { letters, box, roof, cup };

/** Everything on the page the water can hit. Bands are worked out when somebody first asks for them. */
export class Ground {
  private solids: Solid[];
  private bands = new Map<number, Float32Array | undefined>();
  private w: number;
  private c: CanvasRenderingContext2D;

  constructor(els: Iterable<HTMLElement>, width: number) {
    this.solids = [...els].map((el) => kinds[el.dataset.solid as string](el));
    this.w = Math.ceil(width / CELL) + EDGE * 2;
    const canvas = document.createElement('canvas');
    canvas.width = this.w;
    canvas.height = BAND + EDGE * 2;
    this.c = canvas.getContext('2d', { willReadFrequently: true })!;
  }

  private make(n: number) {
    const { c, w } = this;
    const h = BAND + EDGE * 2;
    const top = (n * BAND - EDGE) * CELL;
    const here = this.solids.filter((s) => s.bottom > top && s.top < top + h * CELL);
    if (!here.length) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    c.setTransform(1 / CELL, 0, 0, 1 / CELL, EDGE, -top / CELL);
    for (const s of here) s.draw(c);
    const { data } = c.getImageData(0, 0, w, h);
    const solid = new Uint8Array(w * h);
    for (let i = 0; i < solid.length; i++) solid[i] = data[i * 4 + 3] > 110 ? 1 : 0;
    return distances(solid, w, h);
  }

  private band(n: number) {
    if (!this.bands.has(n)) this.bands.set(n, this.make(n));
    return this.bands.get(n);
  }

  /** Works out the bands between two places on the page, one per call. True when there's nothing left to do. */
  ready(from: number, to: number) {
    for (let n = Math.floor(from / CELL / BAND); n <= Math.floor(to / CELL / BAND); n++)
      if (!this.bands.has(n)) return (this.band(n), false);
    return true;
  }

  far = (x: number, y: number) => {
    const cx = x / CELL - 0.5 + EDGE;
    const cy = y / CELL - 0.5;
    const n = Math.floor(cy / BAND);
    const d = this.band(n);
    if (!d || cx < 0 || cx >= this.w - 1) return 999;
    const ix = Math.floor(cx);
    const iy = Math.floor(cy);
    const i = (iy - n * BAND + EDGE) * this.w + ix;
    const fx = cx - ix;
    const fy = cy - iy;
    const up = d[i] * (1 - fx) + d[i + 1] * fx;
    const down = d[i + this.w] * (1 - fx) + d[i + this.w + 1] * fx;
    return up * (1 - fy) + down * fy;
  };
}
