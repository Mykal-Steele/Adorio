// How the knight guesses what you'll press next. Two things go in: where your hand is heading, and
// what you tend to pick. Both are worked out here in the page and forgotten when it closes.

export interface Target {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  // Small links he only goes to when your hand does
  shy?: boolean;
  // What this part of the page is for
  likely?: boolean;
}

// What can be said about a word before the hand moves
type Habit = [fresh: number, next: number, before: number, close: number, first: number];

const RATE = 0.9;
// Slower than this, in pixels per millisecond, is a hand at rest
const STILL = 0.05;
// A guess counts when he had it at least this many milliseconds before your hand came
const SOON = 50;

// How much of the way is behind you when a part of the time is
const share = (u: number) => u ** 3 * (10 - 15 * u + 6 * u * u);

// Speed times time over distance falls from 3 at the start of a reach to 0 at its end
function done(ratio: number) {
  let low = 0.02;
  let high = 1;
  for (let i = 0; i < 12; i++) {
    const u = (low + high) / 2;
    if ((30 * u ** 3 * (1 - u) ** 2) / share(u) > ratio) low = u;
    else high = u;
  }
  return (low + high) / 2;
}

export class Mind {
  score = { his: 0, yours: 0 };
  // How many milliseconds ahead of the hand it was, the last time it was right
  early = 0;

  private targets: Target[] = [];
  private trail: { x: number; y: number; t: number }[] = [];
  private start: { x: number; y: number; t: number } | null = null;
  private taken: string[] = [];
  private weights: Habit = [2.2, 1.3, 0, 0.5, 0.4];
  private now: string | null = null;
  private since = 0;
  private wasRight = new Map<string, boolean>();
  private landing = { id: '', t: 0 };
  private aim: { x: number; y: number; sure: number } | null = null;

  look(targets: Target[]) {
    this.targets = targets;
    if (!targets.some((t) => t.id === this.now)) this.now = null;
  }

  hand(x: number, y: number, t: number) {
    const last = this.trail.at(-1);
    if (last && t - last.t > 90) this.trail.length = 0;
    this.trail.push({ x, y, t });
    while (this.trail.length > 2 && t - this.trail[0].t > 70) this.trail.shift();
    const old = this.trail[0];
    const [dx, dy] = [x - old.x, y - old.y];
    const rested = t - old.t > 40 && Math.hypot(dx, dy) / (t - old.t) < STILL;
    const from = this.start;
    // Going back the way it came is a new reach
    const turned = from && dx * (old.x - from.x) + dy * (old.y - from.y) < 0;
    if (!from || this.trail.length === 1 || rested || turned) this.start = old;
    this.aim = this.heading();
  }

  // The hand left, or there's only a finger
  noHand() {
    this.trail.length = 0;
    this.start = null;
    this.aim = null;
  }

  guess(t: number): string | null {
    if (!this.targets.length) return null;
    const last = this.trail.at(-1);
    // A hand that has stopped says nothing new
    if (this.now && last && t - last.t > 90) return this.now;
    const chances = this.chances();
    let best = this.targets[0].id;
    for (const [id, p] of chances) if (p > (chances.get(best) ?? 0)) best = id;
    // It takes more than a hair to make him jump again
    const held = this.now === null ? 0 : (chances.get(this.now) ?? 0);
    if (this.now === null || (best !== this.now && (chances.get(best) ?? 0) > held + 0.12)) {
      this.now = best;
      this.since = t;
    }
    return this.now;
  }

  // True for a small link that the hand isn't on its way to
  shy(id: string) {
    const target = this.targets.find((one) => one.id === id);
    if (!target?.shy) return false;
    const { aim } = this;
    if (!aim || aim.sure < 0.5) return true;
    const near = 90;
    return (
      aim.x < target.x - near ||
      aim.x > target.x + target.w + near ||
      aim.y < target.y - near ||
      aim.y > target.y + target.h + near
    );
  }

  // Whether the hand is still on its way somewhere
  moving(t: number, faster = 0.3) {
    const last = this.trail.at(-1);
    if (!last || this.trail.length < 2 || t - last.t > 60) return false;
    const from = this.trail[0];
    return Math.hypot(last.x - from.x, last.y - from.y) / Math.max(1, last.t - from.t) > faster;
  }

  // Whether the hand moves in the direction of this one, however slowly
  toward(id: string, t: number) {
    const target = this.targets.find((one) => one.id === id);
    if (!target || !this.moving(t, 0.1)) return false;
    const a = this.trail[0];
    const b = this.trail[this.trail.length - 1];
    const dx = b.x - a.x;
    if (Math.sign(target.x - b.x) !== Math.sign(dx) || !dx) return false;
    const y = b.y + ((b.y - a.y) / dx) * (target.x - b.x);
    return y > target.y && y < target.y + target.h;
  }

  // Whether it's about to come down on this spot
  lands(x: number, y: number, room: number) {
    return this.aim !== null && Math.hypot(this.aim.x - x, this.aim.y - y) < room;
  }

