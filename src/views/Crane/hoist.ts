// How the container hangs. A trolley runs along the beam, the container swings under it, and
// letting go lowers it until it stands. No 3D in here, so it can be tested.

export interface Reach {
  left: number;
  right: number;
  floor: number;
  roof: number;
  // Height of the beam
  top: number;
}

const STEP = 1 / 240;
const GRAVITY = 26;
// How far past the last spot it may swing
const OUT = 1;
// Held, it's always off the ground, or it would stand again while a hand pulls it along
const LOW = 0.9;
// As fast as the trolley goes
const FAST = 21;

export class Hoist {
  hook = 0;
  y: number;
  angle = 0;
  held = false;
  standing = true;
  // How hard it touched down, in the one step where it did
  landed = 0;
  private run = 0;
  private lift = 0;
  private spin = 0;
  private toX = 0;
  private toY: number;

  constructor(readonly reach: Reach) {
    this.y = this.toY = reach.floor;
  }

  get cable() {
    return Math.max(1, this.reach.top - this.y);
  }

  get x() {
    return this.hook + Math.sin(this.angle) * this.cable;
  }

  // Where the hand wants it, which the trolley may still be on its way to
  get aim() {
    return this.toX;
  }

  // Put it somewhere at once, hanging or standing
  place(x: number, y: number) {
    this.hook = this.toX = x;
    this.y = this.toY = y;
    this.angle = this.run = this.lift = this.spin = 0;
    this.standing = !(this.held = y > this.reach.floor);
  }

  hold(x: number, y: number) {
    const { left, right, floor, roof } = this.reach;
    this.toX = Math.min(right, Math.max(left, x));
    this.toY = Math.min(roof, Math.max(floor + LOW, y));
    this.held = true;
    this.standing = false;
  }

  // Lower it here, or over the given spot
  let(x = this.toX) {
    const { left, right, floor } = this.reach;
    this.toX = Math.min(right, Math.max(left, x));
    this.toY = floor;
    this.held = false;
  }

  step(dt: number) {
    this.landed = 0;
    if (this.standing) return;
    const n = Math.max(1, Math.ceil(dt / STEP));
    for (let i = 0; i < n && !this.standing; i++) this.move(dt / n);
  }

  private move(h: number) {
    const { left, right, floor, roof } = this.reach;
    // The trolley: a strong motor with a limit to how fast it gets going
    const way = this.toX - this.hook;
    const far = Math.abs(way);
    // Never faster than it can still brake from here
    const speed = Math.sign(way) * Math.min(FAST, far * 3.1, Math.sqrt(far * 60));
    const pull = (speed - this.run) * 11;
    const push = Math.max(-46, Math.min(46, pull));
    this.run += push * h;
    this.hook += this.run * h;

    const near = Math.max(0, 1 - (this.y - floor) / 1.6);
    const calm = this.held ? 0.75 : 2.6 + near * 11;
    const long = this.cable;
    const turn =
      (-GRAVITY * Math.sin(this.angle) - push * Math.cos(this.angle)) / long - this.spin * calm;
    this.spin += turn * h;
    this.angle += this.spin * h;
    const room = (free: number) => Math.asin(Math.min(0.5, Math.max(0, free) / long));
    const most = room(right + OUT - this.hook);
    const least = -room(this.hook - left + OUT);
    if (this.angle > most || this.angle < least) {
      this.angle = Math.min(most, Math.max(least, this.angle));
      this.spin *= -0.2;
    }

    // Lowering waits until the trolley is over the spot and the big swings are over, so it comes
    // down where it should and never drags along the ground
    const wide = Math.hypot(this.angle, this.spin * Math.sqrt(long / GRAVITY)) * long;
    const over = Math.min(1, Math.max(0, 1.3 - Math.max(far, wide) * 0.5));
    const to = this.held ? this.toY : Math.max(floor, this.y - 8 * over);
    const want = (to - this.y) * 60 - this.lift * 14;
    this.lift += Math.max(-24, Math.min(40, want)) * h;
    this.y = Math.min(roof, this.y + this.lift * h);
    if (this.y > floor) return;
    this.y = floor;
    if (this.held) {
      this.lift = Math.max(0, this.lift);
      if (this.toY > floor) return;
    }
    // Down. Whatever swing is left goes into the ground.
    this.landed = Math.max(0.01, -this.lift);
    this.hook = this.toX = this.x;
    this.angle = this.run = this.lift = this.spin = 0;
    this.standing = true;
  }
}
