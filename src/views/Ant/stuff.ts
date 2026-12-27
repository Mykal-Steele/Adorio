import * as THREE from 'three';
import { createAnt } from './ant';
import type { createBox } from './box';
import { asked } from './content';
import { type } from './fonts';
import { add, box, ease, group, paint, rod, Spring, std, type Draw } from './kit';
import { Lead } from './lead';
import { BACK, DOOR, LEAN, parts, skillWire, TOP, worlds } from './place';
import type { Noise } from './sound';
import { screen, type Spot } from './view';

// What you can set off at each stop, and everything that's written on things.

export interface Tools {
  calm: boolean;
  say(i: number, text: string): void;
  offer(i: number, name: string): void;
  beep(kind: Noise): void;
}
interface Thing {
  act(): void;
  // True while something is still moving
  step(dt: number): boolean;
  // Pressing one of these is the same as the button
  hits: THREE.Object3D[];
  // What's only there while you're near
  show?(near: boolean): void;
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const board = TOP + 0.86;
const INK = '#17181b';
const PAPER = '#fbf8ee';
const RED = '#d8232c';

const X = v(1, 0, 0);
const FAR = v(0, 0, -1);
const UP = v(0, 1, 0);
// Up on something that leans back
const BACKWARDS = v(0, Math.cos(LEAN), Math.sin(LEAN));

// Something flat to read, placed by which way its lines run and which way is up on it
function sheet(
  to: THREE.Object3D,
  wide: number,
  tall: number,
  at: THREE.Vector3,
  right: THREE.Vector3,
  up: THREE.Vector3,
  draw: Draw,
  clear = false,
) {
  const K = Math.min(150, 1500 / Math.max(wide, tall));
  const art = paint(Math.round(wide * K), Math.round(tall * K), (g, w, h) => {
    g.save();
    g.scale(K, K);
    draw(g, w / K, h / K);
    g.restore();
    if (clear) return;
    g.strokeStyle = 'rgba(70,40,20,0.3)';
    g.lineWidth = 5;
    g.strokeRect(0, 0, w, h);
  });
  const m = std({ map: art.map, roughness: 0.75, transparent: clear, depthWrite: !clear });
  m.polygonOffset = true;
  m.polygonOffsetFactor = -2;
  const mesh = add(new THREE.PlaneGeometry(wide, tall), m, to);
  mesh.castShadow = false;
  const out = right.clone().cross(up);
  mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, out));
  mesh.position.copy(at).addScaledVector(out, 0.02);
  return { mesh, redraw: art.redraw, material: m };
}
const words = (
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  { font = type.text, weight = 700, colour = INK, align = 'left' as CanvasTextAlign } = {},
) => {
  // Fonts smaller than a pixel don't draw, so it's written big and made smaller
  g.save();
  g.translate(x, y);
  g.scale(size / 100, size / 100);
  g.font = `${weight} 100px ${font}`;
  g.textAlign = align;
  g.fillStyle = colour;
  g.fillText(text, 0, 0);
  g.restore();
};
const pencil = { font: type.pencil, weight: 400, colour: '#4a4c55' };

export const hosts = ['Render', 'DigitalOcean', 'Azure', 'Northflank', 'Google Cloud'];

