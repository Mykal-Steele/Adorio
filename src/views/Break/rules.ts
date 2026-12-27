// What each machine does when you break it. No drawing in here.

export interface Hosts {
  main: boolean;
  spare: boolean;
}

export const serving = (hosts: Hosts): keyof Hosts | null =>
  hosts.main ? 'main' : hosts.spare ? 'spare' : null;

// Moving the switch by hand works as long as somebody's home on that side
export const route = (up: Hosts, sent: keyof Hosts | null): keyof Hosts | null =>
  sent && up[sent] ? sent : serving(up);

export const TOP_UP = 50;
// What the tray has room for
export const FULL = 200;

// The city wallet, in baht. It never pays more than it has.
export function createPurse() {
  let balance = 100;
  return {
    balance: () => balance,
    topUp() {
      if (balance + TOP_UP > FULL) return false;
      balance += TOP_UP;
      return true;
    },
    pay(amount: number) {
      if (amount > balance) return false;
      balance -= amount;
      return true;
    },
  };
}

export type Tap = 'in' | 'already' | 'new' | 'offline';

export function createReader(cards: string[]) {
  const known = new Set(cards);
  const inside = new Set<string>();
  let online = true;
  return {
    tap(card: string): Tap {
      if (!online) return 'offline';
      if (!known.has(card)) {
        known.add(card);
        return 'new';
      }
      if (inside.has(card)) return 'already';
      inside.add(card);
      return 'in';
    },
    network(on: boolean) {
      online = on;
    },
    online: () => online,
    here: () => inside.size,
  };
}

const IDLE_MINUTES = 30;
// The first machine was always on, for a flat $60 a month. The second only costs while it's up.
const ALWAYS_ON = 60 / (30 * 24 * 60);
const WHILE_UP = 0.22 / 60;

export function createRunner() {
  let left = 0;
  let held = false;
  let cost = 0;
  return {
    run() {
      left = IDLE_MINUTES;
    },
    hold(on: boolean) {
      held = on;
      left = IDLE_MINUTES;
    },
    pass(time: number) {
      cost += held ? time * ALWAYS_ON : Math.min(left, time) * WHILE_UP;
      if (!held) left = Math.max(0, left - time);
    },
    awake: () => held || left > 0,
    left: () => left,
    cost: () => cost,
  };
}

// CogniMax thought for about 4.4 seconds a move and Stockfish for 30 ms
export const winner = (sameClock: boolean) => (sameClock ? 'stockfish' : 'cognimax');

export interface Wall {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

// Where a loose bit of cable of thickness r goes when it would be inside a box:
// out at the front or the nearest side, never behind it
export function outOf(walls: readonly Wall[], x: number, z: number, r: number): [number, number] {
  for (const w of walls) {
    const front = w.z1 + r - z;
    const left = x - w.x0 + r;
    const right = w.x1 + r - x;
    if (front <= 0 || left <= 0 || right <= 0 || z < w.z0) continue;
    const least = Math.min(front, left, right);
    if (least === front) z += front;
    else x += least === left ? -left : right;
  }
  return [x, z];
}

export interface Plug {
  x: number;
  z: number;
  // How much cable there is between this end and the hand
  long: number;
}

// Pulling at a cable: it goes with the hand as far as it's long, and snaps when the hand keeps going
export function pulled(a: Plug, b: Plug, x: number, z: number) {
  const hand = { x, z };
  for (let i = 0; i < 24; i++)
    for (const end of [a, b]) {
      const away = Math.hypot(x - end.x, z - end.z);
      if (away <= end.long) continue;
      x = end.x + ((x - end.x) * end.long) / away;
      z = end.z + ((z - end.z) * end.long) / away;
    }
  return { x, z, snap: Math.hypot(hand.x - x, hand.z - z) > 0.8 };
}

export interface Damage extends Hosts {
  cuts: number;
  down: number;
  taps: number;
  awake: number;
  asked: number;
  fair: number;
  mended: boolean;
}

export const noDamage = (): Damage => ({
  main: true,
  spare: true,
  cuts: 0,
  down: 0,
  taps: 0,
  awake: 0,
  asked: 0,
  fair: 0,
  mended: false,
});

export function readDamage(saved: string | null): Damage {
  const damage = noDamage();
  let kept: unknown;
  try {
    kept = JSON.parse(saved ?? '');
  } catch {
    return damage;
  }
  if (typeof kept !== 'object' || kept === null) return damage;
  const from = kept as Record<string, unknown>;
  const to = damage as unknown as Record<string, unknown>;
  for (const key of Object.keys(damage))
    if (typeof from[key] === typeof to[key]) to[key] = from[key];
  return damage;
}
