// A crate you can take off the pile. It follows the hand, falls when it's let go, lies there
// for a moment and hops back. No 3D in here, so it can be tested.

const GRAVITY = 22;
const REACH = 5.2;
const FRONT = 2.1;
// How long it lies on the ground, and how long the hop home takes
const REST = 0.7;
const HOP = 0.55;

export class Loose {
  x: number;
  y: number;
  z: number;
  turn = 0;
  private vx = 0;
  private vy = 0;
  private toX = 0;
  private toY = 0;
  private wait = 0;
  private from: [number, number, number, number] = [0, 0, 0, 0];
  private mode: 'home' | 'held' | 'free' | 'back' = 'home';

  constructor(
    private readonly homeX: number,
    private readonly homeY: number,
    private readonly homeZ: number,
    private readonly size: number,
  ) {
    this.x = homeX;
    this.y = homeY;
    this.z = homeZ;
  }

  get away() {
    return this.mode !== 'home';
  }

  hold(x: number, y: number) {
    this.toX = Math.min(this.homeX + REACH, Math.max(this.homeX - REACH, x));
    this.toY = Math.min(6, Math.max(this.size / 2, y));
    this.mode = 'held';
  }

  let() {
    if (this.mode !== 'held') return;
    this.mode = 'free';
    this.wait = 0;
    this.vx = Math.min(9, Math.max(-9, this.vx));
    this.vy = Math.min(8, Math.max(-8, this.vy));
  }

  step(dt: number) {
    const n = Math.max(1, Math.ceil(dt * 120));
    for (let i = 0; i < n; i++) this.move(dt / n);
  }

  private move(h: number) {
    if (this.mode === 'home') return;
    const low = this.size / 2;
    if (this.mode === 'held') {
      const k = 1 - Math.exp(-h * 16);
      const x = (this.toX - this.x) * k;
      const y = (this.toY - this.y) * k;
      this.vx = x / h;
      this.vy = y / h;
      this.x += x;
      this.y += y;
      this.z += (FRONT - this.z) * k;
      this.turn += (Math.max(-0.35, Math.min(0.35, -this.vx * 0.05)) - this.turn) * k;
      return;
    }
    if (this.mode === 'free') {
      this.vy -= GRAVITY * h;
      this.x += this.vx * h;
      this.y += this.vy * h;
      if (Math.abs(this.x - this.homeX) > REACH) {
        this.x = this.homeX + Math.sign(this.x - this.homeX) * REACH;
        this.vx = 0;
      }
      this.turn *= Math.exp(-h * 7);
      if (this.y > low) return;
      this.y = low;
      this.vx *= Math.exp(-h * 9);
      this.vy = this.vy < -1.6 ? -this.vy * 0.32 : 0;
      this.wait += this.vy ? 0 : h;
      if (this.wait < REST) return;
      this.mode = 'back';
      this.wait = 0;
      this.from = [this.x, this.y, this.z, this.turn];
      return;
    }
    this.wait = Math.min(1, this.wait + h / HOP);
    const t = this.wait * this.wait * (3 - 2 * this.wait);
    const [x, y, z, turn] = this.from;
    const over = Math.max(0, this.homeY - y) * 0.25 + 1.1;
    this.x = x + (this.homeX - x) * t;
    this.y = y + (this.homeY - y) * t + Math.sin(this.wait * Math.PI) * over;
    // Up first, then in, so it doesn't cut through the others
    this.z = z + (this.homeZ - z) * t * t;
    this.turn = turn * (1 - t);
    if (this.wait < 1) return;
    this.x = this.homeX;
    this.y = this.homeY;
    this.z = this.homeZ;
    this.turn = this.vx = this.vy = 0;
    this.mode = 'home';
  }
}