export function createStuff(
  scene: THREE.Scene,
  things: ReturnType<typeof createBox>,
  count: number,
  { calm, say, offer, beep }: Tools,
) {
  const jobs: { left: number; run(): void }[] = [];
  const after = (seconds: number, run: () => void) => {
    if (calm) seconds = Math.min(seconds, 0.05);
    jobs.push({ left: seconds, run });
  };
  const plain = (colour: string, roughness = 0.4) => std({ color: colour, roughness });
  const lit = (colour: string) =>
    new THREE.MeshStandardMaterial({
      color: colour,
      roughness: 0.25,
      emissive: colour,
      emissiveIntensity: 0,
    });

  // The check-in box
  const checkin = ((): Thing => {
    let look: 'ready' | 'busy' | 'in' | 'already' = 'ready';
    let seen = false;
    let busy = false;
    const TEAL = '#1bb3a9';
    const face = things.screen;
    const show = (next: typeof look) => {
      look = next;
      face.redraw();
    };
    things.draw.screen = (c, w) => {
      c.scale(w / 320, w / 320);
      const line = (text: string, y: number, size: number, colour = '#fff', weight = 700) =>
        words(c, text, 160, y, size, { colour, weight, align: 'center' });
      const fill = (colour: string) => {
        c.fillStyle = colour;
        c.fillRect(0, 0, 320, 240);
      };
      const ball = (colour: string, r: number, y: number) => {
        c.fillStyle = colour;
        c.beginPath();
        c.arc(160, y, r, 0, 7);
        c.fill();
      };
      if (look === 'ready') {
        fill('#101410');
        c.fillStyle = TEAL;
        c.fillRect(0, 0, 320, 40);
        line('Check in', 28, 22, '#06201e', 800);
        ball(TEAL, 38, 106);
        line('NFC', 115, 26, '#06201e', 800);
        line('Ready to Scan', 180, 30);
        line('Tap your NFC card to check in', 211, 17, '#d2d3d2', 500);
      } else if (look === 'busy') {
        fill('#101410');
        c.strokeStyle = TEAL;
        c.lineWidth = 5;
        for (const r of [30, 44]) {
          c.beginPath();
          c.arc(160, 90, r, 0, 7);
          c.stroke();
        }
        line('Processing...', 184, 30);
      } else if (look === 'in') {
        fill('#00ae31');
        ball('#fff', 42, 78);
        line('OK', 91, 36, '#00ae31', 800);
        line('CHECKED IN', 168, 36, '#fff', 800);
        line('1 person here', 204, 21);
      } else {
        fill('#d62021');
        line('ERROR', 74, 44, '#fff', 800);
        c.fillStyle = '#fff';
        c.fillRect(22, 104, 276, 96);
        line('Already checked in', 146, 27, '#8d1014');
        line('Still 1 here', 180, 21, '#3b3b3b', 500);
      }
    };
    show('ready');

    // A card that nobody owns
    const card = group(things.lid);
    add(box(8.5, 0.08, 5.4), plain('#1d50c9', 0.3), card);
    sheet(card, 8.5, 5.4, v(0, 0.04, 0), X, FAR, (g, w, h) => {
      g.fillStyle = '#1d50c9';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff';
      g.fillRect(0.6, 1.5, 2.3, 2.9);
      g.fillStyle = '#9db6ee';
      g.beginPath();
      g.arc(1.75, 2.6, 0.55, 0, 7);
      g.ellipse(1.75, 4.4, 0.95, 1, 0, Math.PI, 0);
      g.fill();
      words(g, 'NFC card', 3.4, 2.5, 0.75, { colour: '#fff' });
      words(g, 'Year 3', 3.4, 3.6, 0.6, { colour: '#cfdcfa', weight: 500 });
    });
    const y = new Spring(16, 60, 13);
    const gone = v(20, 0, 12);
    const over = v(2.4, 0, 5.2);
    return {
      hits: [things.glass.mesh, card],
      act() {
        if (busy) return;
        busy = true;
        y.to = 0;
        after(0.75, () => {
          show('busy');
          beep('tick');
        });
        after(1.35, () => {
          show(seen ? 'already' : 'in');
          beep(seen ? 'no' : 'ok');
          say(
            0,
            seen
              ? 'The same card a second time doesn’t count.'
              : 'Checked in. The real box does it in under a second.',
          );
          seen = true;
          offer(0, 'Tap it again');
        });
        after(2, () => (y.to = 16));
        after(4.4, () => {
          show('ready');
          busy = false;
        });
      },
      step(dt) {
        const h = Math.max(0, y.step(dt));
        const t = ease(h / 16);
        card.visible = h < 15.4;
        card.position.set(
          over.x + (gone.x - over.x) * t,
          0.3 + h * 0.6,
          over.z + (gone.z - over.z) * t,
        );
        card.rotation.x = t * 0.5;
        return busy || Math.abs(y.to - y.value) + Math.abs(y.speed) > 0.01;
      },
    };
  })();

  // The city wallet: two payments at once, and the card reader takes them one by one
  const wallet = ((): Thing => {
    let left = 150;
    const wall = worlds(2);
    const read = sheet(scene, 5, 2.3, v(-1.2, 18.4, BACK), X, UP, (g, w, h) => {
      g.fillStyle = PAPER;
      g.fillRect(0, 0, w, h);
      words(g, 'My wallet', w / 2, 0.68, 0.5, { align: 'center', weight: 500 });
      words(g, `฿${left}`, w / 2, 1.92, 1.36, { align: 'center' });
    });
    const gold = plain('#e2ab28', 0.3);
    const coin = (to: THREE.Object3D) => {
      const c = group(to);
      add(rod(0.42, 0.1, 32), gold, c);
      add(new THREE.TorusGeometry(0.34, 0.025, 6, 32).rotateX(Math.PI / 2), gold, c, 0, 0.05);
      return c;
    };
    const on = (x: number, y: number) => screen(v(x, y, BACK));
    const slot = on(-6.6, 17);
    const starts = [on(-10.6, 13.4), on(-3.2, 12.8)];
    const waits = [on(-8, 13.6), on(-5.2, 13.4)];
    const paid = [20, 30];
    const carriers = starts.map((from) => {
      const ant = createAnt(scene, 0.8);
      const load = coin(ant.body);
      load.position.set(0.55, 0.24, 0);
      load.rotation.z = 0.5;
      const lead = new Lead(...from);
      lead.toward(wall, from, 0);
      ant.set(lead, wall, 0, true);
      return { ant, load, lead, to: from as Spot };
    });
    let busy = false;
    return {
      hits: [read.mesh, things.reader],
      act() {
        if (busy) return;
        busy = true;
        carriers.forEach((c, i) => {
          c.load.visible = true;
          c.to = waits[i];
        });
        say(1, 'Two payments come in at the same moment.');
        const settle = (i: number) => {
          left -= paid[i];
          read.redraw();
          beep('coin');
          carriers[i].load.visible = false;
          carriers[i].to = starts[i];
        };
        const go = (i: number) => (carriers[i].to = slot);
        after(2.6, () => go(0));
        after(3.6, () => {
          settle(0);
          say(1, '฿20 first. The other one has to wait.');
        });
        after(4.4, () => go(1));
        after(5.6, () => {
          settle(1);
          say(1, 'Then ฿30. ฿150 − ฿20 − ฿30 = ฿100, so both count.');
        });
        after(8, () => {
          busy = false;
          left = 150;
          read.redraw();
          offer(1, 'Do it again');
        });
      },
      show(near) {
        for (const c of carriers) c.ant.show(near);
      },
      step(dt) {
        let moving = busy;
        for (const c of carriers) {
          moving = c.lead.toward(wall, c.to, dt, 9) || moving;
          c.ant.set(c.lead, wall, dt);
        }
        return moving;
      },
    };
  })();

  // The class bot: a memory card with the lectures on it, and a sheet of pieces from them
  const bot = ((): Thing => {
    // How far the ring around the answer is drawn, from 0 to 1
    let ring = 0;
    let asking = false;
    sheet(scene, 2.5, 1.9, v(9, 15.2, BACK + 0.24), X, UP, (g, w, h) => {
      g.fillStyle = PAPER;
      g.fillRect(0, 0, w, h);
      words(g, '183', w / 2, 1, 1, { align: 'center' });
      words(g, 'hours', w / 2, 1.6, 0.6, { align: 'center' });
    });
    const paper = sheet(scene, 5, 5.7, v(3.9, 14.9, BACK), X, UP, (g, wide, high) => {
      g.scale(wide / 2.7, wide / 2.7);
      const [w, h] = [2.7, (high * 2.7) / wide];
      g.fillStyle = PAPER;
      g.fillRect(0, 0, w, h);
      words(g, 'Lectures', w / 2, 0.55, 0.47, { align: 'center' });
      asked.pieces.forEach((piece, i) => {
        words(g, piece, w / 2, 1.34 + i * 0.68, 0.5, { ...pencil, align: 'center' });
      });
      if (!ring) return;
      g.strokeStyle = RED;
      g.lineWidth = 0.07;
      g.beginPath();
      g.ellipse(w / 2, 1.17 + asked.answer * 0.68, 1.1, 0.33, -0.04, 0, Math.PI * 2 * ring);
      g.stroke();
    });
    return {
      hits: [paper.mesh, things.memory],
      act() {
        ring = 0;
        asking = true;
        paper.redraw();
        say(2, asked.says);
        beep('tick');
      },
      step(dt) {
        if (!asking) return false;
        ring = Math.min(1, ring + dt * 2.5);
        asking = ring < 1;
        paper.redraw();
        return true;
      },
    };
  })();

  // Where this site runs
  const homes = (() => {
    let at = 4;
    const along = (i: number) => -9.7 + i * 3.3;
    hosts.forEach((name, i) =>
      sheet(scene, 3.15, 1.7, v(along(i), board, -4), X, FAR, (g, w, h) => {
        g.fillStyle = PAPER;
        g.fillRect(0, 0, w, h);
        // It's seen at a slant, so it's written taller
        g.scale(1, 1.75);
        words(g, name, w / 2, (h / 1.75) * 0.65, 0.47, { align: 'center' });
      }),
    );
    const plug = group(scene);
    plug.scale.setScalar(1.7);
    add(box(0.62, 0.5, 0.8), plain('#1d50c9', 0.35), plug, 0, 0.3);
    const led = lit('#35ff7a');
    led.emissiveIntensity = 2.4;
    add(new THREE.SphereGeometry(0.13, 16, 12), led, plug, 0, 0.58, 0.12).castShadow = false;
    const pin = plain('#d9a441', 0.3);
    for (const side of [-0.18, 0.18]) add(rod(0.04, 0.3, 8), pin, plug, side, 0);
    const x = new Spring(along(at), 70, 13);
    const put = (i: number) => {
      at = i;
      x.to = along(i);
      beep('tick');
      after(0.45, () => beep('thud'));
    };
    return {
      hits: [plug],
      put,
      act: () => put((at + 1) % hosts.length),
      at: () => at,
      step(dt: number) {
        x.step(dt);
        const left = Math.abs(x.to - x.value);
        plug.position.set(x.value, board + Math.min(1.1, left * 0.9), -6.4);
        led.emissiveIntensity = left < 0.1 ? 2.4 : 0;
        return left + Math.abs(x.speed) > 0.002;
      },
    };
  })();

  // The server that sleeps
  const sleeper = ((): Thing => {
    const led = lit('#ff3b1f');
    add(new THREE.SphereGeometry(0.24, 18, 12), led, scene, 4, TOP + 1.3, 1.2).castShadow = false;
    const glow = new THREE.PointLight('#ff5a35', 0, 7, 1.7);
    glow.position.set(4, TOP + 2.2, 1.6);
    scene.add(glow);
    const tag = sheet(scene, 4.2, 2.8, v(0.4, TOP, 1.9), X, FAR, (g, wide, high) => {
      g.scale(wide / 2.5, wide / 2.5);
      const [w, h] = [2.5, (high * 2.5) / wide];
      g.fillStyle = PAPER;
      g.fillRect(0, 0, w, h);
      words(g, '$60', 0.2, 0.62, 0.55, { colour: '#8a8b90' });
      g.strokeStyle = RED;
      g.lineWidth = 0.07;
      g.beginPath();
      g.moveTo(0.14, 0.48);
      g.lineTo(1.2, 0.38);
      g.stroke();
      words(g, '$6', 1.32, 0.66, 0.68, { weight: 800 });
      words(g, 'a month', w / 2, 1.24, 0.42, { align: 'center', weight: 500 });
    });
    const power = new Spring(0, 40, 12);
    let busy = false;
    return {
      hits: [tag.mesh, things.chip],
      act() {
        if (busy) return;
        busy = true;
        power.to = 1;
        beep('wake');
        say(3, 'It’s starting. The first one has to wait 24 seconds.');
        after(2.6, () => {
          beep('ok');
          say(3, 'Now it’s on, and every run gets checked right away.');
        });
        after(6.2, () => {
          power.to = 0;
          say(3, 'Nobody ran anything for 30 minutes, so it turned itself off.');
          offer(3, 'Open another one');
          busy = false;
        });
      },
      step(dt) {
        const k = Math.max(0, power.step(dt));
        led.emissiveIntensity = k * 3;
        glow.intensity = k * 26;
        return busy || Math.abs(power.to - power.value) + Math.abs(power.speed) > 0.004;
      },
    };
  })();

  // Two clocks made of small lamps, and some parts for pieces
  const chess = ((): Thing => {
    const N = 10;
    const { mid } = parts.board;
    const stand = group(scene, mid.x, board, mid.z);
    stand.scale.setScalar(1.55);
    const row = (x: number, colour: string) =>
      Array.from({ length: N }, (_, i) => {
        const m = lit(colour);
        const z = 1.75 - i * 0.4;
        const lamp = add(new THREE.CapsuleGeometry(0.125, 0.12, 6, 14), m, stand, x, 0.22, z);
        lamp.castShadow = true;
        return m;
      });
    const rows = [row(-2.4, '#ffb21f'), row(2.4, '#35c8ff')];
    ['CogniMax', 'Stockfish'].forEach((name, i) =>
      sheet(stand, 2.7, 0.76, v(-1.45 + i * 2.9, 0, 1.95), X, FAR, (g, w, h) => {
        g.fillStyle = PAPER;
        g.fillRect(0, 0, w, h);
        words(g, name, w / 2, 0.55, 0.54, { align: 'center' });
      }),
    );
    // Capacitors and buttons, big and small, two sides
    const sides = [plain('#f3efe4', 0.35), plain('#1c1d22', 0.3)];
    const steel = std({ color: '#c3c6c9', metalness: 0.8, roughness: 0.3 });
    const piece = (side: number, x: number, z: number, r: number, h: number) => {
      const p = group(stand, x, 0, z);
      add(rod(r, h, 26), sides[side], p, 0, h / 2);
      add(rod(r * 0.86, 0.03, 26), steel, p, 0, h + 0.01);
    };
    for (let i = 0; i < 4; i++) {
      const x = -0.9 + i * 0.6;
      piece(0, x, 1.05, 0.17, [0.7, 0.95, 0.8, 0.6][i]);
      piece(0, x, 0.45, 0.13, 0.32);
      piece(1, x, -1.1, 0.13, 0.32);
      piece(1, x, -1.7, 0.17, [0.6, 0.8, 0.95, 0.7][i]);
    }
    let time = -1;
    let done = false;
    return {
      hits: [stand],
      act() {
        if (time >= 0 && time < 4.4) return;
        time = 0;
        done = false;
        beep('tick');
        say(4, 'Stockfish is already done. CogniMax is still thinking.');
      },
      step(dt) {
        if (time < 0) return false;
        const before = Math.floor((time / 4.4) * N);
        time += dt;
        const now = Math.floor((time / 4.4) * N);
        if (now > before && now < N) beep('tick');
        rows[0].forEach((m, i) => (m.emissiveIntensity = time > (i * 4.4) / N ? 2.2 : 0));
        rows[1].forEach((m, i) => (m.emissiveIntensity = i ? 0 : 2.2));
        if (time > 4.4 && !done) {
          done = true;
          beep('ok');
          say(4, '4.4 seconds for one move against 0.03. That’s about 150 times as long.');
          offer(4, 'Start them again');
        }
        return time < 4.6;
      },
    };
  })();

  // Skills: one wire for each. The one you read about comes forward, with its name on a tag.
  const wires = things.strands.filter((s) => s.name !== 'power');
  for (const s of wires) s.material.emissive.set(s.colour === '#1b1c20' ? '#5a6cff' : s.colour);
  const skills = { names: [] as string[], chosen: -1 };
  const heat = wires.map(() => 0);
  const tag = sheet(scene, 5.6, 1.7, v(0, 0, 0), X, BACKWARDS, (g, w, h) => {
    const name = skills.names[skills.chosen] ?? '';
    g.fillStyle = PAPER;
    g.fillRect(0, 0, w, h);
    words(g, name, w / 2, 1.18, Math.min(1, 9 / name.length), { align: 'center' });
  });
  tag.mesh.visible = false;
  const tagX = new Spring(6.3, 120, 20);
  const light = (i: number) => {
    if (i === skills.chosen) return;
    skills.chosen = i;
    tag.redraw();
    tagX.to = Math.min(9.4, Math.max(4.9, skillWire(i, count)[14].x));
    if (!tag.mesh.visible || calm) tagX.set(tagX.to);
    tag.mesh.visible = true;
  };
  const wiresStep = (dt: number) => {
    let moving = false;
    tagX.step(dt);
    tag.mesh.position.set(tagX.value, 4.6, DOOR + 1.9);
    wires.forEach((s, i) => {
      const goal = i === skills.chosen ? 1 : 0;
      heat[i] = Math.abs(goal - heat[i]) < 0.004 ? goal : heat[i] + (goal - heat[i]) * near(dt);
      if (heat[i] !== goal) moving = true;
      s.material.emissiveIntensity = heat[i] * 0.7;
      s.mesh.position.z = heat[i] * 0.55;
    });
    return moving || Math.abs(tagX.speed) + Math.abs(tagX.to - tagX.value) > 0.004;
  };

  // Everything else, in pencil on the door
  let picked = -1;
  const wall = { names: [] as string[] };
  const list = sheet(
    scene,
    13.4,
    9.2,
    v(-4.9, 5.6, DOOR),
    X,
    UP,
    (g) => {
      wall.names.forEach((name, i) => {
        const [x, y] = [0.5 + (i % 2) * 6.5, 1.5 + Math.floor(i / 2) * 1.45];
        words(g, name, x, y, 1.18, { ...pencil, colour: i === picked ? '#0d2fa8' : '#30323b' });
        if (i !== picked) return;
        g.strokeStyle = '#0d2fa8';
        g.lineWidth = 0.06;
        g.beginPath();
        g.moveTo(x - 0.1, y + 0.2);
        g.lineTo(x + name.length * 0.5, y + 0.12);
        g.stroke();
      });
    },
    true,
  );

  // Tape on the cable on the table, one for each job. The one you read about stands up.
  const flags: THREE.Group[] = [];
  const grow: number[] = [];
  const home: number[] = [];
  let job = 0;
  const tape = (names: string[]) => {
    const cable = things.strands.find((s) => s.name === 'power')!.points;
    // Three on the way there, three on the way back
    const spots = [-5.6, -0.2, 5, 3.8, -1.4, -5.6].map((x, i) =>
      cable
        .filter((q) => (i < 3 ? q.z < 15.6 : q.z > 17.4 && q.z < 20))
        .reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)),
    );
    names.forEach((name, i) => {
      const p = spots[i];
      const wide = 1 + name.length * 0.36;
      const flag = group(scene, p.x, p.y + 0.2, p.z);
      flag.rotation.set(LEAN, 0, (i % 2 ? 1 : -1) * 0.03);
      flags.push(flag);
      home.push(p.z);
      const s = sheet(flag, wide, 1.3, v(0, 0.65, 0), X, UP, (g, w, h) => {
        g.fillStyle = ['#ffd23c', '#fbf8ee'][i % 2];
        g.fillRect(0, 0, w, h);
        words(g, name, w / 2, 0.9, 0.68, { align: 'center' });
      });
      s.material.side = THREE.DoubleSide;
    });
  };

  // The certificates, on the sheet that leans back
  const papers: THREE.Mesh[] = [];
  const easel = group(scene);
  easel.position.copy(parts.easel.mid);
  easel.rotation.x = LEAN;
  const pin = (sources: { src: string; wide: number; high: number }[]) =>
    sources.forEach(({ wide, high }, i) => {
      const k = Math.sqrt(12.4 / (wide * high));
      const [w, h] = [wide * k, high * k];
      const m = new THREE.MeshStandardMaterial({ color: '#efece2', roughness: 0.7 });
      const x = i < 4 ? -6.45 + i * 4.3 : -4.3 + (i - 4) * 4.3;
      const y = i < 4 ? 2.35 : -2.35;
      const mesh = add(new THREE.PlaneGeometry(w, h), m, easel, x, y, 0.24);
      mesh.rotation.z = Math.sin(i * 5.3) * 0.03;
      papers.push(mesh);
      const p = add(new THREE.SphereGeometry(0.17, 14, 10), plain(RED, 0.25), easel);
      p.position.set(x, y + h / 2 - 0.24, 0.32);
    });

  // On the table outside
  const { mid: spot, size: large } = parts.card;
  const card = group(scene, spot.x, spot.y, spot.z);
  card.rotation.x = LEAN;
  add(box(large.x, large.z, large.y), plain(PAPER, 0.8), card);
  const mail = sheet(
    card,
    large.x,
    large.z,
    v(0, 0, large.y / 2),
    X,
    UP,
    (g) => {
      words(g, 'Oakar Oo', 0.9, 2.2, 1.7, { weight: 800 });
      words(g, 'me@oakar.dev', 0.9, 4.1, 1.4);
      words(g, 'internship from June 2027', 0.92, 5.7, 1, pencil);
    },
    true,
  );

  const all: Thing[] = [checkin, wallet, bot, sleeper, chess];
  return {
    all,
    homes,
    light,
    papers,
    mail: mail.mesh,
    list: list.mesh,
    flags,
    // The wire at a spot in the picture, or -1
    wire([a, b]: Spot) {
      let [best, near] = [-1, 0.45];
      wires.forEach(({ points }, i) =>
        points.forEach((p) => {
          const [x, y] = screen(p);
          const far = Math.hypot(x - a, (y - b) * 0.5);
          if (far < near) [best, near] = [i, far];
        }),
      );
      return best;
    },
    // The name on the door at a spot of the sheet, or -1
    named({ x, y }: { x: number; y: number }) {
      const [column, row] = [x * 13.4 > 6.9 ? 1 : 0, Math.round(((1 - y) * 9.2 - 1.1) / 1.45)];
      const i = row * 2 + column;
      return row >= 0 && i < wall.names.length ? i : -1;
    },
    show(p: number, everything: boolean) {
      all.forEach((one, i) => one.show?.(everything || Math.abs(p - [1, 2, 3, 5, 6][i]) < 1));
    },
    fill(
      names: string[],
      jobsNames: string[],
      skillNames: string[],
      sources: Parameters<typeof pin>[0],
    ) {
      wall.names = names;
      skills.names = skillNames;
      list.redraw();
      tape(jobsNames);
      pin(sources);
    },
    pick(i: number) {
      if (i === picked) return false;
      picked = i;
      list.redraw();
      return true;
    },
    job: (i: number) => void (job = i),
    load(sources: { src: string }[], gone: () => boolean, then: (map: THREE.Texture) => void) {
      sources.forEach(({ src }, i) =>
        new THREE.TextureLoader().load(src, (map) => {
          if (gone()) return map.dispose();
          map.colorSpace = THREE.SRGBColorSpace;
          map.anisotropy = 8;
          const m = papers[i].material as THREE.MeshStandardMaterial;
          m.map = map;
          m.color.set('#ffffff');
          m.emissive.set('#ffffff');
          m.emissiveMap = map;
          m.emissiveIntensity = 0.2;
          m.needsUpdate = true;
          then(map);
        }),
      );
    },
    // Only what's near is worth moving. True while something still does.
    step(dt: number, p: number, everything = false) {
      let moving = jobs.length > 0;
      for (let k = 0; k < jobs.length; k++) {
        jobs[k].left -= dt;
        if (jobs[k].left <= 0) jobs.splice(k--, 1)[0].run();
      }
      const by = (stop: number) => everything || Math.abs(p - stop) < 1.2;
      all.forEach((one, i) => {
        if (by([1, 2, 3, 5, 6][i]) && one.step(dt)) moving = true;
      });
      if (by(4) && homes.step(dt)) moving = true;
      if (by(7) && wiresStep(dt)) moving = true;
      if (by(9))
        flags.forEach((flag, i) => {
          const goal = i === job ? 1 : 0;
          grow[i] ??= 0;
          grow[i] = Math.abs(goal - grow[i]) < 0.004 ? goal : grow[i] + (goal - grow[i]) * near(dt);
          if (grow[i] !== goal) moving = true;
          flag.scale.setScalar(1 + grow[i] * 0.22);
          flag.position.z = home[i] + grow[i] * 0.5;
        });
      return moving;
    },
  };
}
const near = (dt: number) => 1 - Math.exp(-dt * 11);
