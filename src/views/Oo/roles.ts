import { homes, papers, small } from './content';
import { layName, SIZE } from './name';
import {
  clamp,
  CREAM,
  dot,
  ease,
  eye,
  INK,
  line,
  mix,
  NIGHT,
  OK,
  part,
  ring,
  SKY,
  Spring,
  TOMATO,
  TURN,
  LEAF,
  write,
  type Pen,
} from './pen';
import {
  cityDay,
  dialHoles,
  loupe,
  reels,
  rolled,
  scaled,
  sort,
  thrown,
  turnTo,
  type Size,
} from './rules';
import type { Hand, Hooks } from './stage';
import type { Noise } from './sound';

export interface Disc {
  x: number;
  y: number;
  r: number;
}

// What the two circles are at one stop. Sizes are in the drawing's own units.
export interface Role {
  shape(stack: boolean): Size;
  discs: [Disc, Disc];
  // Which of the two is drawn first
  order?: [0 | 1, 0 | 1];
  under?(g: Pen, k: number): void;
  face(g: Pen, which: 0 | 1, r: number, k: number): void;
  over?(g: Pen, k: number): void;
  step(dt: number, hand: Hand): void;
  act?(): void;
  // True while it's acting something out
  busy?(): boolean;
  pick?(i: number): void;
  // A part of the drawing that can be taken hold of like the big circle
  solid?(x: number, y: number): boolean;
  grab?(which: 0 | 1, x: number, y: number): boolean;
  drag?(which: 0 | 1, x: number, y: number): void;
  drop?(): void;
  poke?(which: 0 | 1, x: number, y: number): void;
  // Where a photo opens, in the middle if there's nothing here
  window?: { x: number; y: number; r: number };
  // The first moment you stand still here
  enter?(): void;
  // True where a finger turns it instead of scrolling the page
  turns?(x: number, y: number): boolean;
  // Nothing here can be pulled
  still?: boolean;
  words?(at: { s: number; x: number; y: number }, hooks: Hooks): void;
}

interface Tools {
  calm: boolean;
  say(text: string): void;
  offer(name: string): void;
  pick(i: number): void;
  open(): void;
  beep(kind: Noise): void;
  after(seconds: number, run: () => void): void;
}
type Make = (tools: Tools) => Role;

const disc = (x: number, y: number, r: number): Disc => ({ x, y, r });
const near = (from: number, to: number, dt: number, speed: number) =>
  mix(to, from, Math.exp(-dt * speed));

const shut = () => [0, 1].map(() => ({ x: 0, y: 0.2, open: 1 }));

// Two eyes that look at your hand, or around when there's no hand
function gazer(discs: () => [Disc, Disc], calm: boolean) {
  const look = [0, 1].map(() => ({ x: 0, y: 0.2 }));
  const at = [0, 1].map(() => ({ x: 0, y: 0.2 }));
  let next = 1.6;
  let blink = 2 + Math.random() * 3;
  let shut = 0;
  return {
    blink() {
      blink = 0;
    },
    step(dt: number, hand: Hand, goal?: { x: number; y: number } | null) {
      const to = goal ?? (hand.seen ? hand : null);
      if (to)
        discs().forEach((d, i) => {
          const far = Math.hypot(to.x - d.x, to.y - d.y) || 1;
          // Right under the hand when that's on the eye itself
          const reach = Math.min(1, far / (d.r * 0.47));
          look[i].x = ((to.x - d.x) / far) * reach;
          look[i].y = ((to.y - d.y) / far) * reach;
        });
      else if (!calm && (next -= dt) < 0) {
        next = 1 + Math.random() * 2;
        const x = Math.random() * 1.8 - 0.9;
        const y = Math.random() * 0.9 - 0.3;
        look.forEach((one) => Object.assign(one, { x, y }));
      }
      at.forEach((one, i) => {
        one.x = near(one.x, look[i].x, dt, 14);
        one.y = near(one.y, look[i].y, dt, 14);
      });
      if (!calm && (blink -= dt) < 0) {
        shut = 1;
        blink = 3 + Math.random() * 4;
      }
      shut = Math.max(0, shut - dt * 5.5);
      const open = 1 - Math.sin(shut * Math.PI);
      return at.map(({ x, y }) => ({ x, y, open }));
    },
  };
}

// 1. His name. The last two letters look at you.
const hello: Make = ({ calm }) => {
  const discs: [Disc, Disc] = [disc(0, 0, 100), disc(0, 0, 70)];
  let name = layName(false);
  const eyes = gazer(() => discs, calm);
  let gaze = shut();
  let time = 0;
  let still = 0;
  let old = { x: 0, y: 0 };
  return {
    discs,
    shape(stack) {
      name = layName(stack);
      discs.forEach((d, i) => Object.assign(d, name.eyes[i]));
      return name;
    },
    under(g) {
      write(g, 'Oakar', name.x, name.y, SIZE, INK, 'left');
    },
    face(g, which, r, k) {
      eye(g, r, k, gaze[which], '#c93d24');
    },
    step(dt, hand) {
      time += dt;
      still = hand.x === old.x && hand.y === old.y ? still + dt : 0;
      old = { x: hand.x, y: hand.y };
      // Nobody moves: they look at you, then down to where the rest is
      const down = still > 2.5 && time % 5 > 3.4;
      const middle = { x: (discs[0].x + discs[1].x) / 2, y: discs[0].y + 2000 };
      gaze = eyes.step(dt, hand, down && !calm ? middle : null);
    },
    poke: () => eyes.blink(),
  };
};

