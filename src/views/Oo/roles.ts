import { homes, small } from './content';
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
import { pack, pay, reels, rolled, scaled, turnTo, type Size } from './rules';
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
  pick?(i: number): void;
  grab?(which: 0 | 1, x: number, y: number): boolean;
  drag?(which: 0 | 1, x: number, y: number): void;
  drop?(): void;
  poke?(which: 0 | 1, x: number, y: number): void;
  words?(at: { s: number; x: number; y: number }, hooks: Hooks): void;
}

interface Tools {
  calm: boolean;
  say(text: string): void;
  offer(name: string): void;
  pick(i: number): void;
  beep(kind: Noise): void;
  after(seconds: number, run: () => void): void;
}
type Make = (tools: Tools) => Role;

const disc = (x: number, y: number, r: number): Disc => ({ x, y, r });
const near = (from: number, to: number, dt: number, speed: number) =>
  mix(to, from, Math.exp(-dt * speed));

// Two eyes that look at your hand, or around when there's no hand
function gazer(discs: () => [Disc, Disc], calm: boolean) {
  const look = { x: 0, y: 0.2 };
  const at = { x: 0, y: 0.2 };
  let next = 1.6;
  let blink = 3;
  let shut = 0;
  return {
    blink() {
      blink = 0;
    },
    step(dt: number, hand: Hand, goal?: { x: number; y: number } | null) {
      const [a, b] = discs();
      const to = goal ?? (hand.seen ? hand : null);
      if (to) {
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const far = Math.hypot(to.x - mx, to.y - my) || 1;
        const reach = Math.min(1, far / (a.r * 1.6));
        look.x = ((to.x - mx) / far) * reach;
        look.y = ((to.y - my) / far) * reach;
      } else if (!calm && (next -= dt) < 0) {
        next = 1 + Math.random() * 2;
        look.x = Math.random() * 1.8 - 0.9;
        look.y = Math.random() * 0.9 - 0.3;
      }
      at.x = near(at.x, look.x, dt, 14);
      at.y = near(at.y, look.y, dt, 14);
      if (!calm && (blink -= dt) < 0) {
        shut = 1;
        blink = 3 + Math.random() * 4;
      }
      shut = Math.max(0, shut - dt * 5.5);
      return { x: at.x, y: at.y, open: 1 - Math.sin(shut * Math.PI) };
    },
  };
}

// 1. His name. The last two letters look at you.
const hello: Make = ({ calm }) => {
  const discs: [Disc, Disc] = [disc(0, 0, 100), disc(0, 0, 70)];
  let base = 0;
  let size = 400;
  let from = 0;
  const eyes = gazer(() => discs, calm);
  let gaze = { x: 0, y: 0, open: 1 };
  return {
    discs,
    shape(stack) {
      const g = document.createElement('canvas').getContext('2d')!;
      write(g, '', 0, 0, 400, INK, 'left');
      const cap = g.measureText('O').actualBoundingBoxAscent + 4;
      const low = g.measureText('a').actualBoundingBoxAscent + 4;
      const name = g.measureText('Oakar');
      const long = name.actualBoundingBoxRight;
      from = name.actualBoundingBoxLeft;
      size = 400;
      base = cap;
      if (stack) {
        // The two get a line of their own, as wide as the letters above
        const gap = long * 0.05;
        const big = (long - gap) / 2 / (1 + low / cap);
        const lil = (big * low) / cap;
        const floor = cap + long * 0.07 + big * 2;
        Object.assign(discs[0], disc(big, floor - big, big));
        Object.assign(discs[1], disc(big * 2 + gap + lil, floor - lil, lil));
        return { w: long, h: floor + 4 };
      }
      const R = cap / 2;
      const r = low / 2;
      const start = long + size * 0.2;
      Object.assign(discs[0], disc(start + R, cap - R, R));
      Object.assign(discs[1], disc(start + R * 2 + size * 0.05 + r, cap - r, r));
      return { w: discs[1].x + r, h: cap + 6 };
    },
    under(g) {
      write(g, 'Oakar', from, base, size, INK, 'left');
    },
    face(g, _, r, k) {
      eye(g, r, k, gaze, '#c93d24');
    },
    step(dt, hand) {
      gaze = eyes.step(dt, hand);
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
        say('Two beeps, and you’re in class.');
      } else {
        wait.to = 1;
        beep('new');
        say('New card. The reader shows a code, and you sign up on your phone.');
      }
    });
    if (!known)
      after(3.6, () => {
        wait.to = 0;
        ok.to = 1;
        ring3();
        beep('ok');
        say('You finished on your phone, and the reader noticed by itself.');
      });
    after(known ? 1.7 : 4.9, () => {
      x.to = home.x;
      y.to = home.y;
    });
    after(known ? 3.1 : 6.6, () => {
      ok.to = 0;
      busy = false;
      known = !known;
      offer(known ? 'Tap the card' : 'Tap a card it’s never seen');
    });
  }
  return {
    discs: [reader, card],
    shape: () => ({ w: 970, h: 700 }),
    face(g, which, r, k) {
      if (which) {
        // The hole for the lanyard
        dot(g, 0, -r * 0.62, r * 0.13 * k, CREAM);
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
      if (!busy) tap();
    },
  };
};

