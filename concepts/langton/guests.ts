import { forward, MOVES, type Ant, type Wall } from './ant';

const LAP = 104; // A bridge is the same 104 steps over and over, two tiles further each time
const FAST = 2600; // Steps in a second while it makes a mess
const ROAD = 1000; // And on its bridge, slow enough to watch
const MOST = 30_000; // No ant walks longer than this
const HOME = 2.5; // Seconds to walk everything back

interface Ground extends Wall {
  inside: (x: number, y: number) => boolean;
  /** Columns, if an ant that leaves on one side comes back in on the other. 0 if it's just gone */
  round: number;
}
export interface Guest extends Ant {
  /** Steps so far */
  n: number;
  bridge: boolean;
  /** It left the wall */
  gone: boolean;
}
interface Mine extends Guest {
  age: number;
  owed: number;
  same: number;
  lap: number;
  // Every tile it stood on, x and y after each other
  trail: number[];
}

/** The ants that visitors put down. They all walk on the same wall as everything else, one step each in turn. */
export class Guests {
  ants: Guest[] = [];
  /** All steps of all of them */
  steps = 0;
  private order: Mine[] = [];
  private back = 0;

  constructor(private wall: Ground) {}

  get busy() {
    return this.back > 0 || this.ants.some((a) => !a.gone);
  }

  /** On an empty wall it builds its bridge to the right or the left (1 or -1), and down or up (1 or -1) */
  put(x: number, y: number, right: number, down: number) {
    if (this.back || !this.wall.inside(x, y)) return;
    const d = FACING[`${right},${down}`];
    const ant: Mine = {
      ...{ x, y, d, n: 0, bridge: false, gone: false },
      ...{ age: 0, owed: 0, same: 0, lap: 0, trail: [] },
    };
    this.ants.push(ant);
  }

  /** Everybody walks backwards until the wall is as it was */
  home() {
    if (this.order.length) this.back = Math.max(600, this.order.length / HOME);
    else this.ants = [];
  }

  step(dt: number) {
    if (this.back) return this.undo(Math.ceil(this.back * dt));
    let most = 0;
    for (const a of this.ants as Mine[]) {
      if (a.gone) continue;
      a.age += dt;
      // The first steps one by one, then faster and faster
      a.owed += (a.bridge ? ROAD : Math.min(FAST, 14 + 150 * a.age ** 2)) * dt;
      most = Math.max(most, Math.floor(a.owed));
    }
    for (let i = 0; i < most; i++)
      for (const a of this.ants as Mine[]) {
        if (a.gone || a.owed < 1) continue;
        a.owed--;
        this.walk(a);
      }
  }

  // The way from one column to another, round the wall if that's shorter
  private across(from: number, to: number) {
    const { round } = this.wall;
    const d = to - from;
    return round && Math.abs(d) > round / 2 ? d - Math.sign(d) * round : d;
  }

  private walk(a: Mine) {
    const { trail } = a;
    trail.push(...forward(a, this.wall));
    const { round } = this.wall;
    if (round) a.x = (a.x + round) % round;
    this.order.push(a);
    this.steps++;
    a.n++;
    const i = trail.length - 2;
    if (i >= LAP * 2) {
      const dx = this.across(trail[i - LAP * 2], trail[i]);
      const dy = trail[i + 1] - trail[i + 1 - LAP * 2];
      const lap = Math.abs(dx) === 2 && Math.abs(dy) === 2 ? dx * 10 + dy : 0;
      a.same = lap && lap === a.lap ? a.same + 1 : 0;
      a.lap = lap;
      a.bridge = a.same > LAP * 1.5;
    }
    if (!this.wall.inside(a.x, a.y) || a.n >= MOST) a.gone = true;
  }

  private undo(steps: number) {
    for (let i = 0; i < steps && this.order.length; i++) {
      const a = this.order.pop()!;
      const y = a.trail.pop()!;
      const x = a.trail.pop()!;
      this.wall.flip(x, y);
      a.d = MOVES.findIndex(([mx, my]) => mx === this.across(x, a.x) && my === a.y - y);
      [a.x, a.y, a.gone] = [x, y, false];
      a.n--;
      this.steps--;
    }
    // Whoever is back at its first tile is done
    this.ants = this.ants.filter((a) => a.n > 0);
    if (!this.order.length) {
      this.back = 0;
      this.ants = [];
    }
  }
}

// Which way it has to look at the start for its bridge to go into that corner
const FACING: Record<string, number> = { '1,1': 3, '1,-1': 2, '-1,-1': 1, '-1,1': 0 };