// 2. A card reader and a card
const checkin: Make = ({ calm, say, offer, beep, after }) => {
  const reader = disc(360, 350, 290);
  const home = disc(838, 474, 128);
  const card = { ...home };
  const x = new Spring(home.x, 90, 15);
  const y = new Spring(home.y, 90, 15);
  const ok = new Spring(0, 90, 17);
  const wait = new Spring(0, 60, 14);
  let known = true;
  let busy = false;
  let held = false;
  let wave = 9;
  let turn = 0;
  // Pressed again before it was done
  let again = false;
  const ring3 = () => (wave = 0);

  function tap() {
    busy = true;
    held = false;
    x.to = reader.x;
    y.to = reader.y;
    after(0.42, () => {
      ring3();
      if (known) {
        ok.to = 1;
        beep('ok');
        say('Checked in. The box beeps twice.');
      } else {
        wait.to = 1;
        beep('new');
        say('A new card, so you sign up once on your phone.');
      }
    });
    if (!known)
      after(3.6, () => {
        wait.to = 0;
        ok.to = 1;
        ring3();
        beep('ok');
        say('Signed up and checked in.');
      });
    after(known ? 1.5 : 4.7, () => {
      x.to = home.x;
      y.to = home.y;
    });
    after(known ? 2.5 : 5.8, () => {
      ok.to = 0;
      busy = false;
      known = !known;
      offer(known ? 'Tap the card' : 'Tap a new card');
      say(known ? '' : 'This card isn’t signed up yet.');
      if (again) {
        again = false;
        after(0.3, tap);
      }
    });
  }
  return {
    discs: [reader, card],
    window: { ...reader, r: 316 },
    shape: () => ({ w: 970, h: 700 }),
    face(g, which, r, k) {
      if (which) {
        // A card: a face and two lines
        g.rotate(-0.13);
        g.scale(k, k);
        g.fillStyle = CREAM;
        g.beginPath();
        g.roundRect(-r * 0.7, -r * 0.45, r * 1.4, r * 0.9, r * 0.12);
        g.fill();
        dot(g, -r * 0.33, -r * 0.13, r * 0.135, INK);
        g.beginPath();
        g.arc(-r * 0.33, r * 0.27, r * 0.22, Math.PI, 0);
        g.fill();
        for (const [y, long] of [
          [-0.14, 0.44],
          [0.1, 0.3],
        ])
          line(
            g,
            [
              [r * 0.1, r * y],
              [r * (0.1 + long), r * y],
            ],
            r * 0.1,
            INK,
          );
        return;
      }
      dot(g, 0, 0, r * 0.8 * k, CREAM);
      dot(g, 0, 0, r * 0.8 * k * Math.max(0, ok.value), OK);
      const quiet = k * (1 - clamp(ok.value * 2)) * (1 - clamp(wait.value * 2));
      if (quiet > 0.02) {
        // The sign every reader has
        g.globalAlpha *= quiet;
        for (let i = 0; i < 4; i++) {
          g.beginPath();
          g.arc(-r * 0.42, 0, r * (0.16 + i * 0.19), -0.72, 0.72);
          g.lineWidth = r * 0.075;
          g.lineCap = 'round';
          g.strokeStyle = INK;
          g.stroke();
        }
      }
      if (wait.value > 0.02) {
        g.globalAlpha = clamp(wait.value);
        for (let i = 0; i < 12; i++) {
          const a = turn + (i / 12) * TURN;
          const big = r * mix(0.022, 0.085, i / 11);
          dot(g, Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, big, INK);
        }
      }
      if (ok.value > 0.3) {
        g.globalAlpha = 1;
        const t = part(ok.value, 0.3, 1);
        const a: [number, number] = [-r * 0.34, r * 0.02];
        const b: [number, number] = [-r * 0.08, r * 0.28];
        const c: [number, number] = [r * 0.38, -r * 0.26];
        const first = part(t, 0, 0.4);
        const then = part(t, 0.4, 1);
        const points: [number, number][] = [a, [mix(a[0], b[0], first), mix(a[1], b[1], first)]];
        if (then) points.push([mix(b[0], c[0], then), mix(b[1], c[1], then)]);
        line(g, points, r * 0.13, CREAM);
      }
    },
    under(g) {
      if (wave > 1.2) return;
      for (const late of [0, 0.16]) {
        const t = part(wave, late, late + 0.8);
        if (t > 0 && t < 1)
          ring(g, reader.x, reader.y, reader.r * (1 + t * 0.32), 16 * (1 - t), known ? OK : INK);
      }
    },
    step(dt) {
      wave += dt;
      turn += dt * 3.4;
      ok.step(dt);
      wait.step(dt);
      card.x = x.step(dt);
      card.y = y.step(dt);
      if (calm && !held) {
        x.set(x.to);
        y.set(y.to);
      }
      // It gets smaller while it lies on the reader, so you still see what the reader says
      const on = 1 - part(Math.hypot(card.x - reader.x, card.y - reader.y), 60, reader.r);
      card.r = home.r * mix(1, busy ? 0.0001 + 0.62 * (1 - clamp(ok.value + wait.value)) : 1, on);
    },
    busy: () => busy,
    act() {
      if (!busy) tap();
    },
    grab: (which) => which === 1 && !busy,
    drag(_, hx, hy) {
      if (busy) return;
      held = true;
      x.set(hx);
      y.set(hy);
      if (Math.hypot(hx - reader.x, hy - reader.y) < reader.r * 0.8) tap();
    },
    drop() {
      held = false;
      if (busy) return;
      x.to = home.x;
      y.to = home.y;
    },
    poke() {
      if (busy) again = true;
      else tap();
    },
  };
};

