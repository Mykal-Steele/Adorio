// Letters that behave like water. Each one pushes the ones close to it and is pulled along by the rest
// (double density relaxation, Clavet and others, 2005). Nothing in here knows about the page or the screen.

/** One step of the picture of what's solid, in page pixels */
export const CELL = 4;

/** How far every cell is from the edge of something solid, in pixels. Below zero inside it. */
export function distances(solid: Uint8Array, w: number, h: number): Float32Array {
  const FAR = 1e4;
  const D = Math.SQRT2;
  const sweep = (want: number) => {
    const d = new Float32Array(w * h);
    for (let i = 0; i < d.length; i++) d[i] = solid[i] === want ? 0 : FAR;
    const near = (i: number, x: number, y: number, dx: number, dy: number, far: number) => {
      if (x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= h) return;
      const v = d[i + dx + dy * w] + far;
      if (v < d[i]) d[i] = v;
    };
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < w; x++, i++) {
        near(i, x, y, -1, 0, 1);
        near(i, x, y, 0, -1, 1);
        near(i, x, y, -1, -1, D);
        near(i, x, y, 1, -1, D);
      }
    for (let y = h - 1, i = w * h - 1; y >= 0; y--)
      for (let x = w - 1; x >= 0; x--, i--) {
        near(i, x, y, 1, 0, 1);
        near(i, x, y, 0, 1, 1);
        near(i, x, y, 1, 1, D);
        near(i, x, y, -1, 1, D);
      }
    return d;
  };
  const out = sweep(1);
  const deep = sweep(0);
  for (let i = 0; i < out.length; i++)
    out[i] = (solid[i] ? -(Math.min(deep[i], FAR) - 0.5) : out[i] - 0.5) * CELL;
  return out;
}

export const ROOM = 165; // Pixels of page one letter takes up in still water
const REACH = 25; // Two letters closer than this push each other
const REST = 1.15; // How crowded water is when it's calm
const PRESS = 1.5;
const NEAR = 2.6;
const DOWN = 1900;
const FAST = 1250;
const BODY = 6.5; // Half a letter
const TABLE = 4096;

export class Water {
  n = 0;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  turn: Float32Array;
  glyph: Float32Array;
  /** Something that pushes the water away: the mouse */
  hand = { x: 0, y: 0, vx: 0, vy: 0, size: 0 };
  moving = false;
  private spin: Float32Array;
  private born: Float64Array;
  private px: Float32Array;
  private py: Float32Array;
  /** 1 when it lies on or against something, 0 in the air */
  private held: Uint8Array;
  private count = 0;
  private since = 0;
  private calm = 0;
  private start = new Int32Array(TABLE + 1);
  private who: Int32Array;
  private key: Int32Array;
  private pairs = new Int32Array(64);
  private close = new Float32Array(64);

  constructor(
    public most: number,
    public far: (x: number, y: number) => number,
  ) {
    const f = () => new Float32Array(most);
    [this.x, this.y, this.vx, this.vy] = [f(), f(), f(), f()];
    [this.turn, this.glyph, this.spin, this.px, this.py] = [f(), f(), f(), f(), f()];
    this.born = new Float64Array(most);
    this.held = new Uint8Array(most);
    this.who = new Int32Array(most);
    this.key = new Int32Array(most);
  }

  add(x: number, y: number, vx: number, vy: number, glyph: number) {
    let i = this.n;
    if (i < this.most) this.n++;
    else {
      i = 0;
      for (let k = 1; k < this.n; k++) if (this.born[k] < this.born[i]) i = k;
    }
    this.x[i] = x;
    this.y[i] = y;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.turn[i] = 0;
    this.held[i] = 0;
    this.spin[i] = ((this.count * 0.618) % 1) - 0.5;
    this.glyph[i] = glyph;
    this.born[i] = this.count++;
    this.wake();
  }

  wake() {
    this.moving = true;
    this.since = 0;
    this.calm = 0;
  }

  /** Letters above `top` or below `floor` are out of sight and go */
  step(dt: number, top: number, floor: number) {
    if (!this.moving) return;
    this.since += dt;
    const parts = 2;
    for (let k = 0; k < parts; k++) this.part(dt / parts);
    let fastest = 0;
    for (let i = this.n - 1; i >= 0; i--) {
      if (this.y[i] < top || this.y[i] > floor) this.drop(i);
      else fastest = Math.max(fastest, Math.abs(this.vx[i]) + Math.abs(this.vy[i]));
    }
    this.calm = fastest < 22 ? this.calm + dt : 0;
    if (!this.n || this.calm > 0.25 || this.since > 6) this.moving = false;
  }

  private drop(i: number) {
    const last = --this.n;
    if (i === last) return;
    for (const a of [
      this.x,
      this.y,
      this.vx,
      this.vy,
      this.turn,
      this.glyph,
      this.spin,
      this.born,
      this.held,
    ])
      a[i] = a[last];
  }

  private place(x: number, y: number) {
    return ((Math.floor(x / REACH) * 73856093) ^ (Math.floor(y / REACH) * 19349663)) & (TABLE - 1);
  }