// 3. Two payments
const wallet: Make = ({ calm, say, offer, beep, after }) => {
  const y = 470;
  const starts = [150, 850];
  const discs: [Disc, Disc] = [disc(starts[0], y, 128), disc(starts[1], y, 128)];
  const move = discs.map((d) => new Spring(d.x, 70, 13));
  const hop = [0, 0];
  let shown = 100;
  let fixed = false;
  let busy = false;
  const bump = new Spring(1, 300, 12);
  const set = (n: number) => {
    shown = n;
    bump.speed = calm ? 0 : 2.4;
    beep('coin');
  };
  return {
    discs,
    shape: () => ({ w: 1000, h: 620 }),
    under(g) {
      g.save();
      g.translate(500, 262);
      g.scale(bump.value, bump.value);
      write(g, String(shown), 0, 0, 340, CREAM);
      g.restore();
    },
    face(g, _, r, k) {
      write(g, '10', 0, r * 0.32, r * 0.95 * k, LEAF);
    },
    step(dt) {
      bump.step(dt);
      move.forEach((m, i) => {
        if (calm) m.set(m.to);
        discs[i].x = m.step(dt);
        hop[i] = Math.max(0, hop[i] - dt * 1.7);
        discs[i].y = y - Math.sin(hop[i] * Math.PI) * 70;
      });
    },
    act() {
      if (busy) return;
      busy = true;
      const go = () => {
        const [first, second] = pay(100, [10, 10], fixed);
        const spots = fixed ? [365, 635] : [500, 500];
        const send = (i: number) => {
          move[i].to = spots[i];
          if (!calm) hop[i] = 1;
          beep(i ? 'small' : 'big');
        };
        send(0);
        if (fixed) after(0.75, () => send(1));
        else send(1);
        say(fixed ? 'Both sent at once. The second one waits.' : 'Both read 100.');
        after(0.6, () => set(first));
        after(fixed ? 1.35 : 0.72, () => set(second));
        after(fixed ? 1.6 : 1.5, () =>
          say(
            fixed
              ? '90, then 80. Both payments are there.'
              : 'Both wrote 90. Look where the second payment went.',
          ),
        );
        after(2.4, () => {
          fixed = !fixed;
          busy = false;
          offer(fixed ? 'Let the database do it' : 'Send both');
        });
      };
      // What the last try did stays there until the next one
      if (shown === 100) return go();
      move.forEach((m, i) => (m.to = starts[i]));
      shown = 100;
      after(0.7, go);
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
  let gaze = { x: 0, y: 0, open: 1 };
  let time = 0;
  let busy = false;
  return {
    discs,
    shape: () => ({ w: 960, h: 690 }),
    under(g) {
      write(g, '$60 a month', big.x, 672, 84, CREAM);
      write(g, '$6', lil.x, 672, 84, CREAM);
    },
    face(g, which, r, k) {
      if (which) {
        eye(g, r, k, { x: gaze.x, y: gaze.y, open: clamp(open.value) }, '#8d97c9', NIGHT);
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
      eye(g, r, k, { ...gaze, x: gaze.x * 0.7, y: gaze.y * 0.7, open: 1 }, CREAM, NIGHT);
    },
    step(dt, hand) {
      time += dt;
      open.step(dt);
      gaze = eyes.step(dt, hand);
      // Breathing
      const r = scaled(280, 60, 6);
      lil.r = r * (1 + (calm ? 0 : Math.sin(time * 1.7) * 0.03 * (1 - clamp(open.value))));
      lil.y = 570 - lil.r;
    },
    act() {
      if (busy) return;
      busy = true;
      say('Somebody opened a problem. This takes about 24 seconds, so it’s sped up.');
      open.to = 0.3;
      beep('small');
      after(1.7, () => {
        open.to = 1;
        beep('wake');
        say('Awake. It runs the code and waits for more.');
      });
      after(5, () => {
        open.to = 0.35;
        say('30 minutes without a run.');
      });
      after(6.4, () => {
        open.to = 0;
        busy = false;
        beep('sleep');
        say('And it’s asleep again.');
        offer('Wake it up again');
      });
    },
    poke(which) {
      if (which) this.act!();
      else say('This one never got to sleep.');
    },
  };
};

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
      g.moveTo(a.x - a.r, a.y);
      g.lineTo(24, low - 24);
      g.quadraticCurveTo(24, low, 48, low);
      g.lineTo(1062, low);
      g.quadraticCurveTo(1086, low, 1086, low - 24);
      g.lineTo(b.x + b.r, b.y);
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
          answer = '1:40:40';
          beep('ok');
          say('One hour, 40 minutes, 40 seconds in. A real answer pointed there.');
          offer('Ask something else');
        }
      } else if (!held && Math.abs(speed) > 0.0005) {
        wind(speed * dt);
        speed *= Math.exp(-dt * 1.8);
      }
      size();
    },
    act() {
      if (goal !== null) return;
      answer = '';
      goal = done > 0.5 ? 0.24 : 0.71;
      say('Looking through the lectures.');
      after(0, () => beep('small'));
    },
    grab(which, x, y) {
      goal = null;
      answer = '';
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
  };
};

