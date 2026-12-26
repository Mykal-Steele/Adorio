import * as THREE from 'three';
import { type } from '../fonts';
import { add, box, group, Pile, rod, screen, Spring, std } from '../kit';
import type { MakeRoom } from './room';

const U = 0.17;
const at = (file: number, rank: number): [number, number] => [(file - 3.5) * U, (3.5 - rank) * U];

// Heights and radii of a turned piece, from the foot up
const shapes: Record<string, [number, number][]> = {
  pawn: [
    [0.062, 0],
    [0.062, 0.02],
    [0.03, 0.05],
    [0.024, 0.1],
    [0.04, 0.115],
    [0.02, 0.12],
    [0.036, 0.15],
    [0.024, 0.18],
    [0, 0.19],
  ],
  tall: [
    [0.07, 0],
    [0.07, 0.024],
    [0.036, 0.06],
    [0.027, 0.18],
    [0.052, 0.2],
    [0.03, 0.21],
    [0.052, 0.27],
    [0.03, 0.285],
    [0, 0.29],
  ],
  rook: [
    [0.07, 0],
    [0.07, 0.024],
    [0.042, 0.05],
    [0.038, 0.15],
    [0.058, 0.165],
    [0.058, 0.21],
    [0, 0.21],
  ],
};

// Two engines, one board, and a clock for each of them
export const createChess: MakeRoom = (to, { kit, calm, after, say, offer, beep }) => {
  const still = new Pile();
  still.put(kit.wood, rod(0.09, 0.8, 16), 0, 0.4, 0.2);
  still.put(kit.wood, rod(0.42, 0.06, 28), 0, 0.03, 0.2);
  still.put(kit.wood, rod(0.94, 0.07, 48), 0, 0.83, 0.2);
  still.done(to);

  const table = group(to, 0, 0.87, 0.22);
  table.rotation.y = 0.32;
  const light = std({ color: '#f3ead6', roughness: 0.6 });
  const dark = std({ color: '#2f6f58', roughness: 0.6 });
  const squares = new Pile();
  squares.put(kit.dark, box(U * 8 + 0.1, 0.045, U * 8 + 0.1), 0, 0.022, 0);
  for (let f = 0; f < 8; f++)
    for (let r = 0; r < 8; r++) {
      const [x, z] = at(f, r);
      squares.put((f + r) % 2 ? light : dark, box(U, 0.012, U), x, 0.05, z);
    }
  squares.done(table);

  const white = std({ color: '#fbf6ea', roughness: 0.35 });
  const black = std({ color: '#26282e', roughness: 0.35 });
  const turned = (key: string) =>
    new THREE.LatheGeometry(
      shapes[key].map(([x, y]) => new THREE.Vector2(x, y)),
      20,
    );
  const piece = (key: string, f: number, r: number, mine: boolean, crown = false) => {
    const [x, z] = at(f, r);
    const g = group(table, x, 0.056, z);
    add(turned(key), mine ? white : black, g);
    if (crown) {
      add(box(0.018, 0.075, 0.018), mine ? white : black, g, 0, 0.32, 0);
      add(box(0.055, 0.018, 0.018), mine ? white : black, g, 0, 0.325, 0);
    }
    return { g, x: new Spring(x, 90, 15), z: new Spring(z, 90, 15), tip: new Spring(0, 70, 9) };
  };
  // A quiet middle game, set up by hand
  const king = piece('tall', 6, 0, true, true);
  const others = [
    piece('rook', 5, 0, true),
    piece('rook', 0, 0, true),
    piece('tall', 3, 0, true),
    ...[0, 1, 5, 6, 7].map((f) => piece('pawn', f, 1, true)),
    piece('pawn', 3, 3, true),
    piece('tall', 6, 7, false, true),
    piece('rook', 5, 7, false),
    piece('rook', 0, 7, false),
    ...[0, 1, 2, 5, 6, 7].map((f) => piece('pawn', f, 6, false)),
    piece('pawn', 3, 4, false),
  ];
  const mine = piece('tall', 2, 2, true);
  const theirs = piece('tall', 5, 5, false);
  const all = [king, mine, theirs, ...others];
  const go = (p: typeof mine, f: number, r: number) => {
    [p.x.to, p.z.to] = at(f, r);
  };

  // The clocks on the wall. The hands really take as long as the engines did.
  const clocks = [
    { name: 'CogniMax', x: -0.72, back: '#ffffff' },
    { name: 'Stockfish', x: 0.72, back: '#ffffff' },
  ].map(({ name, x, back }) => {
    const g = group(to, x, 1.72, -1.2);
    add(rod(0.44, 0.1, 44).rotateX(Math.PI / 2), kit.dark, g);
    let text = '0.00 s';
    let hand = 0;
    const face = screen(
      g,
      0.8,
      0.8,
      (c, w, h) => {
        c.fillStyle = '#25282d';
        c.fillRect(0, 0, w, h);
        c.fillStyle = back;
        c.beginPath();
        c.arc(w / 2, h / 2, w * 0.5, 0, 7);
        c.fill();
        c.strokeStyle = c.fillStyle = '#25282d';
        for (let i = 0; i < 12; i++) {
          c.lineWidth = i % 3 ? 4 : 9;
          const a = (i / 12) * Math.PI * 2;
          c.beginPath();
          c.moveTo(w / 2 + Math.sin(a) * w * 0.46, h / 2 - Math.cos(a) * w * 0.46);
          c.lineTo(w / 2 + Math.sin(a) * w * 0.41, h / 2 - Math.cos(a) * w * 0.41);
          c.stroke();
        }
        c.textAlign = 'center';
        c.font = `700 ${h * 0.105}px ${type.paint}`;
        c.fillText(name, w / 2, h * 0.9);
        c.font = `700 ${h * 0.17}px ${type.paint}`;
        c.fillText(text, w / 2, h * 0.75);
        const a = (hand / 5) * Math.PI * 2;
        c.strokeStyle = '#e2371f';
        c.lineWidth = 11;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(w / 2, h / 2);
        c.lineTo(w / 2 + Math.sin(a) * w * 0.36, h / 2 - Math.cos(a) * w * 0.36);
        c.stroke();
        c.beginPath();
        c.arc(w / 2, h / 2, 15, 0, 7);
        c.fill();
      },
      320,
      true,
    );
    face.mesh.position.z = 0.055;
    return {
      g,
      set(seconds: number) {
        hand = seconds;
        text = `${seconds.toFixed(2)} s`;
        face.redraw();
      },
    };
  });

  let busy = false;
  let fair = false;
  let running = -1;
  let ticked = 0;
  const reset = () => {
    for (const c of clocks) c.set(0);
    go(mine, 2, 2);
    go(theirs, 5, 5);
    king.tip.to = 0;
  };

  return {
    hits: [table, clocks[0].g, clocks[1].g],
    wall: { x: 0, y: 1.95, wide: 0.5 },
    act() {
      if (busy) return;
      busy = true;
      reset();
      if (!fair) {
        running = 0;
        ticked = 0;
        say('CogniMax is thinking. This is how long it really took.');
        after(4.4, () => {
          running = -1;
          clocks[0].set(4.4);
          go(mine, 4, 4);
          beep('thud');
          say('4.4 seconds. Now Stockfish.');
        });
        after(5.5, () => {
          clocks[1].set(0.03);
          go(theirs, 4, 3);
          beep('thud');
          say('0.03 seconds. That’s not a fair fight.');
        });
        after(7.2, () => {
          fair = true;
          busy = false;
          offer('Give both the same time');
        });
        return;
      }
      clocks.forEach((c) => c.set(0.03));
      go(mine, 4, 4);
      after(0.25, () => go(theirs, 4, 3));
      after(0.5, () => go(mine, 3, 2));
      after(0.75, () => go(theirs, 5, 2));
      for (const t of [0, 0.25, 0.5, 0.75]) after(t + 0.12, () => beep('tick'));
      after(1.25, () => {
        king.tip.to = 1;
        beep('thud');
        say('With the same time, Stockfish wins at least as fast. So that’s the result.');
      });
      after(4, () => {
        fair = false;
        busy = false;
        offer('Start the clocks');
      });
    },
    step(dt) {
      if (running >= 0) {
        running = Math.min(4.4, running + dt);
        clocks[0].set(running);
        if (Math.floor(running * 2) > ticked) {
          ticked++;
          beep('tick');
        }
      }
      for (const p of all) {
        const x = p.x.step(dt);
        const z = p.z.step(dt);
        const far = Math.hypot(p.x.to - x, p.z.to - z);
        p.g.position.set(x, 0.056 + (calm ? 0 : Math.min(0.12, far * 0.9)), z);
        const t = p.tip.step(dt);
        p.g.rotation.z = -Math.min(1.02, t) * 1.45;
        if (t > 0.01) p.g.position.y += t * 0.05;
      }
    },
  };
};