// 3. A wallet, and the money that goes in and out of it, drawn to scale
const wallet: Make = ({ calm, say, offer, beep, after }) => {
  const size = (baht: number) => scaled(205, 100, baht);
  const day = cityDay();
  const from = { x: 300, y: 300 };
  const to = { x: 850, y: 300 };
  const big = disc(from.x, from.y, size(100));
  const lil = disc(to.x, to.y, size(50));
  const whole = new Spring(big.r, 60, 15.5);
  const coin = new Spring(lil.r, 130, 15);
  const x = new Spring(to.x, 70, 14);
  const y = new Spring(to.y, 70, 14);
  let balance = 100;
  let busy = false;
  let held = false;
  let grip = { x: 0, y: 0 };
  // Money that goes out waits on the edge of the wallet
  const rest = () =>
    day.now().kind === 'top up' ? to : { x: from.x + size(day.now().before), y: from.y };
  const names = { 'top up': 'PromptPay', send: 'A friend', metro: 'The metro' };
  const acts = {
    'top up': 'Top up 50 baht',
    send: 'Send 20 to a friend',
    metro: 'Pay 30 for the metro',
  };
  const done = {
    'top up': 'Topped up. There’s 150 baht in the wallet.',
    send: 'Sent. 130 baht left.',
    metro: 'Paid for the metro. 100 baht left.',
  };
  const next = () => {
    coin.to = 0;
    after(0.35, () => {
      const { kind, amount } = day.next();
      const at = rest();
      x.set(at.x);
      y.set(at.y);
      coin.set(0);
      coin.to = size(amount);
      offer(acts[kind]);
      busy = false;
    });
  };
  return {
    discs: [big, lil],
    shape: () => ({ w: 1050, h: 640 }),
    under(g, k) {
      const { kind, amount } = day.now();
      write(g, 'My wallet', from.x, 622, 62, CREAM);
      write(g, names[kind], to.x, 622, 62, CREAM);
      if (kind === 'top up') return;
      g.globalAlpha = k * 0.6;
      ring(g, to.x, to.y, size(amount), 6, CREAM);
      g.globalAlpha = k;
    },
    face(g, which, r, k) {
      if (which) return write(g, String(day.now().amount), 0, r * 0.32, r * 0.95 * k, LEAF);
      // The number and the area always say the same
      const { before, after: then } = day.now();
      const now = Math.round((whole.value / size(100)) ** 2 * 100);
      const shown = clamp(now, Math.min(before, then), Math.max(before, then));
      write(g, String(shown), 0, 38, 190 * k, LEAF);
      write(g, 'baht', 0, 100, 58 * k, LEAF);
    },
    step(dt) {
      whole.to = size(balance);
      if (calm) {
        whole.set(whole.to);
        coin.set(coin.to);
        if (!held) {
          x.set(x.to);
          y.set(y.to);
        }
      }
      big.r = whole.step(dt);
      lil.r = Math.max(0.5, coin.step(dt));
      lil.x = x.step(dt);
      lil.y = y.step(dt);
    },
    busy: () => busy,
    act() {
      if (busy) return;
      busy = true;
      const { kind, after: then } = day.now();
      const at = kind === 'top up' ? from : to;
      x.to = at.x;
      y.to = at.y;
      beep('small');
      // Money that leaves is gone from the wallet at once
      if (kind !== 'top up') balance = then;
      after(calm ? 0 : 0.5, () => {
        balance = then;
        if (kind === 'top up') coin.to = 0;
        beep('coin');
        say(done[kind]);
        after(1.3, next);
      });
    },
    grab(which, hx, hy) {
      if (!which || busy) return false;
      held = true;
      grip = { x: hx - lil.x, y: hy - lil.y };
      return true;
    },
    drag(_, hx, hy) {
      if (!held) return;
      x.set(hx - grip.x);
      y.set(hy - grip.y);
    },
    drop() {
      if (!held) return;
      held = false;
      const { kind } = day.now();
      const near = Math.hypot(lil.x - from.x, lil.y - from.y) < big.r + 30;
      if (kind === 'top up' ? near : lil.x > 660) return this.act!();
      const at = rest();
      x.to = at.x;
      y.to = at.y;
    },
    poke() {
      this.act!();
    },
  };
};

