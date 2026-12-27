// The code runner: a computer that cost money for doing nothing.
import { C, lay, panel, type Sheet } from '../draw/sheet';
import { camera } from '../draw/space';
import type { P } from '../draw/ink';
import { coin, hand } from '../things/money';
import { server } from '../things/machines';
import { all, block, on, oval } from '../things/shapes';

const room = (s: Sheet, w: number, h: number, y: number, wall: string, floor: string) => {
  s.fill(all(w, h), wall).fill(
    [
      [0, y],
      [w, y - h * 0.05],
      [w, h],
      [0, h],
    ],
    floor,
  );
};

export const idle = (tall = false) => {
  const [w, h] = tall ? [1000, 1180] : [1500, 800];
  const look = tall
    ? camera({ at: [-0.9, 1.5, -5.4], to: [0.1, 1.0, 0], w, h, zoom: 1.02, cx: 0.42, cy: 0.52 })
    : camera({ at: [-1.3, 1.5, -5.4], to: [0.1, 0.98, 0], w, h, zoom: 1.0, cx: 0.36, cy: 0.3 });
  return panel({
    w,
    h,
    label:
      'An empty room at night. A tall server is fully lit with nobody there, and coins keep running out of it onto the floor.',
    draw(s) {
      room(s, w, h, h * (tall ? 0.72 : 0.6), C.night, C.ink);
      const foot = look([0.1, 0, -0.5]);
      s.fill(
        [
          [foot[0] - 260, h],
          [foot[0] - 150, foot[1] - 40],
          [foot[0] + 330, foot[1] - 60],
          [w * 0.98, h],
        ],
        C.dusk,
      );
      s.fill([look([-0.5, 2.1, 0]), look([0.5, 2.1, 0]), [w * 0.78, 0], [w * 0.1, 0]], C.dusk);
      // The empty chair
      const chair = tall ? { x: 1.0, z: 0.8 } : { x: 2.0, z: 0.5 };
      block(s, look, { ...chair, turn: -28 }, [0.62, 0.05, 0.6], {
        w: 7,
        top: C.ink,
        front: C.ink,
        side: C.ink,
      });
      for (const [dx, dz] of [
        [-0.2, -0.2],
        [0.2, -0.25],
        [0.22, 0.2],
      ])
        s.line(
          [
            look([chair.x + dx, 0.62, chair.z + dz]),
            look([chair.x + dx * 1.2, 0, chair.z + dz * 1.2]),
          ],
          { w: 14, from: 1, to: 1 },
        );
      block(s, look, { ...chair, y: 0.6, turn: -28 }, [0.62, 0.08, 0.6], {
        w: 7,
        top: C.dusk,
        front: C.ink,
        side: C.ink,
      });
      block(
        s,
        look,
        { x: chair.x + 0.14, z: chair.z + 0.26, y: 0.68, turn: -28 },
        [0.62, 0.78, 0.06],
        { w: 7, top: C.dusk, front: C.dusk, side: C.ink },
      );
      const b = server(s, look, {}, [1.05, 2.1, 0.95], { rows: 6, w: 9, lamp: C.pink });
      // A slot at the foot, and the coins
      const slot = on(b.front, 0.24, 0.025, 0.5, 0.055);
      s.fill(slot, C.ink).edges(slot, { w: 7 });
      const [x, y] = b.front(0.5, 0.02);
      const r = tall ? 46 : 58;
      const spill: [number, number, number, number][] = [
        [-10, 40, 0.5, -8],
        [90, 74, 0.42, 6],
        [-120, 86, 0.4, -4],
        [16, 112, 0.42, 3],
        [210, 104, 0.4, 8],
        [330, 64, 0.95, 20],
        [150, 150, 0.42, -5],
        [-60, 164, 0.42, 5],
        [270, 172, 0.42, 0],
        [430, 150, 0.4, 8],
      ];
      for (const [dx, dy, flat, turn] of spill)
        if (y + dy < h - 20)
          coin(s, x + dx * (r / 46), y + dy * (r / 46), r, {
            flat,
            turn,
            words: '$',
            body: C.white,
            thick: 0.28,
          });
    },
  });
};

