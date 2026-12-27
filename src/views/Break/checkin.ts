import * as THREE from 'three';
import { type } from './fonts';
import {
  add,
  bead,
  box,
  Cable,
  crate,
  group,
  paint,
  panel,
  pencil,
  rect,
  rod,
  screen,
  Spring,
  Spring3,
  THICK,
} from './kit';
import type { Bench, Hit, Machine } from './machine';
import { hitBox, jumper, LEAN, steer } from './parts';
import { createReader } from './rules';

// The check-in box: two stacked boxes, a slanted lid with a touch screen and a buzzer in it.
// Its screens, words, colours and four sounds are the ones in the code of the real box.

// https://oakar.dev
const CODE = `111111100110001111111
100000101010001000001
101110101111101011101
101110100010001011101
101110101100001011101
100000101111001000001
111111101010101111111
000000001111100000000
110100110010001110110
101000000001101110001
001100101100100000101
101100010000101011011
010110111010100101000
000000001010111100001
111111101000111011110
100000100010000110000
101110100100110011011
101110101000111010001
101110100111111010101
100000101000110000000
111111101001001010010`.split('\n');

const TEAL = '#1bb3a9';
const GREEN = '#00ae31';
const RED = '#d62021';
type Look = 'waiting' | 'thinking' | 'in' | 'already' | 'offline' | 'code' | 'signed';