// 4. Two bills for the same server, drawn to scale
const server: Make = ({ calm, say, offer, beep, after }) => {
  const big = disc(290, 290, 280);
  const lil = disc(840, 0, scaled(280, 60, 6));
  lil.y = 570 - lil.r;
  const discs: [Disc, Disc] = [big, lil];
  const open = new Spring(0, 80, 13);
  const eyes = gazer(() => discs, calm);
  let gaze = shut();
  let busy = false;
  return {
    discs,
    window: { ...discs[0] },
    shape: () => ({ w: 1030, h: 690 }),
    under(g) {
      write(g, '$60 a month', big.x, 672, 76, CREAM);
      write(g, '$6 a month', lil.x, 672, 76, CREAM);
    },
    face(g, which, r, k) {
      if (which) {
        eye(g, r, k, { ...gaze[1], open: clamp(open.value) }, '#8d97c9', NIGHT);
        // Shut, it's only a line
        const shut = 1 - part(open.value, 0, 0.25);
        if (shut * k > 0.02) {
          g.globalAlpha *= shut;
          g.beginPath();
          g.arc(0, -r * 0.2, r * 0.66, 0.5, Math.PI - 0.5);
          g.lineWidth = r * 0.1;
          g.lineCap = 'round';
          g.strokeStyle = NIGHT;
          g.stroke();
        }
        return;
      }
      // Wide awake since the first of the month, and it shows
      g.save();
      g.lineCap = 'round';
      g.strokeStyle = TOMATO;
      g.globalAlpha *= k;
      for (let i = 0; i < 7; i++) {
        const long = i % 2 ? 0.3 : 0.2;
        const bend = i % 3 ? 0.07 : -0.08;
        g.save();
        g.rotate(0.35 + (i / 7) * TURN);
        g.scale(-r, r);
        g.lineWidth = 0.02;
        g.beginPath();
        g.moveTo(-0.97, 0);
        g.bezierCurveTo(-0.9, bend, -0.86, -bend, -0.98 + long, bend * 0.5);
        g.moveTo(-0.885, 0);
        g.quadraticCurveTo(-0.84, -bend, -1 + long, -bend * 1.5);
        g.stroke();
        g.restore();
      }
      g.restore();
      eye(g, r, k, { x: gaze[0].x * 0.7, y: gaze[0].y * 0.7, open: 1 }, CREAM, NIGHT);
    },
    step(dt, hand) {
      open.step(dt);
      gaze = eyes.step(dt, hand);
    },
    busy: () => busy,
    act() {
      if (busy) return;
      busy = true;
      say('Starting. The real one takes about 24 seconds.');
      open.to = 0.3;
      beep('small');
      after(1.7, () => {
        open.to = 1;
        beep('wake');
        say('On. It runs the code people send.');
      });
      after(5, () => {
        open.to = 0.35;
        say('Nobody ran anything for 30 minutes.');
      });
      after(6.4, () => {
        open.to = 0;
        busy = false;
        beep('sleep');
        say('Off again.');
        offer('Start it again');
      });
    },
    poke(which) {
      if (which) this.act!();
      else say('This one stays on all month, even when nobody uses it.');
    },
  };
};

// Three things it was really asked, and where its answers pointed
const asked = [
  {
    ask: 'How much does exam 2 count in data science?',
    at: 0.71,
    mark: '4 August, at 0:27:47',
    said: '30%, together with exam 1.',
  },
  {
    ask: 'Where do the pieces of a file end up?',
    at: 0.24,
    mark: '27 August, at 1:40:40',
    said: 'On three machines each.',
  },
  {
    ask: 'How does a file get written?',
    at: 0.55,
    mark: 'The book, page 76',
    said: 'One machine tells you where to put it.',
  },
];

