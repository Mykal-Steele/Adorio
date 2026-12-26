import * as THREE from 'three';
import { type } from './fonts';
import {
  add,
  bead,
  box,
  crate,
  group,
  panel,
  pencil,
  rect,
  rod,
  screen,
  Spring,
  THICK,
} from './kit';
import type { Bench, Machine } from './machine';
import { button, coin, hitBox, Throw } from './parts';
import { createRunner } from './rules';

// The machine that ran the class's code. It eats money for as long as its eyes are open.

const COIN = 2;
const DAY = 24 * 60;
const MONTH = 30 * DAY;

export function createSleeper(bench: Bench): Machine {
  const { kit, sound, calm, narrow, damage, say, offer, saved, wait } = bench;
  const root = new THREE.Group();
  const g = group(root, narrow ? 0 : -0.3, 0, narrow ? -0.5 : 0.1);

  let runner = createRunner();
  type Doing = 'sleeping' | 'held' | 'running' | 'month';
  let doing: Doing = 'sleeping';
  let minute = 0;
  let paid = 0;
  let spent = false;
  let left = 0;

  const W = 2.7;
  const H = 1.75;
  const D = 1.6;
  const at = group(g, narrow ? -0.95 : -1.1, 0, narrow ? -1.1 : -0.95);
  crate(kit, at, W, H, D);
  pencil(at, 'runs code', 0.22).position.set(-W / 2 + 0.15, 0.15, D / 2 + 0.01);

  // Eyes, and the lids that want to close
  const white = new THREE.MeshStandardMaterial({ color: '#fbfaf5', roughness: 0.22 });
  const lidSkin = new THREE.MeshStandardMaterial({
    color: '#cbc5b8',
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const eyes = [-1, 1].map((side) => {
    const eye = group(at, side * 0.62, H - 0.52, D / 2 + 0.02);
    add(new THREE.SphereGeometry(0.42, 32, 24), white, eye);
    const look = group(eye);
    const dot = add(new THREE.SphereGeometry(0.21, 24, 18), kit.black, look, 0, 0, 0.29);
    dot.scale.z = 0.7;
    const shine = add(
      new THREE.SphereGeometry(0.045, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#fff' }),
      look,
      0.07,
      0.09,
      0.425,
    );
    shine.castShadow = false;
    const lid = group(eye);
    const shell = add(
      new THREE.SphereGeometry(0.455, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      lidSkin,
      lid,
    );
    shell.castShadow = false;
    const edge = add(new THREE.TorusGeometry(0.455, 0.024, 6, 32), kit.black, lid);
    edge.rotation.x = Math.PI / 2;
    return { look, lid };
  });
  const open = new Spring(0, 90, 13);
  const gaze = [new Spring(0, 60, 11), new Spring(0, 60, 11)];

  // The mouth
  const mouth = add(box(1.05, 0.32, 0.06), kit.black, at, 0, 0.52, D / 2 + 0.01);
  bead(kit, at, [-0.56, 0.35, D / 2 + 0.03], [0.56, 0.35, D / 2 + 0.03], 0.035);
  const chew = new Spring(1, 420, 14);

  // Sleep, cut from the same sheet
  const zeds = [0, 1, 2].map((i) => {
    const s = 0.34 + i * 0.12;
    const hold = group(at, 0.55 + i * 0.36, H + 0.35 + i * 0.36, -0.3);
    const z = panel(kit, hold, [
      [-s / 2, -s / 2],
      [s / 2, -s / 2],
      [s / 2, -s / 2 + s * 0.24],
      [-s * 0.08, -s / 2 + s * 0.24],
      [s / 2, s / 2 - s * 0.24],
      [s / 2, s / 2],
      [-s / 2, s / 2],
      [-s / 2, s / 2 - s * 0.24],
      [s * 0.08, s / 2 - s * 0.24],
      [-s / 2, -s / 2 + s * 0.24],
    ]);
    z.rotation.x = -0.5;
    return { hold, size: new Spring(1, 120, 11) };
  });

  // The handle that keeps its eyes open
  const lever = group(at, W / 2 + 0.16, 0.95, 0.35);
  const hub = add(rod(0.17, 0.2, 20), kit.black, lever);
  hub.rotation.z = Math.PI / 2;
  const arm = group(lever, 0.12, 0, 0);
  add(rod(0.05, 1.1, 12), kit.metal, arm, 0, 0.55, 0);
  add(new THREE.SphereGeometry(0.21, 24, 18), kit.orange, arm, 0, 1.18, 0);
  const pull = new Spring(-0.25, 190, 15);

  // The day and the bill
  const sign = group(g, narrow ? 1.7 : 2.6, 0, narrow ? -0.9 : -0.75);
  const board = group(sign);
  board.rotation.x = -0.36;
  const bw = narrow ? 1.35 : 1.9;
  panel(kit, board, rect(bw, 1.5, 0, 0.75));
  const foot = panel(kit, sign, rect(bw * 0.6, 1.15, 0, 0.57));
  foot.position.z = -0.78;
  foot.rotation.x = 0.3;
  const bill = screen(
    board,
    bw - 0.24,
    1.2,
    (c, w, h) => {
      c.fillStyle = '#14100e';
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.fillStyle = '#f3d6c0';
      c.font = `600 ${h * 0.15}px ${type.text}`;
      const day = Math.min(30, Math.floor(minute / DAY) + 1);
      const top =
        doing === 'running'
          ? `${Math.max(0, Math.round(left))} min to sleep`
          : minute || spent
            ? `Day ${day}`
            : 'The bill';
      c.fillText(top, w / 2, h * 0.24);
      const cost = runner.cost();
      const text = cost > 0 && cost < 1 ? `${Math.round(cost * 100)}¢` : `$${Math.round(cost)}`;
      c.fillStyle = cost > 20 ? '#ff4b3a' : '#fff4e6';
      c.font = `400 ${h * 0.62}px ${type.cut}`;
      c.fillText(text, w / 2, h * 0.84);
    },
    420,
  );
  bill.mesh.position.set(0, 0.75, THICK + 0.01);

  // Whose money it is
  const tray = group(g, narrow ? -0.85 : -1.1, 0, narrow ? 1.55 : 1.45);
  crate(kit, tray, 2.9, 0.36, 1.3, { lid: false });
  const bed = panel(kit, tray, rect(2.8, 1.2));
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = 0.02;
  pencil(tray, 'my money', 0.27).position.set(-1.3, 0.18, 0.66);
  const money = Array.from({ length: 30 }, (_, i) => {
    const mesh = coin(kit, g, 0.19);
    const layer = Math.floor(i / 15);
    const spot = new THREE.Vector3(
      -1.12 + (i % 5) * 0.56 + (layer ? 0.09 : 0),
      0.12 + layer * 0.06,
      -0.36 + Math.floor((i % 15) / 5) * 0.36,
    ).add(tray.position);
    mesh.position.copy(spot);
    return { mesh, spot, throw: new Throw(mesh) };
  });
  const teeth = new THREE.Vector3(0, 0.5, D / 2 + 0.02).add(at.position);

  const go = button(kit, g, { w: 1.35, d: 0.8, label: 'run', size: 0.42 });
  go.group.position.set(narrow ? 1.6 : 2.5, 0, narrow ? 1.6 : 1.5);

  function eat() {
    const next = money[29 - paid];
    if (!next) return;
    paid++;
    next.throw.go(teeth, 0.9, calm ? 0.01 : 0.34, () => {
      next.mesh.visible = false;
      chew.speed = 6;
      sound.coin();
    });
  }
  function refill() {
    runner = createRunner();
    minute = 0;
    paid = 0;
    spent = false;
    money.forEach((m, i) => {
      if (m.mesh.visible && !m.throw.flying) return;
      m.mesh.visible = true;
      m.mesh.position.copy(m.spot).setY(1.4 + i * 0.03);
      m.throw.go(m.spot, 0, calm ? 0.01 : 0.35);
    });
  }

  function buttons() {
    if (doing === 'held') offer('Let it sleep');
    else if (doing === 'month') offer('Keep it awake');
    else
      offer(
        'Keep it awake',
        ...(damage.awake ? ['A month of letting it sleep'] : []),
        'Run some code',
      );
  }
  const wake = (on: boolean) => {
    open.to = on ? 1 : 0;
    zeds.forEach((z) => (z.size.to = on ? 0 : 1));
  };

  function hold() {
    if (doing === 'held') return;
    refill();
    doing = 'held';
    runner.hold(true);
    pull.to = 0.75;
    sound.relay();
    wake(true);
    say('Eyes open, nobody using it. Watch my money.');
    buttons();
  }
  function letGo() {
    if (doing !== 'held') return;
    doing = 'sleeping';
    pull.to = -0.25;
    spent = true;
    runner.hold(false);
    wake(false);
    const cost = Math.round(runner.cost());
    damage.awake = Math.max(damage.awake, runner.cost());
    saved();
    bill.redraw();
    say(
      minute >= MONTH
        ? 'That’s the month. $60, and nobody ran a single line.'
        : cost > 0
          ? `Back to sleep. That was $${cost} in ${Math.floor(minute / DAY) + 1} days, for nothing.`
          : 'Back to sleep. That was quick.',
    );
    buttons();
  }
  function run() {
    if (doing === 'held') {
      say('It’s awake already, so it ran right away. You’re paying for that.');
      go.tap();
      return;
    }
    if (doing === 'month') return;
    if (doing === 'sleeping') refill();
    go.tap();
    sound.click();
    doing = 'running';
    left = 30;
    runner.run();
    wake(true);
    say('Somebody needs it, so it wakes up. The real one took 24 seconds.');
    buttons();
  }
  function month() {
    refill();
    doing = 'month';
    pull.to = -0.25;
    sound.click();
    say('It only opens its eyes when the class does.');
    buttons();
  }

  let clock = 0;
  let shown = -1;
  let used = 0;
  buttons();

  return {
    group: root,
    size: narrow ? [5.1, 6, 2.5] : [6.9, 4.8, 2.6],
    hits: [
      {
        mesh: hitBox(0.9, 1.9, 0.9, arm, 0, 0.8, 0),
        name: () => 'Hold it awake',
        press: hold,
        release: letGo,
      },
      { mesh: go.mesh, name: () => 'Run some code', press: run },
      {
        mesh: hitBox(W, H, D, at, 0, H / 2, 0),
        name: () => (doing === 'sleeping' ? 'Poke it' : null),
        press: () => {
          if (doing !== 'sleeping') return;
          open.speed = 5;
          sound.tok(0.6);
          say('It looked at you and went back to sleep.');
        },
      },
    ],
    step(dt, time) {
      clock += dt;
      if (doing === 'held') {
        const pass = Math.min(MONTH - minute, (dt * MONTH) / 9);
        runner.pass(pass);
        minute += pass;
        while (paid < Math.floor(runner.cost() / COIN + 1e-6)) eat();
        if (minute >= MONTH) letGo();
      } else if (doing === 'running') {
        const pass = dt * 7;
        runner.pass(pass);
        left -= pass;
        if (left <= 0) {
          doing = 'sleeping';
          spent = true;
          wake(false);
          bill.redraw();
          say('30 minutes, no more code, asleep again. That cost 11 cents.');
          buttons();
        }
      } else if (doing === 'month') {
        // 54 half hours spread over 30 days
        const before = minute;
        minute = Math.min(MONTH, minute + (dt * MONTH) / 7);
        const uses = Math.floor((minute / MONTH) * 54);
        used = Math.floor((before / MONTH) * 54);
        for (let i = used; i < uses; i++) {
          runner.run();
          runner.pass(30);
        }
        wake(Math.sin(minute / 900) > 0.55);
        while (paid < Math.floor(runner.cost() / COIN + 0.05)) eat();
        if (minute >= MONTH) {
          doing = 'sleeping';
          spent = true;
          wake(false);
          bill.redraw();
          say('Same month, same class. $6.');
          buttons();
        }
      }
      const key =
        doing === 'running'
          ? Math.round(left) + 1000
          : Math.floor(minute / DAY) * 100 + Math.round(runner.cost());
      if (key !== shown) {
        shown = key;
        bill.redraw();
      }

      const o = Math.min(1.08, Math.max(-0.1, open.step(dt)));
      const blink = doing !== 'sleeping' && !calm && time % 3.4 < 0.12 ? 0.15 : 1;
      gaze[0].to = doing === 'held' ? 0.55 : doing === 'running' ? 0.1 : 0;
      gaze[1].to = doing === 'held' ? Math.sin(time * 1.3) * 0.25 : 0.3;
      const [down, across] = gaze.map((s) => s.step(dt));
      for (const eye of eyes) {
        eye.lid.rotation.x = 0.32 - o * blink * 0.95;
        eye.look.rotation.set(down - 0.35, across, 0);
      }
      const c = Math.max(0.3, chew.step(dt));
      mouth.scale.y = doing === 'sleeping' ? 0.35 : c;
      arm.rotation.x = pull.step(dt);
      zeds.forEach((z, i) => {
        z.hold.scale.setScalar(Math.max(0.001, z.size.step(dt)));
        if (calm) return;
        z.hold.rotation.z = Math.sin(time * 1.1 - i * 0.7) * 0.12;
        z.hold.position.y = H + 0.35 + i * 0.36 + Math.sin(time * 1.1 - i * 0.7) * 0.05;
      });
      at.scale.y = calm || doing !== 'sleeping' ? 1 : 1 + Math.sin(time * 1.1) * 0.008;
      money.forEach((m) => m.throw.step(dt));
      go.step(dt);
    },
    act(name) {
      if (name === 'Keep it awake') hold();
      else if (name === 'Let it sleep') letGo();
      else if (name === 'Run some code') run();
      else month();
    },
    tell(part) {
      if (part === 0 && doing === 'sleeping') run();
      if (part === 1 && doing !== 'month') {
        letGo();
        wait(month, 300);
      }
    },
  };
}