export function createCheckin(bench: Bench): Machine {
  const { kit, sound, calm, narrow, damage, say, offer, saved, wait } = bench;
  const root = new THREE.Group();
  const g = group(root, narrow ? 0 : -0.5, 0, narrow ? -0.55 : 0);
  const reader = createReader(['blue']);

  const W = 3.3;
  const D = 2.5;
  const base = 0.8;
  const front = base + 0.82;
  const back = base + 1.95;
  const slope = Math.atan((back - front) / D);
  const long = D / Math.cos(slope);
  const body = group(g, 0, 0, narrow ? -1.15 : -0.6);
  const zf = D / 2;

  crate(kit, body, W - 0.24, base, D - 0.2);
  pencil(body, 'group 8', 0.3, { tilt: -0.05 }).position.set(-W / 2 + 0.4, 0.4, zf - 0.09);
  // The upper box, open at the front like the real one was
  const floor = panel(kit, body, rect(W, D));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = base;
  for (const side of [-1, 1]) {
    const wall = panel(kit, body, [
      [-D / 2, base],
      [D / 2, base],
      [D / 2, side > 0 ? back : front],
      [-D / 2, side > 0 ? front : back],
    ]);
    wall.rotation.y = (side * Math.PI) / 2;
    wall.position.x = side * (W / 2 - THICK);
    bead(kit, body, [(side * W) / 2, base, zf], [(side * W) / 2, front, zf], 0.045);
    bead(kit, body, [(side * W) / 2, base + 0.02, -zf], [(side * W) / 2, base + 0.02, zf], 0.045);
  }
  panel(kit, body, rect(W, back - base, 0, (back + base) / 2)).position.z = -zf;
  const lipBoard = panel(kit, body, rect(W - 0.14, 0.13, 0, base + 0.09));
  lipBoard.position.z = zf - THICK;
  bead(kit, body, [-W / 2, base + 0.03, zf], [W / 2, base + 0.03, zf], 0.045);

  // What's inside
  const inside = group(body, 0, base + THICK, 0.5);
  const boards = [
    [-0.45, 0.1, 1.5],
    [0.75, 0.1, 0.62],
  ];
  for (const [x, z, w] of boards) {
    add(box(w, 0.12, 0.72), kit.plain, inside, x, 0.06, z);
    const dots = paint(256, 128, (c, w2, h2) => {
      c.fillStyle = '#efeee9';
      c.fillRect(0, 0, w2, h2);
      c.fillStyle = '#8c8b86';
      for (let i = 6; i < w2; i += 12) for (let j = 8; j < h2; j += 14) c.fillRect(i, j, 4, 4);
    });
    const face = add(
      new THREE.PlaneGeometry(w - 0.04, 0.68),
      new THREE.MeshStandardMaterial({ map: dots.map, roughness: 0.7 }),
      inside,
      x,
      0.123,
      z,
    );
    face.rotation.x = -Math.PI / 2;
    face.castShadow = false;
  }
  add(box(0.6, 0.07, 0.4), kit.black, inside, 0.22, 0.17, 0.1);
  add(box(0.24, 0.05, 0.22), kit.metal, inside, 0.34, 0.22, 0.1);
  const colours = [
    '#c3252b',
    '#17171a',
    '#2456b8',
    '#2f8f46',
    '#e4c233',
    '#ecebe6',
    '#8b8d92',
    '#7a3f96',
    '#6b4226',
  ];
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    jumper(
      inside,
      [-1.1 + t * 0.55, 0.13, 0.28 - (i % 3) * 0.12],
      i % 2 ? [0.3 + t * 0.75, 0.13, 0.22 - (i % 4) * 0.1] : [-0.75 + t * 0.7, 0.34, -1.6],
      0.36 + (i % 5) * 0.07,
      colours[i % colours.length],
      0.021,
    );
  }

  // The lid, on a hinge at the back so it can be opened
  const lid = group(body, 0, back, -zf);
  const cover = panel(kit, lid, rect(W + 0.1, long + 0.08));
  cover.rotation.x = -Math.PI / 2;
  cover.position.z = long / 2;
  for (const side of [-1, 1])
    bead(kit, lid, [(side * W) / 2, 0, 0.04], [(side * W) / 2, 0, long], 0.05);
  bead(kit, lid, [-W / 2, 0, long], [W / 2, 0, long], 0.05);
  const flat = (mesh: THREE.Object3D, x: number, s: number, y = THICK + 0.012) => {
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, s);
    return mesh;
  };
  const tw = 1.76;
  const th = 1.32;
  const ts = 0.98;
  add(box(tw + 0.12, 0.05, th + 0.12), kit.black, lid, 0, THICK + 0.01, ts);
  const guides = paint(512, 400, (c, w, h) => {
    c.strokeStyle = '#6a6a70';
    c.lineWidth = 2;
    for (const [x1, y1, x2, y2] of [
      [30, 0, 34, h],
      [w - 32, 6, w - 28, h - 4],
      [0, 30, w, 27],
      [4, h - 30, w, h - 26],
    ]) {
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
    }
  });
  const lines = new THREE.Mesh(
    new THREE.PlaneGeometry(tw + 0.42, th + 0.42),
    new THREE.MeshStandardMaterial({ map: guides.map, transparent: true, depthWrite: false }),
  );
  lid.add(flat(lines, 0, ts, THICK + 0.005));

  let look: Look = 'waiting';
  const face = screen(
    lid,
    tw,
    th,
    (c, w, h) => {
      const k = w / 320;
      c.scale(k, k);
      const words = (text: string, y: number, size: number, colour = '#fff', weight = 600) => {
        c.fillStyle = colour;
        c.textAlign = 'center';
        c.font = `${weight} ${size}px ${type.text}`;
        c.fillText(text, 160, y);
      };
      const fill = (colour: string) => {
        c.fillStyle = colour;
        c.fillRect(0, 0, w, h);
      };
      const badge = (text: string, colour: string) => {
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(160, 74, 40, 0, 7);
        c.fill();
        words(text, 86, 34, colour, 800);
      };
      if (look === 'waiting') {
        fill('#101410');
        c.fillStyle = TEAL;
        c.fillRect(0, 0, 320, 40);
        words('ADORIO CHECK-IN', 28, 21, '#06201e', 800);
        c.fillStyle = '#212421';
        c.fillRect(24, 56, 272, 164);
        c.fillStyle = TEAL;
        c.beginPath();
        c.arc(160, 104, 34, 0, 7);
        c.fill();
        words('NFC', 112, 23, '#06201e', 800);
        words('Ready to Scan', 170, 26, '#fff', 700);
        words('Tap your NFC card to check in', 200, 16, '#bdbebd', 500);
      } else if (look === 'thinking') {
        fill('#101410');
        c.strokeStyle = TEAL;
        c.lineWidth = 4;
        for (const r of [30, 42]) {
          c.beginPath();
          c.arc(160, 86, r, 0, 7);
          c.stroke();
        }
        words('Processing...', 170, 28, '#fff', 700);
        words('Checking card with server', 200, 17, '#bdbebd', 500);
      } else if (look === 'in' || look === 'signed') {
        fill(GREEN);
        badge('OK', GREEN);
        words(look === 'in' ? 'CHECKED IN' : 'REGISTERED', 158, 32, '#fff', 800);
        const n = reader.here();
        words(
          look === 'in'
            ? `${n} ${n === 1 ? 'person' : 'people'} here`
            : 'Tap once more to check in',
          194,
          19,
        );
      } else if (look === 'already' || look === 'offline') {
        fill(RED);
        words('ERROR', 74, 44, '#fff', 800);
        c.fillStyle = '#fff';
        c.fillRect(22, 104, 276, 96);
        if (look === 'already') {
          words('Already checked in', 146, 25, '#8d1014', 700);
          words(`Still ${reader.here()} here`, 178, 20, '#3b3b3b', 500);
        } else {
          words('No network', 146, 27, '#8d1014', 700);
          words('Try again in a moment', 178, 19, '#3b3b3b', 500);
        }
      } else {
        fill('#fff');
        const s = 9.4;
        const x0 = 14;
        const y0 = 21;
        c.fillStyle = '#000';
        CODE.forEach((row, y) =>
          [...row].forEach((bit, x) => {
            if (bit === '1') c.fillRect(x0 + x * s, y0 + y * s, s + 0.4, s + 0.4);
          }),
        );
        c.textAlign = 'left';
        c.fillStyle = '#101410';
        c.font = `800 20px ${type.text}`;
        ['Register', 'your card'].forEach((t, i) => c.fillText(t, 222, 60 + i * 24));
        c.font = `500 14px ${type.text}`;
        ['Scan this', 'QR code', 'with your', 'phone'].forEach((t, i) =>
          c.fillText(t, 222, 124 + i * 19),
        );
      }
    },
    640,
  );
  flat(face.mesh, 0, ts, THICK + 0.04);
  const show = (next: Look) => {
    look = next;
    face.redraw();
  };

  const buzzer = group(lid, -1.28, THICK, 1.22);
  add(rod(0.2, 0.16, 28), kit.black, buzzer, 0, 0.08, 0);
  add(rod(0.045, 0.01, 12), new THREE.MeshBasicMaterial({ color: '#000' }), buzzer, 0, 0.166, 0);
  const buzz = new Spring(0, 900, 9);
  flat(pencil(lid, 'slanted', 0.25, { tilt: 0 }), 0.98, 0.42).rotation.z = 0.12;
  flat(pencil(lid, 'C² = a² + b²', 0.16, { tilt: 0, colour: '#8a8a90' }), 0.99, 0.74);

  // Where the card goes: a card and three waves, drawn on
  const signAt = 2.14;
  const waves = paint(360, 170, (c, w, h) => {
    c.strokeStyle = '#3f4046';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.ellipse(w / 2, h / 2, w / 2 - 8, h / 2 - 8, 0, 0, 7);
    c.stroke();
    c.save();
    c.translate(132, h / 2);
    c.rotate(-0.12);
    c.strokeRect(-46, -27, 78, 54);
    c.restore();
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(180, h / 2, 26 + i * 24, -0.72, 0.72);
      c.stroke();
    }
  });
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 0.57),
    new THREE.MeshStandardMaterial({ map: waves.map, transparent: true, depthWrite: false }),
  );
  sign.receiveShadow = true;
  lid.add(flat(sign, 0, signAt));

  const lidOpen = new Spring(0, 46, 9);

  // Cards
  const height = (z: number) => front + (zf + body.position.z - z) * Math.tan(slope);
  const signZ = body.position.z - zf + signAt * Math.cos(slope);
  interface Card {
    id: 'blue' | 'red';
    group: THREE.Group;
    home: [number, number, number];
    turn: number;
    at: Spring3;
    tilt: Spring;
    held: boolean;
    read: boolean;
  }
  const cardFace = (id: 'blue' | 'red') =>
    paint(400, 252, (c, w, h) => {
      c.fillStyle = id === 'blue' ? '#1c4f9c' : '#a81a20';
      c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,.94)';
      if (id === 'blue') {
        c.fillRect(0, 0, w, 58);
        c.fillStyle = '#1c4f9c';
        c.font = `700 32px ${type.text}`;
        c.fillText('Student card', 24, 41);
        c.fillStyle = '#dfe7f2';
        c.fillRect(24, 82, 104, 136);
        c.fillStyle = '#6f86a8';
        c.beginPath();
        c.arc(76, 130, 27, 0, 7);
        c.fill();
        c.beginPath();
        c.ellipse(76, 218, 45, 50, 0, Math.PI, 0);
        c.fill();
        c.fillStyle = '#fff';
        c.font = `600 24px ${type.text}`;
        c.fillText('Computer Science', 146, 122);
        c.font = `500 25px ${type.text}`;
        c.fillText('3rd year', 146, 156);
      } else {
        c.font = `700 34px ${type.text}`;
        c.fillText('Somebody', 26, 62);
        c.font = `500 25px ${type.text}`;
        c.fillText('First time here', 26, 98);
      }
    });
  const cards: Card[] = (['blue', 'red'] as const).map((id, i) => {
    const card = group(g);
    const home: [number, number, number] = narrow
      ? [-1.45 + i * 0.12, 0.03, 1.35 + i * 1.12]
      : [-1.35 + i * 1.95, 0.03, 1.75 + i * 0.12];
    add(box(1.44, 0.035, 0.9), kit.plain, card);
    const top = add(
      new THREE.PlaneGeometry(1.44, 0.9),
      new THREE.MeshStandardMaterial({ map: cardFace(id).map, roughness: 0.32 }),
      card,
      0,
      0.02,
      0,
    );
    top.rotation.x = -Math.PI / 2;
    top.castShadow = false;
    // The strap it hangs on
    const strap = add(new THREE.TorusGeometry(0.17, 0.035, 8, 22), kit.orange, card, 0.93, 0.01, 0);
    strap.rotation.x = Math.PI / 2;
    strap.scale.x = 1.35;
    card.position.set(...home);
    return {
      id,
      group: card,
      home,
      turn: i ? -0.13 : 0.16,
      at: new Spring3(new THREE.Vector3(...home), 130, 17),
      tilt: new Spring(0, 130, 16),
      held: false,
      read: false,
    };
  });

  // The WiFi, and the plug that keeps it alive
  const net = group(g, narrow ? 1.35 : 2.95, 0, narrow ? 1.25 : -0.7);
  crate(kit, net, 1.25, 0.34, 0.85);
  pencil(net, 'WiFi', 0.27).position.set(-0.5, 0.15, 0.435);
  for (const side of [-1, 1]) {
    const stick = add(rod(0.035, 0.95, 10), kit.black, net, side * 0.42, 0.78, -0.25);
    stick.rotation.z = -side * 0.16;
  }
  const lights = [0, 1, 2].map((i) =>
    add(
      new THREE.SphereGeometry(0.045, 12, 8),
      new THREE.MeshStandardMaterial({
        color: '#203024',
        emissive: '#39ff6a',
        emissiveIntensity: 2,
      }),
      net,
      -0.2 + i * 0.2,
      0.36 + THICK,
      0.18,
    ),
  );
  const socket = group(g, narrow ? 1.6 : 2.9, 0, narrow ? 3.05 : 1.75);
  crate(kit, socket, 1.05, 0.26, 0.7);
  for (const side of [-1, 1])
    add(rod(0.05, 0.02, 14), kit.black, socket, side * 0.11, 0.26 + THICK, 0);
  const plugIn = new THREE.Vector3(socket.position.x, 0.52, socket.position.z);
  const plugOut = plugIn
    .clone()
    .add(new THREE.Vector3(narrow ? -1.15 : -0.25, -0.35, narrow ? 0.1 : 1.0));
  const plug = group(g);
  add(box(0.42, 0.34, 0.34), kit.orange, plug);
  for (const side of [-1, 1]) add(rod(0.03, 0.2, 8), kit.metal, plug, side * 0.11, -0.25, 0);
  const plugAt = new Spring3(plugIn, 260, 19);
  const plugTurn = new Spring(0, 160, 13);
  const lead = new Cable(
    kit,
    g,
    net.position.clone().add(new THREE.Vector3(0.45, 0.14, 0.46)),
    plugIn.clone().add(new THREE.Vector3(0.2, 0.1, 0)),
    narrow ? 2.6 : 3.4,
    0.062,
    new THREE.Vector3(0.7, 0, 0.2),
  );
  let plugHeld = false;

  function buttons() {
    offer(
      'Tap the blue card',
      'Tap the red card',
      reader.online() ? 'Unplug the WiFi' : 'Plug it back in',
    );
  }
  function network(on: boolean) {
    plugAt.go(...((on ? plugIn : plugOut).toArray() as [number, number, number]));
    plugTurn.to = on ? 0 : 1.35;
    if (on === reader.online()) return;
    reader.network(on);
    sound.click();
    say(on ? 'Back online.' : 'No WiFi now. Try a card.');
    buttons();
  }

  let turn = 0;
  function read(card: Card) {
    const mine = ++turn;
    const later = (run: () => void, ms: number) => wait(() => mine === turn && run(), ms);
    show('thinking');
    later(() => {
      const got = reader.tap(card.id);
      buzz.speed = 9;
      if (got === 'in') {
        sound.happy();
        show('in');
        if (card.id === 'blue') damage.taps++;
        say(
          card.id === 'blue'
            ? 'You’re in. Now try to get in twice.'
            : 'The red one’s in too. Two cards, two people.',
        );
      } else if (got === 'already') {
        sound.strict();
        show('already');
        if (card.id === 'blue') damage.taps++;
        say(
          damage.taps > 3
            ? 'Tap all day if you want. You’re one person.'
            : 'It knows you. The second tap doesn’t count.',
        );
      } else if (got === 'offline') {
        sound.sad();
        show('offline');
        say('It can’t ask the server, so it won’t guess. And that’s the sad sound.');
      } else {
        sound.ping();
        show('code');
        say(
          'It’s never seen this card, so you get a code to sign up with. You could really scan it.',
        );
        later(() => {
          sound.happy();
          show('signed');
          say('Somebody signed up on their phone, and the box noticed by itself.');
          later(() => show('waiting'), 3600);
        }, 6500);
      }
      saved();
      buttons();
      if (got !== 'new') later(() => show('waiting'), 3800);
    }, 420);
  }

  function send(card: Card) {
    if (card.held || card.read) return;
    lidOpen.to = 0;
    card.read = true;
    sound.slide();
    card.at.go(0, height(signZ) + 0.62, signZ + 0.1);
    card.tilt.to = slope;
    wait(() => {
      card.at.go(0, height(signZ) + 0.14, signZ);
      wait(() => {
        sound.tok(0.5);
        read(card);
        wait(() => home(card), 620);
      }, 170);
    }, 330);
  }
  function home(card: Card) {
    card.at.go(...card.home);
    card.tilt.to = 0;
    card.read = false;
  }

  const p = new THREE.Vector3();
  const local = (at: THREE.Vector3) => g.worldToLocal(p.copy(at));
  const hits: Hit[] = [
    ...cards.map((card) => ({
      mesh: hitBox(2, 0.4, 1.15, card.group, 0.15),
      name: () => (card.id === 'blue' ? 'Tap your card' : 'Tap a card it’s never seen'),
      press: () => send(card),
      touch: 'any' as const,
      hover: (on: boolean) => {
        if (!card.held && !card.read) card.at.go(card.home[0], on ? 0.2 : 0.03, card.home[2]);
      },
      drag: (at: THREE.Vector3) => {
        lidOpen.to = 0;
        card.held = true;
        const { x, z } = local(at);
        const over = Math.abs(x) < W / 2 + 0.2;
        const tan = Math.tan(slope);
        const y = over ? steer((height(z) + 0.16) / (1 + LEAN * tan), 0.55, back + 0.3) : 0.55;
        const near = z + y * LEAN;
        card.at.go(x, y, near);
        card.tilt.to = over && near < body.position.z + zf ? slope : 0;
        const close = Math.hypot(x, near - signZ) < 0.62;
        if (close && !card.read) {
          card.read = true;
          sound.tok(0.5);
          read(card);
        } else if (!close && Math.hypot(x, near - signZ) > 1.1) card.read = false;
      },
      drop: () => {
        card.held = false;
        home(card);
      },
    })),
    {
      mesh: hitBox(0.9, 0.9, 0.9, plug),
      name: () => (reader.online() ? 'Pull it out' : 'Plug it back in'),
      press: () => network(!reader.online()),
      touch: 'any',
      drag: (at) => {
        plugHeld = true;
        const { x, z } = local(at);
        const y = 0.75;
        const near = Math.min(2.6, z + (y - 0.5) * LEAN);
        plugAt.go(x, y, near);
        plugTurn.to = 0;
        if (reader.online() && Math.hypot(x - plugIn.x, near - plugIn.z) > 0.6) {
          network(false);
          plugAt.go(x, y, near);
        }
      },
      drop: () => {
        plugHeld = false;
        const near = Math.hypot(plugAt.at.x - plugIn.x, plugAt.at.z - plugIn.z) < 0.9;
        if (near || reader.online()) network(true);
        else {
          plugAt.go(plugAt.at.x, 0.17, plugAt.at.z);
          plugTurn.to = 1.35;
        }
      },
    },
    {
      mesh: hitBox(1.1, 0.4, 0.8, socket, 0, 0.15, 0),
      name: () => (reader.online() ? 'Pull it out' : 'Plug it back in'),
      press: () => network(!reader.online()),
    },
    {
      mesh: hitBox(0.6, 0.4, 0.6, buzzer),
      name: () => 'The buzzer',
      press: () => {
        buzz.speed = 9;
        sound.ping();
      },
    },
    {
      mesh: hitBox(W, 0.2, 1.5, lid, 0, 0.05, 0.8),
      name: () => (lidOpen.to ? 'Close it' : 'Look inside'),
      press: () => {
        lidOpen.to = lidOpen.to ? 0 : 1;
        sound.slide();
        if (lidOpen.to) say('Most of these go to the touch screen. That was the hard part.');
      },
    },
  ];

  buttons();

  return {
    group: root,
    size: narrow ? [4.6, 7, 2.2] : [6.5, 5, 2.7],
    hits,
    step(dt) {
      for (const card of cards) {
        card.at.step(dt);
        card.group.position.copy(card.at.at);
        card.group.rotation.set(card.tilt.step(dt), card.tilt.value > 0.2 ? 0 : card.turn, 0);
      }
      const was = p.copy(plug.position);
      plug.position.copy(plugAt.step(dt));
      const moved = was.distanceToSquared(plug.position) > 1e-6;
      plug.rotation.z = plugTurn.step(dt);
      lead.b.copy(plug.position).add(p.set(0.16, 0.1, 0));
      lead.step(moved || plugHeld);
      const on = reader.online();
      lights.forEach((light, i) => {
        (light.material as THREE.MeshStandardMaterial).emissiveIntensity = on ? 1.6 + i * 0.3 : 0;
      });
      const shake = calm ? 0 : buzz.step(dt);
      buzzer.position.y = THICK + Math.abs(shake) * 0.12;
      lid.rotation.x = slope - Math.max(-0.02, lidOpen.step(dt)) * 1.25;
    },
    act(name) {
      if (name === 'Tap the blue card') send(cards[0]);
      else if (name === 'Tap the red card') send(cards[1]);
      else network(!reader.online());
    },
    tell(part) {
      lidOpen.to = part === 1 ? 1 : 0;
      if (part === 2 && !cards[1].read && look === 'waiting') send(cards[1]);
      if (part === 3 && look === 'waiting') {
        const mine = ++turn;
        const all: [Look, () => void][] = [
          ['in', () => sound.happy()],
          ['already', () => sound.strict()],
          ['code', () => sound.ping()],
          ['offline', () => sound.sad()],
        ];
        all.forEach(([next, play], i) =>
          wait(() => {
            if (mine !== turn) return;
            show(next);
            play();
            buzz.speed = 9;
          }, i * 1100),
        );
        wait(() => mine === turn && show('waiting'), 5200);
      }
    },
  };
}
