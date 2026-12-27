import * as THREE from 'three';
import { flags, sources } from './content';
import { add, box, group, Pile, rod, Spring } from './kit';
import { R, type Layout, type Stop } from './layout';
import { ink, paints, words, type Look, type Paint } from './look';
import { crates, hosts, skills } from './names';
import { bend, letter, pipe, plank, post, slab } from './parts';
import type { Piece } from './track';
import type { Marble, Run } from './run';

// Builds each stop on the wall: the planks and tubes the marbles follow, and the thing in the
// middle that does its real job.

export interface Machine {
  id: string;
  group: THREE.Group;
  step(dt: number, time: number): void;
  // A marble came onto one of its pieces
  onto?(piece: string, marble: Marble): void;
}
// Half as wide as a hole in a plank
const HOLE = 1.25;

interface Tools {
  look: Look;
  plan: Layout;
  run: Run;
}

// The colour of the planks at each stop
const coats: Record<string, Paint> = {
  top: 'sun',
  'check-in-box': 'red',
  'city-wallet': 'green',
  'coding-challenges': 'sun',
  'class-bot': 'blue',
  'chess-engine': 'black',
  homes: 'sky',
  skills: 'white',
  more: 'pink',
  work: 'red',
  certificates: 'green',
  contact: 'blue',
};
// How the names of the pieces at a stop begin
const starts: Record<string, string[]> = {
  top: ['name'],
  'check-in-box': ['checkin'],
  'city-wallet': ['wallet'],
  'coding-challenges': ['runner'],
  'class-bot': ['bot', 'peg'],
  'chess-engine': ['chess'],
  homes: ['site'],
  skills: ['skill'],
  more: ['more', 'cup'],
  work: ['work'],
  certificates: ['paper'],
  contact: ['tray'],
};

