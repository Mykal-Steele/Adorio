import * as THREE from 'three';
import { type } from '../fonts';
import { add, box, COBALT, decal, group, Pile, rod, screen, Spring, std } from '../kit';
import type { MakeRoom } from './room';

type State = 'wait' | 'in' | 'new';
const GREEN = '#1f9d63';

// A desk outside a classroom. The box from the hackathon, two student cards and the door.
export const createCheckin: MakeRoom = (to, { kit, calm, after, say, offer, beep }) => {
  const still = new Pile();
  // Desk
  still.put(kit.ply, box(1.75, 0.07, 0.9), -0.52, 0.86, 0.15);
  for (const x of [-1.32, 0.28])
    for (const z of [-0.22, 0.52]) still.put(kit.steel, rod(0.026, 0.83, 10), x, 0.42, z);
  // Door frame in the back wall
  still.put(kit.wood, box(0.09, 2.16, 0.12), 0.36, 1.08, -1.24);
  still.put(kit.wood, box(0.09, 2.16, 0.12), 1.38, 1.08, -1.24);
  still.put(kit.wood, box(1.11, 0.1, 0.12), 0.87, 2.16, -1.24);
  // The box: white fluted plastic, a slanted lid, glue on the edges
  const shape = new THREE.Shape();
  shape.moveTo(-0.38, 0);
  shape.lineTo(0.4, 0);
  shape.lineTo(0.4, 0.22);
  shape.lineTo(-0.38, 0.62);
  const body = new THREE.ExtrudeGeometry(shape, {
    depth: 1,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 1,
  });
  body.rotateY(-Math.PI / 2);
  still.put(kit.white, body, -0.3, 0.91, 0.12);
  still.done(to);

  // Through the door: a bright classroom
  const beyond = screen(
    to,
    0.94,
    2.08,
    (g, w, h) => {
      g.fillStyle = '#fff3d0';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2f6b57';
      g.fillRect(w * 0.12, h * 0.16, w * 0.9, h * 0.27);
      g.strokeStyle = 'rgba(255,255,255,.8)';
      g.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(w * 0.2, h * (0.22 + i * 0.065));
        g.lineTo(w * (0.7 - i * 0.12), h * (0.22 + i * 0.065));
        g.stroke();
      }
      g.fillStyle = '#c9985a';
      for (let i = 0; i < 3; i++) {
        g.fillRect(w * 0.08, h * (0.6 + i * 0.13), w * 0.84, h * 0.035);
        g.fillRect(w * 0.16, h * (0.62 + i * 0.13), 6, h * 0.09);
        g.fillRect(w * 0.82, h * (0.62 + i * 0.13), 6, h * 0.09);
      }
    },
    256,
  );
  beyond.mesh.position.set(0.87, 1.05, -1.27);
  const hinge = group(to, 0.42, 0.02, -1.2);
  add(box(0.91, 2.06, 0.055), std({ color: COBALT, roughness: 0.55 }), hinge, 0.455, 1.03, 0);
  add(box(0.3, 0.62, 0.06), kit.cream, hinge, 0.62, 1.5, 0.004);
  add(new THREE.SphereGeometry(0.045, 14, 10), kit.steel, hinge, 0.82, 0.98, 0.07);
  const door = new Spring(0, 60, 9);

  // Its screen, lying in the slanted lid
  let state: State = 'wait';
  const lid = group(to, -0.8, 1.345, 0.13);
  lid.rotation.x = Math.atan2(0.78, 0.4) - Math.PI / 2;
  add(box(0.72, 0.5, 0.03), kit.dark, lid, 0, 0, 0.0);
  const face = screen(lid, 0.66, 0.44, (g, w, h) => {
    g.textAlign = 'center';
    g.fillStyle = state === 'in' ? GREEN : state === 'new' ? '#ffffff' : '#16244a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = state === 'new' ? '#16244a' : '#ffffff';
    if (state === 'wait') {
      g.font = `700 ${h * 0.24}px ${type.paint}`;
      g.fillText('Tap your card', w / 2, h * 0.44);
      g.strokeStyle = '#ffffff';
      g.lineWidth = 9;
      for (const r of [0.07, 0.13, 0.19]) {
        g.beginPath();
        g.arc(w / 2, h * 0.86, h * r, Math.PI * 1.2, Math.PI * 1.8);
        g.stroke();
      }
    } else if (state === 'in') {
      g.lineWidth = 26;
      g.lineCap = 'round';
      g.strokeStyle = '#ffffff';
      g.beginPath();
      g.moveTo(w * 0.37, h * 0.36);
      g.lineTo(w * 0.47, h * 0.52);
      g.lineTo(w * 0.65, h * 0.18);
      g.stroke();
      g.font = `700 ${h * 0.22}px ${type.paint}`;
      g.fillText('You’re in', w / 2, h * 0.86);
    } else {
      // Looks like a code, isn't one
      const n = 13;
      const u = (h * 0.8) / n;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const corner = (x < 4 || x > 8) && (y < 4 || (y > 8 && x < 4));
          const cx = x > 8 ? x - 9 : x;
          const cy = y > 8 ? y - 9 : y;
          const on = corner
            ? !(cx === 1 && cy > 0 && cy < 3) && !(cy === 1 && cx > 0 && cx < 3)
            : (x * 7 + y * 11 + x * y * 3) % 5 < 2;
          if (on) g.fillRect(w * 0.05 + x * u, h * 0.1 + y * u, u + 0.5, u + 0.5);
        }
      g.font = `700 ${h * 0.2}px ${type.paint}`;
      g.fillText('New', w * 0.79, h * 0.45);
      g.fillText('here?', w * 0.79, h * 0.66);
    }
  });
  face.mesh.position.z = 0.02;

  const cards = ['#ff8a3c', '#8bd3ff'].map((colour, i) => {
    const card = group(to, 0.02 + i * 0.27, 0.91, 0.36 - i * 0.12);
    const tilt = group(card);
    add(box(0.34, 0.016, 0.22), std({ color: colour, roughness: 0.4 }), tilt);
    const front = decal(
      tilt,
      0.34,
      0.22,
      (g, w, h) => {
        g.fillStyle = '#ffffff';
        g.fillRect(w * 0.07, h * 0.14, w * 0.28, h * 0.5);
        g.fillStyle = '#7c8596';
        g.beginPath();
        g.arc(w * 0.21, h * 0.32, h * 0.12, 0, 7);
        g.fill();
        g.fillRect(w * 0.11, h * 0.47, w * 0.2, h * 0.17);
        g.fillStyle = 'rgba(0,0,0,.55)';
        for (const [y, l] of [
          [0.2, 0.5],
          [0.38, 0.38],
          [0.8, 0.82],
        ])
          g.fillRect(w * (y > 0.7 ? 0.07 : 0.42), h * y, w * l, h * 0.08);
      },
      256,
    );
    front.mesh.rotation.x = -Math.PI / 2;
    front.mesh.position.y = 0.01;
    return { card, tilt, home: card.position.clone(), go: new Spring(0, 90, 14) };
  });
  const over = new THREE.Vector3(-0.72, 1.58, 0.34);

  let busy = false;
  let turn = 0;
  const show = (next: State) => {
    state = next;
    face.redraw();
  };
  const rest = () => {
    door.to = 0;
    show('wait');
    busy = false;
    turn++;
    offer(turn % 2 ? 'Tap a card it’s never seen' : 'Tap a card');
  };

  return {
    hits: [cards[0].card, cards[1].card, lid],
    act() {
      if (busy) return;
      busy = true;
      const fresh = turn % 2 === 1;
      const { go } = cards[fresh ? 1 : 0];
      go.to = 1;
      if (calm) go.set(1);
      after(0.42, () => {
        show(fresh ? 'new' : 'in');
        beep(fresh ? 'new' : 'ok');
        say(
          fresh
            ? 'It’s never seen this card. You sign up on your phone.'
            : 'Two beeps, and the door’s open.',
        );
        if (!fresh) door.to = 1;
        after(0.35, () => (go.to = 0));
        after(fresh ? 2.4 : 3, () => {
          if (!fresh) return rest();
          show('in');
          beep('ok');
          door.to = 1;
          say('Signed up. The box turned green by itself.');
          after(3, rest);
        });
      });
    },
    step(dt) {
      hinge.rotation.y = -Math.max(0, door.step(dt)) * 1.35;
      for (const { card, tilt, home, go } of cards) {
        const t = go.step(dt);
        card.position.lerpVectors(home, over, t);
        card.position.y += Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 0.25;
        tilt.rotation.x = t * 0.47;
      }
    },
  };
};