// 6. Two clocks
const chess: Make = ({ calm, say, offer, beep, after }) => {
  const discs: [Disc, Disc] = [disc(290, 286, 276), disc(812, 410, 152)];
  const used = [0, 0];
  const names = ['CogniMax', 'Stockfish'];
  let run = -1;
  let limit = 0;
  let same = false;
  let busy = false;
  const start = (i: number, seconds: number, then: () => void) => {
    run = i;
    limit = seconds;
    after(seconds, () => {
      used[i] = seconds;
      run = -1;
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
        write(g, `${used[i].toFixed(2)} s`, d.x, 704, 58, i === run ? TOMATO : INK);
      });
    },
    face(g, which, r, k) {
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
      if (run >= 0) used[run] = Math.min(limit, used[run] + dt);
    },
    act() {
      if (busy) return;
      busy = true;
      used[0] = used[1] = 0;
      const [a, b] = same ? [4.4, 4.4] : [4.4, 0.03];
      say(
        same
          ? 'Now both get 4.4 seconds.'
          : 'One move each. CogniMax first, as long as it really took.',
      );
      start(0, a, () => {
        if (!same) say('4.4 seconds. Now Stockfish.');
        after(calm ? 0 : 0.7, () =>
          start(1, b, () => {
            say(
              same
                ? 'Same time, and Stockfish wins at least as fast.'
                : '0.03 seconds. That was never a fair fight.',
            );
            after(0.8, () => {
              busy = false;
              same = !same;
              offer(same ? 'Give both the same time' : 'Start both clocks');
            });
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
    shape: () => ({ w: 1120, h: 690 }),
    under(g) {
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
        if (Math.abs(x - 560) > 2300) return;
        write(g, home.host, x, road + 112, 104, INK);
        write(g, home.when, x, road + 164, 44, INK);
      });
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
      go(clamp(Math.round((way + speed * 0.45) / far), 0, homes.length - 1));
    },
  };
};

// 8. Two sets, and what they share
const sets: Make = () => {
  const big = disc(0, 0, 100);
  const lil = disc(0, 0, 60);
  return {
    discs: [big, lil],
    shape(stack) {
      if (stack) {
        Object.assign(big, disc(330, 330, 330));
        Object.assign(lil, disc(490, 742, 206));
        return { w: 700, h: 950 };
      }
      Object.assign(big, disc(360, 370, 360));
      Object.assign(lil, disc(840, 420, 232));
      return { w: 1074, h: 734 };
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
      const { behind, both, front, line: high } = hooks.measure();
      const gap = 4;
      // The middle of what's left of each circle once the shared part is taken off
      const far = Math.hypot(lil.x - big.x, lil.y - big.y);
      const way = [(lil.x - big.x) / far, (lil.y - big.y) / far];
      const a = far - lil.r;
      const b = big.r;
      const cut = (d: Disc, from: number, to: number) => ({
        x: at.x + (d.x + (way[0] * (from + to)) / 2) * at.s,
        y: at.y + (d.y + (way[1] * (from + to)) / 2) * at.s,
      });
      const left = cut(big, -big.r, a);
      const mid = cut(big, a, b);
      const right = cut(big, b, far + lil.r);
      const sets: [number[], { x: number; y: number }, number][] = [
        [behind, left, ((big.r + a) / 2) * at.s * 1.06],
        [both, mid, Math.max(((b - a) / 2) * at.s * 1.7, 60)],
        [front, right, ((far + lil.r - b) / 2) * at.s],
      ];
      const spots: { x: number; y: number }[] = [];
      for (const [widths, middle, r] of sets) {
        let found = null;
        for (let f = 1; !found && f < 1.7; f += 0.05) found = pack(widths, r * f - 6, high, gap);
        found?.forEach((s) => spots.push({ x: middle.x + s.x, y: middle.y + s.y }));
      }
      hooks.onSpots(spots);
    },
  };
};

// 9. An old phone dial with a hole for every smaller thing
const dial: Make = ({ calm, beep, pick }) => {
  const plate = disc(340, 340, 340);
  const round = 246;
  const hole = 74;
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
        dot(g, x, y, hole * k, SKY);
        write(g, String(i + 1), x, y + hole * 0.36, hole * 1.1 * k, INK);
      });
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
    drop() {
      held = null;
      const aim = angle + clamp(speed * 0.3, -3, 3);
      goal = Math.round(aim / step1) * step1;
    },
    poke(_, x, y) {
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
  let gaze = { x: 0, y: 1, open: 1 };
  let time = 0;
  return {
    discs,
    shape: () => ({ w: 382, h: 222 }),
    face(g, _, r, k) {
      dot(g, 0, 0, r * 0.86 * k, CREAM);
      eye(g, r * 0.86, k, gaze, INK);
    },
    step(dt, hand) {
      time += dt;
      // Line by line, back to the left, and on
      const t = (time * 0.42) % 1;
      const line = { x: mix(-700, 1900, Math.min(1, t * 1.12)), y: 620 };
      gaze = eyes.step(dt, hand, hand.seen || calm ? null : line);
    },
    poke: () => eyes.blink(),
  };
};

// 11. Looking for an internship
const looking: Make = ({ calm }) => {
  const discs: [Disc, Disc] = [disc(270, 270, 270), disc(762, 344, 196)];
  const eyes = gazer(() => discs, calm);
  let gaze = { x: 0, y: 0, open: 1 };
  return {
    discs,
    shape: () => ({ w: 960, h: 542 }),
    face(g, _, r, k) {
      eye(g, r, k, gaze, '#cfc6b2');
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
  looking,
];