// 5. Tape reels with the lectures on them
const bot: Make = ({ calm, say, offer, beep, after }) => {
  const hub = 92;
  const full = 282;
  const discs: [Disc, Disc] = [disc(300, 296, full), disc(820, 296, hub)];
  const turn = [0, 0];
  let done = 0.1;
  let speed = 0;
  let goal: number | null = null;
  let held: { which: 0 | 1; angle: number } | null = null;
  let answer = '';
  let turnOf = -1;
  let tick = 0;
  const wind = (tape: number) => {
    // Both rims move by the same length of tape
    const next = clamp(done + tape, 0.02, 0.98);
    const long = (next - done) * 9000;
    done = next;
    turn[0] += long / discs[0].r;
    turn[1] += long / discs[1].r;
    tick += Math.abs(long);
    if (tick > 260) {
      tick = 0;
      beep('tick');
    }
  };
  const size = () => {
    const [a, b] = reels(done, hub + 22, full);
    discs[0].r = a;
    discs[1].r = b;
  };
  size();
  return {
    discs,
    shape: () => ({ w: 1110, h: 690 }),
    under(g) {
      const [a, b] = discs;
      const low = 650;
      g.beginPath();
      g.moveTo(a.x - a.r + 4.5, a.y);
      g.lineTo(24, low - 24);
      g.quadraticCurveTo(24, low, 48, low);
      g.lineTo(1062, low);
      g.quadraticCurveTo(1086, low, 1086, low - 24);
      g.lineTo(b.x + b.r - 4.5, b.y);
      g.lineWidth = 9;
      g.lineJoin = 'round';
      g.strokeStyle = INK;
      g.stroke();
      write(g, answer || `${Math.round(done * 183)} of 183 hours`, 555, 628, 62, INK);
    },
    face(g, which, r, k) {
      g.rotate(turn[which]);
      dot(g, 0, 0, hub * k, SKY);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TURN;
        g.save();
        g.rotate(a);
        g.fillStyle = INK;
        g.fillRect(hub * 0.46 * k, -11, hub * 0.56 * k, 22);
        g.restore();
      }
      // One light mark per layer or so, to see it turn
      g.beginPath();
      g.arc(0, 0, Math.max(hub + 14, r * 0.78), -0.35, 0.35);
      g.lineWidth = 7;
      g.lineCap = 'round';
      g.strokeStyle = SKY;
      g.globalAlpha *= k * clamp((r - hub - 30) / 40);
      g.stroke();
    },
    step(dt) {
      if (goal !== null) {
        const left = goal - done;
        const most = calm ? 9 : 0.34;
        speed = near(speed, clamp(left * 3.2, -most, most), dt, 9);
        wind(speed * dt);
        if (Math.abs(left) < 0.004) {
          goal = null;
          speed = 0;
          answer = asked[turnOf].mark;
          beep('ok');
          say(`“${asked[turnOf].ask}” ${asked[turnOf].said}`);
          offer('Ask something else');
        }
      } else if (!held && Math.abs(speed) > 0.0005) {
        wind(speed * dt);
        speed *= Math.exp(-dt * 1.8);
      }
      size();
    },
    busy: () => goal !== null,
    act() {
      if (goal !== null) return;
      answer = '';
      turnOf = (turnOf + 1) % asked.length;
      goal = asked[turnOf].at;
      say(`“${asked[turnOf].ask}”`);
      after(0, () => beep('small'));
    },
    grab(which, x, y) {
      goal = null;
      answer = '';
      say('');
      held = { which, angle: Math.atan2(y - discs[which].y, x - discs[which].x) };
      return true;
    },
    drag(which, x, y) {
      if (!held) return;
      const angle = Math.atan2(y - discs[which].y, x - discs[which].x);
      let by = angle - held.angle;
      by -= Math.round(by / TURN) * TURN;
      held.angle = angle;
      const tape = (by * discs[which].r) / 9000;
      wind(tape);
      speed = mix(speed, clamp(tape * 60, -0.5, 0.5), 0.35);
    },
    drop: () => void (held = null),
    turns: () => true,
    enter() {
      // A little turn, so you see that they do
      if (!calm && goal === null) speed = 0.16;
    },
  };
};

// The king that stands on a clock, his feet on the rim
function king(g: Pen, r: number, k: number) {
  const u = r * 0.0105 * k;
  g.save();
  g.translate(0, -r * 0.97);
  g.scale(u, u);
  g.fillStyle = INK;
  g.beginPath();
  g.moveTo(-15, 2);
  g.lineTo(-13, -5);
  g.quadraticCurveTo(-6, -12, -6, -23);
  g.lineTo(-10, -25);
  g.lineTo(-10, -28);
  g.lineTo(-13, -40);
  g.quadraticCurveTo(0, -46, 13, -40);
  g.lineTo(10, -28);
  g.lineTo(10, -25);
  g.lineTo(6, -23);
  g.quadraticCurveTo(6, -12, 13, -5);
  g.lineTo(15, 2);
  g.fill();
  g.fillRect(-1.6, -54, 3.2, 13);
  g.fillRect(-5, -51, 10, 3.2);
  g.restore();
}

