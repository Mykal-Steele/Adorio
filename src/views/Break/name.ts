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
import { carried } from './parts';
import { route, serving, type Hosts } from './rules';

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
  // Where it stands: its middle, half its width, and the line it's in
  x: number;
  half: number;
  row: number;
}

function hitBox(w: number, h: number, d: number, to: THREE.Object3D, at: number[]) {
  const mesh = new THREE.Mesh(box(w, h, d));
  mesh.visible = false;
  mesh.position.set(at[0], at[1], at[2]);
  to.add(mesh);
  return mesh;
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
      letters.push({
        hinge,
        angle: 0,
        speed: 0,
        held: true,
        push: new Spring(0, 260, 13),
        x: x + (w * k) / 2,
        half: (w * k) / 2,
        row,
      });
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
    const hit = hitBox(w, h + 0.2, 1.4, at, [0, h / 2, 0]);
    return {
      at,
      hit,
      light,
      fan,
      turn: new Spring(0, 8, 5),
      glow: new Spring(0, 80, 14),
      jolt: new Spring(0, 240, 8),
    };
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
  const dead = narrow ? null : group(g, 6.55, 0.62, -1.15);
  const rock = new Spring(0, 90, 5);
  if (dead) {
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
  // The loose ends lie around the boxes, not through them
  const around = (x: number, w: number, d: number, at = 0) => ({
    x0: x - w / 2,
    x1: x + w / 2,
    z0: zone.position.z + at - d / 2,
    z1: zone.position.z + at + d / 2,
  });
  const walls = [around(-X, bw, 1.35), around(X, bw * 0.94, 1.35), around(0, ww, 1.1, -0.1)];
  const cable = (from: number, to: number) =>
    new Cable(
      kit,
      g,
      new THREE.Vector3(from, y, z + 0.08),
      new THREE.Vector3(to, y, wz + 0.08),
      span * (narrow ? 2 : 1.42),
      r,
      sag,
      undefined,
      walls,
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
  // Where they lie when nobody's holding them
  const rest = (): readonly [number, number, number] => {
    if (damage.main) return seat('main');
    if (damage.spare) return seat('spare');
    const [x, , depth] = seat('spare');
    return [x * 0.4, 0.1, depth + (narrow ? -0.35 : 0.5)] as const;
  };
  const place = new Spring3(new THREE.Vector3(...seat('main')), 60, 13);
  scissors.rotation.set(-Math.PI / 2, 0, Math.PI / 2 + 0.32);

  // The tape
  const shelf = [narrow ? 2.55 : -0.1, 0.13, zone.position.z + (narrow ? 1.55 : 1.75)] as const;
  const roll = group(g);
  const rollAt = new Spring3(new THREE.Vector3(...shelf), 130, 15);
  tapeRoll(kit, roll, narrow ? 0.34 : 0.42);
  const rollUp = new Spring(0, 200, 11);

  let live: keyof Hosts | null = null;
  // Which ones are running, and where the switch was moved by hand
  const running: Hosts = { main: true, spare: true };
  let sent: keyof Hosts | null = null;
  const up = (): Hosts => ({
    main: damage.main && running.main,
    spare: damage.spare && running.spare,
  });
  const side = (which: keyof Hosts) => (which === 'main' ? -1 : 1);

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
        if (l.held || !live) return;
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
    const want = route(up(), sent);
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
        swing.to = side(want);
        sound.relay();
        wait(raise, 260);
        document.title = 'Oakar Oo | Backend Developer';
      },
      first ? 0 : cut ? 900 : 250,
    );
  }

  // Two quick presses would cut both before you've seen the first one saved
  let cutting = false;
  let holding = false;
  function snip(which = serving(damage), at = 12) {
    if (!which || !damage[which] || cutting) return;
    cutting = true;
    damage[which] = false;
    damage.cuts++;
    // Cut with the scissors, or pulled until it snapped
    const torn = at !== 12;
    if (!torn) jaw.to = -0.02;
    sound.snip();
    wait(
      () => {
        cables[which].cut(at, calm);
        settle(true);
      },
      torn ? 0 : 80,
    );
    const left = serving(damage);
    if (left === 'main')
      say('That was the spare. Nobody was on it, so nobody noticed. Careful with the other one.');
    else if (left) {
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
    wait(() => (cutting = false), left === 'spare' ? 1000 : 600);
    wait(() => {
      jaw.to = left || holding ? 0.36 : 0.06;
      if (!holding) place.go(...rest());
    }, 520);
  }

  // One goes down for a moment and comes back, and the switch does the rest
  function kick(which: keyof Hosts) {
    const host = which === 'main' ? main : spare;
    host.jolt.speed += which === 'main' ? 5.5 : -5.5;
    sound.clack(0.8);
    shake(0.15);
    if (!damage[which]) return say('Nobody can reach that one. Its cable’s cut.');
    if (!running[which] || sent) return;
    if (live !== which) return say('Nobody’s on the spare right now. It’s just waiting.');
    running[which] = false;
    const other = up()[which === 'main' ? 'spare' : 'main'];
    if (!other) {
      damage.down++;
      saved();
    }
    settle(true);
    say(
      other
        ? 'The main server went quiet, so the switch moved everyone to the spare.'
        : 'That was the only one left. Give it a second.',
    );
    wait(
      () => {
        running[which] = true;
        settle(false);
        if (live === which)
          say(
            other ? 'It’s up again, so everyone’s back on it.' : 'It’s up again. So is the site.',
          );
      },
      other ? 4200 : 2600,
    );
  }

  function turn() {
    if (sent || !running.main || !running.spare) return;
    if (!live) {
      arm.rotation.y += 0.2;
      sound.tok(0.6);
      return say('Both cables are cut. There’s nobody to switch to.');
    }
    const other = live === 'main' ? 'spare' : 'main';
    if (!up()[other]) {
      swing.to = side(other);
      sound.relay();
      wait(() => {
        if (live) swing.to = side(live);
        sound.relay();
      }, 520);
      return say('Nobody’s home on that side, so it went straight back.');
    }
    sent = other;
    settle(false);
    say(
      `You moved everyone to ${other === 'spare' ? 'the spare' : 'the main server'}. Nobody noticed.`,
    );
    wait(() => {
      sent = null;
      settle(false);
      if (live === 'main') say('The main server’s fine, so the switch moved everyone back.');
    }, 3600);
  }

  // A letter pushed over by hand
  let told = false;
  function topple(l: Letter) {
    if (!l.held) return;
    l.held = false;
    l.speed = 2.6;
    sound.tok(0.8);
    wait(() => {
      if (l.held || !live) return;
      l.held = true;
      sound.servo(letters.indexOf(l));
    }, 1700);
    if (letters.every((one) => !one.held))
      say('All of it’s down, and you’re still reading. Those are only letters.');
    else if (!told) {
      told = true;
      say('It gets up again. It only stays down when both servers are gone.');
    }
  }

  function tape() {
    if (cutting) return;
    if (damage.main && damage.spare) return say('Nothing to tape yet.');
    rollUp.speed = 5;
    sound.tape();
    cables.main.mend(calm);
    cables.spare.mend(calm);
    damage.main = damage.spare = true;
    say('Taped. You’re back on the main server, and nobody has to know.');
    // Back beside the cable, once that's lying still
    wait(() => {
      if (!holding) place.go(...rest());
    }, 700);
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
  place.set(...rest());
  if (!live) jaw.set(0.06);
  if (!live) {
    letters.forEach((l) => {
      l.held = false;
      l.angle = Math.PI / 2;
    });
    document.title = 'Down. Oakar Oo';
    say('Still down. You left it like this.');
  } else if (!damage.main) say('Still running on the spare. You cut the other one last time.');
  else if (!damage.spare) say('You cut the spare last time, so this one’s all I have.');
  else if (damage.cuts) say('You again. I’d just taped that.');
  else say('The orange cable brings you this page. Try cutting it.');
  buttons();

  // A cable pulled by hand, and a server pushed at the side
  const tug = (which: keyof Hosts) => ({
    drag(at: THREE.Vector3) {
      if (!damage[which] || cutting) return;
      const { x, z } = g.worldToLocal(at);
      const broke = cables[which].pull(x, z);
      if (broke !== null) snip(which, broke === 12 ? 13 : broke);
    },
    drop: () => cables[which].letGo(),
  });
  let from: number | null = null;
  const shove = (which: keyof Hosts) => ({
    drag(at: THREE.Vector3) {
      const { x } = g.worldToLocal(at);
      from ??= x;
      const { jolt } = which === 'main' ? main : spare;
      jolt.to = Math.max(-0.6, Math.min(0.6, (from - x) * 0.45));
    },
    drop() {
      const { jolt } = which === 'main' ? main : spare;
      const far = Math.abs(jolt.to) > 0.25;
      from = null;
      jolt.to = 0;
      if (far) kick(which);
    },
  });

  let away = false;
  let grip: [number, number] | null = null;
  const hits: Machine['hits'] = [
    {
      mesh: hitBox(2.6, 1, 0.5, scissors, [0.1, 0, 0]),
      name: () => (serving(damage) ? 'Cut it' : 'Nothing left to cut'),
      press: () => snip(),
      hover: (on) => (nudge.to = on ? 0.09 : 0),
      touch: 'any',
      drag(at) {
        const [x, y, z] = carried(g, at, 0.45);
        grip ??= [place.at.x - x, place.at.z - z];
        holding = true;
        place.go(x + grip[0], y, z + grip[1]);
        for (const which of ['main', 'spare'] as const) {
          const [cx, , cz] = seat(which);
          const close = Math.hypot(x + grip[0] - cx, z + grip[1] - cz) < 0.75;
          if (away && close && damage[which]) snip(which);
        }
        const [hx, , hz] = rest();
        if (Math.hypot(x + grip[0] - hx, z + grip[1] - hz) > 1.15) away = true;
      },
      drop() {
        holding = away = false;
        grip = null;
        place.go(...rest());
        jaw.to = serving(damage) ? 0.36 : 0.06;
      },
    },
    {
      mesh: hitBox(span + 0.3, 0.7, 1.5, g, [-(outer + inner) / 2, 0.3, z + 0.5]),
      name: () => (damage.main ? 'Cut it, or pull' : 'Tape it up'),
      press: () => (damage.main ? snip('main') : tape()),
      ...tug('main'),
    },
    {
      mesh: hitBox(span + 0.3, 0.7, 1.5, g, [(outer + inner) / 2, 0.3, z + 0.5]),
      name: () => (damage.spare ? 'Cut the spare' : 'Tape it up'),
      press: () => (damage.spare ? snip('spare') : tape()),
      ...tug('spare'),
    },
    {
      mesh: hitBox(1, 0.6, 1, roll, [0, 0, 0]),
      name: () => (damage.main && damage.spare ? 'Tape, for later' : 'Tape it up'),
      press: () => {
        rollUp.speed = 4;
        if (damage.main && damage.spare) sound.tok(0.5);
        tape();
      },
      touch: 'any',
      drag: (at) => rollAt.go(...carried(g, at, 0.4)),
      drop() {
        const cut = (['main', 'spare'] as const).some((which) => {
          const p = cables[which].point(0.5, new THREE.Vector3());
          return !damage[which] && Math.hypot(rollAt.at.x - p.x, rollAt.at.z - p.z) < 1.5;
        });
        if (cut) tape();
        rollAt.go(...shelf);
      },
    },
    { mesh: main.hit, name: () => 'Kick it', press: () => kick('main'), ...shove('main') },
    { mesh: spare.hit, name: () => 'Kick it', press: () => kick('spare'), ...shove('spare') },
    {
      mesh: hitBox(ww, 1, 1.6, worker, [0, 0.6, 0.2]),
      name: () => 'Move the switch',
      press: turn,
      drag: turn,
    },
    ...letters.map((l) => ({
      mesh: l.hinge.children[0],
      name: () => (live ? 'Push it over' : null),
      touch: 'side' as const,
      press: () => {
        if (l.held) topple(l);
        else l.push.speed = 3;
      },
      // Along the whole name, like a hand over a fence
      drag: (at: THREE.Vector3) => {
        const { x, z } = g.worldToLocal(at);
        const row = front.length > 1 && Math.abs(z - front[1]) < Math.abs(z - front[0]) ? 1 : 0;
        const under = letters.find((one) => one.row === row && Math.abs(x - one.x) < one.half);
        if (under && live) topple(under);
      },
      hover: (on: boolean) => {
        if (on && l.held) l.push.speed += 1.6;
      },
    })),
  ];

  if (dead)
    hits.push({
      mesh: hitBox(2, 1.3, 1.6, dead, [0.1, 0, 0]),
      name: () => 'Kick it',
      press: () => {
        rock.speed = 3;
        sound.tok(0.6);
        say('Nobody’s home. My Azure access ended in November 2026.');
      },
    });

  const step = (dt: number) => {
    cables.main.step();
    cables.spare.step();
    place.step(dt);
    scissors.position.copy(place.at);
    scissors.position.z += nudge.step(dt);
    const open = jaw.step(dt);
    blades[0].rotation.z = -open;
    blades[1].rotation.z = open;
    roll.position.copy(rollAt.step(dt));
    roll.position.y += Math.max(0, rollUp.step(dt)) * 0.6 - 0.13;
    if (dead) dead.rotation.z = Math.max(0, rock.step(dt)) * 0.2;
    arm.rotation.y = -swing.step(dt) * 1.05;
    for (const [h, which] of [
      [main, 'main'],
      [spare, 'spare'],
    ] as const) {
      const on = live === which && up()[which] ? 1 : 0;
      h.glow.to = on * 2.4;
      h.light.emissiveIntensity = Math.max(0, h.glow.step(dt));
      h.turn.to = up()[which] ? (on ? 1 : 0.35) : 0;
      const lean = h.jolt.step(dt) * 0.4;
      h.at.rotation.z = lean;
      // It rocks on its edge, not through the table
      h.at.position.y = Math.abs(Math.sin(lean)) * (bw / 2);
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
