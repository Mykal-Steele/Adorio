import { box, clamp, colour, dot, fill, line, pop, say, scaled, step, type Pen } from './pen';
import {
  ask,
  banned,
  bets,
  goals,
  machine,
  moves,
  numbers,
  pair,
  purse,
  queue,
  reader,
  rules,
  start,
  strip,
  tile,
} from './scenes';
import {
  allowed,
  BEAT,
  checks,
  dots,
  FALL,
  foreseen,
  LANES,
  lean,
  machines,
  odds,
  queued,
  SCAN,
  TRAVEL,
  wallet,
} from './toys';
import type { Tap } from './toys';

// What the scenes on the board do when your hand is on them

export interface Hand {
  x: number;
  y: number;
  taps: Tap[];
  // Small things a scene has to remember from one frame to the next
  memo: Record<string, number>;
}

type Toy = (pen: Pen, t: number, hand: Hand, passed: number) => void;

export interface Act {
  // What to do, in a few words
  hint: string;
  // Needs no press, it already goes along with the hand
  follows?: boolean;
  draw?: Toy;
  // Where the keyboard presses, one after the other
  keys?: [x: number, y: number][];
}

const near = (tap: Tap, x: number, y: number, room: number) =>
  Math.hypot(tap.x - x, tap.y - y) < room;

// The card hangs on your hand. Over the round spot the box reads it.
const card: Toy = (pen, t, hand, passed) => {
  const { memo } = hand;
  const drawn = memo.drawn ? 1 - Math.exp(-passed / 55) : 0.35;
  memo.drawn = 1;
  // A press anywhere on the box holds the card to the round spot
  const tap = hand.taps.at(-1);
  const held = tap && t - tap.t < 1.3 && tap.x > 120 && tap.x < 680 && tap.y > 180;
  const [x, y] = held ? [430, 575] : [hand.x, hand.y];
  memo.x = (memo.x ?? 610) + (x - (memo.x ?? 610)) * drawn;
  memo.y = (memo.y ?? 900) + (y - (memo.y ?? 900)) * drawn;
  const there = Math.hypot(memo.x - 400, memo.y - 565) < 135;
  if (there && !memo.on) {
    memo.on = 1;
    memo.read = t;
  }
  if (!there) memo.on = 0;
  const since = memo.read === undefined ? 9 : t - memo.read;
  const lean = 0.22 - 0.3 * clamp(1 - Math.hypot(memo.x - 400, memo.y - 565) / 420);
  reader(pen, since < (there ? 60 : 1.2) ? since : null, { x: memo.x, y: memo.y, lean });
};

const paying: Toy = (pen, t, { taps }) => {
  const { balance, last, short } = wallet(taps, t);
  const since = last ? t - last.from : 9;
  purse(pen, {
    balance,
    hit: last && t >= last.lands ? pop(t, last.lands - 0.05, last.lands + 0.35) : 1,
    scan: last?.topup ? clamp(since / SCAN) : 0,
    ride: last && !last.topup && !short ? step(since, 0, SCAN * 2) % 1 : 0,
    words: short ? 'not enough for the metro' : undefined,
  });
};

const together: Toy = (pen, t, { taps }) => {
  const now = queued(taps, t);
  const words =
    now.balance === 0
      ? 'Nothing left'
      : now.paid > 2
        ? `All ${now.paid} went through`
        : ['', 'Paid', 'Both went through'][now.paid];
  queue(pen, {
    balance: now.balance,
    hit: now.last < 0 ? 1 : pop(t, now.last - 0.05, now.last + 0.35),
    moving: now.moving.map(({ from, lands }, i) => {
      const u = step(t, lands - TRAVEL, lands);
      return {
        x: from.x + (400 - from.x) * u + 40 * Math.sin(i * 2.4) * (1 - u),
        y: from.y + (400 - from.y) * u,
      };
    }),
    words,
    shown: now.moving.length ? 0 : step(t, now.last + 0.1, now.last + 0.35),
  });
};

// One press wakes it for a while, and there's code to run right away
const lazy: Toy = (pen, t, { x, y, taps }) => {
  let woke = -9;
  let last = -9;
  for (const tap of taps) {
    if (tap.t > last + 3.4) woke = tap.t;
    last = tap.t;
  }
  const s = t - woke;
  machine(pen, {
    lazy: true,
    time: t,
    awake: step(s, 0, 0.18) * (1 - step(t, last + 3, last + 3.4)),
    look: { x: clamp((x + 200) / 1200) * 36 - 18, y: clamp((y + 100) / 1000) * 30 - 15 },
    page: { x: -230 + (step(s, 0.1, 0.6) - step(s, 1.9, 2.5)) * 280, tick: pop(s, 1.3, 1.6) },
  });
};

