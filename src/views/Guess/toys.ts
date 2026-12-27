// What happens on the board when you press it. Everything here follows from the presses alone, so a
// scene can be drawn for any moment without remembering anything itself.

export interface Tap {
  x: number;
  y: number;
  // Seconds, on the clock of the scene
  t: number;
}

const FULL = 100;
const PRICE = 10;

// ---------------------------------------------------------------- the wallet

export const TRAVEL = 0.55;

// The database takes ten off whatever is there, one payment after the other
export function queued(taps: Tap[], t: number) {
  let free = 0;
  const payments = taps.slice(0, FULL / PRICE).map((tap) => {
    free = Math.max(tap.t, free) + TRAVEL;
    return { from: tap, lands: free };
  });
  const done = payments.filter((p) => p.lands <= t);
  return {
    balance: FULL - done.length * PRICE,
    paid: done.length,
    last: done.at(-1)?.lands ?? -1,
    moving: payments.filter((p) => p.from.t <= t && p.lands > t),
  };
}

// Everyone reads the balance when they press, takes ten off on their own, and writes that down
export function apart(taps: Tap[], t: number) {
  const slow = 0.8;
  const written: { at: number; balance: number }[] = [];
  const read = (when: number) => written.filter((w) => w.at <= when).at(-1)?.balance ?? FULL;
  const payments = taps.map((tap) => {
    const lands = tap.t + slow;
    const balance = Math.max(0, read(tap.t) - PRICE);
    written.push({ at: lands, balance });
    return { from: tap, lands };
  });
  const paid = payments.filter((p) => p.lands <= t).length;
  const balance = read(t);
  return {
    balance,
    lost: Math.max(0, paid - (FULL - balance) / PRICE),
    last: payments.filter((p) => p.lands <= t).at(-1)?.lands ?? -1,
    moving: payments.filter((p) => p.from.t <= t && p.lands > t),
  };
}

// ---------------------------------------------------------------- the checks

export const BEAT = 0.8;

// Each press switches the server off or on. Two misses and it's out, two passes and it's back.
export function checks(taps: Tap[], t: number) {
  const results: boolean[] = [];
  for (let at = BEAT; at <= t; at += BEAT)
    results.push(taps.filter((tap) => tap.t <= at).length % 2 === 0);
  let state: 'in' | 'out' | 'back' = 'in';
  results.forEach((ok, i) => {
    if (i && ok === results[i - 1]) {
      if (!ok) state = 'out';
      else if (state === 'out') state = 'back';
    }
  });
  return { results, state, up: taps.filter((tap) => tap.t <= t).length % 2 === 0 };
}

// ---------------------------------------------------------------- odd numbers

export function odds(numbers: number[]) {
  const picked = new Set(numbers.filter((n) => n % 2 === 1 && n <= 10));
  return { picked, passed: picked.size === 5 };
}

// ---------------------------------------------------------------- one miss and it's over

export const LANES = [106, 190, 274, 358, 442, 526, 610, 694];
export const FALL = 1.5;
const WINDOW = 0.26;

// When dot number k is on the line, counted from the start, and in which lane
const beat = (k: number) => {
  let at = 1.7;
  for (let i = 0; i < k; i++) at += Math.max(0.42, 0.85 - i * 0.02);
  return at;
};
const laneOf = (k: number) => (k * 5 + Math.floor(k / 8) * 3 + 2) % LANES.length;

// The first press starts it, and so does the first one after a miss
export function dots(taps: Tap[], t: number) {
  let start = taps[0]?.t ?? 0;
  let score = 0;
  let ended: number | null = null;
  const past = (now: number) => {
    if (ended === null && now > start + beat(score) + WINDOW) ended = start + beat(score) + WINDOW;
  };
  for (const tap of taps.slice(1)) {
    if (tap.t > t) break;
    past(tap.t);
    if (ended !== null) {
      if (tap.t < ended + 0.5) continue;
      start = tap.t;
      score = 0;
      ended = null;
      continue;
    }
    if (Math.abs(tap.t - start - beat(score)) > WINDOW) continue;
    const near = LANES.reduce(
      (a, x, i) => (Math.abs(x - tap.x) < Math.abs(LANES[a] - tap.x) ? i : a),
      0,
    );
    if (near === laneOf(score)) score++;
    else ended = tap.t;
  }
  past(t);
  const notes = [];
  for (let k = Math.max(0, score - 1); k < score + 6; k++)
    notes.push({ lane: laneOf(k), at: start + beat(k), hit: k < score });
  return { score, over: ended !== null, ended, notes };
}

// ---------------------------------------------------------------- the engine's guess

// How likely each of the three moves looks, after what you've picked so far
export function lean(picks: number[]) {
  let odds = [0.12, 0.64, 0.24];
  for (const pick of picks) odds = odds.map((p, i) => (p + (i === pick ? 0.35 : 0)) / 1.35);
  return { odds, best: odds.indexOf(Math.max(...odds)) };
}

// For every move you made, whether it had bet on that one before you made it
export const foreseen = (picks: number[]) =>
  picks.map((pick, i) => lean(picks.slice(0, i)).best === pick);

// ---------------------------------------------------------------- the banned words

// A press allows a word, and another press bans it again
export const allowed = (presses: number[], words: number) =>
  Array.from({ length: words }, (_, i) => presses.filter((p) => p === i).length % 2 === 1);

// ---------------------------------------------------------------- two machines

// 0 is Azure, 1 is the spare. Pushing one over wakes the other, and a fallen one can stand up again.
export function machines(pushes: number[]) {
  const up = [true, false];
  let runs = 0;
  for (const which of pushes) {
    up[which] = !up[which];
    if (!up[which]) up[1 - which] = true;
    if (!up[runs]) runs = 1 - runs;
  }
  return { up, runs };
}
