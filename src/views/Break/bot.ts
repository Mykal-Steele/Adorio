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
  rod,
  screen,
  Spring,
  Spring3,
  THICK,
} from './kit';
import type { Bench, Machine } from './machine';
import { button, hitBox } from './parts';
import { asking } from './stops';

// The Discord bot. Ask it, and the piece of the lectures with the answer goes under the stamp.

interface Said {
  you: boolean;
  text: string;
  from?: string;
}
const lecture: Said[] = [
  // A question I asked it, and part of its answer (chronochunk/simulation.webp)
  { you: true, text: asking.question },
  { you: false, text: asking.reply, from: asking.from },
];

export function createBot(bench: Bench): Machine {
  const { kit, sound, narrow, damage, say, offer, saved, wait, shake } = bench;
  const root = new THREE.Group();
  const g = group(root, narrow ? 0 : 0.1, 0, narrow ? -0.15 : 0);

  let busy = false;
  let said: Said[] = lecture;

  // The chat
  const w = narrow ? 4.1 : 3.7;
  const h = narrow ? 2.05 : 2.35;
  const chat = group(g, narrow ? 0 : -1.65, 0, narrow ? -1.6 : -1.3);
  const lean = group(chat);
  lean.rotation.x = -0.55;
  panel(kit, lean, rect(w + 0.36, h + 0.36, 0, h / 2 + 0.18));
  for (const side of [-1, 1])
    bead(
      kit,
      lean,
      [(side * (w + 0.36)) / 2, 0, 0.03],
      [(side * (w + 0.36)) / 2, h + 0.36, 0.03],
      0.04,
    );
  bead(kit, lean, [-(w + 0.36) / 2, 0.03, 0.06], [(w + 0.36) / 2, 0.03, 0.06], 0.05);
  for (const side of [-1, 1]) {
    const leg = panel(kit, chat, [
      [0, 0],
      [1.4, 0],
      [1.15, 1.7],
    ]);
    leg.rotation.y = Math.PI / 2;
    leg.position.set(side * w * 0.36, 0, -0.02);
  }
  const face = screen(
    lean,
    w,
    h,
    (c, W, H) => {
      const size = narrow ? 47 : 50;
      const pad = 34;
      c.fillStyle = '#17120f';
      c.fillRect(0, 0, W, H);
      const wrap = (text: string, wide: number) => {
        const lines: string[] = [];
        let line = '';
        for (const word of text.split(' ')) {
          const next = line ? `${line} ${word}` : word;
          if (c.measureText(next).width > wide && line) {
            lines.push(line);
            line = word;
          } else line = next;
        }
        return [...lines, line];
      };
      let y = H - 30;
      for (const one of [...said].reverse()) {
        c.font = `500 ${size}px ${type.text}`;
        const lines = wrap(one.text, W * 0.74);
        const wide = Math.max(...lines.map((l) => c.measureText(l).width)) + pad * 1.5;
        const note = one.from ? size * 0.95 : 0;
        const tall = lines.length * size * 1.18 + pad * 0.9 + note;
        y -= tall;
        if (y < -tall) break;
        const x = one.you ? W - wide - 30 : 30;
        c.fillStyle = one.you ? '#7a2e19' : '#33271f';
        c.fillRect(x, y, wide, tall);
        c.fillStyle = '#fff4e6';
        lines.forEach((l, i) => c.fillText(l, x + pad * 0.75, y + size * 1.12 + i * size * 1.18));
        if (one.from) {
          c.fillStyle = '#ffc38f';
          c.font = `600 ${size * 0.72}px ${type.text}`;
          c.fillText(one.from, x + pad * 0.75, y + tall - pad * 0.7);
        }
        y -= 18;
      }
    },
    1024,
  );
  face.mesh.position.set(0, h / 2 + 0.18, THICK + 0.01);
  const show = (lines: number) => {
    said = lecture.slice(0, lines);
    face.redraw();
  };

  // The stamp
  const post = group(g, narrow ? 1.0 : 2.35, 0, narrow ? 0.75 : -0.9);
  crate(kit, post, 1.9, 0.3, 1.25);
  const tower = group(post, 0, 0.3, -0.5);
  for (const side of [-1, 1]) {
    const cheek = panel(kit, tower, rect(0.42, 1.0, 0, 0.5));
    cheek.rotation.y = Math.PI / 2;
    cheek.position.x = side * 0.24 - THICK / 2;
  }
  const arm = group(tower, 0, 0.82, 0);
  add(rod(0.06, 0.7, 14), kit.black, arm).rotation.z = Math.PI / 2;
  add(box(0.2, 0.12, 1.05), kit.plain, arm, 0, 0, 0.5);
  const head = group(arm, 0, 0, 0.92);
  add(rod(0.09, 0.55, 14), kit.black, head, 0, 0.1, 0);
  add(new THREE.SphereGeometry(0.16, 18, 14), kit.black, head, 0, 0.4, 0);
  add(box(1.0, 0.26, 0.42), kit.red, head, 0, -0.24, 0);
  const swing = new Spring(-0.62, 300, 20);

  // Pieces of the lectures
  const cards = asking.pieces.map((piece, i) => {
    const at = group(g);
    let found = false;
    const { map, redraw } = paint(560, 300, (c, W, H) => {
      c.fillStyle = '#fbfaf6';
      c.fillRect(0, 0, W, H);
      c.textAlign = 'center';
      c.fillStyle = '#35353a';
      c.font = `110px ${type.pencil}`;
      c.fillText(piece, W / 2, 118);
      if (!found) return;
      c.save();
      c.translate(W / 2, 212);
      c.rotate(-0.07);
      c.strokeStyle = c.fillStyle = '#c4151c';
      c.lineWidth = 9;
      c.strokeRect(-150, -56, 300, 100);
      c.font = `400 86px ${type.cut}`;
      c.fillText('Found', 0, 28);
      c.restore();
    });
    add(box(1.55, 0.045, 0.83), kit.plain, at);
    const top = add(
      new THREE.PlaneGeometry(1.55, 0.83),
      new THREE.MeshStandardMaterial({ map, roughness: 0.7 }),
      at,
      0,
      0.025,
      0,
    );
    top.rotation.x = -Math.PI / 2;
    top.castShadow = false;
    const lie: [number, number, number] = narrow
      ? [-1.15 + i * 0.12, 0.05 + i * 0.05, 0.55 + i * 0.32]
      : [2.45 + (i % 2) * 0.2, 0.05 + i * 0.05, 0.75 + i * 0.5];
    const spring = new Spring3(new THREE.Vector3(...lie), 130, 16);
    const turn = new Spring(0, 90, 12);
    turn.to = [0.12, -0.1, 0.05][i];
    return {
      at,
      spring,
      turn,
      lie,
      mark(on: boolean) {
        found = on;
        redraw();
      },
    };
  });

  // The key
  const key = button(kit, g, { w: 1.6, d: 0.75, label: 'Ask it', size: 0.4 });
  key.group.position.set(narrow ? 0 : -1.65, 0, narrow ? 2.55 : 1.45);

  function ask() {
    if (busy) return;
    busy = true;
    key.tap();
    sound.click();
    damage.asked++;
    saved();
    const card = cards[asking.answer];
    card.mark(false);
    show(1);
    const { x, z } = post.position;
    card.spring.go(x, 0.42, z + 0.3);
    card.turn.to = 0;
    sound.slide();
    wait(() => (swing.to = 0.2), 750);
    wait(() => {
      sound.stamp();
      shake(0.35);
      card.mark(true);
    }, 860);
    wait(() => (swing.to = -0.62), 1080);
    wait(() => {
      card.spring.go(...card.lie);
      card.turn.to = 0.05;
      sound.slide();
      show(2);
      say(asking.says);
      busy = false;
    }, 1420);
  }

  offer('Ask it');

  return {
    group: root,
    size: narrow ? [4.9, 6.9, 1.9] : [7.7, 4.8, 2.3],
    hits: [
      { mesh: key.mesh, name: () => 'Ask it', press: ask },
      {
        mesh: hitBox(1.2, 0.9, 0.7, head),
        name: () => 'Bang the stamp',
        press: () => {
          if (busy) return;
          swing.to = 0.2;
          wait(() => {
            sound.stamp();
            shake(0.35);
            swing.to = -0.62;
          }, 110);
        },
      },
      ...cards.map((card) => ({
        mesh: hitBox(1.6, 0.3, 0.9, card.at),
        name: () => (busy ? null : 'Ask it'),
        press: ask,
      })),
    ],
    step(dt) {
      arm.rotation.x = Math.min(0.24, swing.step(dt));
      key.step(dt);
      for (const card of cards) {
        card.at.position.copy(card.spring.step(dt));
        card.at.rotation.set(0, card.turn.step(dt), 0);
      }
    },
    act: ask,
    tell(part) {
      if (part === 0 || part === 3) ask();
    },
  };
}