  // Whether the hand is on its way to this one, and will come down inside it
  bound(id: string) {
    const target = this.targets.find((one) => one.id === id);
    const { aim } = this;
    if (!target || !aim || aim.sure < 0.3) return false;
    return (
      aim.x > target.x &&
      aim.x < target.x + target.w &&
      aim.y > target.y &&
      aim.y < target.y + target.h
    );
  }

  // From 0 to 1 for every word, all together 1
  chances(): Map<string, number> {
    const raw = this.targets.map((target) => {
      const usual = this.habits(target.id).reduce((sum, v, i) => sum + v * this.weights[i], 0);
      const habit = usual + (target.shy ? -4 : 0) + (target.likely ? 3.5 : 0);
      return this.aim ? habit * 0.35 - this.miss(target, this.aim) : habit;
    });
    const top = Math.max(...raw);
    const powers = raw.map((r) => Math.exp(r - top));
    const all = powers.reduce((a, b) => a + b, 0);
    return new Map(this.targets.map((target, i) => [target.id, powers[i] / all]));
  }

  landed(id: string, t: number) {
    if (this.landing.id !== id) this.landing = { id, t };
    if (this.now === null) {
      this.now = id;
      this.since = t;
    }
  }

  // The hand has just come onto a word
  reached(id: string, t: number) {
    const right = this.now === id && t - this.since >= SOON;
    this.wasRight.set(id, right);
    this.early = right && this.landing.id === id ? Math.max(0, Math.round(t - this.landing.t)) : 0;
  }

  took(id: string) {
    const right = this.wasRight.get(id) ?? this.now === id;
    this.wasRight.clear();
    if (right) this.score.his++;
    else this.score.yours++;
    this.learn(id);
    this.taken.push(id);
    this.now = null;
    return right;
  }

  // ------------------------------------------------------------------ the hand

  // A reach speeds up and slows down along a known curve (Flash and Hogan's minimum jerk). How long
  // it has lasted, how far it came and how fast it is now tell how much of it is left.
  private heading() {
    const { trail, start } = this;
    if (trail.length < 3 || !start) return this.aim;
    const a = trail[0];
    const b = trail[trail.length - 1];
    const time = Math.max(1, b.t - a.t);
    const vx = (b.x - a.x) / time;
    const vy = (b.y - a.y) / time;
    const speed = Math.hypot(vx, vy);
    if (speed < STILL) return { x: b.x, y: b.y, sure: 1 };
    const came = Math.hypot(b.x - start.x, b.y - start.y);
    // The speed is that of the middle of the trail, so everything is read there
    const then = b.t - time / 2 - start.t;
    const back = Math.max(1, came - (speed * time) / 2);
    const part = done((speed * then) / back);
    const whole = back / share(part);
    const left = Math.min(Math.max(0, whole - came), 1600);
    return {
      x: b.x + (vx / speed) * left,
      y: b.y + (vy / speed) * left,
      sure: 0.25 + 0.75 * Math.min(1, Math.max(0, (part - 0.2) / 0.35)),
    };
  }

  private miss(target: Target, aim: { x: number; y: number; sure: number }) {
    const at = this.trail.at(-1) ?? aim;
    // People aim at a word, not at its middle, so anywhere on it is a hit
    const dx = Math.max(target.x - aim.x, 0, aim.x - target.x - target.w);
    const dy = Math.max(target.y - aim.y, 0, aim.y - target.y - target.h);
    const middle = Math.abs(aim.y - target.y - target.h / 2) / 400;
    // Something behind the hand would need a turn
    const ax = aim.x - at.x;
    const ay = aim.y - at.y;
    const cx = Math.min(Math.max(at.x, target.x), target.x + target.w) - at.x;
    const cy = Math.min(Math.max(at.y, target.y), target.y + target.h) - at.y;
    const far = Math.hypot(ax, ay) * Math.hypot(cx, cy);
    const turn = far > 400 ? 1 - (ax * cx + ay * cy) / far : 0;
    return (Math.hypot(dx, dy) / 62) * aim.sure + turn * 2.4 + middle;
  }

  // ------------------------------------------------------------------ the habits

  private habits(id: string): Habit {
    const at = this.targets.findIndex((t) => t.id === id);
    const last = this.targets.findIndex((t) => t.id === this.taken.at(-1));
    return [
      this.taken.includes(id) ? 0 : 1,
      last >= 0 && at === last + 1 ? 1 : 0,
      last >= 0 && at === last - 1 ? 1 : 0,
      last >= 0 ? 1 / (1 + Math.abs(at - last)) : 0,
      1 / (1 + at),
    ];
  }

  // Leans towards what was picked and away from what he'd have bet on
  private learn(id: string) {
    if (!this.targets.some((t) => t.id === id)) return;
    const aim = this.aim;
    this.aim = null;
    const chances = this.chances();
    this.aim = aim;
    const picked = this.habits(id);
    const expected: Habit = [0, 0, 0, 0, 0];
    for (const target of this.targets) {
      const p = chances.get(target.id) ?? 0;
      this.habits(target.id).forEach((v, i) => (expected[i] += v * p));
    }
    this.weights = this.weights.map((w, i) => w + RATE * (picked[i] - expected[i])) as Habit;
  }
}
