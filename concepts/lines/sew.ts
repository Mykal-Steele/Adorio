import { change, type Pattern, type Stitch } from './letters';
import { parts, sheet, type Thread } from './thread';

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// One loop for everything on the page that's being sewn. It ends when the last thread is through.
const busy = new Set<Cloth>();
let frame = 0;
const loop = (now: number) => {
  for (const cloth of busy) if (!cloth.step(now)) busy.delete(cloth);
  frame = busy.size ? requestAnimationFrame(loop) : 0;
};

const needle = () => {
  const el = document.createElement('i');
  el.className = 'needle';
  el.innerHTML =
    '<svg viewBox="0 0 120 60" aria-hidden="true"><path class="tail" d="M2 58C30 60 44 20 78 24"/><path class="steel" d="M3 57 104 6q9-4 10 0t-7 6L4 58Z"/><path class="eye" d="m95 12 9-5"/></svg>';
  return el;
};

export class Cloth {
  private canvas = document.createElement('canvas');
  private pen: CanvasRenderingContext2D;
  private px = 0;
  private now: Pattern;
  private sewn = new Map<string, Stitch>();
  private out: Stitch[] = [];
  private in: Stitch[] = [];
  private from = 0;
  private took = 0;
  private put = 0;
  private spans = [0, 0];
  private needle?: HTMLElement;
  private done?: () => void;

  // "room" is how much bare cloth stays free around the stitches
  constructor(
    readonly el: HTMLElement,
    pattern: Pattern,
    private room = 1,
    // The back of the cloth, where a cross is two short upright stitches
    private wrong = false,
  ) {
    this.now = pattern;
    this.canvas.setAttribute('aria-hidden', 'true');
    this.pen = this.canvas.getContext('2d')!;
    el.append(this.canvas);
  }

  private get size() {
    const w = Number(this.el.style.getPropertyValue('--w')) || this.now.w;
    const h = Number(this.el.style.getPropertyValue('--h')) || this.now.h;
    return { w, h };
  }

  private blank = new Map<string, Stitch>();

  private place(stitch: Stitch, part: number) {
    const [x, y, thread] = stitch;
    const { px, room } = this;
    this.pen.drawImage(
      sheet(thread as Thread, px),
      part * px,
      0,
      px,
      px,
      (x + room) * px,
      (y + room) * px,
      px,
      px,
    );
  }

  private wipe([x, y]: Stitch) {
    const { px, room } = this;
    this.pen.clearRect((x + room) * px, (y + room) * px, px, px);
  }

  // Draws everything as it is at this moment. Also after the window changed its size.
  draw() {
    const { w, h } = this.size;
    const wide = this.el.clientWidth;
    if (!wide) return;
    const cell = wide / w;
    this.px = Math.max(2, Math.round(cell * Math.min(2, devicePixelRatio)));
    this.canvas.width = (w + this.room * 2) * this.px;
    this.canvas.height = (h + this.room * 2) * this.px;
    this.canvas.style.cssText = `left:${-this.room * cell}px;top:${-this.room * cell}px;width:${(w + this.room * 2) * cell}px;height:${(h + this.room * 2) * cell}px`;
    for (const s of this.now.blank ?? []) this.place(s, parts.print);
    for (const s of this.now.stitches)
      if (!this.sewn.has(`${s[0]},${s[1]}`)) this.place(s, parts.print);
    for (const s of this.sewn.values())
      this.place(s, this.wrong ? parts.wrong : parts.cross(s[0], s[1]));
  }

  get empty() {
    return !this.px;
  }

  drop() {
    if (busy.has(this)) return;
    this.canvas.width = this.canvas.height = this.px = 0;
  }

  // Sewn before anybody came
  already(pattern = this.now) {
    this.now = pattern;
    this.sewn = new Map(pattern.stitches.map((s) => [`${s[0]},${s[1]}`, s]));
  }

  // Sews the pattern that's printed on the cloth
  sew(ms = 900) {
    return this.turn(this.now, ms);
  }