export function createMachines({ look, plan, run }: Tools, scene: THREE.Scene): Machine[] {
  const { coat, wood, steel, board } = look;
  const { pieces, size } = plan;
  const small = size.phone;

  // A sign with words, nailed to the wall or standing on something
  const sign = (
    to: THREE.Object3D | Pile,
    [x, y]: [number, number],
    [w, h]: [number, number],
    z: number,
    text: string[],
    { ground = paints.white, colour = ink, big = 0 } = {},
  ) => {
    const { face, redraw } = board(w, h, (g) => {
      g.fillStyle = ground;
      g.fillRect(0, 0, w, h);
      const high = big || Math.min(2, (h * 0.8) / text.length);
      text.forEach((line, i) =>
        words(
          g,
          line,
          w / 2,
          h / 2 + (i - (text.length - 1) / 2) * high * 0.96 + high * 0.04,
          high,
          {
            colour,
            most: w - 0.8,
          },
        ),
      );
    });
    const parent = to instanceof Pile ? scene : to;
    const g = group(parent, x, y, z);
    add(box(w + 0.24, h + 0.24, 0.5), coat.white, g, 0, 0, -0.26);
    add(new THREE.PlaneGeometry(w, h), face, g, 0, 0, 0.01).castShadow = false;
    return { g, redraw };
  };

  function door(to: THREE.Group, piece: Piece, paint: THREE.Material) {
    const { at, way } = piece.at(piece.long);
    const side = Math.sign(way.x);
    const angle = Math.atan2(way.y, way.x);
    const down = Math.cos(angle) < 0 ? 1 : -1;
    const hinge = at.clone().addScaledVector(way, HOLE);
    const flap = group(
      to,
      hinge.x + Math.sin(angle) * -down * -R,
      hinge.y + Math.cos(angle) * down * R,
      0,
    );
    add(box(HOLE * 2 - 0.15, 0.6, 4), wood, flap, -side * HOLE, -0.32, 2);
    add(box(HOLE * 2 - 0.15, 1, 0.5), paint, flap, -side * HOLE, -0.12, 4.45);
    const rest = Math.atan2(way.y, Math.abs(way.x)) * side;
    const swing = new Spring(0, 420, 24);
    let shut = 0;
    return {
      name: piece.leads[0],
      open() {
        swing.to = side * 1.45;
        swing.speed = side * 34;
        shut = 0.32;
      },
      step(dt: number) {
        if (shut > 0 && (shut -= dt) <= 0) swing.to = 0;
        flap.rotation.z = rest + swing.step(dt);
      },
    };
  }

  const build = builders();
  return plan.stops.map((stop): Machine => {
    const g = group(scene);
    const pile = new Pile();
    const paint = coat[coats[stop.id]];
    const mine = Object.values(pieces).filter((p) =>
      starts[stop.id].includes(p.name.split(' ')[0]),
    );
    // Where a marble can drop through a plank there's a small door in it
    const holes = new Set(mine.filter((p) => /rail/.test(p.name) && p.leads.length > 1));
    const doors = [...holes].map((p) => door(g, p, paint));
    const after = new Set([...holes].map((p) => p.leads[1]));
    for (const p of mine) {
      const last = p.points[p.points.length - 1];
      if (p.tube) pipe(pile, p, look);
      else if (p.kind === 'roll' && !p.name.startsWith('site arm'))
        plank(pile, p.points[0], last, paint, wood, {
          from: p.name === 'checkin in' ? 2.6 : after.has(p.name) ? HOLE : 0,
          till: holes.has(p) ? HOLE : /^name \d rail/.test(p.name) ? R : 0,
        });
      else if (p.kind === 'fall' && /(turn|round|sink)|chess last/.test(p.name))
        bend(pile, p, coat.white);
    }
    // The tube that leads here
    const k = plan.stops.indexOf(stop);
    if (k) pipe(pile, pieces[`tube ${k}`], look);

    const made: Partial<Machine> = build[stop.id]?.(stop, g, pile) || {};
    pile.done(g).forEach((m) => {
      if (m.material === look.tube) m.castShadow = false;
    });
    return {
      id: stop.id,
      group: g,
      onto(name, marble) {
        doors.find((d) => d.name === name)?.open();
        made.onto?.(name, marble);
      },
      step(dt, time) {
        for (const d of doors) d.step(dt);
        made.step?.(dt, time);
      },
    };
  });

  function builders(): Record<
    string,
    (stop: Stop, g: THREE.Group, pile: Pile) => Partial<Machine> | void
  > {
    return {
      top(_, g) {
        for (const l of plan.letters) for (const shape of letter(l)) add(shape, coat.blue, g);
      },

      'check-in-box'({ spot }, g, pile) {
        // The real box: white, slanted lid, dark screen, black buzzer
        const [x, y] = spot(0.55, 4.4);
        const text = { line: 'Tap a card', colour: '#0fb5a4' };
        const at = group(g, x, y + (small ? 5.6 : 6.4), 0);
        const [w, h] = small ? [8.6, 5.6] : [10.5, 6.6];
        add(box(w, h, 5.4), coat.white, at, 0, 0, 2.7);
        const { face, redraw } = board(w * 0.66, h * 0.66, (c) => {
          c.fillStyle = '#101417';
          c.fillRect(0, 0, w, h);
          c.fillStyle = text.colour;
          c.fillRect(0, 0, w, h * 0.17);
          words(c, text.line, w * 0.33, h * 0.41, h * 0.17, { colour: '#fff', most: w * 0.6 });
        });
        add(new THREE.PlaneGeometry(w * 0.66, h * 0.66), face, at, -w * 0.11, 0, 5.42);
        add(rod(0.75, 0.7, 24).rotateX(Math.PI / 2), coat.black, at, w * 0.36, h * 0.16, 5.6);
        const lamp = new THREE.MeshStandardMaterial({
          color: '#7b8a80',
          emissive: '#19d36b',
          emissiveIntensity: 0,
        });
        add(new THREE.SphereGeometry(0.42, 18, 12), lamp, at, w * 0.36, -h * 0.2, 5.4);
        // The flap: up for a new card, down for one it has seen
        const a = pieces['checkin in'].at(0).at;
        const { way } = pieces['checkin in'].at(1);
        const flap = group(g, a.x + way.x * 2.6, a.y + way.y * 2.6 - R - 0.2, 0);
        const side = Math.sign(way.x);
        add(box(2.6, 0.5, 4.2), coat.red, flap, -side * 1.3, -0.12, 2.3);
        pile.put(steel, post(0.3, 0, 4.9, 14), a.x + way.x * 2.6, a.y + way.y * 2.6 - R - 0.32, 0);
        const swing = new Spring(0, 260, 18);
        let back = 0;
        let clear = 0;
        const rest = Math.atan2(way.y, Math.abs(way.x)) * side;
        const show = (line: string, colour: string, glow: string) => {
          text.line = line;
          text.colour = colour;
          lamp.emissive.set(glow);
          lamp.emissiveIntensity = 2.2;
          clear = 1.5;
          redraw();
        };
        return {
          onto(name) {
            if (name === 'checkin in') show('Checked in', '#159b57', '#19d36b');
            if (name === 'checkin out') {
              show('Already in', '#d33a22', '#ff3a1c');
              swing.to = side * 1.35;
              back = 0.45;
            }
          },
          step(dt) {
            if (back > 0 && (back -= dt) <= 0) swing.to = 0;
            if (clear > 0 && (clear -= dt) <= 0) {
              lamp.emissiveIntensity = 0;
              text.line = 'Tap a card';
              text.colour = '#0fb5a4';
              redraw();
            }
            flap.rotation.z = rest + swing.step(dt);
          },
        };
      },

      'city-wallet'(_, g) {
        // A wheel with one cup in its rim, so only one payment fits at a time
        const wheel = pieces['wallet wheel'];
        const top = wheel.at(0).at;
        const low = wheel.at(wheel.long).at;
        const [cx, cy] = [top.x, (top.y + low.y) / 2];
        const r = (top.y - low.y) / 2;
        const turn = group(g, cx, cy, 0);
        const s = new THREE.Shape();
        // Round, with a bite out of it where the marble sits
        const bite = 0.27;
        s.absarc(0, 0, r + 0.55, Math.PI / 2 + bite, Math.PI * 2.5 - bite, false);
        s.absarc(0, r, R + 0.18, Math.PI * 0.12, Math.PI * 0.88, true);
        add(slab(s, 1.3, 4.6), coat.green, turn);
        add(post(r * 0.62, 4.4, 5), coat.sun, turn);
        const { face } = board(r * 1.2, r * 1.2, (c, w, h) => {
          c.fillStyle = paints.sun;
          c.fillRect(0, 0, w, h);
          words(c, '฿', w / 2, h / 2 + 0.1, h * 0.8, { colour: '#8a5a00', weight: 800 });
        });
        add(new THREE.CircleGeometry(r * 0.56, 40), face, turn, 0, 0, 5.02);
        add(post(0.6, 0, 1.4), steel, g, cx, cy, 0);
        const way = Math.sign(wheel.at(wheel.long / 2).at.x - cx) || 1;
        const angle = new Spring(0, 60, 14);
        let laps = 0;
        return {
          step(dt) {
            const on = run.marbles.find((m) => m.piece === wheel && !m.rest);
            if (on) {
              const t = on.s / wheel.long;
              angle.set(-way * Math.PI * (t + laps * 2));
              if (t > 0.94) angle.to = -way * Math.PI * (laps + 1) * 2;
            } else {
              const full = Math.round((-way * angle.to) / Math.PI / 2);
              laps = Math.max(laps, full);
              angle.step(dt);
            }
            turn.rotation.z = angle.value;
          },
        };
      },

      'coding-challenges'(_, g, pile) {
        const lift = pieces['runner lift'];
        const a = lift.points[0];
        const b = lift.points[lift.points.length - 1];
        const mid = (a.y + b.y) / 2;
        const high = b.y - a.y + 4;
        // Two posts with a belt between them, and a box with the motor at the bottom
        pile.put(coat.white, box(5, high, 0.9), a.x, mid, 0.5);
        for (const side of [-1, 1])
          pile.put(coat.sun, box(0.7, high, 3.6), a.x + side * 2.3, mid, 1.8);
        for (const y of [a.y - 1.2, b.y + 1.2]) pile.put(steel, post(0.8, 0.4, 4.4), a.x, y, 0);
        const belt = group(g, a.x, 0, 0);
        const steps: THREE.Mesh[] = [];
        const gap = 3.2;
        const many = Math.floor((high - 1.5) / gap);
        for (let i = 0; i < many; i++)
          steps.push(add(box(3.6, 0.42, 2.6), coat.black, belt, 0, 0, 2.4));
        const at = group(g, a.x, a.y - 5.2, 0);
        const [w, h] = [small ? 8.4 : 9.6, 5];
        add(box(w, h, 5), coat.black, at, 0, 0, 2.5);
        const lamp = new THREE.MeshStandardMaterial({
          color: '#4a4a44',
          emissive: '#ffb81c',
          emissiveIntensity: 0,
        });
        add(new THREE.SphereGeometry(0.62, 20, 14), lamp, at, w / 2 - 1.3, 1.1, 5);
        let on = false;
        const { face, redraw } = board(w - 3.6, h - 1.4, (c, x, y) => {
          c.fillStyle = on ? paints.sun : '#3a3733';
          c.fillRect(0, 0, x, y);
          words(c, on ? 'On' : 'Off', x / 2, y / 2 + 0.1, 2.5, {
            colour: on ? ink : '#fff',
            weight: 800,
          });
        });
        add(new THREE.PlaneGeometry(w - 3.6, h - 1.4), face, at, -1, 0, 5.03);
        const speed = new Spring(0, 30, 11);
        let far = 0;
        return {
          step(dt, time) {
            if (run.lift.on !== on) {
              on = run.lift.on;
              redraw();
            }
            const waking = !on && run.lift.warm > 0 && run.lift.idle === 0;
            lamp.emissiveIntensity = on ? 2 : waking && Math.sin(time * 22) > 0 ? 2 : 0;
            speed.to = on ? lift.speed : 0;
            far = (far + speed.step(dt) * dt) % gap;
            steps.forEach((m, i) => (m.position.y = a.y - 1 + far + i * gap));
            at.position.x = a.x + (waking ? Math.sin(time * 70) * 0.05 : 0);
          },
        };
      },

      'class-bot'({ spot }, g) {
        // Pieces of the lectures, on the pegs the marble bounces off
        const lectures = ['Lecture 3', 'Slide 12', '41:20'];
        const pegs: { mesh: THREE.Group; jolt: Spring; key: string }[] = [];
        for (let r = 0; r < 3; r++)
          for (let c = 0; c <= r; c++) {
            const [x, y] = spot(0.5 + (c - r / 2) * 0.3, 7 + r * 6.4);
            const big = r === 2 ? 2.6 : 1.1;
            const mesh = group(g, x, y, 0);
            add(post(big, 0.2, 4.6, 48), r === 2 ? coat.blue : coat.sun, mesh);
            if (r === 2) {
              const { face } = board(5.2, 5.2, (k, w, h) => {
                k.fillStyle = paints.blue;
                k.fillRect(0, 0, w, h);
                words(k, lectures[c], w / 2, h / 2, 1.75, { colour: '#fff', most: 4.4 });
              });
              add(new THREE.CircleGeometry(2.5, 48), face, mesh, 0, 0, 4.62);
            }
            pegs.push({ mesh, jolt: new Spring(0, 420, 13), key: `peg ${r} ${c}` });
          }
        // Where an answer can come from
        const lamps = sources.map((text, i) => {
          const u = [0.08, 0.35, 0.65, 0.92][i];
          const [x, y] = spot(u, 29 + u * 4);
          const w = small ? 7.6 : 9.4;
          const lit = { on: false };
          const { face, redraw } = board(w, 2.7, (k, a, b) => {
            k.fillStyle = lit.on ? paints.sun : paints.white;
            k.fillRect(0, 0, a, b);
            words(k, text, a / 2, b / 2 + 0.05, small ? 1.5 : 1.6, { most: a - 0.6 });
          });
          const at = group(g, Math.min(size.wide - w / 2 - 0.6, x), y - 4.6, 0);
          add(box(w + 0.24, 2.94, 0.6), coat.white, at, 0, 0, 0.3);
          add(new THREE.PlaneGeometry(w, 2.7), face, at, 0, 0, 0.62);
          return { lit, redraw, left: 0 };
        });
        return {
          onto(name, marble) {
            const hit = pegs.find(({ key }) => name.startsWith(key));
            if (hit) hit.jolt.speed = -16;
            if (!name.startsWith('bot floor') && name !== 'bot end') return;
            // Only where it lands, not where it rolls past
            if (marble.slot < 0) return;
            const lamp = lamps[marble.slot];
            marble.slot = -1;
            lamp.lit.on = true;
            lamp.left = 1.4;
            lamp.redraw();
          },
          step(dt) {
            for (const { mesh, jolt } of pegs) mesh.scale.setScalar(1 + jolt.step(dt) * 0.12);
            for (const lamp of lamps)
              if (lamp.left > 0 && (lamp.left -= dt) <= 0) {
                lamp.lit.on = false;
                lamp.redraw();
              }
          },
        };
      },

      'chess-engine'({ spot, wide }, g, pile) {
        // A painted board behind the long track
        const side = small ? 5.4 : 6.6;
        const [x, y] = spot(0.605, 16);
        const across = Math.floor((wide * 0.7) / side);
        for (let i = 0; i < across; i++)
          for (let j = 0; j < 6; j++)
            pile.put(
              (i + j) % 2 ? coat.white : wood,
              box(side, side, 0.3),
              x + (i - (across - 1) / 2) * side,
              y + (j - 2.5) * side,
              0.15,
            );
        const plate = (at: [number, number], text: string[], ground: string, colour: string) =>
          sign(g, at, small ? [8.4, 4] : [10, 4.4], 0.9, text, { ground, colour });
        const [fx, fy] = spot(0.14, 17);
        plate(
          [fx + (spot(1, 0)[0] > spot(0, 0)[0] ? 1 : -1) * (small ? 3.6 : 0), fy],
          ['Stockfish', '0.03 s'],
          paints.white,
          ink,
        ).g.position.z = 5.4;
        // In front of the rails, so a narrow wall doesn't hide half of it
        plate(
          spot(0.6, 4.4 + 5.6 * 2 + 1.6),
          ['CogniMax', '4.4 s'],
          paints.black,
          '#fff',
        ).g.position.z = 5.4;
      },

      homes({ spot }, g, pile) {
        // An arm that tips them into the tube of the host you picked
        const [px, py] = spot(0.5, 3.8);
        const arm = group(g, px, py, 0);
        const bed = add(box(1, 1, 4.2), wood, arm, 0, 0, 2.1);
        const edge = add(box(1, 1, 0.5), coat.sky, arm, 0, 0, 4.45);
        pile.put(steel, post(0.5, 0, 5, 18), px, py - 1.6, 0);
        const lie = hosts.map((_, i) => {
          const p = pieces[`site arm ${i}`];
          const way = p.at(1).way;
          return { angle: Math.atan2(way.y, way.x), long: p.long };
        });
        const angle = new Spring(lie[run.host].angle, 120, 13);
        const long = new Spring(lie[run.host].long, 120, 18);
        const names = hosts.map((name, i) => {
          const lane = pieces[`site lane ${i}`];
          const at = lane.at(lane.long * 0.55).at;
          const w = small ? 6.6 : 8.6;
          const lit = { on: run.host === i };
          const { face, redraw } = board(w, 4, (k, a, b) => {
            k.fillStyle = lit.on ? paints.sky : paints.white;
            k.fillRect(0, 0, a, b);
            const lines = name === 'DigitalOcean' ? ['Digital', 'Ocean'] : name.split(' ');
            lines.forEach((line, n) =>
              words(k, line, a / 2, b / 2 + (n - (lines.length - 1) / 2) * 1.6 + 0.05, 1.6, {
                colour: lit.on ? '#06263a' : ink,
                most: a - 0.5,
              }),
            );
          });
          const to = group(g, at.x, at.y, 0);
          add(box(w + 0.24, 4.24, 0.6), coat.white, to, 0, 0, 4.9);
          add(new THREE.PlaneGeometry(w, 4), face, to, 0, 0, 5.22);
          return { lit, redraw };
        });
        return {
          step(dt) {
            const now = lie[run.host];
            angle.to = now.angle;
            long.to = now.long;
            arm.rotation.z = angle.step(dt);
            const l = long.step(dt);
            const up = Math.cos(arm.rotation.z) < 0 ? -1 : 1;
            for (const m of [bed, edge]) {
              m.scale.x = l - 1.6;
              m.position.x = l / 2;
              m.position.y = -up * (R + 0.55);
            }
            edge.scale.y = 1.4;
            edge.position.y += up * 0.2;
            names.forEach((n, i) => {
              if (n.lit.on === (run.host === i)) return;
              n.lit.on = run.host === i;
              n.redraw();
            });
          },
        };
      },

      skills(_, g) {
        // One bar for each skill, like a xylophone
        const colours: Paint[] = ['red', 'sky', 'green', 'sun'];
        const next = plan.keys.map(({ at }, i) =>
          Math.abs((plan.keys[i + 1] ?? plan.keys[i - 1]).at[0] - at[0]),
        );
        const wide = Math.min(...next.filter((n) => n > 1)) * 0.86;
        const bars = plan.keys.map(({ at, group: k }) => {
          const bar = group(g, at[0], at[1] - R - 0.5, 0);
          add(box(wide, 1, 4.6), coat[colours[k]].clone(), bar, 0, 0, 2.6);
          add(rod(0.2, 1.2, 10).rotateX(Math.PI / 2), steel, bar, 0, 0, 4.9);
          return { bar, dip: new Spring(0, 380, 11), glow: new Spring(0, 60, 14) };
        });
        // The strips of wood they lie on
        const rows: number[][] = [];
        plan.keys.forEach((key, i) => {
          const row = rows[rows.length - 1];
          if (row && Math.abs(plan.keys[row[row.length - 1]].at[1] - key.at[1]) < 3) row.push(i);
          else rows.push([i]);
        });
        const pile = new Pile();
        for (const row of rows) {
          const [a, b] = [plan.keys[row[0]].at, plan.keys[row[row.length - 1]].at];
          const down = -R - 1.9;
          const way = new THREE.Vector3(b[0] - a[0], b[1] - a[1], 0);
          const strip = box(way.length() + wide * 1.1, 0.9, 1.6);
          strip.rotateZ(Math.atan2(way.y, way.x) + (way.x < 0 ? Math.PI : 0));
          pile.put(wood, strip, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + down, 0.8);
        }
        pile.done(g);
        const hit = (i: number) => {
          bars[i].dip.speed = -26;
          bars[i].glow.set(1);
          bars[i].glow.to = 0;
        };
        return {
          onto(name) {
            const i = /^skill (\d+)$/.exec(name);
            if (i) hit(Number(i[1]));
          },
          step(dt) {
            bars.forEach(({ bar, dip, glow }, i) => {
              bar.children[0].position.y = dip.step(dt) * 0.55;
              const m = (bar.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;
              m.emissive.copy(m.color);
              m.emissiveIntensity = glow.step(dt) * 0.7 + (run.picked === i ? 0.45 : 0);
            });
          },
        };
      },

      more(_, g, pile) {
        // A cup for each project
        plan.cups.forEach(([x, y], i) => {
          const w = small ? 4.4 : 6.6;
          const h = small ? 3.2 : 3;
          pile.put(coat.pink, box(w, 0.6, 4), x, y - R - 0.3, 2.4);
          for (const side of [-1, 1])
            pile.put(
              coat.pink,
              box(0.5, h + 0.6, 4),
              x + side * (w / 2 - 0.25),
              y - R + h / 2 - 0.3,
              2.4,
            );
          const { face } = board(w, small ? 2.6 : 2.2, (k, a, b) => {
            k.fillStyle = paints.white;
            k.fillRect(0, 0, a, b);
            words(k, small ? String(i + 1) : crates[i], a / 2, b / 2 + 0.05, small ? 1.9 : 1.35, {
              most: a - 0.4,
            });
          });
          add(box(w, small ? 2.6 : 2.2, 0.4), coat.white, g, x, y - R + 0.1, 4.6);
          add(new THREE.PlaneGeometry(w, small ? 2.6 : 2.2), face, g, x, y - R + 0.1, 4.82);
        });
      },

      work({ spot }, g, pile) {
        // A sign for each job, standing behind the ramp it was on
        flags.forEach((name, i) => {
          const row = Math.floor(i / 3);
          const col = i % 3;
          const n = row === 2 ? 2 : 3;
          const t = 0.07 + 0.86 * ((col + 0.5) / n);
          const u = row % 2 ? 1 - t : t;
          const h = row * 11.4 + 5 * t;
          const [x, y] = spot(u, h);
          const w = small ? 10 : 12.4;
          pile.put(coat.white, box(0.6, 5, 0.6), x, y + 1.2, 0.6);
          sign(g, [x, y + 4], [w, 2.9], 1.4, [name], {
            ground: i ? paints.white : paints.sun,
            big: small ? 1.7 : 1.9,
          });
        });
      },

      contact(_, g) {
        const { x, y, wide, high } = plan.tray;
        const pile = new Pile();
        pile.put(wood, box(wide + 1.4, 1.2, 6), x + wide / 2, y - 0.6, 3);
        for (const end of [x - 0.35, x + wide + 0.35])
          pile.put(coat.blue, box(0.9, high, 6), end, y + high / 2 - 1.2, 3);
        pile.put(coat.blue, box(wide + 1.4, 2.6, 0.7), x + wide / 2, y + 0.1, 5.8);
        pile.done(g);
      },
    };
  }
}