// A coin in a stack: only its edge shows
const slice = (s: Sheet, x: number, y: number, i: number) => {
  const half = (dy: number) =>
    Array.from(
      { length: 9 },
      (_, k): P => [x + Math.cos((k / 8) * 3.1416) * 118, y + dy + Math.sin((k / 8) * 3.1416) * 35],
    );
  const rim = [...half(41), ...half(0).reverse()];
  s.fill([...half(0), [x - 118, y], [x - 60, y - 32], [x + 60, y - 32], [x + 118, y]], C.pink);
  s.fill(rim, i % 5 === 4 ? C.white : C.pink);
  s.fill([...half(41).slice(0, 4), ...half(0).slice(0, 4).reverse()], C.ink);
  // The dark side goes round the corner, or the pink behind it peeks out
  s.fill(
    [
      [x + 96, y - 14],
      [x + 121, y - 4],
      [x + 121, y + 43],
      [x + 96, y + 60],
    ],
    C.ink,
  );
  s.line(half(41), { w: 9, smooth: true, from: 1, to: 1 }).line(half(0), {
    w: 6,
    smooth: true,
    from: 1,
    to: 1,
  });
  s.line(
    [
      [x - 118, y],
      [x - 118, y + 41],
    ],
    { w: 8, from: 1, to: 1 },
  ).line(
    [
      [x + 118, y],
      [x + 118, y + 41],
    ],
    { w: 8, from: 1, to: 1 },
  );
};

// Thirty coins against three: $60 a month and $6 a month, two dollars each
export const stacks = () => {
  const [w, h] = [700, 1420];
  const wob = (i: number) => Math.sin(i * 1.9) * 9 + i * i * 0.075;
  return panel({
    w,
    h,
    label:
      'Two stacks of coins side by side. The one for sixty dollars a month is ten times as tall as the one for six, leans over and sticks out of the picture.',
    draw(s) {
      s.fill(all(w, h), C.night);
      s.fill(
        [
          [0, 1230],
          [w, 1200],
          [w, h],
          [0, h],
        ],
        C.ink,
      );
      s.fill(
        [
          [330, 0],
          [560, 0],
          [700, 1240],
          [60, 1240],
        ],
        C.dusk,
      );
      s.round(oval(250, 1334, 230, 34), C.ink);
      for (let i = 0; i < 26; i++) slice(s, 230 + wob(i), 1286 - i * 41, i);
      for (let i = 0; i < 2; i++) slice(s, 540 + wob(i) * 0.5, 1286 - i * 41, i);
      coin(s, 540 + wob(2) * 0.5, 1286 - 82, 118, {
        flat: 0.3,
        thick: 0.34,
        edge: C.pink,
        words: '$6',
      });
    },
    over(s) {
      for (let i = 26; i < 29; i++) slice(s, 230 + wob(i), 1286 - i * 41, i);
      coin(s, 230 + wob(29), 1286 - 29 * 41, 118, {
        flat: 0.3,
        thick: 0.34,
        edge: C.pink,
        words: '$60',
      });
    },
  });
};

