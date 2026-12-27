import { photos } from './content';
import { acts, type Hand } from './hands';
import { colour } from './pen';
import { LANES } from './toys';
import { scenes } from './scenes';

// The board next to the words. It's cut into squares, and to show something else each square turns
// over, starting from the one closest to where the knight came from.

const SIZE = 800;
const TURN = 260;
const WAVE = 42;

interface Square {
  shown: string;
  next: string | null;
  // When it began to turn
  from: number;
}

export class Board {
  private pen: CanvasRenderingContext2D;
  private squares: Square[];
  private want = 'blank';
  private wantedAt = 0;
  private origin = [0, 0];
  private sheets = new Map<string, { canvas: HTMLCanvasElement; since: number; drawn: number }>();
  private pictures = new Map<string, HTMLImageElement>();
  private hand: (Hand & { since: number; seen: number; drawn: number }) | null = null;
  private on = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private columns: number,
    private rows: number,
    private still: boolean,
  ) {
    this.pen = canvas.getContext('2d') as CanvasRenderingContext2D;
    this.squares = Array.from({ length: columns * rows }, () => ({
      shown: 'blank',
      next: null,
      from: 0,
    }));
  }

  fit() {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const wide = Math.round((this.canvas.clientWidth * ratio) / this.columns) * this.columns;
    if (wide === this.canvas.width || !wide) return;
    this.canvas.width = wide;
    this.canvas.height = (wide / this.columns) * this.rows;
    this.sheets.clear();
  }

  // Photos come in after the first words are there
  load(names: string[]) {
    for (const name of names) this.picture(name);
  }

  show(name: string, t: number, origin: [number, number]) {
    if (name === this.want) return;
    this.want = name;
    this.wantedAt = t;
    this.origin = origin;
    this.hand = null;
    this.picture(name);
  }

  // Where the hand is, in the 800 by 800 the scenes are drawn in
  private at(x: number, y: number) {
    const box = this.canvas.getBoundingClientRect();
    const scale = SIZE / box.width;
    return {
      x: (x - box.left) * scale,
      y: (y - box.top) * scale + (SIZE - box.height * scale) / 2,
    };
  }

  get hint() {
    return acts[this.want]?.hint ?? '';
  }

  private take(t: number, at: { x: number; y: number }) {
    this.hand ??= { ...at, taps: [], memo: {}, since: t, seen: t, drawn: t };
    Object.assign(this.hand, at, { seen: t });
    return this.hand;
  }

  move(x: number, y: number, t: number) {
    this.on = true;
    if (this.hand || acts[this.want]?.follows) this.take(t, this.at(x, y));
  }

  press(x: number, y: number, t: number) {
    const act = acts[this.want];
    if (photos[this.want]) return;
    if (!act?.draw) {
      // It plays once more from the start
      const sheet = this.sheets.get(this.want);
      if (sheet) sheet.since = t;
      return;
    }
    const at = this.at(x, y);
    const hand = this.take(t, at);
    hand.taps.push({ ...at, t: (t - hand.since) / 1000 });
  }

  // Whether there's something to press
  get plays() {
    return Boolean(acts[this.want]?.keys);
  }

  // A press from the keyboard comes down where a hand would
  nudge(t: number) {
    const keys = acts[this.want]?.keys;
    if (!keys) return;
    const [x, y] = keys[(this.hand?.taps.length ?? 0) % keys.length];
    const hand = this.take(t, { x, y });
    hand.taps.push({ x, y, t: (t - hand.since) / 1000 });
  }

  // The eight keys of the rhythm game. True when the board took it.
  key(letter: string, t: number) {
    const lane = 'qweruiop'.indexOf(letter);
    if (this.want !== 'rhythm-dots' || lane < 0 || !this.hand) return false;
    this.hand.taps.push({ x: LANES[lane], y: 600, t: (t - this.hand.since) / 1000 });
    this.hand.seen = t;
    return true;
  }

  leave() {
    this.on = false;
  }

  private picture(name: string) {
    const photo = photos[name];
    if (!photo) return null;
    let img = this.pictures.get(name);
    if (!img) {
      img = new Image();
      img.decoding = 'async';
      img.src = photo.src;
      this.pictures.set(name, img);
    }
    return img;
  }

  private ready(name: string) {
    const img = this.picture(name);
    return !img || (img.complete && img.naturalWidth > 0);
  }

  // A picture of the whole scene, that the squares are cut from
  private sheet(name: string, t: number) {
    let sheet = this.sheets.get(name);
    if (!sheet) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = Math.max(this.canvas.width, this.canvas.height);
      sheet = { canvas, since: t, drawn: -1 };
      this.sheets.set(name, sheet);
    }
    const photo = photos[name];
    const hand = name === this.want ? this.hand : null;
    if (hand && sheet.drawn === t) return sheet.canvas;
    if (!hand && sheet.drawn >= 0 && (photo || this.still || t - sheet.drawn < 30))
      return sheet.canvas;
    const pen = sheet.canvas.getContext('2d') as CanvasRenderingContext2D;
    pen.setTransform(sheet.canvas.width / SIZE, 0, 0, sheet.canvas.width / SIZE, 0, 0);
    const img = this.picture(name);
    if (photo && img) {
      const { naturalWidth: wide, naturalHeight: high } = img;
      const side = photo.cut ? photo.cut[2] * wide : Math.min(wide, high);
      const [x, y] = photo.at ?? [0.5, 0.5];
      const left = photo.cut ? photo.cut[0] * wide : (wide - side) * x;
      const top = photo.cut ? photo.cut[1] * wide : (high - side) * y;
      pen.imageSmoothingQuality = 'high';
      if (photo.whole) {
        const scale = Math.min(720 / wide, 580 / high);
        pen.fillStyle = colour.dark;
        pen.fillRect(0, 0, SIZE, SIZE);
        const size = [wide * scale, high * scale];
        pen.drawImage(img, (SIZE - size[0]) / 2, (SIZE - size[1]) / 2, size[0], size[1]);
      } else pen.drawImage(img, left, top, side, side, 0, 0, SIZE, SIZE);
    } else {
      pen.save();
      // Somebody who doesn't want movement gets the moment that says the most
      const draw = hand && acts[name]?.draw;
      if (draw) {
        draw(pen, (t - hand.since) / 1000, hand, t - hand.drawn);
        hand.drawn = t;
      } else (scenes[name] ?? scenes.blank)(pen, this.still ? 3 : (t - sheet.since) / 1000);
      pen.restore();
    }
    sheet.drawn = t;
    return sheet.canvas;
  }

  draw(t: number) {
    const { pen, canvas, columns, rows } = this;
    if (!canvas.width) return;
    const side = canvas.width / columns;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.fillStyle = colour.dark;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    // A while after the hand has gone the scene goes back to playing by itself
    if (this.hand && t - this.hand.seen > (this.on ? 20000 : 4500)) {
      this.hand = null;
      const sheet = this.sheets.get(this.want);
      if (sheet) sheet.since = t;
    }
    const used = new Set<string>([this.want]);
    const can = this.ready(this.want);
    this.squares.forEach((square, i) => {
      const x = i % columns;
      const y = Math.floor(i / columns);
      const far = Math.hypot(x - this.origin[0] * (columns - 1), y - this.origin[1] * (rows - 1));
      if (square.next === null && square.shown !== this.want && can) {
        if (this.still) square.shown = this.want;
        else if (t - this.wantedAt >= far * WAVE) {
          square.next = this.want;
          square.from = t;
        }
      }
      let turn = 0;
      if (square.next !== null) {
        turn = (t - square.from) / TURN;
        if (turn >= 1) {
          square.shown = square.next;
          square.next = null;
          turn = 0;
        }
      }
      const name = turn > 0.5 && square.next ? square.next : square.shown;
      used.add(square.shown);
      if (square.next) used.add(square.next);
      const sheet = this.sheet(name, t);
      const cut = sheet.width / Math.max(columns, rows);
      // The middle rows, when the board is wider than it's high
      const skip = ((Math.max(columns, rows) - rows) / 2) * cut;
      const soft = turn * turn * (3 - 2 * turn);
      const thin = Math.abs(Math.cos(soft * Math.PI));
      pen.drawImage(
        sheet,
        x * cut,
        skip + y * cut,
        cut,
        cut,
        x * side + (side * (1 - thin)) / 2,
        y * side,
        side * thin + (turn ? 0 : 0.5),
        side + (turn ? 0 : 0.5),
      );
      if (turn) {
        pen.fillStyle = `rgba(16, 23, 19, ${(1 - thin) * 0.55})`;
        pen.fillRect(x * side + (side * (1 - thin)) / 2, y * side, side * thin, side);
      }
    });
    for (const name of this.sheets.keys()) if (!used.has(name)) this.sheets.delete(name);
  }
}