// 6. Two clocks
const chess: Make = ({ calm, say, offer, beep, after }) => {
  const discs: [Disc, Disc] = [disc(290, 336, 226), disc(812, 432, 130)];
  const used = [0, 0];
  const names = ['CogniMax', 'Stockfish'];
  // How long each of them still gets, or -1 when it isn't thinking
  const limit = [-1, -1];
  let same = false;
  let busy = false;
  const start = (i: number, seconds: number, then: () => void) => {
    limit[i] = seconds;
    after(seconds, () => {
      used[i] = seconds;
      limit[i] = -1;
      beep(i ? 'small' : 'big');
      then();
    });
  };
  return {
    discs,
    shape: () => ({ w: 980, h: 720 }),
    under(g) {
      discs.forEach((d, i) => {
        write(g, names[i], d.x, 632, 58, INK);
        write(g, `${used[i].toFixed(2)} s`, d.x, 704, 58, limit[i] >= 0 ? TOMATO : INK);
      });
    },
    face(g, which, r, k) {
      king(g, r, k);
      dot(g, 0, 0, r * 0.88 * k, CREAM);
      // The time it used, as a slice of five seconds
      const a = (used[which] / 5) * TURN;
      if (a > 0) {
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, r * 0.88 * k, -Math.PI / 2, -Math.PI / 2 + a);
        g.fillStyle = TOMATO;
        g.fill();
      }
      for (let i = 0; i < 5; i++) {
        const c = (i / 5) * TURN - Math.PI / 2;
        line(
          g,
          [0.86, 0.72].map((f) => [Math.cos(c) * r * f, Math.sin(c) * r * f]),
          r * 0.05 * k,
          INK,
        );
      }
      line(
        g,
        [
          [0, 0],
          [Math.sin(a) * r * 0.74 * k, -Math.cos(a) * r * 0.74 * k],
        ],
        r * 0.05 * k,
        INK,
      );
      dot(g, 0, 0, r * 0.075 * k, INK);
    },
    step(dt) {
      limit.forEach((most, i) => {
        if (most >= 0) used[i] = Math.min(most, used[i] + dt);
      });
    },
    busy: () => busy,
    act() {
      if (busy) return;
      busy = true;
      used[0] = used[1] = 0;
      const end = () =>
        after(0.8, () => {
          busy = false;
          same = !same;
          offer(same ? 'Give both the same time' : 'Start the clocks');
        });
      if (same) {
        say('Both get 4.4 seconds for a move.');
        start(0, 4.4, () => {});
        start(1, 4.4, () => {
          say('With the same time, Stockfish needs as many moves to win, or fewer.');
          end();
        });
        return;
      }
      say('One move each, in the time it really took.');
      start(0, 4.4, () => {
        say('CogniMax took 4.4 seconds.');
        after(calm ? 0 : 0.7, () =>
          start(1, 0.03, () => {
            say('Stockfish took 0.03 seconds.');
            end();
          }),
        );
      });
    },
    poke() {
      this.act!();
    },
  };
};

// 7. Two wheels under the site
const wheels: Make = ({ calm, say, beep, pick }) => {
  const road = 520;
  const big = disc(320, road - 182, 182);
  const lil = disc(850, road - 92, 92);
  const far = 1250;
  let way = 0;
  let speed = 0;
  let goal: number | null = 0;
  let at = 0;
  let held: { x: number; way: number } | null = null;
  let last = 0;
  const lean = new Spring(0, 90, 8);
  const go = (i: number) => {
    goal = i * far;
    if (calm) way = goal;
  };
  const arrive = (i: number) => {
    if (i === at) return;
    at = i;
    beep('big');
    pick(i);
    say(homes[i].said);
  };
  return {
    discs: [big, lil],
    shape: () => ({ w: 1120, h: 712 }),
    under(g, k) {
      // The road and the names on it
      line(
        g,
        [
          [-2000, road + 8],
          [3200, road + 8],
        ],
        14,
        INK,
      );
      homes.forEach((home, i) => {
        const x = 560 + i * far - way;
        // Only whole names, none cut off by the edge of the screen
        const seen = 1 - part(Math.abs(x - 560), 380, 860);
        if (seen < 0.01) return;
        g.globalAlpha = k * seen;
        write(g, home.host, x, road + 112, 104, INK);
        write(g, home.when, x, road + 184, 44, INK);
      });
      g.globalAlpha = k;
      // The load, lying on both axles
      g.save();
      const tilt = Math.atan2(lil.y - big.y, lil.x - big.x) + lean.value;
      g.translate(big.x, big.y);
      g.rotate(tilt);
      const long = Math.hypot(lil.x - big.x, lil.y - big.y);
      line(
        g,
        [
          [0, 0],
          [long, 0],
        ],
        20,
        INK,
      );
      for (const x of [262, 452])
        line(
          g,
          [
            [x, 0],
            [x, -120],
          ],
          16,
          INK,
        );
      g.fillStyle = CREAM;
      g.beginPath();
      g.roundRect(192, -292, 400, 180, 16);
      g.fill();
      write(g, 'oakar.dev', 392, -176, 84, INK);
      g.restore();
    },
    face(g, which, r, k) {
      g.rotate(rolled(way, r));
      dot(g, 0, 0, r * 0.8 * k, TOMATO);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TURN;
        line(
          g,
          [
            [0, 0],
            [Math.cos(a) * r * 0.84 * k, Math.sin(a) * r * 0.84 * k],
          ],
          which ? 13 : 17,
          INK,
        );
      }
      dot(g, 0, 0, r * 0.16 * k, INK);
    },
    step(dt) {
      const old = speed;
      if (held) speed = near(speed, (way - last) / dt, dt, 20);
      else if (goal !== null) {
        speed = near(speed, clamp((goal - way) * 3, -1500, 1500), dt, 5);
        way += speed * dt;
        if (Math.abs(goal - way) < 0.6 && Math.abs(speed) < 12) {
          way = goal;
          speed = 0;
          goal = null;
        }
      }
      last = way;
      lean.to = clamp((speed - old) / Math.max(dt, 0.001) / 90000, -0.05, 0.05);
      if (!calm) lean.step(dt);
      const i = clamp(Math.round(way / far), 0, homes.length - 1);
      if (Math.abs(way - i * far) < 150) arrive(i);
    },
    solid: (x, y) => x > 480 && x < 960 && y > 0 && y < 380,
    act: () => go((at + 1) % homes.length),
    pick: go,
    grab(_, x) {
      goal = null;
      held = { x, way };
      return true;
    },
    drag(_, x) {
      if (held) way = clamp(held.way + (x - held.x) * 1.6, -260, far * (homes.length - 1) + 260);
    },
    drop() {
      held = null;
      go(thrown(way / far, (speed * 0.45) / far, homes.length - 1));
    },
  };
};

