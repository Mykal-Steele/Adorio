import * as THREE from 'three';
import { createAnt } from './ant';
import type { createBox } from './box';
import { asked } from './content';
import { type } from './fonts';
import { add, box, ease, group, paint, part, rod, Spring, std, type Draw } from './kit';
import { DEEP, FLOOR, lid, parts, SLOPE, THICK, type Plan } from './place';
import type { Noise } from './sound';
import { Walker } from './walk';

// What you can set off at each stop, and everything that's written on things.

export interface Tools {
  calm: boolean;
  say(i: number, text: string): void;
  offer(i: number, name: string): void;
  beep(kind: Noise): void;
}
interface Thing {
  act(): void;
  step(dt: number): void;
  // Pressing one of these is the same as the button
  hits: THREE.Object3D[];
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const top = FLOOR + THICK / 2;
const back = -DEEP / 2 + THICK / 2;
const board = top + 0.86;
const INK = '#17181b';
const PAPER = '#fbf8ee';
const RED = '#d8232c';

const X = v(1, 0, 0);
const FAR = v(0, 0, -1);
const UPHILL = v(-Math.cos(SLOPE), Math.sin(SLOPE), 0);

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
  { world }: Plan,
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
    add(box(5.4, 0.08, 8.5), plain('#1d50c9', 0.3), card);
    sheet(card, 8.5, 5.4, v(0, 0.04, 0), FAR, v(-1, 0, 0), (g, w, h) => {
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
    const gone = v(16, 0, 10);
    const over = v(6.6, 0, 2.4);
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
      },
    };
  })();

  // The city wallet: two payments at once, and the card reader takes them one by one
  const wallet = ((): Thing => {
    let left = 150;
    const under = -THICK / 2;
    const read = sheet(
      scene,
      3.1,
      1.25,
      lid(2, under, 2.4),
      v(-1, 0, 0).applyAxisAngle(v(0, 0, 1), -SLOPE),
      FAR,
      (g, w, h) => {
        g.fillStyle = PAPER;
        g.fillRect(0, 0, w, h);
        words(g, `฿${left}`, w / 2, 0.98, 1.05, { align: 'center' });
      },
    );
    const gold = plain('#e2ab28', 0.3);
    const coin = (to: THREE.Object3D) => {
      const c = group(to);
      add(rod(0.42, 0.1, 32), gold, c);
      add(new THREE.TorusGeometry(0.34, 0.025, 6, 32).rotateX(Math.PI / 2), gold, c, 0, 0.05);
      return c;
    };
    const slot = lid(6.2, under - 0.24, 2.4);
    const starts = [lid(1.6, under, 8.6), lid(10.6, under, 8.8)];
    const paid = [20, 30];
    const carriers = starts.map((from) => {
      const ant = createAnt(scene, world, 0.72);
      const load = coin(ant.body);
      load.position.set(0.55, 0.24, 0);
      load.rotation.z = 0.5;
      const walker = new Walker(world, from, 0.3 * 0.72);
      ant.set({ at: walker.at, up: walker.up, head: walker.head }, 0, true);
      return { ant, load, walker, from, to: from as THREE.Vector3 | null };
    });
    let busy = false;
    let turn = 0;
    const waits = [lid(5.1, under - 0.24, 4.1), lid(8.4, under, 4.9)];
    return {
      hits: [read.mesh],
      act() {
        if (busy) return;
        busy = true;
        turn = 0;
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
        void turn;
      },
      step(dt) {
        for (const c of carriers) {
          if (c.to && c.walker.at.distanceTo(c.to) > 0.6) {
            let far = Math.min(0.5, dt * 4.4);
            while (far > 0) {
              c.walker.toward(c.to, Math.min(0.1, far));
              far -= 0.1;
            }
          }
          c.ant.set({ at: c.walker.at, up: c.walker.up, head: c.walker.head }, dt);
        }
      },
    };
  })();

  // The class bot: a memory card with the lectures on it, and a sheet of pieces from them
  const bot = ((): Thing => {
    // How far the ring around the answer is drawn, from 0 to 1
    let ring = 0;
    let asking = false;
    const under = -THICK / 2;
    const slotDark = plain('#1d1e22');
    const card = add(box(1.1, 0.1, 1.9), slotDark, things.lid, -4.4, under - 0.42, -5.2);
    card.receiveShadow = true;
    const right = v(-Math.cos(SLOPE), Math.sin(SLOPE), 0);
    sheet(scene, 1.05, 0.95, lid(-4.4, under - 0.48, -5.5), right, FAR, (g, w, h) => {
      g.fillStyle = PAPER;
      g.fillRect(0, 0, w, h);
      words(g, '183', w / 2, 0.5, 0.5, { align: 'center' });
      words(g, 'hours', w / 2, 0.82, 0.32, { align: 'center' });
    });
    const paper = sheet(scene, 3.4, 3.9, lid(1.9, under, -3.6), right, FAR, (g, wide, high) => {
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
      hits: [paper.mesh, card],
      act() {
        ring = 0;
        asking = true;
        paper.redraw();
        say(2, asked.says);
        beep('tick');
      },
      step(dt) {
        if (!asking) return;
        ring = Math.min(1, ring + dt * 2.5);
        asking = ring < 1;
        paper.redraw();
      },
    };
  })();

  // Where this site runs
  const homes = (() => {
    let at = 4;
    const Z = (i: number) => 5.5 - i * 1.35;
    hosts.forEach((name, i) =>
      sheet(scene, 2.75, 0.92, v(-3.05, board, Z(i)), X, FAR, (g, w, h) => {
        g.fillStyle = PAPER;
        g.fillRect(0, 0, w, h);
        words(g, name, 0.86, 0.6, 0.33);
      }),
    );
    const plug = group(scene);
    add(box(0.62, 0.5, 0.8), plain('#1d50c9', 0.35), plug, 0, 0.3);
    const led = lit('#35ff7a');
    led.emissiveIntensity = 2.4;
    add(new THREE.SphereGeometry(0.13, 16, 12), led, plug, 0, 0.58, 0.12).castShadow = false;
    const pin = plain('#d9a441', 0.3);
    for (const x of [-0.18, 0.18]) add(rod(0.04, 0.3, 8), pin, plug, x, 0);
    const z = new Spring(Z(at), 70, 13);
    const put = (i: number) => {
      at = i;
      z.to = Z(i);
      beep('tick');
      after(0.45, () => beep('thud'));
    };
    return {
      hits: [plug],
      put,
      act: () => put((at + 1) % hosts.length),
      at: () => at,
      step(dt: number) {
        z.step(dt);
        const off = Math.abs(z.to - z.value);
        plug.position.set(-4.02, board + Math.min(1.1, off * 0.9), z.value);
        led.emissiveIntensity = off < 0.1 ? 2.4 : 0;
      },
    };
  })();

  // The server that sleeps
  const sleeper = ((): Thing => {
    const led = lit('#ff3b1f');
    add(new THREE.SphereGeometry(0.17, 18, 12), led, scene, 1.85, top + 2.14, 2.05).castShadow =
      false;
    const glow = new THREE.PointLight('#ff5a35', 0, 7, 1.7);
    glow.position.set(1.85, top + 3, 2.2);
    scene.add(glow);
    const tag = sheet(scene, 2.5, 1.5, v(1, top + 2.08, 5.95), X, FAR, (g, w, h) => {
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
      hits: [tag.mesh],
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
      },
    };
  })();

  // Two clocks made of small lamps, and some parts for pieces
  const chess = ((): Thing => {
    const N = 10;
    const mine = lit('#ffb21f');
    const row = (x: number, colour: string) =>
      Array.from({ length: N }, (_, i) => {
        const m = lit(colour);
        const z = 5.9 - i * 0.38;
        const lamp = add(
          new THREE.CapsuleGeometry(0.125, 0.12, 6, 14),
          m,
          scene,
          x,
          board + 0.22,
          z,
        );
        lamp.castShadow = true;
        return m;
      });
    void mine;
    const rows = [row(3.1, '#ffb21f'), row(5.5, '#35c8ff')];
    ['CogniMax', 'Stockfish'].forEach((name, i) =>
      sheet(scene, 1.9, 0.5, v(3.35 + i * 1.95, board, 6.42), X, FAR, (g, w, h) => {
        g.fillStyle = PAPER;
        g.fillRect(0, 0, w, h);
        words(g, name, w / 2, 0.36, 0.36, { align: 'center' });
      }),
    );
    // Capacitors and buttons, big and small, two sides
    const sides = [plain('#f3efe4', 0.35), plain('#1c1d22', 0.3)];
    const steel = std({ color: '#c3c6c9', metalness: 0.8, roughness: 0.3 });
    const piece = (side: number, x: number, z: number, r: number, h: number) => {
      const p = group(scene, x, board, z);
      add(rod(r, h, 26), sides[side], p, 0, h / 2);
      add(rod(r * 0.86, 0.03, 26), steel, p, 0, h + 0.01);
    };
    for (let i = 0; i < 4; i++) {
      const x = 3.72 + i * 0.4;
      piece(0, x, 5.7, 0.13, [0.7, 0.95, 0.8, 0.6][i]);
      piece(0, x, 5.2, 0.1, 0.32);
      piece(1, x, 3.3, 0.1, 0.32);
      piece(1, x, 2.8, 0.13, [0.6, 0.8, 0.95, 0.7][i]);
    }
    let time = -1;
    let done = false;
    return {
      hits: [],
      act() {
        if (time >= 0 && time < 4.4) return;
        time = 0;
        done = false;
        beep('tick');
        say(4, 'Stockfish is already done. CogniMax is still thinking.');
      },
      step(dt) {
        if (time < 0) return;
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
      },
    };
  })();

  // Skills: the wires, one lit at a time
  const bows = things.strands.filter((s) => s.name !== 'power');
  let chosen = -1;
  const light = (i: number) => {
    chosen = i < 0 ? -1 : (i * 3) % 10;
  };
  const heat = bows.map(() => 0);
  for (const s of bows) s.material.emissive.set(s.colour === '#1b1c20' ? '#5a6cff' : s.colour);
  const rainbow = things.strands.filter((s) => s.name.startsWith('rainbow'));

  // Everything else, in pencil on the back wall
  let picked = -1;
  const wall = { names: [] as string[] };
  const list = sheet(
    scene,
    10.6,
    6.6,
    v(0.4, 16.3, back),
    X,
    v(0, 1, 0),
    (g) => {
      wall.names.forEach((name, i) => {
        const [x, y] = [0.4 + (i % 2) * 5.3, 0.95 + Math.floor(i / 2) * 1.08];
        words(g, name, x, y, 0.98, { ...pencil, colour: i === picked ? '#0d2fa8' : '#30323b' });
        if (i !== picked) return;
        g.strokeStyle = '#0d2fa8';
        g.lineWidth = 0.06;
        g.beginPath();
        g.moveTo(x - 0.1, y + 0.2);
        g.lineTo(x + name.length * 0.42, y + 0.12);
        g.stroke();
      });
    },
    true,
  );

  // Tape on the cable downstairs, one for each job. The one you read about stands up.
  const flags: THREE.Group[] = [];
  const grow: number[] = [];
  const home: number[] = [];
  let job = 0;
  const tape = (names: string[]) => {
    const cable = things.strands.find((s) => s.name === 'power')!.points;
    names.forEach((name, i) => {
      const p = cable[24 + i * 5];
      const wide = 0.7 + name.length * 0.33;
      const flag = group(scene, p.x, p.y + 0.24, p.z);
      flag.rotation.set(-0.3, -0.06 + (i % 2) * 0.12, 0);
      flags.push(flag);
      home.push(p.z);
      const s = sheet(flag, wide, 1, v(0, 0.5, 0), X, v(0, 1, 0), (g, w, h) => {
        g.fillStyle = ['#ffd23c', '#fbf8ee'][i % 2];
        g.fillRect(0, 0, w, h);
        words(g, name, w / 2, 0.71, 0.62, { align: 'center' });
      });
      s.material.side = THREE.DoubleSide;
    });
  };

  // The certificates, lower down
  const papers: THREE.Mesh[] = [];
  const pin = (sources: { src: string; wide: number; high: number }[]) =>
    sources.forEach(({ wide, high }, i) => {
      const k = Math.sqrt(6.2 / (wide * high));
      const [w, h] = [wide * k, high * k];
      const m = new THREE.MeshStandardMaterial({ color: '#efece2', roughness: 0.7 });
      const x = i < 4 ? -4.8 + i * 3.25 : -3.2 + (i - 4) * 3.25;
      const y = i < 4 ? 7.6 : 4.4;
      const mesh = add(new THREE.PlaneGeometry(w, h), m, scene, x, y, back + 0.03);
      mesh.rotation.z = Math.sin(i * 5.3) * 0.035;
      papers.push(mesh);
      const p = add(new THREE.SphereGeometry(0.12, 14, 10), plain(RED, 0.25), scene);
      p.position.set(x, y + h / 2 - 0.2, back + 0.1);
    });

  // On the table outside
  const mail = sheet(scene, 10.6, 5.6, v(4.4, 0.06, 17.4), X, FAR, (g, w, h) => {
    g.fillStyle = PAPER;
    g.fillRect(0, 0, w, h);
    words(g, 'Oakar Oo', 0.7, 1.75, 1.35, { weight: 800 });
    words(g, 'me@oakar.dev', 0.7, 3.3, 1.15);
    words(g, 'internship from June 2027', 0.72, 4.65, 0.82, pencil);
  });
  mail.mesh.rotateZ(0.07);
  const block = add(box(10.6, 0.05, 5.6), plain(PAPER, 0.8), scene, 4.4, 0.03, 17.4);
  block.rotation.y = 0.07;

  const all: Thing[] = [checkin, wallet, bot, sleeper, chess];
  return {
    all,
    homes,
    light,
    papers,
    mail: mail.mesh,
    list: list.mesh,
    fill(names: string[], jobsNames: string[], sources: Parameters<typeof pin>[0]) {
      wall.names = names;
      list.redraw();
      tape(jobsNames);
      pin(sources);
    },
    pick(i: number) {
      if (i === picked) return;
      picked = i;
      list.redraw();
    },
    job: (i: number) => void (job = i),
    load(sources: { src: string }[], gone: () => boolean) {
      sources.forEach(({ src }, i) =>
        new THREE.TextureLoader().load(src, (map) => {
          if (gone()) return map.dispose();
          map.colorSpace = THREE.SRGBColorSpace;
          map.anisotropy = 8;
          const m = papers[i].material as THREE.MeshStandardMaterial;
          m.map = map;
          m.color.set('#ffffff');
          // They hang in the shade, and they still have to be read
          m.emissive.set('#ffffff');
          m.emissiveMap = map;
          m.emissiveIntensity = 0.38;
          m.needsUpdate = true;
        }),
      );
    },
    // Only what's near is worth moving
    step(dt: number, p: number) {
      for (let k = 0; k < jobs.length; k++) {
        jobs[k].left -= dt;
        if (jobs[k].left <= 0) jobs.splice(k--, 1)[0].run();
      }
      all.forEach((one, i) => {
        const stop = [1, 2, 3, 5, 6][i];
        if (Math.abs(p - stop) < 1.2) one.step(dt);
      });
      if (Math.abs(p - 4) < 1.2) homes.step(dt);
      if (Math.abs(p - 9) < 1.2)
        flags.forEach((flag, i) => {
          grow[i] ??= 0;
          grow[i] += ((i === job ? 1 : 0) - grow[i]) * (1 - Math.exp(-dt * 10));
          flag.scale.setScalar(1 + grow[i] * 0.3);
          flag.position.z = home[i] + grow[i] * 0.9;
        });
      rainbow.forEach((s, i) => {
        heat[i] += ((i === chosen ? 1 : 0) - heat[i]) * (1 - Math.exp(-dt * 9));
        s.material.emissiveIntensity = heat[i] * 1.5;
      });
      void part;
    },
  };
}
