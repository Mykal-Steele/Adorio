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
  screen,
  Spring,
  Spring3,
  THICK,
} from './kit';
import type { Bench, Machine } from './machine';
import { carried, coin, hitBox, Throw } from './parts';
import { createPurse, FULL, TOP_UP } from './rules';

// The city wallet: a tray of 10 baht coins and the balance behind it. A phone with a QR code
// tops it up, and the coins go to a friend or to the metro.

const EACH = 10;
const SEND = 20;
const FARE = 30;
const SEATS = FULL / EACH;

// Where a coin is: in the tray, with the friend or the metro, or put away
type Where = 'tray' | 'away' | 0 | 1;

export function createWallet(bench: Bench): Machine {
  const { kit, sound, calm, narrow, say, offer, wait } = bench;
  const root = new THREE.Group();
  const g = group(root, 0, 0, narrow ? -0.35 : 0.1);
  const purse = createPurse();
  let busy = false;

  // The tray, and the balance standing up behind it
  const tray = group(g, 0, 0, narrow ? -1.5 : -1.05);
  const W = 3.3;
  crate(kit, tray, W, 0.42, 1.5, { lid: false });
  const bed = panel(kit, tray, rect(W - 0.1, 1.4));
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = 0.1;
  const back = group(tray, 0, 0.1, -0.78);
  back.rotation.x = -0.3;
  panel(kit, back, rect(W, 1.75, 0, 0.87));
  bead(kit, back, [-W / 2, 0.36, 0.08], [W / 2, 0.36, 0.08], 0.05);
  bead(kit, back, [-W / 2, 0, 0], [-W / 2, 1.75, 0], 0.03);
  bead(kit, back, [W / 2, 0, 0], [W / 2, 1.75, 0], 0.03);
  const face = screen(
    back,
    2.5,
    1.02,
    (c, w, h) => {
      c.fillStyle = '#14100e';
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.fillStyle = '#fff4e6';
      c.font = `600 ${h * 0.6}px ${type.text}`;
      c.fillText(`฿${purse.balance()}`, w / 2, h * 0.71);
    },
    640,
  );
  face.mesh.position.set(0, 1.13, THICK + 0.01);
  const jump = new Spring(1, 260, 12);

  // Two layers of ten
  const seats = Array.from(
    { length: SEATS },
    (_, i) =>
      new THREE.Vector3(
        -1.24 + (i % 5) * 0.62,
        i < 10 ? 0.24 : 0.38,
        tray.position.z + (i % 10 < 5 ? -0.27 : 0.33),
      ),
  );

  // Who gets paid
  const X = narrow ? 1.6 : 3.0;
  const shops = [
    { name: 'a friend', cost: SEND },
    { name: 'the metro', cost: FARE },
  ].map(({ name, cost }, i) => {
    const at = group(g, (i ? 1 : -1) * X, 0, narrow ? 1.75 : 0.1);
    if (!narrow) at.rotation.y = i ? -0.16 : 0.16;
    crate(kit, at, 1.55, 0.72, 1.15, { lid: false });
    const shelf = panel(kit, at, rect(1.45, 1.05));
    shelf.rotation.x = -Math.PI / 2;
    shelf.position.y = 0.42;
    pencil(at, name, 0.33, { align: 'center' }).position.set(0, 0.36, 0.585);
    return { at, cost, got: 0 };
  });

  const pal = group(shops[0].at, 0, 0.7, -0.62);
  add(new THREE.SphereGeometry(0.27, 26, 20), kit.plain, pal, 0, 0.74, 0);
  add(new THREE.CapsuleGeometry(0.3, 0.3, 8, 22), kit.orange, pal, 0, 0.18, 0).scale.z = 0.7;
  const nod = new Spring(0, 240, 9);

  // It drives to the other end of its track when somebody has paid
  const rail = group(shops[1].at, 0, 0.72, -0.62);
  add(box(1.9, 0.05, 0.3), kit.black, rail, 0, 0.02, 0);
  const train = group(rail, 0, 0.06, 0);
  add(box(0.92, 0.56, 0.34), kit.plain, train, 0, 0.32, 0);
  add(box(0.93, 0.1, 0.35), kit.orange, train, 0, 0.16, 0);
  for (let i = 0; i < 3; i++) add(box(0.18, 0.2, 0.36), kit.black, train, -0.28 + i * 0.28, 0.4, 0);
  const ride = new Spring(0, 60, 10);

  // The phone with the QR code. The pattern is only for show, a camera finds nothing in it.
  const phone = group(g, 0, 0, narrow ? 1.3 : 1.55);
  const flat = group(phone, 0, 0.2, 0);
  flat.rotation.x = -Math.PI / 2 + 0.32;
  add(box(1.12, 1.62, 0.1), kit.black, flat);
  const { map } = paint(330, 480, (c, w, h) => {
    const n = 21;
    const k = 264 / n;
    const left = (w - 264) / 2;
    const top = 98;
    const corners = [
      [0, 0],
      [n - 7, 0],
      [0, n - 7],
    ];
    const square = (colour: string, x: number, y: number, side: number) => {
      c.fillStyle = colour;
      c.fillRect(left + x * k, top + y * k, side * k + 0.5, side * k + 0.5);
    };
    c.fillStyle = '#fbfaf6';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#17386b';
    c.fillRect(0, 0, w, 74);
    c.textAlign = 'center';
    c.fillStyle = '#fff';
    c.font = `600 40px ${type.text}`;
    c.fillText('PromptPay', w / 2, 52);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        if (corners.some(([a, b]) => x >= a - 1 && x < a + 8 && y >= b - 1 && y < b + 8)) continue;
        if ((x * 7 + y * 13 + x * y * 3) % 5 < 2) square('#111', x, y, 1);
      }
    for (const [a, b] of corners) {
      square('#111', a, b, 7);
      square('#fbfaf6', a + 1, b + 1, 5);
      square('#111', a + 2, b + 2, 3);
    }
    c.fillStyle = '#111';
    c.font = `600 54px ${type.text}`;
    c.fillText(`+ ฿${TOP_UP}`, w / 2, 440);
  });
  add(
    new THREE.PlaneGeometry(1, 1.455),
    new THREE.MeshBasicMaterial({ map, toneMapped: false }),
    flat,
    0,
    0,
    0.054,
  ).castShadow = false;
  const dip = new Spring(0, 420, 18);

  // A slip for each payment while it waits for its turn
  const slips = [SEND, FARE].map((cost, i) => {
    const at = group(g);
    const words = paint(512, 190, (c, w, h) => {
      c.fillStyle = '#fbfaf6';
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.fillStyle = '#35353a';
      c.font = `120px ${type.pencil}`;
      c.fillText(`take ${cost}`, w / 2, h * 0.7);
    });
    add(box(1.5, 0.05, 0.56), kit.plain, at);
    const top = add(
      new THREE.PlaneGeometry(1.5, 0.56),
      new THREE.MeshStandardMaterial({ map: words.map, roughness: 0.7 }),
      at,
      0,
      0.027,
      0,
    );
    top.rotation.x = -Math.PI / 2;
    top.castShadow = false;
    const home = [(i ? 1 : -1) * (narrow ? 1.75 : 1.55), 0.05, narrow ? 0.2 : 0.75] as const;
    return {
      at,
      home,
      spring: new Spring3(new THREE.Vector3(...home), 150, 16),
      size: new Spring(0, 220, 17),
    };
  });

  const coins = Array.from({ length: SEATS + 14 }, (_, i) => {
    const mesh = coin(kit, g, 0.25);
    const here = i < purse.balance() / EACH;
    const lies = (seats[i] ?? seats[0]).clone();
    mesh.position.copy(lies);
    mesh.visible = here;
    const where: Where = here ? 'tray' : 'away';
    return { mesh, throw: new Throw(mesh), where: where as Where, lies, spent: 0 };
  });
  let spent = 0;
  const inTray = () => coins.filter((c) => c.where === 'tray');

  const number = () => {
    face.redraw();
    jump.speed = 5;
  };

  function give(c: (typeof coins)[number], to: 0 | 1) {
    const shop = shops[to];
    const n = shop.got++;
    c.where = to;
    c.spent = ++spent;
    c.lies
      .set(-0.42 + (n % 3) * 0.42, 0.52 + Math.floor((n % 12) / 6) * 0.13, n % 6 < 3 ? -0.2 : 0.2)
      .applyEuler(shop.at.rotation)
      .add(shop.at.position);
    c.throw.go(c.lies, 1.5, calm ? 0.01 : 0.62, () => sound.coin());
  }

  function pay(to: 0 | 1) {
    const { cost } = shops[to];
    if (!purse.pay(cost)) {
      say(`There’s only ฿${purse.balance()} left. Top it up first.`);
      sound.tok(0.6);
      return false;
    }
    // From the end of the tray, so the ones that stay don't have to move
    inTray()
      .sort((a, b) => a.lies.y - b.lies.y || a.lies.z - b.lies.z || a.lies.x - b.lies.x)
      .slice(-cost / EACH)
      .forEach((c) => give(c, to));
    number();
    wait(() => {
      if (to) ride.to = 1;
      else nod.speed = 4;
    }, 700);
    if (to) wait(() => (ride.to = 0), 2600);
    return true;
  }

  function send() {
    if (!busy && pay(0)) say(`Sent ฿${SEND} to a friend.`);
  }
  function travel() {
    if (!busy && pay(1)) say(`Paid ฿${FARE} for the metro.`);
  }

  function topUp() {
    if (busy) return;
    dip.speed = 5;
    if (!purse.topUp()) {
      say('The wallet is full. Send some of it first.');
      sound.tok(0.6);
      return;
    }
    sound.ping();
    const free = seats.filter((seat) => !inTray().some((c) => c.lies.distanceTo(seat) < 0.05));
    for (let i = 0; i < TOP_UP / EACH; i++) {
      // When none are put away, the ones spent longest ago come back
      const [c] = coins
        .filter((one) => one.where !== 'tray')
        .sort(
          (a, b) => Number(b.where === 'away') - Number(a.where === 'away') || a.spent - b.spent,
        );
      c.where = 'tray';
      c.mesh.visible = true;
      c.mesh.position.set(0, 0.35, phone.position.z);
      c.lies.copy(free[i]);
      c.throw.go(c.lies, 1.1 + i * 0.08, calm ? 0.01 : 0.5 + i * 0.07, () => sound.coin());
    }
    number();
    say(`Topped up ฿${TOP_UP} with a PromptPay QR code.`);
  }

  // Both payments arrive together, and the database takes them one after the other
  function both() {
    if (busy) return;
    while (purse.balance() < SEND + FARE) topUp();
    busy = true;
    const from = purse.balance();
    say('Two payments reach the wallet at the same moment.');
    slips.forEach((slip, i) => {
      slip.spring.set(...slip.home);
      slip.size.to = 1;
      wait(
        () => {
          slip.spring.go(i ? 0.5 : -0.5, 1.1, tray.position.z - 0.5);
          slip.size.to = 0;
          sound.slide();
        },
        1000 + i * 1300,
      );
      wait(
        () => {
          sound.stamp();
          pay(i as 0 | 1);
        },
        1300 + i * 1300,
      );
    });
    wait(() => {
      busy = false;
      say(
        `The database took them one after the other, so both count: ${from} − ${SEND} − ${FARE} = ${from - SEND - FARE}.`,
      );
    }, 3600);
  }

  offer(`Top up ฿${TOP_UP}`, `Send ฿${SEND}`, 'Pay for the metro');

  return {
    group: root,
    size: narrow ? [5.3, 6.4, 1.7] : [7.7, 5, 2],
    hits: [
      { mesh: hitBox(1.2, 0.6, 1.7, phone, 0, 0.2, 0), name: () => 'Top up', press: topUp },
      ...shops.map((shop, i) => ({
        mesh: hitBox(1.6, 1.5, 1.4, shop.at, 0, 0.7, -0.1),
        name: () => (i ? 'Pay for the metro' : `Send ฿${SEND}`),
        press: i ? travel : send,
      })),
      ...coins.map((c) => ({
        mesh: c.mesh,
        name: () => (busy || c.where !== 'tray' ? null : 'Pay with it'),
        touch: 'any' as const,
        drag(at: THREE.Vector3) {
          if (c.where === 'tray' && !c.throw.flying && !busy)
            c.mesh.position.set(...carried(g, at, 0.7));
        },
        drop() {
          if (c.where !== 'tray' || c.throw.flying || busy) return;
          const to = shops.findIndex((one) => c.mesh.position.distanceTo(one.at.position) < 1.5);
          if (to < 0) return c.throw.go(c.lies, 0.9, 0.45, () => sound.coin());
          purse.pay(EACH);
          give(c, to as 0 | 1);
          number();
          say(to ? `Paid ฿${EACH} to the metro.` : `Sent ฿${EACH} to a friend.`);
        },
        press() {
          if (c.where !== 'tray' || c.throw.flying) return;
          sound.coin();
          c.throw.go(c.lies, 0.5, 0.4);
        },
      })),
    ],
    step(dt) {
      coins.forEach((c) => c.throw.step(dt));
      const s = 1 + (jump.step(dt) - 1) * 0.35;
      face.mesh.scale.setScalar(Math.min(1.12, Math.max(0.9, s)));
      pal.rotation.x = nod.step(dt) * 0.4;
      train.position.x = -0.46 + ride.step(dt) * 0.92;
      phone.position.y = -Math.max(0, dip.step(dt)) * 0.08;
      for (const slip of slips) {
        slip.at.position.copy(slip.spring.step(dt));
        const k = slip.size.step(dt);
        slip.at.visible = k > 0.02;
        slip.at.scale.setScalar(Math.max(0.01, k));
      }
    },
    act(name) {
      if (name.startsWith('Top up')) topUp();
      else if (name.startsWith('Send')) send();
      else travel();
    },
    tell(part) {
      if (part === 2) both();
    },
  };
}