// 8. Two sets, and what they share
const sets: Make = () => {
  const big = disc(0, 0, 100);
  const lil = disc(0, 0, 60);
  return {
    discs: [big, lil],
    still: true,
    shape(stack) {
      if (stack) {
        Object.assign(big, disc(330, 330, 330));
        Object.assign(lil, disc(376, 646, 254));
        return { w: 660, h: 900 };
      }
      Object.assign(big, disc(360, 370, 360));
      Object.assign(lil, disc(735, 420, 260));
      return { w: 995, h: 732 };
    },
    face() {},
    over(g, k) {
      g.save();
      g.beginPath();
      g.arc(big.x, big.y, big.r, 0, TURN);
      g.clip();
      g.globalAlpha = 1;
      dot(g, lil.x, lil.y, lil.r * ease(k), TOMATO);
      g.restore();
    },
    step() {},
    words(at, hooks) {
      const on = (d: Disc) => ({ x: at.x + d.x * at.s, y: at.y + d.y * at.s, r: d.r * at.s - 5 });
      let spots = null;
      // Smaller letters only when there's no other way
      for (let size = 1; !spots && size > 0.6; size -= 0.05) {
        const { behind, both, front, line: high } = hooks.measure(size);
        spots = sort(on(big), on(lil), [behind, both, front], high, 2);
      }
      hooks.onSpots(spots);
    },
  };
};

// 9. An old phone dial with a hole for every smaller thing
const dial: Make = ({ calm, beep, pick, open }) => {
  const plate = disc(340, 340, 340);
  const { round, hole } = dialHoles(small.length);
  const finger = disc(plate.x, plate.y - round, hole);
  let angle = 0;
  let speed = 0;
  let goal: number | null = 0;
  let held: { angle: number } | null = null;
  let at = 0;
  const step1 = TURN / small.length;
  return {
    discs: [plate, finger],
    shape: () => ({ w: 680, h: 680 }),
    face(g, which, r, k) {
      if (which) {
        write(g, String(at + 1), 0, r * 0.36, r * 1.1 * k, INK);
        return;
      }
      small.forEach((_, i) => {
        const a = angle + i * step1 - Math.PI / 2;
        const [x, y] = [Math.cos(a) * round, Math.sin(a) * round];
        // The hole that's under the red one makes room for it
        g.globalAlpha = k * part(Math.hypot(x, y + round), hole * 0.7, hole * 1.9);
        dot(g, x, y, hole * k, SKY);
        write(g, String(i + 1), x, y + hole * 0.36, hole * 1.1 * k, INK);
      });
      g.globalAlpha = k;
      dot(g, 0, 0, 132 * k, CREAM);
      const { name } = small[at];
      write(g, name, 0, 14, Math.min(56, 400 / name.length) * k, INK);
    },
    step(dt) {
      if (goal !== null) {
        if (calm) angle = goal;
        speed = near(speed, clamp((goal - angle) * 9, -9, 9), dt, 14);
        angle += speed * dt;
      }
      const n = small.length;
      const now = ((Math.round(-angle / step1) % n) + n) % n;
      if (now !== at) {
        at = now;
        beep('tick');
        pick(now);
      }
    },
    pick(i) {
      goal = turnTo(angle, i, small.length);
    },
    grab(which, x, y) {
      goal = null;
      held = { angle: Math.atan2(y - plate.y, x - plate.x) };
      speed = 0;
      return which >= 0;
    },
    drag(_, x, y) {
      if (!held) return;
      const now = Math.atan2(y - plate.y, x - plate.x);
      let by = now - held.angle;
      by -= Math.round(by / TURN) * TURN;
      held.angle = now;
      angle += by;
      speed = mix(speed, by * 60, 0.4);
    },
    turns: (x, y) => Math.hypot(x - plate.x, y - plate.y) > 132,
    drop() {
      held = null;
      const aim = angle + clamp(speed * 0.3, -3, 3);
      goal = Math.round(aim / step1) * step1;
    },
    poke(_, x, y) {
      if (Math.hypot(x - plate.x, y - plate.y) < 132) return open();
      const a = Math.atan2(y - plate.y, x - plate.x) + Math.PI / 2 - angle;
      const i = Math.round(a / step1);
      if (Math.abs(Math.hypot(x - plate.x, y - plate.y) - round) < hole)
        goal = turnTo(angle, ((i % small.length) + small.length) % small.length, small.length);
    },
  };
};

// 10. Reading along
const reading: Make = ({ calm }) => {
  const discs: [Disc, Disc] = [disc(110, 110, 110), disc(302, 140, 80)];
  const eyes = gazer(() => discs, calm);
  let gaze = shut();
  let time = 0;
  return {
    discs,
    shape: () => ({ w: 382, h: 222 }),
    face(g, which, r, k) {
      dot(g, 0, 0, r * 0.86 * k, CREAM);
      eye(g, r * 0.86, k, gaze[which], INK);
    },
    step(dt, hand) {
      // Two lines, and then they rest on the page
      time = Math.min(time + dt, 4.6);
      const t = (time * 0.42) % 1;
      const line = { x: mix(-700, 1900, Math.min(1, t * 1.12)), y: 620 };
      gaze = eyes.step(dt, hand, hand.seen || calm ? null : line);
    },
    enter: () => void (time = 0),
    poke: () => eyes.blink(),
  };
};