export const waking = (tall = false) => {
  const [w, h] = tall ? [1000, 1040] : [1400, 860];
  const look = tall
    ? camera({ at: [0.15, 1.5, -3.2], to: [0, 0.42, 0], w, h, zoom: 1.34, cx: 0.5, cy: 0.5 })
    : camera({ at: [0.2, 1.4, -3.2], to: [0.1, 0.42, 0], w, h, zoom: 1.12, cx: 0.42, cy: 0.52 });
  return panel({
    w,
    h,
    label:
      'A laptop on a table, a hand on its keyboard. The page says: The code runner is starting up. It takes about 24 seconds, then you can run your code.',
    draw(s) {
      s.fill(all(w, h), C.white);
      const edge = look([0, 0, 1.3])[1];
      s.fill(
        [
          [0, edge + 20],
          [w, edge - 10],
          [w, h],
          [0, h],
        ],
        C.pink,
      ).line(
        [
          [0, edge + 20],
          [w, edge - 10],
        ],
        { w: 8 },
      );
      s.fill(
        [look([-1.0, 0, 0.5]), look([0.78, 0, 0.5]), look([0.84, 0, -0.5]), look([-0.98, 0, -0.5])],
        C.ink,
      );
      const base = block(s, look, { z: 0 }, [1.6, 0.05, 0.95], {
        top: C.shade,
        front: C.white,
        side: C.ink,
        w: 8,
      });
      for (let r = 0; r < 4; r++)
        for (let k = 0; k < 11; k++) {
          const key = on(base.top, 0.07 + k * 0.079, 0.86 - r * 0.135, 0.062, 0.095);
          s.fill(key, r === 1 && k === 7 ? C.pink : C.ink);
        }
      const pad = on(base.top, 0.36, 0.06, 0.28, 0.28);
      s.edges(pad, { w: 5 });
      // The lid leans back
      const at = (u: number, v: number): P =>
        look([-0.8 + u * 1.6, 0.05 + v * 1.0, 0.48 + v * 0.22]);
      const lid: P[] = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
      s.fill(lid, C.ink).edges(lid, { w: 9 });
      const glass: P[] = [at(0.03, 0.05), at(0.97, 0.05), at(0.97, 0.95), at(0.03, 0.95)];
      s.fill(glass, C.white);
      const lines = [
        'The code runner is starting up.',
        'It takes about 24 seconds,',
        'then you can run your code.',
      ];
      for (const [i, t] of lines.entries())
        s.words(t, [0, 0], 100, {
          matrix: lay(
            at(0.09, 0.7 - i * 0.14),
            at(0.151, 0.7 - i * 0.14),
            at(0.09, 0.593 - i * 0.14),
            100,
          ),
        });
      const bar: P[] = [at(0.09, 0.2), at(0.91, 0.2), at(0.91, 0.27), at(0.09, 0.27)];
      const part: P[] = [at(0.09, 0.2), at(0.5, 0.2), at(0.5, 0.27), at(0.09, 0.27)];
      s.group('class="m load"', () => s.fill(part, C.pink));
      s.edges(bar, { w: 6 });
      const key = base.top(0.07 + 7 * 0.079 + 0.05, 0.77);
      hand(s, key[0] + 26, key[1] + 20, tall ? 0.86 : 0.82, 30);
    },
  });
};

export const asleep = () => {
  const [w, h] = [900, 900];
  const look = camera({
    at: [-1.2, 1.6, -5],
    to: [0, 0.86, 0],
    w,
    h,
    zoom: 1.12,
    cx: 0.5,
    cy: 0.52,
  });
  return panel({
    w,
    h,
    label: 'The same server, now switched off in the dark, with a single coin on the floor.',
    draw(s) {
      room(s, w, h, h * 0.74, C.night, C.ink);
      server(s, look, {}, [1.05, 1.9, 0.95], {
        rows: 6,
        w: 9,
        lit: false,
        top: C.dusk,
        front: C.night,
        side: C.ink,
      });
      const [x, y] = look([0.3, 0, -0.95]);
      coin(s, x, y + 30, 46, { flat: 0.42, words: '$', body: C.shade, thick: 0.28 });
      // On until you pass
      s.group('class="m off"', () => {
        s.fill([look([-0.5, 1.9, 0]), look([0.5, 1.9, 0]), [w * 0.95, 0], [w * 0.05, 0]], C.dusk);
        server(s, look, {}, [1.05, 1.9, 0.95], { rows: 6, w: 9, lamp: C.green });
      });
    },
  });
};
