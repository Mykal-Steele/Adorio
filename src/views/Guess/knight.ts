// How the knight moves. He's a point (the middle of his base) with a jump, a throw and a bit of
// spring in him. Where he should stand comes from outside, on every frame, because the page scrolls.

export interface Place {
  x: number;
  y: number;
}

const GRAVITY = 0.0042;

export class Knight {
  x = 0;
  y = -80;
  face: 1 | -1 = 1;
  tilt = 0;
  // 1 is his own height, less is squashed
  tall = 1;
  mode: 'sits' | 'jumps' | 'held' | 'flies' | 'away' = 'away';
  // The hit when he comes down, for the letters under him
  landed = 0;
  // How big he is, 1 on the large words
  size = 1;
  wants = 1;
  // He lies down for good, the way you tip over a king
  resigned = false;

  private fallen = 0;
  // He was in the air when it happened
  private late = false;
  private vx = 0;
  private vy = 0;
  private spring = 0;
  private left = 0;
  private flown = 0;
  private hands: { x: number; y: number; t: number }[] = [];

  // Off to somewhere else, also from the middle of a jump
  jump(to: Place, quick = false) {
    const far = Math.hypot(to.x - this.x, to.y - this.y);
    const time = quick ? 260 : Math.min(310, 165 + far * 0.16);
    if (this.mode !== 'jumps') {
      const high = Math.min(110, 30 + far * 0.12);
      this.vy = -(4 * high) / time + (to.y - this.y) / time;
      this.tall = 0.72;
      this.spring = 0.012;
    } else this.vy *= 0.6;
    this.left = time;
    this.fallen = 0;
    this.late = false;
    this.mode = 'jumps';
    this.tilt = Math.atan2(Math.sin(this.tilt), Math.cos(this.tilt));
    if (Math.abs(to.x - this.x) > 6) this.face = to.x > this.x ? 1 : -1;
  }

  // Down on his side, and up again a moment later
  trip() {
    if (this.mode === 'sits') this.fallen = 760;
    else this.late = this.mode === 'jumps';
  }

  put(at: Place) {
    this.fallen = 0;
    this.x = at.x;
    this.y = at.y;
    this.vx = this.vy = 0;
    this.mode = 'sits';
  }

  grab(x: number, y: number, t: number) {
    this.mode = 'held';
    this.hands = [{ x, y, t }];
  }

  carry(x: number, y: number, t: number) {
    this.hands.push({ x, y, t });
    while (this.hands.length > 2 && t - this.hands[0].t > 90) this.hands.shift();
  }

  // Returns true when he was thrown and not only let go
  release(): boolean {
    const a = this.hands[0];
    const b = this.hands[this.hands.length - 1];
    const time = Math.max(16, b.t - a.t);
    this.vx = Math.max(-3.2, Math.min(3.2, (b.x - a.x) / time));
    this.vy = Math.max(-3.2, Math.min(3.2, (b.y - a.y) / time));
    this.mode = 'flies';
    this.flown = 0;
    return Math.hypot(this.vx, this.vy) > 0.35;
  }

  // `walls` is what can be seen, in the same coordinates he moves in
  step(
    time: number,
    to: Place,
    walls: { left: number; right: number; top: number; bottom: number },
  ) {
    this.landed = 0;
    for (let rest = time; rest > 0; rest -= 12) this.part(Math.min(12, rest), to, walls);
  }

  private part(dt: number, to: Place, walls: Parameters<Knight['step']>[2]) {
    this.size += (this.wants - this.size) * Math.min(1, dt / 55);
    // His body is a spring that wants to be its own height
    this.spring += ((1 - this.tall) * 0.0011 - this.spring * 0.017) * dt;
    this.tall = Math.max(0.55, Math.min(1.3, this.tall + this.spring * dt));

    if (this.mode === 'sits') {
      this.x = to.x;
      this.y = to.y;
      const down = this.resigned || this.fallen > 0;
      this.fallen -= dt;
      const lies = down ? 1.48 * this.face : 0;
      this.tilt += (lies - this.tilt) * (1 - Math.exp(-dt / (down ? 75 : 60)));
    } else if (this.mode === 'jumps') {
      if (this.left <= dt) {
        this.landed = Math.min(1.6, 0.5 + Math.abs(this.vy));
        this.x = to.x;
        this.y = to.y;
        this.mode = 'sits';
        if (this.late) this.trip();
        this.late = false;
        this.spring = -0.0055 * this.landed;
        this.vx = this.vy = 0;
        return;
      }
      const { left } = this;
      // The pull that brings him down exactly there, exactly then
      const pull = (2 * (to.y - this.y - this.vy * left)) / (left * left);
      this.y += this.vy * dt + (pull * dt * dt) / 2;
      this.vy += pull * dt;
      this.vx = (to.x - this.x) / left;
      this.x += this.vx * dt;
      this.left -= dt;
      const lean = Math.max(-0.5, Math.min(0.5, this.vx * 0.35 + this.vy * 0.12 * this.face));
      this.tilt += (lean - this.tilt) * Math.min(1, dt / 40);
    } else if (this.mode === 'held') {
      const hand = this.hands[this.hands.length - 1];
      const before = this.x;
      this.x += (hand.x - this.x) * Math.min(1, dt / 26);
      this.y += (hand.y + 34 - this.y) * Math.min(1, dt / 26);
      const swing = Math.max(-0.7, Math.min(0.7, ((this.x - before) / dt) * -0.5));
      this.tilt += (swing - this.tilt) * Math.min(1, dt / 70);
    } else if (this.mode === 'flies') {
      this.flown += dt;
      this.vy += GRAVITY * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.tilt += this.vx * 0.009 * dt;
      if (this.x < walls.left + 24 || this.x > walls.right - 24) {
        this.x = Math.max(walls.left + 24, Math.min(walls.right - 24, this.x));
        this.vx *= -0.65;
        this.spring = -0.004;
      }
      if (this.y > walls.bottom && this.vy > 0) {
        this.y = walls.bottom;
        this.vy *= -0.55;
        this.vx *= 0.8;
        this.landed = 0.8;
        this.spring = -0.006;
      }
    }
  }

  // Thrown long enough, he picks himself up and goes back to work
  get done() {
    return this.mode === 'flies' && (this.flown > 1100 || (this.flown > 500 && this.vy > 0.6));
  }
}
