import * as THREE from 'three';
import { asked } from '../content';
import { type } from '../fonts';
import { add, bar, box, COBALT, group, Pile, rod, screen, Spring, std } from '../kit';
import type { MakeRoom } from './room';

// A small lecture hall. The bot stands at the front and pieces of the lectures are on the board.
export const createBot: MakeRoom = (to, { kit, calm, after, say, beep }) => {
  const still = new Pile();
  // The board
  still.put(kit.wood, box(1.86, 1.16, 0.06), -0.36, 1.62, -1.24);
  still.put(kit.wood, box(1.7, 0.05, 0.12), -0.36, 1.03, -1.18);
  // Two rows of seats, seen from the back
  const seat = std({ color: '#e07b2f', roughness: 0.6 });
  for (const [row, z, y] of [
    [0, 0.72, 0],
    [1, 0.1, 0],
  ])
    for (let i = 0; i < 4; i++) {
      const x = -1.08 + i * 0.48 + row * 0.06;
      still.put(seat, box(0.36, 0.34, 0.045), x, y + 0.5, z + 0.16);
      still.put(seat, box(0.36, 0.045, 0.32), x, y + 0.32, z);
      still.put(kit.steel, rod(0.025, 0.32, 8), x, y + 0.16, z);
    }
  // The lectern
  still.put(kit.wood, box(0.5, 0.86, 0.36), 0.98, 0.43, -0.42);
  still.put(kit.ply, box(0.6, 0.05, 0.46), 0.98, 0.88, -0.42);
  still.done(to);

  let found = false;
  const board = screen(
    to,
    1.74,
    1.04,
    (g, w, h) => {
      g.fillStyle = '#20493d';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f3f6ee';
      g.font = `700 ${h * 0.14}px ${type.paint}`;
      g.fillText('Lectures', w * 0.07, h * 0.2);
      asked.pieces.forEach((piece, i) => {
        const y = h * (0.44 + i * 0.22);
        g.font = `700 ${h * 0.18}px ${type.paint}`;
        if (found && i === asked.answer) {
          g.fillStyle = '#ffd23f';
          g.fillRect(w * 0.04, y - h * 0.16, g.measureText(piece).width + w * 0.06, h * 0.2);
          g.fillStyle = '#16244a';
        } else g.fillStyle = '#f3f6ee';
        g.fillText(piece, w * 0.07, y);
      });
    },
    640,
  );
  board.mesh.position.set(-0.36, 1.62, -1.2);

  // The bot: a speaker with two eyes, one arm with a stamp, and a bow tie
  const bot = group(to, 0.98, 0.91, -0.42);
  const shell = std({ color: COBALT, roughness: 0.4 });
  const head = group(bot, 0, 0.36, 0);
  const skull = new THREE.CapsuleGeometry(0.21, 0.16, 8, 24);
  skull.rotateZ(Math.PI / 2);
  add(skull, shell, head);
  add(new THREE.CylinderGeometry(0.15, 0.19, 0.16, 24), shell, bot, 0, 0.08, 0);
  const eyes = screen(
    head,
    0.4,
    0.2,
    (g, w, h) => {
      g.fillStyle = '#10204d';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffffff';
      for (const x of [0.28, 0.72]) {
        g.beginPath();
        g.arc(w * x, h * 0.5, h * 0.2, 0, 7);
        g.fill();
      }
    },
    256,
  );
  eyes.mesh.position.z = 0.215;
  for (const s of [-1, 1]) {
    const wing = new THREE.ConeGeometry(0.07, 0.13, 4);
    wing.rotateZ((s * Math.PI) / 2);
    add(wing, kit.red, bot, s * 0.07, 0.145, 0.19);
  }
  add(rod(0.012, 0.17, 8), kit.dark, head, 0, 0.28, 0);
  add(new THREE.SphereGeometry(0.035, 12, 10), kit.yellow, head, 0, 0.38, 0);

  const arm = group(bot, -0.24, 0.18, 0.05);
  add(bar([0, 0, 0], [-0.3, 0.14, 0], 0.03), kit.steel, arm);
  add(rod(0.04, 0.17, 12), kit.wood, arm, -0.32, 0.22, 0);
  add(box(0.21, 0.08, 0.15), kit.red, arm, -0.32, 0.11, 0);

  // The question coming up from the seats, and the answer stamped on it
  const bubble = group(to, -0.42, 1.02, 0.42);
  const paper = screen(
    bubble,
    0.86,
    0.5,
    (g, w, h) => {
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.roundRect(4, 4, w - 8, h * 0.76, 34);
      g.fill();
      g.beginPath();
      g.moveTo(w * 0.24, h * 0.7);
      g.lineTo(w * 0.2, h * 0.98);
      g.lineTo(w * 0.42, h * 0.7);
      g.fill();
      g.fillStyle = '#16244a';
      g.textAlign = 'center';
      g.font = `700 ${h * 0.5}px ${type.paint}`;
      g.fillText('?', w / 2, h * (found ? 0.42 : 0.55));
      if (!found) return;
      g.save();
      g.translate(w * 0.56, h * 0.6);
      g.rotate(-0.12);
      g.scale(0.72, 0.72);
      g.fillStyle = '#ffffff';
      g.fillRect(-w * 0.35, -h * 0.2, w * 0.7, h * 0.4);
      g.strokeStyle = g.fillStyle = '#e2371f';
      g.lineWidth = 9;
      g.strokeRect(-w * 0.35, -h * 0.2, w * 0.7, h * 0.4);
      g.globalAlpha = 0.14;
      g.fillRect(-w * 0.35, -h * 0.2, w * 0.7, h * 0.4);
      g.globalAlpha = 1;
      g.font = `700 ${h * 0.3}px ${type.paint}`;
      g.fillText(asked.pieces[asked.answer], 0, h * 0.11);
      g.restore();
    },
    384,
  );
  (paper.mesh.material as THREE.MeshBasicMaterial).transparent = true;
  const pop = new Spring(0, 190, 12);
  const slam = new Spring(0, 220, 13);
  let busy = false;

  return {
    hits: [bot, bubble, board.mesh],
    wall: { x: 1.1, y: 2, wide: 0.6 },
    act() {
      if (busy) return;
      busy = true;
      found = false;
      board.redraw();
      paper.redraw();
      pop.to = 1;
      beep('tick');
      after(0.7, () => (slam.to = 1));
      after(0.92, () => {
        found = true;
        paper.redraw();
        beep('thud');
        board.redraw();
        pop.speed = -5;
        slam.to = 0;
        say(asked.says);
      });
      after(2.3, () => (pop.to = 0));
      after(2.7, () => (busy = false));
    },
    step(dt, time) {
      const size = Math.max(0, pop.step(dt));
      bubble.visible = size > 0.01;
      bubble.scale.setScalar(size);
      bubble.position.y = 1 + size * 0.12;
      const s = slam.step(dt);
      arm.rotation.z = calm ? 0 : -0.55 * (1 - s) + s * 0.75;
      head.rotation.y = calm ? -0.35 : -0.35 + Math.sin(time * 0.7) * 0.2 * (1 - s);
      head.position.y = 0.36 - Math.max(0, s) * 0.03;
    },
  };
};