  private part(dt: number) {
    const { n, x, y, vx, vy, px, py, turn, spin, hand, held } = this;
    // The longer the tap is closed, the thicker the water gets, so it comes to rest
    const slow = Math.exp(-dt * (0.35 + Math.max(0, this.since - 0.8) * 2.2));
    const air = Math.exp(-dt * 0.35);
    const still = Math.min(3, Math.max(0, this.since - 1.2) * 0.9);
    for (let i = 0; i < n; i++) {
      vy[i] += DOWN * dt;
      if (hand.size) {
        const dx = x[i] - hand.x;
        const dy = y[i] - hand.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < hand.size) {
          const f = 1 - d / hand.size;
          vx[i] += (dx / d) * f * 420 + hand.vx * f * 0.25;
          vy[i] += (dy / d) * f * 420 + hand.vy * f * 0.25;
        }
      }
      const drag = held[i] ? slow : air;
      vx[i] *= drag;
      vy[i] *= drag;
      const v = Math.hypot(vx[i], vy[i]);
      if (v > FAST) {
        vx[i] *= FAST / v;
        vy[i] *= FAST / v;
      }
      px[i] = x[i];
      py[i] = y[i];
      x[i] += vx[i] * dt;
      y[i] += vy[i] * dt;
    }
    this.sort();
    this.push();
    for (let i = 0; i < n; i++) {
      // A long jump could land on the other side of a wall, so it stops at the first solid thing on the way
      const jump = Math.hypot(x[i] - px[i], y[i] - py[i]);
      for (let at = CELL; at < jump; at += CELL) {
        const sx = px[i] + ((x[i] - px[i]) * at) / jump;
        const sy = py[i] + ((y[i] - py[i]) * at) / jump;
        if (this.far(sx, sy) >= 0) continue;
        x[i] = sx;
        y[i] = sy;
        break;
      }
      const d = this.far(x[i], y[i]);
      let gx = 0;
      let gy = 0;
      if (d < BODY) {
        gx = this.far(x[i] + CELL, y[i]) - this.far(x[i] - CELL, y[i]);
        gy = this.far(x[i], y[i] + CELL) - this.far(x[i], y[i] - CELL);
        const g = Math.hypot(gx, gy);
        if (g < 0.01) {
          gx = 0;
          gy = -1;
        } else {
          gx /= g;
          gy /= g;
        }
        // Never further than a letter at once, so nothing gets thrown
        const out = Math.min(BODY - d, 11);
        x[i] += gx * out;
        y[i] += gy * out;
      }
      vx[i] = (x[i] - px[i]) / dt;
      vy[i] = (y[i] - py[i]) / dt;
      if (gx || gy) {
        held[i] = 1;
        // Being pushed out of something solid isn't a bounce
        const off = Math.max(0, vx[i] * gx + vy[i] * gy);
        vx[i] = (vx[i] - gx * off) * 0.985;
        vy[i] = (vy[i] - gy * off) * 0.985;
      }
      // Small trembling in still water is stopped where it starts
      if (held[i] && Math.abs(x[i] - px[i]) + Math.abs(y[i] - py[i]) < still) {
        x[i] = px[i];
        y[i] = py[i];
        vx[i] = vy[i] = 0;
      }
      spin[i] += (vx[i] * 0.02 - spin[i]) * Math.min(1, dt * 5);
      turn[i] += spin[i] * dt;
    }
  }

  private sort() {
    const { n, start, who, key } = this;
    start.fill(0);
    for (let i = 0; i < n; i++) start[(key[i] = this.place(this.x[i], this.y[i]))]++;
    for (let c = 1; c <= TABLE; c++) start[c] += start[c - 1];
    for (let i = n - 1; i >= 0; i--) who[--start[key[i]]] = i;
  }

  private push() {
    const { n, x, y, vx, vy, start, who, pairs, close } = this;
    for (let i = 0; i < n; i++) {
      let near = 0;
      let crowd = 0;
      let tight = 0;
      const cx = Math.floor(x[i] / REACH) * REACH;
      const cy = Math.floor(y[i] / REACH) * REACH;
      for (let oy = -1; oy <= 1; oy++)
        for (let ox = -1; ox <= 1; ox++) {
          const c = this.place(cx + ox * REACH + 1, cy + oy * REACH + 1);
          for (let s = start[c]; s < start[c + 1]; s++) {
            const j = who[s];
            if (j === i || near >= 64) continue;
            const dx = x[j] - x[i];
            const dy = y[j] - y[i];
            const d2 = dx * dx + dy * dy;
            if (d2 >= REACH * REACH) continue;
            const q = 1 - Math.sqrt(d2) / REACH;
            crowd += q * q;
            tight += q * q * q;
            pairs[near] = j;
            close[near++] = q;
          }
        }
      const press = PRESS * (crowd - REST);
      const hard = NEAR * tight;
      let mx = 0;
      let my = 0;
      for (let k = 0; k < near; k++) {
        const j = pairs[k];
        const q = close[k];
        let dx = x[j] - x[i];
        let dy = y[j] - y[i];
        const d = Math.hypot(dx, dy);
        if (d < 0.01) {
          dx = (i - j) % 2 ? 1 : -1;
          dy = 0.3;
        } else {
          dx /= d;
          dy /= d;
        }
        const move = (press * q + hard * q * q) * 0.5;
        x[j] += dx * move;
        y[j] += dy * move;
        mx -= dx * move;
        my -= dy * move;
        // Neighbours share a little speed, which keeps a stream together
        const share = q * 0.02;
        const sx = (vx[j] - vx[i]) * share;
        const sy = (vy[j] - vy[i]) * share;
        vx[i] += sx;
        vy[i] += sy;
        vx[j] -= sx;
        vy[j] -= sy;
      }
      this.held[i] = near > 2 ? 1 : 0;
      x[i] += mx;
      y[i] += my;
    }
  }
}
