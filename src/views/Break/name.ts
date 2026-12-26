import * as THREE from 'three';
import {
  add,
  bead,
  box,
  Cable,
  crate,
  group,
  pencil,
  rnd,
  rod,
  Spring,
  Spring3,
  tapeRoll,
  THICK,
} from './kit';
import { LETTERS } from './letters';
import type { Bench, Machine } from './machine';
import { serving } from './rules';

// His name, held up by the cable that brings you the site. Cut it and the letters fall over.

function outline(path: string, k: number) {
  const shape = new THREE.ShapePath();
  const parts = path.match(/[MLQZ][^MLQZ]*/g) ?? [];
  for (const part of parts) {
    const n = (part.slice(1).match(/-?\d+/g) ?? []).map((v) => Number(v) * k);
    if (part[0] === 'M') shape.moveTo(n[0], n[1]);
    else if (part[0] === 'L') shape.lineTo(n[0], n[1]);
    else if (part[0] === 'Q') shape.quadraticCurveTo(n[0], n[1], n[2], n[3]);
  }
  return shape.toShapes();
}

interface Letter {
  hinge: THREE.Group;
  angle: number;
  speed: number;
  held: boolean;
  push: Spring;
}

export function createName(bench: Bench): Machine {
  const { kit, sound, calm, narrow, damage, say, offer, saved, wait, shake } = bench;
  const g = new THREE.Group();
  const lines = narrow ? ['Oakar', 'Oo'] : ['Oakar Oo'];
  const wide = narrow ? 5.9 : 11.2;
  const deep = narrow ? 0.4 : 0.46;
  const letters: Letter[] = [];
  const front = narrow ? [-3.7, -0.9] : [-2.5];
  // On a phone the second word is short, and the spare room next to it holds nothing
  const k = narrow ? wide / 2238 : wide / 3349;

  lines.forEach((line, row) => {
    let x = -wide / 2;
    const y = 0;
    for (const ch of line) {
      if (ch === ' ') {
        x += 180 * k;
        continue;
      }
      const [w, path] = LETTERS[ch];
      const geometry = new THREE.ExtrudeGeometry(outline(path, k), {
        depth: deep,
        bevelEnabled: false,
        curveSegments: 5,
      });
      geometry.translate(0, 19 * k, -deep);
      const hinge = group(g, x, y, front[row]);
      add(geometry, [kit.skin, kit.plain], hinge);
      letters.push({ hinge, angle: 0, speed: 0, held: true, push: new Spring(0, 260, 13) });
      x += w * k;
    }
    // What they're hinged on
    const rail = add(box(x + wide / 2 + 0.2, 0.16, 0.34), kit.plain, g);
    rail.position.set((x - wide / 2) / 2, 0.08, front[row] - deep - 0.24);
    bead(
      kit,
      g,
      [-wide / 2, 0.16, front[row] - deep - 0.1],
      [x, 0.16, front[row] - deep - 0.1],
      0.03,
    );
  });

  // The two hosts and the Worker between them
  const zone = group(g, 0, 0, narrow ? 2.75 : 1.75);
  const X = narrow ? 2.05 : 4.35;
  const bw = narrow ? 1.75 : 2.35;
  const bh = narrow ? 1.05 : 1.2;
  const lamp = () =>
    new THREE.MeshStandardMaterial({ color: '#29352b', emissive: '#39ff6a', emissiveIntensity: 0 });
  const host = (x: number, w: number, h: number, words: string, sub: string) => {
    const at = group(zone, x);
    crate(kit, at, w, h, 1.35);
    const a = pencil(at, words, narrow ? 0.3 : 0.36);
    a.position.set(-w / 2 + 0.16, h - 0.28, 0.69);
    const b = pencil(at, sub, narrow ? 0.22 : 0.25, { colour: '#77777d' });
    b.position.set(-w / 2 + 0.17, h - 0.56, 0.69);
    const light = lamp();
    add(new THREE.SphereGeometry(0.075, 16, 12), light, at, w / 2 - 0.25, h + 0.1, 0.35);
    // The fan
    const ring = add(
      new THREE.TorusGeometry(0.26, 0.035, 8, 28),
      kit.black,
      at,
      0,
      h + 0.09,
      -0.15,
    );
    ring.rotation.x = Math.PI / 2;
    const fan = group(at, 0, h + 0.09, -0.15);
    for (let i = 0; i < 4; i++) {
      const blade = add(box(0.24, 0.015, 0.09), kit.black, fan);
      blade.position.set(Math.cos((i * Math.PI) / 2) * 0.12, 0, Math.sin((i * Math.PI) / 2) * 0.12);
      blade.rotation.set(0.4, (-i * Math.PI) / 2, 0);
    }
    return { at, light, fan, turn: new Spring(0, 8, 5), glow: new Spring(0, 80, 14) };
  };
  const main = host(-X, bw, bh, 'main server', 'Google, Singapore');
  const spare = host(X, bw * 0.94, bh * 0.86, 'the spare', 'Northflank, free');

  const ww = narrow ? 1.55 : 2.5;
  const worker = group(zone, 0, 0, -0.1);
  crate(kit, worker, ww, 0.72, 1.1);
  pencil(worker, 'the switch', narrow ? 0.26 : 0.32, { align: 'center' }).position.set(
    0,
    0.36,
    0.562,
  );
  // The arm is the red pencil from the table
  const dial = group(worker, 0, 0.72 + THICK, 0.1);
  add(rod(0.16, 0.12), kit.black, dial, 0, 0.06, 0);
  const arm = group(dial, 0, 0.16, 0);
  const lead = add(rod(0.055, 1.15, 6), kit.red, arm, 0, 0.04, 0.42);
  lead.rotation.x = Math.PI / 2;
  const tip = add(
    rod(0.055, 0.18, 6, 0.012),
    new THREE.MeshStandardMaterial({ color: '#e8c592' }),
    arm,
  );
  tip.rotation.x = Math.PI / 2;
  tip.position.set(0, 0.04, 1.08);
  const swing = new Spring(-1, 120, 8);

  // The dead one, tipped over at the side
  if (!narrow) {
    const dead = group(g, 6.55, 0.62, -1.15);
    const shell = crate(kit, dead, 1.5, 1.2, 1.1);
    shell.rotation.set(0, 0, Math.PI / 2);
    shell.position.set(0.6, 0, 0);
    dead.rotation.y = -0.5;
    pencil(dead, 'Azure\nuntil Nov 2026', 0.21, { colour: '#6c6c73', tilt: 0.02 }).position.set(
      -0.5,
      0.05,
      0.56,
    );
    const end = new Cable(
      kit,
      g,
      new THREE.Vector3(6.3, 0.12, -0.62),
      new THREE.Vector3(6.75, 0.07, 1.6),
      2.6,
      0.07,
      new THREE.Vector3(-0.35, 0, 0),
      kit.black,
    );
    end.cut(17, true);
  }

  const y = narrow ? 0.17 : 0.2;
  const z = zone.position.z + 0.72;
  const r = narrow ? 0.075 : 0.105;
  const plug = (x: number, at: number) => {
    const p = add(rod(r * 1.6, 0.16, 16), kit.black, g, x, y, at);
    p.rotation.x = Math.PI / 2;
  };
  const inner = ww / 2 - 0.28;
  const outer = X - bw / 2 + 0.36;
  const wz = z - 0.2;
  plug(-outer, z);
  plug(outer, z);
  plug(-inner, wz);
  plug(inner, wz);
  const span = outer - inner;
  const sag = new THREE.Vector3(0, -0.2, narrow ? 0.6 : 0.95);
  const cable = (from: number, to: number) =>
    new Cable(
      kit,
      g,
      new THREE.Vector3(from, y, z + 0.08),
      new THREE.Vector3(to, y, wz + 0.08),
      span * (narrow ? 2 : 1.42),
      r,
      sag,
    );
  const cables = { main: cable(-outer, -inner), spare: cable(outer, inner) };
  // From the switch to the letters
  new Cable(
    kit,
    g,
    new THREE.Vector3(narrow ? 0 : 0.7, 0.2, zone.position.z - 0.66),
    new THREE.Vector3(narrow ? 0.9 : 1.2, 0.1, front[front.length - 1] - deep),
    narrow ? 3.3 : 5,
    r * 0.8,
    new THREE.Vector3(narrow ? 0.5 : 0.9, 0, 0),
    kit.black,
  );

  // Scissors, open, with the cable between the blades
  const scissors = group(g);
  const blades = [1, -1].map((side) => {
    const half = group(scissors);
    const s = new THREE.Shape();
    s.moveTo(-0.12, -0.06 * side);
    s.lineTo(0.25, -0.085 * side);
    s.quadraticCurveTo(0.9, -0.06 * side, 1.3, 0.015 * side);
    s.lineTo(0.1, 0.06 * side);
    s.closePath();
    const blade = new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false });
    const metal = kit.metal.clone();
    metal.side = THREE.DoubleSide;
    add(blade, metal, half, 0, 0, side * 0.018);
    const neck = add(box(0.55, 0.11, 0.09), kit.orange, half, -0.36, side * 0.085, 0);
    neck.rotation.z = -side * 0.3;
    const loop = add(new THREE.TorusGeometry(0.235, 0.06, 10, 30), kit.orange, half);
    loop.position.set(-0.85, side * 0.27, 0);
    loop.scale.x = 1.3;
    return half;
  });
  const screw = add(rod(0.05, 0.12, 14), kit.metal, scissors);
  screw.rotation.x = Math.PI / 2;
  scissors.scale.setScalar(narrow ? 0.72 : 1);
  const jaw = new Spring(0.36, 420, 22);
  const nudge = new Spring(0, 200, 14);
  const seat = (which: 'main' | 'spare') => {
    const p = cables[which].point(0.5, new THREE.Vector3());
    return [p.x + (narrow ? 0.12 : 0.2), 0.13, p.z + 0.62 * scissors.scale.x] as const;
  };
  const place = new Spring3(new THREE.Vector3(...seat('main')), 60, 13);
  scissors.rotation.set(-Math.PI / 2, 0, Math.PI / 2 + 0.32);

  // The tape
  const roll = group(g, narrow ? 2.55 : -0.1, 0.13, zone.position.z + (narrow ? 1.55 : 1.75));
  tapeRoll(kit, roll, narrow ? 0.34 : 0.42);
  const rollUp = new Spring(0, 200, 11);

  let live: 'main' | 'spare' | null = null;

  const drop = () => {
    letters.forEach((l, i) => {
      wait(() => {
        l.held = false;
        l.speed = Math.max(l.speed, rnd(0.7, 1.3));
      }, i * 38);
    });
    shake(0.5);
  };
  const raise = () => {
    letters.forEach((l, i) => {
      wait(() => {
        l.held = true;
        sound.servo(i);
      }, i * 60);
    });
  };

  const buttons = () => {
    const broken = !damage.main || !damage.spare;
    if (damage.main) offer('Cut the cable', ...(broken ? ['Tape it up'] : []));
    else if (damage.spare) offer('Cut the spare too', 'Tape it up');
    else offer('Tape it up');
  };

  function settle(cut: boolean, first = false) {
    const want = serving(damage);
    if (want === live) return;
    const was = live;
    live = want;
    if (was && cut) drop();
    if (!want) {
      document.title = 'Down. Oakar Oo';
      return;
    }
    wait(
      () => {
        if (live !== want) return;
        swing.to = want === 'main' ? -1 : 1;
        sound.relay();
        wait(raise, 260);
        document.title = 'Oakar Oo | Backend Developer';
      },
      first ? 0 : cut ? 900 : 250,
    );
  }

  function snip() {
    const which = damage.main ? 'main' : damage.spare ? 'spare' : null;
    if (!which) return;
    damage[which] = false;
    damage.cuts++;
    jaw.to = -0.02;
    sound.snip();
    wait(() => {
      cables[which].cut(12, calm);
      settle(true);
    }, 80);
    if (serving(damage)) {
      say('Main server’s gone…');
      wait(() => {
        if (serving(damage) === 'spare')
          say(
            'Main server’s gone, and you’re still reading. The switch noticed and moved everyone to the spare.',
          );
      }, 1700);
    } else {
      damage.down++;
      say('Okay, now it’s down. There were only two.');
    }
    saved();
    buttons();
    wait(() => {
      jaw.to = 0.36;
      if (serving(damage) === 'spare') place.go(...seat('spare'));
      else {
        const [x, , depth] = seat('spare');
        place.go(x * 0.4, 0.1, depth + 0.5);
        jaw.to = 0.06;
      }
    }, 520);
  }

  function tape() {
    if (damage.main && damage.spare) return;
    rollUp.speed = 5;
    sound.tape();
    cables.main.mend(calm);
    cables.spare.mend(calm);
    damage.main = damage.spare = true;
    say('Taped. You’re back on the main server, and nobody has to know.');
    place.go(...seat('main'));
    jaw.to = 0.36;
    settle(false);
    saved();
    buttons();
  }

  // Set up the way it was left
  if (!damage.main) cables.main.cut(12, true);
  if (!damage.spare) cables.spare.cut(12, true);
  settle(false, true);
  swing.set(live === 'spare' ? 1 : -1);
  if (live === 'spare') place.set(...seat('spare'));
  if (!live) {
    letters.forEach((l) => {
      l.held = false;
      l.angle = Math.PI / 2;
    });
    document.title = 'Down. Oakar Oo';
    say('Still down. You left it like this.');
  } else if (!damage.main) say('Still running on the spare. You cut the other one last time.');
  else if (damage.cuts) say('You again. I’d just taped that.');
  else say('This page reaches you through the orange cable.');
  buttons();

  const hitBox = (w: number, h: number, d: number, to: THREE.Object3D, at: number[]) => {
    const mesh = new THREE.Mesh(box(w, h, d));
    mesh.visible = false;
    mesh.position.set(at[0], at[1], at[2]);
    to.add(mesh);
    return mesh;
  };
  const hits: Machine['hits'] = [
    {
      mesh: hitBox(2.6, 1, 0.5, scissors, [0.1, 0, 0]),
      name: () => (serving(damage) ? 'Cut it' : 'Nothing left to cut'),
      press: snip,
      hover: (on) => (nudge.to = on ? 0.09 : 0),
    },
    {
      mesh: hitBox(span + 0.3, 0.7, 1.5, g, [-(outer + inner) / 2, 0.3, z + 0.5]),
      name: () => (damage.main ? 'Cut it' : 'Tape it up'),
      press: () => (damage.main ? snip() : tape()),
    },
    {
      mesh: hitBox(span + 0.3, 0.7, 1.5, g, [(outer + inner) / 2, 0.3, z + 0.5]),
      name: () =>
        damage.main ? 'The spare. Cut the other one first' : damage.spare ? 'Cut it' : 'Tape it up',
      press: () => {
        if (damage.main) nudge.speed = 2;
        else if (damage.spare) snip();
        else tape();
      },
    },
    {
      mesh: hitBox(1, 0.6, 1, roll, [0, 0, 0]),
      name: () => (damage.main && damage.spare ? 'Tape, for later' : 'Tape it up'),
      press: () => {
        rollUp.speed = 4;
        if (damage.main && damage.spare) sound.tok(0.5);
        tape();
      },
    },
    ...letters.map((l) => ({
      mesh: l.hinge.children[0],
      name: () => null,
      press: () => {
        l.push.speed = l.held ? 7 : 3;
        sound.tok(0.8);
      },
      hover: (on: boolean) => {
        if (on && l.held) l.push.speed += 1.6;
      },
    })),
  ];

  const step = (dt: number) => {
    cables.main.step();
    cables.spare.step();
    place.step(dt);
    scissors.position.copy(place.at);
    scissors.position.z += nudge.step(dt);
    const open = jaw.step(dt);
    blades[0].rotation.z = -open;
    blades[1].rotation.z = open;
    roll.position.y = Math.max(0, rollUp.step(dt)) * 0.6;
    arm.rotation.y = -swing.step(dt) * 1.05;
    for (const [h, which] of [
      [main, 'main'],
      [spare, 'spare'],
    ] as const) {
      const on = live === which && damage[which] ? 1 : 0;
      h.glow.to = on * 2.4;
      h.light.emissiveIntensity = Math.max(0, h.glow.step(dt));
      h.turn.to = damage[which] ? (on ? 1 : 0.35) : 0;
      if (!calm) h.fan.rotation.y += h.turn.step(dt) * dt * 16;
    }
    const n = Math.max(1, Math.ceil(dt / 0.01));
    const h = dt / n;
    for (const l of letters) {
      for (let i = 0; i < n; i++) {
        if (l.held) l.speed += (-l.angle * 95 - l.speed * 11) * h;
        else {
          l.speed += (Math.sin(l.angle) * 17 + 0.5) * h;
          if (l.angle >= Math.PI / 2 && l.speed > 0) {
            if (l.speed > 0.8) {
              sound.clack(Math.min(1, l.speed / 6));
              shake(0.12);
            }
            l.angle = Math.PI / 2;
            l.speed *= -0.27;
            if (Math.abs(l.speed) < 0.25) l.speed = 0;
          }
        }
        l.angle = Math.min(Math.PI / 2, l.angle + l.speed * h);
      }
      if (calm) l.angle = l.held ? 0 : Math.PI / 2;
      l.hinge.rotation.x = Math.max(-0.35, l.angle - Math.max(0, l.push.step(dt)) * 0.12);
    }
  };

  return {
    group: g,
    size: narrow ? [6.6, 9.4, 1.8] : [14.2, 8.2, 2.2],
    hits,
    step,
    act(name) {
      if (name === 'Tape it up') tape();
      else snip();
    },
    tell(part) {
      // The part about November: the switch goes over and back, nothing falls
      if (part === 1 && damage.main && damage.spare) {
        swing.to = 1;
        sound.relay();
        wait(() => {
          if (live === 'main') swing.to = -1;
        }, 2600);
      }
    },
  };
}
