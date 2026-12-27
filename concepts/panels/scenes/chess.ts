// CogniMax: guessing the reply, winning sooner, and the clock that explained it.
import { C, panel, type Sheet } from '../draw/sheet';
import { camera, type Look } from '../draw/space';
import type { P } from '../draw/ink';
import { king, knight, rook } from '../things/chess';
import { clock } from '../things/money';
import { all, oval } from '../things/shapes';

const board = (
  s: Sheet,
  look: Look,
  light: string,
  dark: string,
  from: [number, number],
  to: [number, number],
) => {
  const q = (x: number, z: number) => look([x, 0, z]);
  s.fill([q(from[0], from[1]), q(to[0], from[1]), q(to[0], to[1]), q(from[0], to[1])], light);
  for (let x = from[0]; x < to[0]; x++)
    for (let z = from[1]; z < to[1]; z++)
      if ((x + z) % 2) s.fill([q(x, z), q(x + 1, z), q(x + 1, z + 1), q(x, z + 1)], dark);
};

export const guess = (tall = false) => {
  const [w, h] = tall ? [1000, 1120] : [1500, 820];
  const look = tall
    ? camera({ at: [0.6, 3.6, -4.6], to: [0.2, 0, 0.9], w, h, zoom: 1.02, cy: 0.62 })
    : camera({ at: [0.6, 3.3, -5.4], to: [0.5, 0, 0.7], w, h, zoom: 0.86, cy: 0.66 });
  return panel({
    w,
    h,
    label:
      'A white knight on a chessboard faces a dark king. From the king three arrows lead to the squares it may go to, one thick and two thin.',
    draw(s) {
      s.fill(all(w, h), C.shade);
      board(s, look, C.white, C.pink, [-6, -5], [7, 5]);
      const back = look([0, 0, 5])[1];
      s.fill(
        [
          [0, 0],
          [w, 0],
          [w, back],
          [0, back],
        ],
        C.shade,
      ).line(
        [
          [0, back],
          [w, back],
        ],
        { w: 8 },
      );
      const spot = (x: number, z: number) => look([x, 0, z]);
      const from: [number, number] = tall ? [1.5, 1.5] : [2.5, 1.5];
      const arrow = (dx: number, dz: number, thick: number) => {
        const [a, b] = [
          spot(from[0] + dx * 0.4, from[1] + dz * 0.4),
          spot(from[0] + dx, from[1] + dz),
        ];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        const head = 34 + thick;
        const n = (p: P, k: number): P => [p[0] - uy * k, p[1] + ux * k];
        const c: P = [b[0] - ux * head, b[1] - uy * head];
        s.fill(
          [
            n(a, thick / 2),
            n(c, thick / 2),
            n(c, head * 0.6),
            b,
            n(c, -head * 0.6),
            n(c, -thick / 2),
            n(a, -thick / 2),
          ],
          C.ink,
        );
      };
      arrow(-1.5, -1.2, 44);
      arrow(0.1, -1.6, 14);
      arrow(1.3, -0.6, 7);
      const k = spot(...from);
      s.round(oval(k[0] + 26, k[1] + 6, 120, 26), C.ink);
      king(s, k[0], k[1], tall ? 0.94 : 0.92, { body: C.dusk });
      const n = tall ? spot(-1.0, -0.5) : spot(-1.5, -0.2);
      s.round(oval(n[0] + 40, n[1] + 6, 190, 38), C.ink);
      knight(s, n[0], n[1], tall ? 1.42 : 1.36, {});
    },
  });
};

export const winning = () => {
  const [w, h] = [900, 1000];
  return panel({
    w,
    h,
    label: 'Seen from below, the knight towers over a king that has tipped over.',
    draw(s) {
      s.fill(all(w, h), C.pink);
      s.fill(
        [
          [300, 0],
          [w, 0],
          [w, 830],
          [w - 60, 830],
        ],
        C.white,
      );
      s.fill(
        [
          [0, 850],
          [w, 800],
          [w, h],
          [0, h],
        ],
        C.ink,
      );
      king(s, 850, 890, 0.94, { body: C.dusk, turn: -72 });
      knight(s, 330, 930, 2.35, { turn: 2 });
    },
  });
};

export const unequal = () => {
  const [w, h] = [1100, 900];
  return panel({
    w,
    h,
    label:
      'In the dark, the knight stands under an enormous stopwatch. The rook next to it has one the size of a button.',
    draw(s) {
      s.fill(all(w, h), C.night);
      s.fill(
        [
          [0, 770],
          [w, 740],
          [w, h],
          [0, h],
        ],
        C.ink,
      );
      s.fill(
        [
          [240, 0],
          [620, 0],
          [780, h],
          [60, h],
        ],
        C.dusk,
      );
      // The areas are 146 to 1, like 4.4 seconds and 30 milliseconds
      clock(s, 450, 400, 326, 0.86);
      clock(s, 936, 420, 27, 0.5);
      knight(s, 196, 850, 0.96, {});
      rook(s, 936, 850, 1.0, { body: C.shade });
    },
  });
};

export const equal = (tall = false) => {
  const [w, h] = tall ? [1000, 980] : [1400, 780];
  const [a, b] = tall ? [270, 740] : [380, 960];
  const r = tall ? 128 : 126;
  return panel({
    w,
    h,
    label:
      'Two stopwatches of the same size. The knight and the rook stand side by side, and in front of each lies a tipped king.',
    draw(s) {
      s.fill(all(w, h), C.white);
      s.fill(
        [
          [0, h * 0.7],
          [w, h * 0.67],
          [w, h],
          [0, h],
        ],
        C.shade,
      ).line(
        [
          [0, h * 0.7],
          [w, h * 0.67],
        ],
        { w: 8 },
      );
      const y = h - 100;
      for (const x of [a, b]) clock(s, x, 230, r, 0.4);
      const size = tall ? 0.94 : 0.98;
      for (const x of [a, b]) s.round(oval(x - 70, y + 4, 130, 24), C.ink);
      knight(s, a - 90, y, size, {});
      rook(s, b - 90, y, size * 1.05, { body: C.pink });
      king(s, a + (tall ? 20 : 60), y + 44, 0.52, { body: C.dusk, turn: 78 });
      s.group(`class="m tip" style="transform-origin:${b + (tall ? 20 : 60)}px ${y + 44}px"`, () =>
        king(s, b + (tall ? 20 : 60), y + 44, 0.52, { body: C.dusk, turn: 78 }),
      );
    },
  });
};
