import * as THREE from 'three';
import { type } from './fonts';
import {
  add,
  bead,
  box,
  crate,
  group,
  paint,
  panel,
  pencil,
  rect,
  rod,
  Spring,
  THICK,
} from './kit';
import type { Bench, Machine } from './machine';
import { button, hitBox } from './parts';
import { winner } from './rules';

// Two chess engines race to checkmate. The clocks behind them say why one of them wins.

const MINE = 22;
const THEIRS = 27;

export function createRace(bench: Bench): Machine {
  const { kit, sound, calm, narrow, damage, say, offer, saved, wait, shake } = bench;
  const root = new THREE.Group();
  const g = group(root, 0, 0, narrow ? -0.35 : 0);

  let fair = false;
  let racing = false;
  let t = 0;
  let steps = [0, 0];
  let done = false;

  // The track: two lanes of a chess board with a row between them, so neither king hides the other
  const rows = 3;
  const L = narrow ? 4.5 : 6.8;
  const squares = narrow ? 9 : 12;
  const side = L / squares;
  const tz = narrow ? 0.85 : 0.95;
  const track = group(g, 0, 0, tz);
  crate(kit, track, L + 0.3, 0.22, side * rows + 0.3);
  const { map } = paint(1024, Math.round((1024 * rows) / squares), (c, w, h) => {
    c.fillStyle = '#f4f2ec';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#4a4a50';
    const s = w / squares;
    for (let i = 0; i < squares; i++)
      for (let row = i % 2; row < rows; row += 2) c.fillRect(i * s, row * s, s, s);
    // Felt pen, so it's not even
    c.globalAlpha = 0.18;
    c.fillStyle = '#fff';
    for (let i = 0; i < w; i += 7) c.fillRect(i, 0, 2, h);
  });
  const field = add(
    new THREE.PlaneGeometry(L, side * rows),
    new THREE.MeshStandardMaterial({ map, roughness: 0.6 }),
    track,
    0,
    0.22 + THICK + 0.012,
    0,
  );
  field.rotation.x = -Math.PI / 2;
  field.castShadow = false;
  const top = 0.22 + THICK + 0.012;

  // The finish
  const gate = group(track, L / 2 - side * 0.5, top, 0);
  add(rod(0.035, 1.1, 10), kit.black, gate, side * 0.5, 0.55, -side * 1.5 - 0.06);
  const cloth = paint(256, 128, (c, w, h) => {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 4; j++) {
        c.fillStyle = (i + j) % 2 ? '#1b1b1d' : '#f6f4ee';
        c.fillRect((i * w) / 8, (j * h) / 4, w / 8, h / 4);
      }
  });
  const banner = add(
    new THREE.PlaneGeometry(0.92, 0.46),
    new THREE.MeshStandardMaterial({ map: cloth.map, side: THREE.DoubleSide, roughness: 0.8 }),
    gate,
    side * 0.5 - 0.47,
    0.85,
    -side * 1.5 - 0.06,
  );
  banner.rotation.set(-0.12, 0.12, 0);

  // Two kings
  const king = (material: THREE.Material, lane: number) => {
    const at = group(track, 0, top, lane * side);
    const line: [number, number][] = [
      [0, 0],
      [0.23, 0],
      [0.23, 0.07],
      [0.17, 0.12],
      [0.1, 0.24],
      [0.085, 0.46],
      [0.16, 0.52],
      [0.09, 0.56],
      [0.14, 0.76],
      [0.12, 0.8],
      [0, 0.83],
    ];
    const body = group(at);
    add(
      new THREE.LatheGeometry(
        line.map(([x, y]) => new THREE.Vector2(x, y)),
        28,
      ),
      material,
      body,
    );
    add(box(0.05, 0.2, 0.05), material, body, 0, 0.91, 0);
    add(box(0.15, 0.05, 0.05), material, body, 0, 0.92, 0);
    body.scale.setScalar(narrow ? 1.05 : 1.2);
    return { at, tip: new Spring(0, 130, 9) };
  };
  const mine = king(new THREE.MeshStandardMaterial({ color: '#f8f6f0', roughness: 0.3 }), 1);
  const theirs = king(new THREE.MeshStandardMaterial({ color: '#27272b', roughness: 0.32 }), -1);

  // The clocks
  const glass = new THREE.MeshStandardMaterial({
    color: '#dfeeee',
    roughness: 0.06,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const grain = new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.9 });
  const timer = (x: number, z: number, who: string, time: () => string) => {
    const at = group(g, x, 0, z);
    crate(kit, at, 1.5, 0.34, 0.95);
    pencil(at, who, 0.25).position.set(-0.66, 0.18, 0.485);
    const hold = group(at, 0, 0.34 + THICK, 0);
    const turn = group(hold, 0, 0.72, 0);
    for (const s of [-1, 1]) {
      add(rod(0.44, 0.07, 32), kit.black, turn, 0, s * 0.69, 0);
      const half = [
        [0.035, 0],
        [0.09, 0.06],
        [0.33, 0.3],
        [0.37, 0.5],
        [0.36, 0.66],
      ].map(([a, b]) => new THREE.Vector2(a, b * s));
      const bulb = add(new THREE.LatheGeometry(half, 32), glass, turn);
      bulb.castShadow = false;
    }
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      add(rod(0.028, 1.34, 8), kit.black, turn, Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4);
    }
    const up = add(new THREE.ConeGeometry(0.33, 0.44, 28), grain, turn, 0, 0.3, 0);
    up.rotation.x = Math.PI;
    const down = add(new THREE.ConeGeometry(0.33, 0.34, 28), grain, turn, 0, -0.49, 0);
    const tag = group(at, 0, 0.18, 0.49);
    let shown = '';
    const label = paint(300, 110, (c, w, h) => {
      c.fillStyle = '#c4151c';
      c.font = `${92}px ${type.pencil}`;
      c.textAlign = 'right';
      c.fillText(shown, w - 8, h * 0.74);
    });
    const words = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 0.293),
      new THREE.MeshStandardMaterial({ map: label.map, transparent: true, depthWrite: false }),
    );
    words.position.set(0.32, 0, 0.004);
    tag.add(words);
    const size = new Spring(1, 90, 10);
    const spin = new Spring(0, 60, 10);
    return {
      at,
      hold,
      size,
      spin,
      write() {
        shown = time();
        label.redraw();
      },
      step(dt: number, run: number) {
        hold.scale.setScalar(Math.max(0.05, size.step(dt)));
        turn.rotation.z = spin.step(dt);
        const full = 1 - run;
        up.scale.setScalar(Math.max(0.02, Math.cbrt(full)));
        up.position.y = 0.08 + 0.22 * Math.cbrt(full);
        down.scale.setScalar(Math.max(0.02, Math.cbrt(run)));
        down.position.y = -0.66 + 0.17 * Math.cbrt(run);
      },
    };
  };
  const bz = narrow ? -1.6 : -1.8;
  const clocks = [
    timer(narrow ? -1.5 : -2.6, bz, 'mine', () => '4.4 s'),
    timer(narrow ? 0.2 : -0.75, bz, 'Stockfish', () => (fair ? '4.4 s' : '0.03 s')),
  ];
  const TINY = 0.13;
  clocks[1].size.set(TINY);
  clocks.forEach((c) => c.write());

  // The result I was proud of
  const pride = group(g, narrow ? 1.75 : 1.8, 0, narrow ? -1.6 : -1.9);
  const pw = narrow ? 1.35 : 2.35;
  const card = group(pride);
  panel(kit, card, rect(pw, 1.35, 0, 0.67)).position.z = -THICK;
  if (narrow) {
    pencil(card, 'I win!', 0.42, { align: 'center' }).position.set(0, 0.95, 0.012);
    pencil(card, 'in 22, not 27', 0.23, { align: 'center' }).position.set(0, 0.45, 0.012);
  } else {
    pencil(card, 'I win!', 0.56, { align: 'center' }).position.set(0, 0.95, 0.012);
    pencil(card, '22 moves, not 27', 0.3, { align: 'center' }).position.set(0, 0.42, 0.012);
  }
  bead(kit, pride, [-pw / 2, 0.02, 0.02], [pw / 2, 0.02, 0.02], 0.045);
  let falling = false;
  let angle = -0.16;
  let speed = 0;

  const go = button(kit, g, { w: narrow ? 1.35 : 1.6, d: 0.7, label: 'race', size: 0.4 });
  go.group.position.set(narrow ? -1.2 : -1.6, 0, narrow ? 2.75 : 2.75);
  const same = button(kit, g, { w: narrow ? 1.9 : 2.2, d: 0.7, label: 'same clock', size: 0.38 });
  same.group.position.set(narrow ? 0.95 : 0.95, 0, narrow ? 2.75 : 2.75);

  const buttons = () => offer('Race', fair ? 'Take its time away' : 'Give both the same clock');

  function clock(on: boolean) {
    if (racing || fair === on) return;
    fair = on;
    same.tap();
    sound.click();
    clocks[1].size.to = on ? 1 : TINY;
    clocks[1].write();
    say(
      on
        ? 'Same clock for both. Now race them.'
        : 'Back to 0.03 seconds. My engine looks great again.',
    );
    if (!on) {
      falling = false;
      speed = 0;
      sound.slide();
    }
    t = 0;
    steps = [0, 0];
    done = false;
    mine.tip.to = theirs.tip.to = 0;
    buttons();
  }
  function race() {
    if (racing) return;
    go.tap();
    sound.click();
    racing = true;
    done = false;
    t = 0;
    steps = [0, 0];
    mine.tip.to = theirs.tip.to = 0;
    clocks.forEach((c) => (c.spin.to += Math.PI * 2));
    say(
      fair
        ? 'Both get 4.4 seconds a move.'
        : 'Mine thinks for 4.4 seconds. The other one gets 0.03.',
    );
  }
  function finish(first: 'cognimax' | 'stockfish') {
    done = true;
    if (first === 'cognimax') {
      theirs.tip.to = 1.45;
      sound.happy();
      say('I win! With about 150 times as long to think.');
    } else {
      damage.fair++;
      saved();
      mine.tip.to = 1.45;
      sound.strict();
      wait(() => (falling = true), 380);
      say('Same clock, and Stockfish wins at least as fast. There goes my nice result.');
    }
  }
  buttons();

  const place = (piece: typeof mine, n: number) => {
    const start = -L / 2 + side * 0.5;
    const part = n % 1;
    const move = part * part * (3 - 2 * part);
    const x = start + (Math.floor(n) + move) * ((L - side) / MINE);
    piece.at.position.x = Math.min(L / 2 - side * 0.5, x);
    piece.at.position.y = top + (calm ? 0 : Math.sin(part * Math.PI) * 0.17);
  };

  return {
    group: root,
    size: narrow ? [5.2, 7, 1.9] : [7.4, 6.6, 1.9],
    hits: [
      { mesh: go.mesh, name: () => 'Race', press: race },
      {
        mesh: same.mesh,
        name: () => (fair ? 'Take its time away' : 'Give both the same clock'),
        press: () => clock(!fair),
      },
      {
        mesh: hitBox(1.6, 1.9, 1.1, clocks[1].at, 0, 0.8, 0),
        name: () => (fair ? 'Take its time away' : 'Give it more time'),
        press: () => clock(!fair),
      },
      {
        mesh: hitBox(pw, 1.5, 0.4, pride, 0, 0.7, 0),
        name: () => (falling ? null : 'My result'),
        press: () => {
          if (falling) return;
          speed = 1.6;
          sound.tok(0.7);
        },
      },
    ],
    step(dt) {
      if (racing) {
        t += dt;
        const pace = 5.6;
        const slower = MINE / THEIRS;
        const goal = MINE;
        // With the same time the two are about level, and Stockfish is never behind
        const m = t * pace * (fair ? 0.96 : 1);
        const s = t * pace * (fair ? 1 : slower);
        const before = Math.floor(steps[0]) + Math.floor(steps[1]);
        steps = [Math.min(goal, m), Math.min(goal, s)];
        if (Math.floor(steps[0]) + Math.floor(steps[1]) > before) sound.tick(0.5);
        if (!done && Math.max(...steps) >= goal) finish(winner(fair));
        if (Math.min(...steps) >= goal || (done && t > goal / pace + 1.2)) {
          racing = false;
          buttons();
        }
      }
      place(mine, steps[0]);
      place(theirs, steps[1]);
      mine.at.rotation.x = Math.max(0, mine.tip.step(dt));
      // Back down its own lane, clear of the flag
      theirs.at.rotation.z = Math.max(0, theirs.tip.step(dt));
      const run = Math.min(1, t / (MINE / 5.6));
      clocks.forEach((c) => c.step(dt, racing || done ? run : 0));
      go.step(dt);
      same.step(dt);

      const n = Math.max(1, Math.ceil(dt / 0.01));
      for (let i = 0; i < n; i++) {
        const h = dt / n;
        if (falling) {
          speed += (Math.sin(Math.max(0.05, angle)) * 11 + 0.8) * h;
          if (angle >= Math.PI / 2 && speed > 0) {
            if (speed > 1) {
              sound.clack(Math.min(1, speed / 5));
              shake(0.25);
            }
            angle = Math.PI / 2;
            speed *= -0.25;
            if (Math.abs(speed) < 0.3) speed = 0;
          }
        } else speed += ((-0.16 - angle) * 90 - speed * 10) * h;
        angle = Math.min(Math.PI / 2, angle + speed * h);
      }
      card.rotation.x = angle;
    },
    act(name) {
      if (name === 'Race') race();
      else clock(!fair);
    },
    tell(part) {
      if (part === 0 && !racing) {
        clock(true);
        wait(race, 700);
      }
    },
  };
}