const bored: Toy = (pen, t, { x, y }) =>
  machine(pen, {
    lazy: false,
    time: t,
    awake: 1,
    look: { x: clamp((x + 200) / 1200) * 36 - 18, y: clamp((y + 100) / 1000) * 30 - 15 },
    page: { x: -230, tick: 0 },
  });

const pick: Toy = (pen, t, { taps }) => {
  const pressed = taps
    .map((tap) => {
      for (let n = 1; n <= 10; n++) if (near(tap, tile(n).x, tile(n).y, 66)) return { n, t: tap.t };
      return null;
    })
    .filter((p) => p !== null);
  const when = new Map<number, number>();
  for (const p of pressed) if (!when.has(p.n)) when.set(p.n, p.t);
  const { picked, passed } = odds([...when.keys()]);
  const last = pressed.at(-1);
  const wrong = last && last.n % 2 === 0 && t - last.t < 0.45 ? last : null;
  const end = passed ? Math.max(...[...picked].map((n) => when.get(n) ?? 0)) : 0;
  numbers(
    pen,
    (n) => (picked.has(n) ? pop(t, when.get(n) ?? 0, (when.get(n) ?? 0) + 0.3) : 0),
    passed ? pop(t, end + 0.2, end + 0.6) : 0,
    wrong && { n: wrong.n, shake: Math.sin((t - wrong.t) * 50) || 0.01 },
  );
};

const rub: Toy = (pen, t, { taps }) => {
  const pressed = taps
    .map((tap) => ({ i: banned.findIndex(({ y }) => Math.abs(tap.y + 50 - y) < 85), t: tap.t }))
    .filter((p) => p.i >= 0);
  const free = allowed(
    pressed.map((p) => p.i),
    banned.length,
  );
  const last = pressed.at(-1);
  rules(
    pen,
    free.map((ok, i) => {
      const when = pressed.filter((p) => p.i === i).at(-1)?.t ?? -9;
      return ok ? 1 - step(t, when, when + 0.16) : pop(t, when, when + 0.25);
    }),
    t,
    free.every(Boolean) && last ? t - last.t - 0.15 : -1,
  );
};

const again: Toy = (pen, t, { taps }) => ask(pen, t - (taps.at(-1)?.t ?? 0));

const bet: Toy = (pen, t, { taps }) => {
  const picks: { i: number; t: number }[] = [];
  for (const tap of taps) {
    const i = goals.findIndex((g) => near(tap, g.x, g.y, 105));
    if (i >= 0 && tap.t > (picks.at(-1)?.t ?? -9) + 1.6) picks.push({ i, t: tap.t });
  }
  const last = picks.at(-1);
  const s = last ? t - last.t : 9;
  const seen = foreseen(picks.map((p) => p.i));
  const back = s > 1.6;
  // It learns once you're back where you started
  const before = picks.slice(0, back ? picks.length : -1).map((p) => p.i);
  const { odds: chances, best } = lean(before);
  const u = last ? step(s, 0, 0.22) - step(s, 1.6, 1.85) : 0;
  const to = last ? goals[last.i] : start;
  bets(pen, {
    odds: chances,
    bet: best,
    out: back ? 0 : pop(s, 0.3, 0.6),
    // Next to its bet, when you came down on it
    you: { x: start.x + (to.x - start.x) * u, y: start.y + (to.y - start.y) * u },
    words: !last ? 'Your move' : seen.at(-1) ? 'Right guess' : 'Wrong guess',
    count: last ? `It got ${seen.filter(Boolean).length} of ${seen.length}` : '',
  });
};

const travel: Toy = (pen, t, { taps }) => {
  const at = (taps.length - 1) % 5;
  const s = t - (taps.at(-1)?.t ?? 0);
  // From the last home it starts again at the first
  if (at === 4) moves(pen, 0, 0);
  else moves(pen, at, step(s, 0, 0.45));
};

