import * as THREE from 'three';
import { type } from '../fonts';
import { add, box, COBALT, group, Pile, rod, screen, Spring, std, type Draw } from '../kit';
import { cityDay, type Payment } from './purse';
import type { MakeRoom } from './room';

type Does = Payment['does'];
const then: Record<Does, Does> = { 'top up': 'send', send: 'metro', metro: 'top up' };
const offers: Record<Does, string> = {
  'top up': 'Top up with PromptPay',
  send: 'Send 20 to a friend',
  metro: 'Pay 30 for the metro',
};
const told: Record<Does, string> = {
  'top up': 'Topped up 50.',
  send: 'Sent 20 to a friend.',
  metro: 'Paid 30 for the metro.',
};

// Looks like a payment code. It isn't one, so nobody can pay anything by accident.
const drawCode: Draw = (g, w, h) => {
  g.fillStyle = '#0d3f8f';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.font = `700 ${h * 0.13}px ${type.paint}`;
  g.fillText('PromptPay', w / 2, h * 0.15);
  g.fillRect(w * 0.08, h * 0.22, w * 0.84, w * 0.84);
  const cells = 21;
  const c = (w * 0.72) / cells;
  const eyes = [
    [0, 0],
    [14, 0],
    [0, 14],
  ];
  g.fillStyle = '#0b1d3f';
  for (let j = 0; j < cells; j++)
    for (let i = 0; i < cells; i++) {
      const eye = eyes.find(([x, y]) => i >= x && i < x + 7 && j >= y && j < y + 7);
      const ring = eye && Math.max(Math.abs(i - eye[0] - 3), Math.abs(j - eye[1] - 3));
      if (eye ? ring !== 2 : (i * 7 + j * 11 + ((i * j) % 5) * 3) % 13 < 6)
        g.fillRect(w * 0.14 + i * c, h * 0.22 + w * 0.06 + j * c, c + 0.5, c + 0.5);
    }
};

export const createWallet: MakeRoom = (to, { kit, calm, after, say, offer, beep }) => {
  const still = new Pile();
  still.put(kit.ply, box(2.7, 0.08, 0.85), 0, 0.86, 0.1);
  still.put(kit.cream, box(2.56, 0.8, 0.68), 0, 0.42, 0.08);
  still.put(kit.steel, box(0.34, 0.1, 0.3), -0.98, 0.95, 0.1);
  still.put(kit.dark, box(0.5, 0.12, 0.44), 0.98, 0.96, 0.14);
  still.put(kit.steel, rod(0.03, 0.2, 10), 0.98, 1.08, 0.04);
  still.done(to);

  // The wallet, standing open, with the number that matters above it
  const leather = std({ color: '#7b3f24', roughness: 0.65 });
  const wallet = group(to, 0, 0.9, 0.16);
  for (const s of [-1, 1]) {
    const flap = add(box(0.44, 0.52, 0.05), leather, wallet, s * 0.205, 0.26, 0);
    flap.rotation.y = s * -0.32;
    const note = add(box(0.36, 0.2, 0.012), kit.green, wallet, s * 0.2, 0.54, -0.04);
    note.rotation.y = s * -0.32;
  }
  let shown = '฿100';
  const board = group(to, 0, 1.86, -0.55);
  add(box(1.12, 0.62, 0.08), kit.dark, board);
  add(rod(0.02, 0.75, 8), kit.dark, board, -0.4, 0.62, 0);
  add(rod(0.02, 0.75, 8), kit.dark, board, 0.4, 0.62, 0);
  const number = screen(board, 1.02, 0.52, (g, w, h) => {
    g.fillStyle = COBALT;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = `700 ${h * 0.82}px ${type.paint}`;
    g.fillText(shown, w / 2, h * 0.8);
  });
  number.mesh.position.z = 0.045;
  const put = (n: number) => {
    shown = `฿${n}`;
    number.redraw();
  };

  // On the left a phone with the code to scan, on the right whoever gets the money
  let line = 'A friend';
  let done = false;
  const [phone, till] = [-1, 1].map((s) => {
    const head = group(to, s * 0.98, 1.3, 0.08);
    head.rotation.set(-0.16, s * -0.16, 0);
    return head;
  });
  add(box(0.5, 0.62, 0.05), kit.dark, phone, 0, 0.08, 0);
  const code = screen(phone, 0.44, 0.56, drawCode, 320);
  code.mesh.position.set(0, 0.08, 0.03);
  add(box(0.6, 0.42, 0.06), kit.dark, till);
  const face = screen(
    till,
    0.54,
    0.36,
    (g, w, h) => {
      g.fillStyle = done ? '#1f9d63' : '#ffffff';
      g.fillRect(0, 0, w, h);
      g.fillStyle = done ? '#ffffff' : '#16244a';
      g.textAlign = 'center';
      g.font = `700 ${h * 0.4}px ${type.paint}`;
      g.fillText(line, w / 2, h * 0.64);
    },
    256,
  );
  face.mesh.position.z = 0.035;
  const show = (next: string, green = false) => {
    line = next;
    done = green;
    face.redraw();
  };

  const gold = std({ color: '#f2bd36', roughness: 0.35, metalness: 0.35 });
  const coin = group(to);
  const disc = rod(0.14, 0.035, 28);
  disc.rotateX(Math.PI / 2);
  add(disc, gold, coin);
  let worth = 50;
  const mark = screen(
    coin,
    0.18,
    0.18,
    (g, w, h) => {
      g.fillStyle = '#f2bd36';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#5c3b08';
      g.textAlign = 'center';
      g.font = `700 ${h * 0.8}px ${type.paint}`;
      g.fillText(`${worth}`, w / 2, h * 0.78);
    },
    96,
  );
  mark.mesh.position.z = 0.019;
  coin.visible = false;
  const pocket = new THREE.Vector3(0, 1.42, 0.3);
  const from = new THREE.Vector3();
  const goal = new THREE.Vector3();
  const shake = new Spring(0, 260, 9);

  const day = cityDay();
  let flying = -1;
  let busy = false;

  return {
    hits: [wallet, phone, till, board],
    wall: { x: -1.02, y: 1.93, wide: 0.66 },
    act() {
      if (busy) return;
      busy = true;
      const { does, amount, balance } = day.next();
      const till = does === 'top up' ? -1 : 1;
      worth = Math.abs(amount);
      mark.redraw();
      const outside = new THREE.Vector3(till * 0.92, 1.4, 0.34);
      from.copy(amount > 0 ? outside : pocket);
      goal.copy(amount > 0 ? pocket : outside);
      flying = 0;
      beep('tick');
      if (amount < 0) put(balance);
      after(0.72, () => {
        beep('coin');
        if (amount > 0) {
          put(balance);
          shake.speed = 3;
        } else show(does === 'send' ? 'Got 20' : 'Paid', true);
        say(told[does]);
      });
      after(1.7, () => {
        busy = false;
        const next = then[does];
        offer(offers[next]);
        show(next === 'metro' ? 'Metro' : 'A friend');
      });
    },
    step(dt) {
      wallet.rotation.z = shake.step(dt) * 0.12;
      if (flying < 0) return;
      flying += dt / (calm ? 0.1 : 0.7);
      const t = Math.min(1, flying);
      coin.visible = t < 1;
      coin.position.lerpVectors(from, goal, t);
      coin.position.y += Math.sin(t * Math.PI) * 0.3;
      if (t >= 1) flying = -1;
    },
  };
};
