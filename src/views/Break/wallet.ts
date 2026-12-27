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
import { button, carried, coin, hitBox, Throw } from './parts';
import { sendTwo } from './rules';

// A wallet with ten coins in it. Two payments leave at the same moment, both read the same
// number, and the number and the coins stop agreeing.

const PAY = 10;

export function createWallet(bench: Bench): Machine {
  const { kit, sound, calm, narrow, damage, say, offer, saved, wait, shake } = bench;
  const root = new THREE.Group();
  const g = group(root, 0, 0, narrow ? -0.35 : 0.1);

  let says = 100;
  let coins = 10;
  let queued = false;
  let busy = false;
  let wrong = false;

  // The wallet: a tray, and the number standing up behind it
  const purse = group(g, 0, 0, narrow ? -1.5 : -1.05);
  const W = 3.3;
  crate(kit, purse, W, 0.42, 1.5, { lid: false });
  const bed = panel(kit, purse, rect(W - 0.1, 1.4));
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = 0.1;
  const back = group(purse, 0, 0.1, -0.78);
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
      c.fillStyle = wrong ? '#ff4b3a' : '#fff4e6';
      c.font = `400 ${h * 0.86}px ${type.cut}`;
      c.fillText(String(says), w / 2, h * 0.82);
    },
    640,
  );
  face.mesh.position.set(0, 1.13, THICK + 0.01);
  const jump = new Spring(1, 260, 12);
  const label = pencil(back, 'wallet 19', 0.19, { tilt: -0.02 });
  label.position.set(-1.25, 0.46, THICK + 0.005);

  const spots = Array.from({ length: 10 }, (_, i) => {
    const x = -1.24 + (i % 5) * 0.62;
    return new THREE.Vector3(x, 0.24, purse.position.z + (i < 5 ? -0.27 : 0.33));
  });
  const money = spots.map((spot) => {
    const mesh = coin(kit, g, 0.25);
    mesh.position.copy(spot);
    return { mesh, throw: new Throw(mesh), spot, in: true };
  });

  // The two who get paid
  const X = narrow ? 1.6 : 3.0;
  const shopZ = narrow ? 1.5 : 0.1;
  const shops = ['noodles', 'the bus'].map((name, i) => {
    const at = group(g, (i ? 1 : -1) * X, 0, shopZ);
    if (!narrow) at.rotation.y = i ? -0.16 : 0.16;
    crate(kit, at, 1.55, 0.72, 1.15, { lid: false });
    const shelf = panel(kit, at, rect(1.45, 1.05));
    shelf.rotation.x = -Math.PI / 2;
    shelf.position.y = 0.42;
    pencil(at, name, 0.31, { align: 'center' }).position.set(0, 0.36, 0.585);
    return { at, got: 0 };
  });

  // What each payment works out for itself
  const notes = [0, 1].map((i) => {
    const at = group(g);
    const home: [number, number, number] = narrow
      ? [(i ? 1 : -1) * 1.17, 0.12, -0.33]
      : [(i ? 1 : -1) * 0.92, 0.05, 0.62];
    let words = '';
    const { map, redraw } = paint(512, 190, (c, w, h) => {
      c.fillStyle = '#fbfaf6';
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.fillStyle = '#35353a';
      c.font = `${words.length > 8 ? 112 : 132}px ${type.pencil}`;
      c.fillText(words, w / 2, h * 0.7);
    });
    const slip = add(box(1.7, 0.05, 0.63), kit.plain, at);
    slip.position.y = 0;
    const top = add(
      new THREE.PlaneGeometry(1.7, 0.63),
      new THREE.MeshStandardMaterial({ map, roughness: 0.7 }),
      at,
      0,
      0.027,
      0,
    );
    top.rotation.x = -Math.PI / 2;
    top.castShadow = false;
    const spring = new Spring3(new THREE.Vector3(...home), 150, 16);
    const size = new Spring(0, 220, 17);
    const tilt = new Spring(0, 150, 15);
    return {
      at,
      home,
      spring,
      size,
      tilt,
      write(text: string) {
        words = text;
        redraw();
      },
    };
  });

  // The gate that lets one payment through at a time
  const gate = group(g);
  const gw = 2.1;
  for (const side of [-1, 1]) {
    const post = panel(kit, gate, rect(0.3, 0.52, 0, 0.26));
    post.position.set((side * gw) / 2, 0, -0.03);
  }
  const beam = panel(kit, gate, rect(gw + 0.42, 0.42, 0, 0.5));
  beam.position.z = 0.03;
  pencil(gate, 'one at a time', 0.29, { align: 'center', tilt: 0.01 }).position.set(
    0.12,
    0.46,
    0.11,
  );
  const strip = add(box(0.34, 0.46, 0.03), kit.orange, gate, -gw / 2 - 0.02, 0.5, 0.1);
  strip.rotation.z = 0.08;
  const gateUp: [number, number, number] = narrow ? [0, 0, -0.4] : [0, 0, 0.12];
  const gateAway: [number, number, number] = narrow ? [0.1, 0.09, 2.75] : [2.75, 0.09, 1.75];
  const gateAt = new Spring3(new THREE.Vector3(...gateAway), 110, 13);
  const gateLie = new Spring(-Math.PI / 2, 110, 12);

  const go = button(kit, g, {
    w: narrow ? 1.05 : 2.1,
    d: 0.8,
    label: narrow ? 'pay' : 'pay both',
    size: 0.42,
  });
  go.group.position.set(narrow ? 0 : 0, 0, narrow ? 1.5 : 1.95);

  const number = (n: number, bad = false) => {
    says = n;
    wrong = bad;
    face.redraw();
    jump.speed = 5;
  };

  function buttons() {
    if (coins < 2) offer('Fill it up again');
    else offer('Send both at once', queued ? 'Take the gate away' : 'Make them take turns');
  }

  function pay(to: number) {
    const from = money.filter((m) => m.in)[to === 0 ? 0 : money.filter((m) => m.in).length - 1];
    if (!from) return;
    from.in = false;
    coins--;
    const shop = shops[to];
    const n = shop.got++;
    const land = new THREE.Vector3(-0.42 + (n % 3) * 0.42, 0.52, -0.2 + Math.floor(n / 3) * 0.4)
      .applyEuler(shop.at.rotation)
      .add(shop.at.position);
    lies.set(from.mesh, land.clone());
    from.throw.go(land, 1.5, calm ? 0.01 : 0.62, () => sound.coin());
  }

  // Back to where it was: its place in the wallet, or the shop it was paid to
  const lies = new Map<THREE.Object3D, THREE.Vector3>();

  const slam = (i: number) => {
    const note = notes[i];
    note.spring.go(i ? 0.55 : -0.55, 1.15, purse.position.z - 0.55);
    note.tilt.to = 1.2;
    note.size.to = 0;
  };
  const lay = (i: number, text: string) => {
    const note = notes[i];
    note.spring.set(...note.home);
    note.tilt.set(0);
    note.size.to = 1;
    note.write(text);
  };

  function send() {
    if (busy) return;
    const result = sendTwo(says, PAY, queued);
    if (!result || coins < 2) {
      say('There aren’t two payments left in there.');
      sound.tok(0.6);
      buttons();
      return;
    }
    busy = true;
    go.tap();
    sound.click();
    const before = says;
    if (queued) {
      say('The first one goes through. The second one waits.');
      const one = (i: number, at: number) => {
        wait(() => {
          lay(i, `take ${PAY} off`);
          sound.slide();
        }, at);
        wait(() => slam(i), at + 750);
        wait(() => {
          sound.stamp();
          number(before - PAY * (i + 1));
          pay(i);
        }, at + 980);
      };
      one(0, 100);
      one(1, 1500);
      wait(() => {
        busy = false;
        say(`${result.after} on the screen, ${coins} coins in the tray. That’s how it should be.`);
        buttons();
      }, 3300);
      return;
    }
    say('Both of them look at the wallet…');
    notes.forEach((_, i) => {
      lay(i, `it says ${before}`);
      wait(() => lay(i, `${before} − ${PAY} = ${before - PAY}`), 1150);
      wait(() => slam(i), 2300);
      wait(
        () => {
          sound.stamp();
          number(result.after, true);
          pay(i);
        },
        2540 + i * 140,
      );
    });
    sound.slide();
    wait(() => {
      busy = false;
      shake(0.25);
      damage.fake += result.wrongBy;
      saved();
      say(
        `The screen says ${result.after}. The tray says ${coins * PAY}. Both shops got paid, and you made ฿${says - coins * PAY} out of nothing.`,
      );
      buttons();
    }, 3500);
  }

  function fill() {
    coins = 10;
    shops.forEach((shop) => (shop.got = 0));
    money.forEach((m) => {
      if (m.in) return;
      m.in = true;
      m.throw.go(m.spot, 1.2, calm ? 0.01 : 0.55);
    });
    sound.coin();
    number(100);
  }

  function turns(on: boolean) {
    if (busy || on === queued) return;
    queued = on;
    gateAt.go(...(on ? gateUp : gateAway));
    gateLie.to = on ? 0 : -Math.PI / 2;
    wait(() => {
      sound.clack(0.7);
      shake(0.2);
    }, 380);
    fill();
    say(
      on
        ? 'Filled up again, and now the database takes them one after the other. Send two.'
        : 'Gate’s gone, wallet’s full. Good luck.',
    );
    buttons();
  }

  buttons();
  gate.position.set(...gateAway);

  return {
    group: root,
    size: narrow ? [5.3, 6.2, 1.7] : [7.7, 5, 2],
    hits: [
      { mesh: go.mesh, name: () => 'Pay both', press: send },
      {
        mesh: hitBox(gw + 0.7, 1.4, 0.7, gate, 0, 0.4, 0),
        name: () => (queued ? 'Take it away' : 'Put it in front of the wallet'),
        press: () => turns(!queued),
        touch: 'any',
        drag(at) {
          if (busy) return;
          const [x, y, z] = carried(g, at, 0.3);
          gateAt.go(x, y, z);
          gateLie.to = Math.hypot(x - gateUp[0], z - gateUp[2]) < 1.3 ? 0 : -Math.PI / 2;
        },
        drop() {
          if (busy) return;
          const { x, z } = gateAt.at;
          const there = Math.hypot(x - gateUp[0], z - gateUp[2]) < 1.3;
          if (there !== queued) return turns(there);
          gateAt.go(...(queued ? gateUp : gateAway));
          gateLie.to = queued ? 0 : -Math.PI / 2;
        },
      },
      ...money.map((m) => ({
        mesh: m.mesh,
        name: () => (busy ? null : 'Take one'),
        touch: 'any' as const,
        drag(at: THREE.Vector3) {
          if (!m.throw.flying && !busy) m.mesh.position.set(...carried(g, at, 0.7));
        },
        drop() {
          if (m.throw.flying || busy) return;
          const shop = shops.find((one) => m.mesh.position.distanceTo(one.at.position) < 1.4);
          say(
            shop
              ? 'That’s cash. In here it only counts when the wallet knows about it.'
              : 'Put it back, that’s somebody’s lunch.',
          );
          m.throw.go(m.in ? m.spot : (lies.get(m.mesh) ?? m.spot), 0.9, 0.45, () => sound.coin());
        },
        press: () => {
          if (m.throw.flying) return;
          sound.coin();
          m.throw.go(m.mesh.position.clone(), 0.5, 0.4);
        },
      })),
    ],
    step(dt) {
      go.step(dt);
      money.forEach((m) => m.throw.step(dt));
      const s = 1 + (jump.step(dt) - 1) * 0.35;
      face.mesh.scale.setScalar(Math.min(1.12, Math.max(0.9, s)));
      for (const note of notes) {
        note.at.position.copy(note.spring.step(dt));
        note.at.rotation.x = note.tilt.step(dt);
        const k = note.size.step(dt);
        note.at.visible = k > 0.02;
        note.at.scale.setScalar(Math.max(0.01, k));
      }
      gate.position.copy(gateAt.step(dt));
      gate.rotation.x = gateLie.step(dt);
    },
    act(name) {
      if (name === 'Send both at once') send();
      else if (name === 'Fill it up again') {
        fill();
        say('Full again. Ten coins, and it says 100.');
        buttons();
      } else turns(!queued);
    },
    tell(part) {
      if (part === 0 && !busy && !queued && coins === 10) send();
      if (part === 1 && !queued) turns(true);
    },
  };
}