const push: Toy = (pen, t, { taps, memo }, passed) => {
  const { up, runs } = machines(taps.map((tap) => (tap.x < 400 ? 0 : 1)));
  const ease = 1 - Math.exp(-passed / 70);
  memo.a = (memo.a ?? 1) + ((up[0] ? 1 : 0) - (memo.a ?? 1)) * ease;
  memo.b = (memo.b ?? 0) + ((up[1] ? 1 : 0) - (memo.b ?? 0)) * ease;
  memo.at = (memo.at ?? 0) + (runs - (memo.at ?? 0)) * (1 - Math.exp(-passed / 110));
  pair(pen, [memo.a, memo.b], memo.at, Math.sin(clamp(memo.at) * Math.PI));
};

const plug: Toy = (pen, t, { taps }) => {
  const { results, state } = checks(taps, t);
  const from = Math.max(0, results.length - 6);
  strip(
    pen,
    results.slice(from).map((ok, i) => ({
      ok,
      size: from + i === results.length - 1 ? pop(t % BEAT, 0, 0.3) : 1,
    })),
    { in: 'In', out: 'Out', back: 'Back in' }[state],
  );
};

const keys = 'QWERUIOP';

const play: Toy = (pen, t, { taps }) => {
  const { score, over, ended, notes } = dots(taps, t);
  fill(pen, colour.ink);
  const hits = taps.filter((tap) => t - tap.t < 0.16);
  LANES.forEach((x, i) => {
    const hit = hits.some((tap) => Math.abs(tap.x - x) < 42);
    box(pen, x - 34, 600 + (hit ? 8 : 0), 68, 68, 14, hit ? colour.white : '#39453e');
    say(pen, keys[i], x, 648 + (hit ? 8 : 0), 40, hit ? colour.ink : colour.white, { big: false });
  });
  line(pen, [70, 550, 730, 550], 6, '#6f8274');
  const now = over ? (ended ?? t) : t;
  for (const note of notes) {
    const u = 1 - (note.at - now) / FALL;
    const x = LANES[note.lane];
    if (note.hit) {
      const s = (now - note.at + 0.1) / 0.3;
      if (s < 0 || s > 1) continue;
      pen.globalAlpha = 1 - s;
      dot(pen, x, 550, 30 + s * 40, colour.white);
      pen.globalAlpha = 1;
    } else if (u > 0 && u < 1.25) dot(pen, x, 90 + u * 460, 27, u > 1.04 ? colour.red : '#5bd08a');
  }
  if (!over) return say(pen, `${score}`, 400, 200, 90, score ? colour.white : colour.ink);
  scaled(pen, 400, 330, pop(t, now, now + 0.3), () => {
    box(pen, 130, 215, 540, 210, 26, colour.white);
    say(pen, `${score} in a row`, 400, 318, 74, colour.ink);
    say(pen, 'Press to try again', 400, 384, 40, '#3d5245', { big: false });
  });
};

export const acts: Record<string, Act> = {
  box: { hint: 'Hold your card to the box.', follows: true, draw: card, keys: [[400, 565]] },
  wallet: {
    hint: 'Press the code to top up, or the train to pay.',
    draw: paying,
    keys: [
      [227, 480],
      [572, 480],
    ],
  },
  'wallet-queue': { hint: 'Press a few times, fast.', draw: together, keys: [[400, 250]] },
  server: { hint: 'Press to turn the server on.', draw: lazy, keys: [[400, 400]] },
  'server-idle': { hint: '', follows: true, draw: bored },
  'server-odd': {
    hint: 'Press the odd ones.',
    draw: pick,
    keys: [1, 3, 5, 7, 9].map((n) => [tile(n).x, tile(n).y]),
  },
  bot: {
    hint: 'Press a word to allow it again.',
    draw: rub,
    keys: banned.map(({ y }) => [400, y - 50]),
  },
  'bot-source': { hint: 'Press to ask it again.', draw: again, keys: [[400, 170]] },
  'bot-rule': { hint: '' },
  chess: { hint: 'Press to start both clocks again.' },
  'chess-guess': {
    hint: 'Pick a black dot, and see if it guessed right.',
    draw: bet,
    keys: goals.map(({ x, y }) => [x, y]),
  },
  'chess-notes': { hint: '' },
  site: { hint: 'Press to move the site to the next host.', draw: travel, keys: [[400, 400]] },
  'site-spare': {
    hint: 'Push one over.',
    draw: push,
    keys: [
      [220, 420],
      [580, 420],
    ],
  },
  'site-checks': {
    hint: 'Press to switch the server off or on.',
    draw: plug,
    keys: [[400, 340]],
  },
  'rhythm-dots': {
    hint: 'Press, then hit each key on the line.',
    draw: play,
    keys: [[400, 330]],
  },
};
