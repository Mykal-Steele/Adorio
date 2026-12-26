import * as THREE from 'three';
import { type } from '../fonts';
import { add, box, COBALT, group, Pile, rod, screen, Spring, std } from '../kit';
import type { MakeRoom } from './room';

// One wallet between two tills. Both tills charge it in the same moment.
export const createWallet: MakeRoom = (to, { kit, calm, after, say, offer, beep }) => {
  const still = new Pile();
  still.put(kit.ply, box(2.7, 0.08, 0.85), 0, 0.86, 0.1);
  still.put(kit.cream, box(2.56, 0.8, 0.68), 0, 0.42, 0.08);
  for (const x of [-0.98, 0.98]) {
    still.put(kit.dark, box(0.5, 0.12, 0.44), x, 0.96, 0.14);
    still.put(kit.steel, rod(0.03, 0.2, 10), x, 1.08, 0.04);
  }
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
  let shown = '100';
  let tone = COBALT;
  const board = group(to, 0, 1.86, -0.55);
  add(box(1.12, 0.62, 0.08), kit.dark, board);
  add(rod(0.02, 0.75, 8), kit.dark, board, -0.4, 0.62, 0);
  add(rod(0.02, 0.75, 8), kit.dark, board, 0.4, 0.62, 0);
  const number = screen(board, 1.02, 0.52, (g, w, h) => {
    g.fillStyle = tone;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = `700 ${h * 0.82}px ${type.paint}`;
    g.fillText(shown, w / 2, h * 0.8);
  });
  number.mesh.position.z = 0.045;
  const put = (n: number, colour = COBALT) => {
    shown = String(n);
    tone = colour;
    number.redraw();
  };

  const tills = [-1, 1].map((s) => {
    const head = group(to, s * 0.98, 1.3, 0.08);
    head.rotation.set(-0.16, s * -0.16, 0);
    add(box(0.6, 0.42, 0.06), kit.dark, head);
    let line = 'Pay 10';
    const face = screen(
      head,
      0.54,
      0.36,
      (g, w, h) => {
        g.fillStyle = line === 'Paid' ? '#1f9d63' : '#ffffff';
        g.fillRect(0, 0, w, h);
        g.fillStyle = line === 'Paid' ? '#ffffff' : '#16244a';
        g.textAlign = 'center';
        g.font = `700 ${h * 0.4}px ${type.paint}`;
        g.fillText(line, w / 2, h * 0.64);
      },
      256,
    );
    face.mesh.position.z = 0.035;
    return {
      head,
      set(next: string) {
        line = next;
        face.redraw();
      },
    };
  });

  // The two payments, as coins that say 10
  const gold = std({ color: '#f2bd36', roughness: 0.35, metalness: 0.35 });
  const coins = [-1, 1].map((s) => {
    const coin = group(to);
    const disc = rod(0.14, 0.035, 28);
    disc.rotateX(Math.PI / 2);
    add(disc, gold, coin);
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
        g.fillText('10', w / 2, h * 0.78);
      },
      96,
    );
    mark.mesh.position.z = 0.019;
    coin.visible = false;
    return { coin, s, t: -1, lost: false, wait: 0 };
  });
  const from = new THREE.Vector3();
  const mouth = new THREE.Vector3(0, 1.42, 0.3);
  const shake = new Spring(0, 260, 9);

  let busy = false;
  let fixed = false;
  const drop = (coin: (typeof coins)[number], lost: boolean, wait: number) => {
    Object.assign(coin, { t: 0, lost, wait });
    coin.coin.visible = false;
  };

  return {
    hits: [wallet, tills[0].head, tills[1].head, board],
    wall: { x: -1.02, y: 1.93, wide: 0.66 },
    act() {
      if (busy) return;
      busy = true;
      put(100);
      tills.forEach((t) => t.set('Pay 10'));
      after(0.25, () => tills.forEach((t) => t.set('Paid')));
      beep('tick');
      drop(coins[0], false, 0);
      drop(coins[1], !fixed, fixed ? 0.75 : 0);
      say(fixed ? 'Both pay at once, but they wait in line.' : 'Both tills saw 100.');
      after(0.72, () => {
        put(90);
        beep('coin');
        shake.speed = 3;
      });
      after(fixed ? 1.47 : 1.5, () => {
        if (fixed) {
          put(80, '#1f9d63');
          beep('coin');
          shake.speed = 3;
          say('100, 90, 80. Nothing got lost.');
        } else {
          put(90, '#e2371f');
          say('Still 90. One payment’s on the floor.');
        }
      });
      after(3.6, () => {
        fixed = !fixed;
        busy = false;
        offer(fixed ? 'Now with the fix' : 'Pay twice at once');
      });
    },
    step(dt) {
      wallet.rotation.z = shake.step(dt) * 0.12;
      for (const c of coins) {
        if (c.t < 0) continue;
        c.wait -= dt;
        if (c.wait > 0) continue;
        c.t += dt / (calm ? 0.1 : 0.7);
        from.set(c.s * 0.8, 1.35, 0.3);
        const t = Math.min(1, c.t);
        c.coin.visible = true;
        c.coin.position.lerpVectors(from, mouth, t);
        c.coin.position.y += Math.sin(t * Math.PI) * 0.3;
        c.coin.rotation.set(0, 0, 0);
        if (c.t <= 1) continue;
        if (!c.lost) {
          c.coin.visible = false;
          c.t = -1;
          continue;
        }
        // Bounces off the wallet, over the edge, and rolls out onto the ramp
        const f = Math.min(2.2, (c.t - 1) * 0.72);
        const fall = 1.42 + 1.1 * f - 4.6 * f * f;
        const low = f > 1.2 ? 0.06 : 0.15 - Math.max(0, f - 0.75) * 0.2;
        const hop =
          f > 0.65 ? Math.max(0, Math.sin((f - 0.65) * 9)) * 0.1 * Math.max(0, 1.4 - f) : 0;
        c.coin.position.set(
          0.05 + f * 0.58,
          Math.max(low, fall) + hop,
          0.3 + Math.min(f, 1.25) * 0.86,
        );
        // Spins as it falls, then lies down with the 10 up
        c.coin.rotation.set(
          -1.25 * Math.min(1, Math.max(0, f - 0.75) * 2.2),
          0,
          (f / 2.2) * Math.PI * 4,
        );
      }
    },
  };
};
