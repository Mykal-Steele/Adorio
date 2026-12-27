// Where the tangle is between two drawings. It goes straight from one to the next and stops there.

// How far the tangle turns to get from one drawing to the next
export const STEP = 1.95;

// How long that takes, in seconds
const LONG = 0.85;

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
// Slow at both ends
const ease = (t: number) => t * t * (3 - 2 * t);

export class Turn {
  from: number;
  to: number;
  // Which way round: 1 for going on, -1 for going back
  way = 1;
  private time = 0;
  // Where it goes after this one, when that changed on the way
  private then: number | null = null;

  constructor(at = 0) {
    this.from = this.to = at;
  }

  // 0 at `from`, 1 at `to`
  get along() {
    return ease(this.time);
  }

  get still() {
    return this.from === this.to;
  }

  // The drawing it's closest to now
  get near() {
    return this.along > 0.5 ? this.to : this.from;
  }

  // How far a drawing is from standing still in the light, from 0 to 1
  away(index: number) {
    if (index === this.from) return this.along;
    return index === this.to ? 1 - this.along : 1;
  }

  go(index: number, jump = false) {
    this.then = null;
    if (jump) {
      this.from = this.to = index;
      this.time = 0;
      return;
    }
    if (index === this.to) return;
    if (this.still) this.leave(index);
    else if (index === this.from) {
      // Back the way it came, from right here
      [this.from, this.to] = [this.to, this.from];
      this.time = 1 - this.time;
      this.way = -this.way;
    } else this.then = index;
  }

  private leave(index: number) {
    this.to = index;
    this.way = index > this.from ? 1 : -1;
    this.time = 0;
  }

  step(dt: number) {
    if (this.still) return;
    // Hurries when the page has already gone on to another one
    this.time = clamp(this.time + (dt / LONG) * (this.then === null ? 1 : 2), 0, 1);
    if (this.time < 1) return;
    this.from = this.to;
    this.time = 0;
    if (this.then === null) return;
    const next = this.then;
    this.then = null;
    if (next !== this.from) this.leave(next);
  }
}

// A hand that turns the wires a little. They follow it, and go back when it lets go.
const SLIP = 6;
const FAR = 2.4;
export class Twist {
  angle = 0;
  held = false;
  // True once the hand has really turned it, so a press can be told from a turn
  turned = false;
  private start = 0;

  get still() {
    return !this.held && this.angle === 0;
  }

  grab(x: number) {
    this.held = true;
    this.turned = false;
    this.start = x;
  }

  drag(x: number) {
    const by = x - this.start;
    if (!this.held || (!this.turned && Math.abs(by) <= SLIP)) return;
    this.turned = true;
    const clear = Math.sign(by) * Math.max(0, Math.abs(by) - SLIP);
    // Gets heavier the further it goes
    this.angle = FAR * Math.tanh((clear / 260) * (1 / FAR));
  }

  release() {
    this.held = false;
  }

  step(dt: number) {
    if (this.held || !this.angle) return;
    this.angle *= Math.exp(-dt * 7);
    if (Math.abs(this.angle) < 0.0005) this.angle = 0;
  }
}
