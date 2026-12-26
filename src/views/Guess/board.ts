import { photos } from './content';
import { colour, scenes } from './scenes';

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
    this.picture(name);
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
    if (sheet.drawn >= 0 && (photo || this.still || t - sheet.drawn < 30)) return sheet.canvas;
    const pen = sheet.canvas.getContext('2d') as CanvasRenderingContext2D;
    pen.setTransform(sheet.canvas.width / SIZE, 0, 0, sheet.canvas.width / SIZE, 0, 0);
    const img = this.picture(name);
    if (photo && img) {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const [x, y] = photo.at ?? [0.5, 0.5];
      const left = (img.naturalWidth - side) * x;
      const top = (img.naturalHeight - side) * y;
      pen.imageSmoothingQuality = 'high';
      pen.drawImage(img, left, top, side, side, 0, 0, SIZE, SIZE);
    } else {
      pen.save();
      // Somebody who doesn't want movement gets the moment that says the most
      (scenes[name] ?? scenes.blank)(pen, this.still ? 3 : (t - sheet.since) / 1000);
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
