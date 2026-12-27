// Where the tangle is between two drawings, whatever turned it: a hand, a button or a link.
// Any drawing can come after any other, so a link never has to run past the ones between.

// How far a hand turns the tangle to get from one drawing to the next
export const STEP = 1.95;

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export class Turn {
  // Turned this far away from `from`, on the way to `to`
  angle = 0;
  spin = 0;
  from: number;
  to: number;
  private goal: number;
  private held = false;
  // Which way is onward: 1 for a pull to the left. Whoever leaves the first drawing decides.
  private onward = 1;
  // 1 while a hand holds it: every drawing then catches a little before it lets go
  private grip = 0;
  // Drawings that went by in this one pull
  private passed = 0;

  constructor(
    private count: number,
    at = 0,
  ) {
    this.from = this.goal = at;
    this.to = this.beside(1);
  }

  // The drawing it's going to
  get index() {
    return this.goal;
  }

  // The drawing it's closest to now
  get near() {
    return this.along > 0.5 ? this.to : this.from;
  }

  get way() {
    return this.angle < 0 ? -1 : 1;
  }

  // 0 at `from`, 1 at `to`
  get along() {
    const u = clamp(Math.abs(this.angle) / STEP, 0, 1);
    return u - (Math.sin(u * Math.PI * 2) / (Math.PI * 2)) * 0.86 * this.grip;
  }

  // How far a drawing is from standing still in the light, from 0 to 1
  away(index: number) {
    if (index === this.from) return this.along;
    return index === this.to ? 1 - this.along : 1;
  }

  // Round and round, but the first one gives something in both directions
  private beside(way: number) {
    if (this.from === 0) this.onward = way;
    return way === this.onward ? (this.from + 1) % this.count : this.from - 1;
  }

  private arrive() {
    if (Math.abs(this.angle) >= STEP) {
      this.angle -= this.way * STEP;
      this.from = this.to;
      this.to = this.beside(this.way);
      this.passed++;
    }
  }

  grab() {
    this.held = true;
    this.spin = 0;
    this.passed = 0;
  }

  drag(by: number, dt: number) {
    const before = this.way;
    this.grip += (1 - this.grip) * 0.3;
    this.angle += by;
    this.spin = this.spin * 0.6 + (by / dt) * 0.4;
    if (this.way !== before || this.angle === by) this.to = this.beside(this.way);
    this.arrive();
    this.goal = this.near;
  }

  release() {
    this.held = false;
    // A flick helps a short pull along, but never past the drawing you're looking at
    const flick = this.passed ? 0 : clamp(this.spin * 0.16, -STEP / 4, STEP / 4);
    const u = (this.angle + flick) / (this.way * STEP);
    this.goal = u > (this.passed ? 0.5 : 0.3) ? this.to : this.from;
  }

  go(index: number, jump = false) {
    const next = clamp(index, 0, this.count - 1);
    this.held = false;
    this.goal = next;
    if (jump) {
      this.from = next;
      this.angle = this.spin = 0;
      this.to = this.beside(1);
      return;
    }
    if (next === this.from || next === this.to) return;
    if (this.along > 0.5) this.from = this.to;
    if (next === this.from) return;
    this.angle = 0;
    this.to = next;
    this.spin = Math.sign(next - this.from) * this.onward * Math.max(2, Math.abs(this.spin));
  }

  step(dt: number) {
    if (this.held) {
      this.grip += (1 - this.grip) * (1 - Math.exp(-dt * 14));
      return;
    }
    this.grip *= Math.exp(-dt * 7);
    if (this.goal === this.to && this.goal !== this.from) {
      const way = this.angle
        ? this.way
        : Math.sign(this.spin) || (this.to < this.from ? -this.onward : this.onward);
      this.spin += ((way * STEP - this.angle) * 46 - this.spin * 9.4) * dt;
    } else this.spin += (-this.angle * 46 - this.spin * 9.4) * dt;
    this.spin = clamp(this.spin, -11, 11);
    const before = this.way;
    this.angle += this.spin * dt;
    if (this.goal === this.from && this.way !== before) this.to = this.beside(this.way);
    this.arrive();
  }
}

// One scroll moves one drawing, however long the trackpad keeps sending it
export class Wheel {
  private sum = 0;
  private last = 0;
  private free = true;
  private since = 0;

  roll(delta: number, now: number) {
    if (now - this.last > 120) {
      this.sum = 0;
      this.free = true;
    }
    this.last = now;
    if (!this.free && now - this.since > 1600) this.free = true;
    if (!this.free) return 0;
    this.sum += delta;
    if (Math.abs(this.sum) < 60) return 0;
    const way = Math.sign(this.sum);
    this.sum = 0;
    this.free = false;
    this.since = now;
    return way;
  }
}

// Which way a finger wants to go: 1 for up and on, -1 for down and back, 0 for anything else
export function swiped(dx: number, dy: number) {
  return Math.abs(dy) > 36 && Math.abs(dy) > Math.abs(dx) * 1.2 ? -Math.sign(dy) : 0;
}