  // Sews or unpicks up to this share of the pattern, for a needle that follows the visitor's hand
  upto(share: number) {
    if (busy.has(this)) {
      if (share === 1) return;
      this.finish();
    }
    const all = this.now.stitches;
    const n = Math.round(share * all.length);
    const drawn = !this.empty;
    for (let i = this.sewn.size; i < n; i++) {
      const s = all[i];
      this.sewn.set(`${s[0]},${s[1]}`, s);
      if (!drawn) continue;
      this.wipe(s);
      this.place(s, parts.cross(s[0], s[1]));
    }
    for (let i = this.sewn.size - 1; i >= n; i--) {
      const s = all[i];
      this.sewn.delete(`${s[0]},${s[1]}`);
      if (!drawn) continue;
      this.wipe(s);
      this.place(s, parts.print);
    }
    if (!drawn || calm || n === 0 || n === all.length) {
      this.needle?.remove();
      this.needle = undefined;
      return;
    }
    if (!this.needle) this.el.append((this.needle = needle()));
    this.point(all[n]);
  }

  private point([x, y, thread]: Stitch) {
    const cell = this.el.clientWidth / this.size.w;
    this.needle!.style.transform = `translate(${(x + 0.8) * cell}px,${y * cell}px)`;
    this.needle!.style.color = `var(--${thread})`;
  }

  // Pulls out what's different and sews the rest. In 0 ms it's a change from one frame to the next.
  turn(to: Pattern, ms = 700) {
    this.finish();
    const before = { ...this.now, stitches: [...this.sewn.values()] };
    const { out, in: sew } = change(before, to);
    const printed = [...this.now.stitches, ...(this.now.blank ?? [])].filter(
      (s) => !this.sewn.has(`${s[0]},${s[1]}`),
    );
    this.blank = new Map(to.blank?.map((s) => [`${s[0]},${s[1]}`, s]));
    this.now = to;
    if (calm || this.empty) {
      this.already(to);
      if (!this.empty) this.draw();
      return Promise.resolve();
    }
    for (const s of printed) this.wipe(s);
    for (const [k, s] of this.blank) if (!this.sewn.has(k)) this.place(s, parts.print);
    const still = new Set(out.map((s) => `${s[0]},${s[1]}`));
    for (const s of sew) if (!still.has(`${s[0]},${s[1]}`)) this.place(s, parts.print);
    this.out = out;
    this.in = sew;
    this.took = this.put = 0;
    this.spans = [
      out.length && ms ? Math.min(420, 160 + out.length * 0.5) : 0,
      sew.length ? ms : 0,
    ];
    this.from = 0;
    this.needle?.remove();
    this.needle = undefined;
    if (sew.length > 12) this.el.append((this.needle = needle()));
    busy.add(this);
    frame ||= requestAnimationFrame(loop);
    return new Promise<void>((done) => (this.done = done));
  }

  step(now: number) {
    this.from ||= now;
    const t = now - this.from;
    const [pull, sew] = this.spans;
    const gone = pull ? Math.min(1, t / pull) : 1;
    const waiting = new Map(this.in.map((s) => [`${s[0]},${s[1]}`, s]));
    for (const end = Math.round(gone * this.out.length); this.took < end; this.took++) {
      const s = this.out[this.took];
      const k = `${s[0]},${s[1]}`;
      this.sewn.delete(k);
      this.wipe(s);
      const next = waiting.get(k) ?? this.blank.get(k);
      if (next) this.place(next, parts.print);
    }
    const part = sew ? Math.min(1, Math.max(0, (t - pull) / sew)) : 1;
    const end = Math.round((1 - (1 - part) ** 1.6) * this.in.length);
    for (; this.put < end; this.put++) {
      const s = this.in[this.put];
      this.wipe(s);
      this.place(s, parts.cross(s[0], s[1]));
      this.sewn.set(`${s[0]},${s[1]}`, s);
    }
    // The next one along has only its first leg
    const next = this.in[this.put];
    if (next && gone === 1) {
      this.wipe(next);
      this.place(next, parts.half);
      if (this.needle) this.point(next);
    }
    if (part < 1 || gone < 1) return true;
    this.end();
    return false;
  }

  private end() {
    this.needle?.remove();
    this.needle = undefined;
    this.out = [];
    this.in = [];
    this.done?.();
    this.done = undefined;
  }

  // Puts everything where it belongs at once, before something new starts
  private finish() {
    if (!busy.has(this)) return;
    busy.delete(this);
    for (const s of this.out) this.sewn.delete(`${s[0]},${s[1]}`);
    for (const s of this.in) this.sewn.set(`${s[0]},${s[1]}`, s);
    this.end();
    this.draw();
  }
}