// 11. The certificates, and a glass to read them with
const certificates: Make = ({ calm, beep, pick }) => {
  const big = disc(340, 340, 334);
  // As big as it can be in the circle
  const lies = (i: number) => {
    const { wide, high } = papers[i].photo;
    const s = (big.r * 1.93) / Math.hypot(wide, high);
    return { x: big.x - (wide * s) / 2, y: big.y - (high * s) / 2, w: wide * s, h: high * s };
  };
  const rest = (i: number) => {
    const { x, y, w, h } = lies(i);
    return { x: x + w * papers[i].read[0], y: y + h * papers[i].read[1] };
  };
  const lil = disc(rest(0).x, rest(0).y, 146);
  const zoom = 2.3;
  const images: (HTMLImageElement | undefined)[] = [];
  const load = (i: number) => {
    if (images[i]) return images[i];
    const image = new Image();
    image.src = papers[i].photo.src;
    return (images[i] = image);
  };
  let at = 0;
  let old = 0;
  // 1 once the new one lies on top
  const fresh = new Spring(1, 90, 17);
  let grip = { x: 0, y: 0 };
  let held = false;
  const x = new Spring(lil.x, 120, 15);
  const y = new Spring(lil.y, 120, 15);
  const go = (i: number) => {
    if (i === at) return;
    old = at;
    at = i;
    load(i);
    load((i + 1) % papers.length);
    if (!calm) fresh.set(0);
    fresh.to = 1;
    x.to = rest(i).x;
    y.to = rest(i).y;
    beep('small');
    pick(i);
  };
  const paper = (g: Pen, i: number, lens: boolean, k: number) => {
    const image = images[i];
    if (!image?.complete || !image.naturalWidth) return;
    const { x, y, w, h } = lens ? loupe(lies(i), lil, zoom) : lies(i);
    const from = lens ? lil : big;
    g.globalAlpha = k;
    g.drawImage(image, x - from.x, y - from.y, w, h);
  };
  const both = (g: Pen, lens: boolean, k: number) => {
    const t = clamp(fresh.value);
    if (t < 1) paper(g, old, lens, k * (1 - t));
    paper(g, at, lens, k * t);
  };
  return {
    discs: [big, lil],
    shape: () => ({ w: 784, h: 756 }),
    enter() {
      load(at);
      load((at + 1) % papers.length);
    },
    face(g, which, r, k) {
      if (!which) return both(g, false, k);
      g.save();
      g.beginPath();
      g.arc(0, 0, r * 0.93, 0, TURN);
      g.clip();
      g.globalAlpha = k;
      g.fillStyle = TOMATO;
      g.fillRect(-r, -r, r * 2, r * 2);
      dot(g, (big.x - lil.x) * zoom, (big.y - lil.y) * zoom, big.r * zoom, INK);
      both(g, true, k);
      g.restore();
      ring(g, 0, 0, r * 0.95, r * 0.1 * k, TOMATO);
    },
    over(g) {
      const end = lil.r + 118;
      line(
        g,
        [lil.r + 12, end].map((far) => [lil.x + far * 0.707, lil.y + far * 0.707]),
        46,
        TOMATO,
      );
    },
    step(dt) {
      if (calm && !held) {
        x.set(x.to);
        y.set(y.to);
      }
      lil.x = x.step(dt);
      lil.y = y.step(dt);
      fresh.step(dt);
    },
    act: () => go((at + 1) % papers.length),
    pick: go,
    grab(which, hx, hy) {
      if (!which) return false;
      held = true;
      grip = { x: hx - lil.x, y: hy - lil.y };
      return true;
    },
    drag(_, hx, hy) {
      x.set(clamp(hx - grip.x, 60, 640));
      y.set(clamp(hy - grip.y, 60, 620));
    },
    drop: () => void (held = false),
    turns: (hx, hy) => Math.hypot(hx - lil.x, hy - lil.y) < lil.r + 6,
    poke(which) {
      if (!which) go((at + 1) % papers.length);
    },
  };
};

// 12. Looking for an internship
const looking: Make = ({ calm }) => {
  const discs: [Disc, Disc] = [disc(270, 270, 270), disc(762, 344, 196)];
  const eyes = gazer(() => discs, calm);
  let gaze = shut();
  return {
    discs,
    shape: () => ({ w: 960, h: 542 }),
    face(g, which, r, k) {
      eye(g, r, k, gaze[which], '#cfc6b2');
    },
    step(dt, hand) {
      gaze = eyes.step(dt, hand);
    },
    poke: () => eyes.blink(),
  };
};

export const makers: Make[] = [
  hello,
  checkin,
  wallet,
  server,
  bot,
  chess,
  wheels,
  sets,
  dial,
  reading,
  certificates,
  looking,
];
