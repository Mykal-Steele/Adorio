// This site: the main server, the free spare, and the day the spare had to carry everything.
import { C, panel } from '../draw/sheet';
import { camera } from '../draw/space';
import type { P } from '../draw/ink';
import { clock } from '../things/money';
import { server, sign } from '../things/machines';
import { all, block, curve, on, oval, slab, smooth } from '../things/shapes';

export const both = (tall = false) => {
  const [w, h] = tall ? [1000, 1120] : [1400, 860];
  const look = camera({
    at: [-1.1, 1.5, -6],
    to: [0.7, 1.12, 0],
    w,
    h,
    zoom: tall ? 1.12 : 0.9,
    cx: tall ? 0.6 : 0.52,
    cy: tall ? 0.53 : 0.53,
  });
  return panel({
    w,
    h,
    label:
      'A big server carries a lit sign that says Adorio. Far off in the corner stands a tiny second server with one lamp on.',
    draw(s) {
      s.fill(all(w, h), C.shade);
      const edge = look([0, 0, 1.6])[1];
      s.fill(
        [
          [0, edge + 30],
          [w, edge - 30],
          [w, h],
          [0, h],
        ],
        C.white,
      ).line(
        [
          [0, edge + 30],
          [w, edge - 30],
        ],
        { w: 8 },
      );
      s.fill(
        [
          look([-0.6, 0, -0.5]),
          look([0.5, 0, -0.5]),
          look([1.5, 0, 0.5]),
          look([1.6, 0, 1.1]),
          look([0.5, 0, 0.5]),
        ],
        C.ink,
      );
      server(s, look, {}, [1.2, 1.75, 1], { rows: 5, w: 10, top: C.white });
      const t = look([0, 1.75, 0]);
      sign(s, t[0], t[1] + 4, tall ? 1.1 : 0.95, 2);
      const spot = tall ? { x: 1.42, z: 0.2 } : { x: 2.1, z: 0.1 };
      s.fill(
        [
          look([spot.x - 0.2, 0, spot.z - 0.2]),
          look([spot.x + 0.2, 0, spot.z - 0.2]),
          look([spot.x + 0.5, 0, spot.z + 0.3]),
          look([spot.x + 0.1, 0, spot.z + 0.3]),
        ],
        C.ink,
      );
      server(s, look, spot, [0.42, 0.5, 0.38], { rows: 2, w: 7 });
    },
  });
};

export const gone = () => {
  const [w, h] = [1100, 860];
  const look = camera({
    at: [-1.5, 1.4, -5.4],
    to: [0.3, 0.92, 0],
    w,
    h,
    zoom: 0.96,
    cx: 0.5,
    cy: 0.58,
  });
  return panel({
    w,
    h,
    label:
      'The big server is dark. Its plug lies on the floor and the sign on top has gone out and slipped to one side.',
    draw(s) {
      s.fill(all(w, h), C.night);
      const edge = look([0, 0, 1.6])[1];
      s.fill(
        [
          [0, edge + 30],
          [w, edge - 30],
          [w, h],
          [0, h],
        ],
        C.ink,
      );
      s.fill(
        [
          [w * 0.62, 0],
          [w, 0],
          [w, h],
          [w * 0.44, h],
        ],
        C.dusk,
      );
      s.fill(
        [
          [0, edge + 30],
          [w * 0.5, edge],
          [w * 0.4, h],
          [0, h],
        ],
        C.ink,
      );
      server(s, look, {}, [1.2, 1.75, 1], {
        rows: 5,
        w: 10,
        lit: false,
        top: C.dusk,
        front: C.night,
        line: C.ink,
      });
      const t = look([0.1, 1.75, 0]);
      sign(s, t[0] + 30, t[1] - 16, 0.9, 13, false, false);
      // The plug that came out
      const a = look([0.6, 0.1, 0.3]);
      const cord: P[] = [
        a,
        [a[0] + 80, a[1] + 60],
        [a[0] + 60, a[1] + 150],
        [a[0] + 170, a[1] + 170],
        [a[0] + 250, a[1] + 96],
      ];
      curve(s, cord, { w: 22, from: 1, to: 1 }).line(cord, {
        smooth: true,
        w: 9,
        from: 1,
        to: 1,
        c: C.pink,
      });
      const [x, y] = cord[4];
      const at = (p: P[]): P[] =>
        p.map(([u, v]) => [x + u * 0.82 + v * 0.57, y - u * 0.57 + v * 0.82]);
      smooth(s, at(slab(-10, -30, 74, 60, 16)), C.pink, { w: 9 });
      for (const v of [-15, 15])
        s.line(
          at([
            [64, v],
            [104, v],
          ]),
          { w: 13, from: 1, to: 1 },
        ).line(
          at([
            [66, v],
            [100, v],
          ]),
          { w: 5, from: 1, to: 1, c: C.white },
        );
    },
  });
};

export const carrying = () => {
  const [w, h] = [900, 1180];
  const look = camera({
    at: [-0.9, 0.9, -4.4],
    to: [0, 0.5, 0],
    w,
    h,
    zoom: 1.24,
    cx: 0.5,
    cy: 0.7,
  });
  let top: P = [0, 0];
  return panel({
    w,
    h,
    label:
      'The tiny server now carries the whole sign. The sign is so much wider that it sticks out of the picture on both sides, but it is lit.',
    draw(s) {
      s.fill(all(w, h), C.night);
      const edge = look([0, 0, 1])[1];
      s.fill(
        [
          [0, edge + 20],
          [w, edge - 20],
          [w, h],
          [0, h],
        ],
        C.ink,
      );
      // Light from the sign
      s.fill(
        [
          [0, 190],
          [w, 160],
          [w, 560],
          [640, edge],
          [w, h - 60],
          [0, h - 40],
          [230, edge],
          [0, 600],
        ],
        C.dusk,
      );
      s.fill(
        [
          [0, edge + 20],
          [w, edge - 20],
          [w, edge - 8],
          [0, edge + 32],
        ],
        C.ink,
      );
      s.fill(
        [
          look([-0.32, 0, -0.3]),
          look([0.32, 0, -0.3]),
          look([0.7, 0, -1.1]),
          look([-0.6, 0, -1.1]),
        ],
        C.ink,
      );
      server(s, look, {}, [0.52, 0.62, 0.46], { rows: 2, w: 10 });
      top = look([0, 0.62, 0]);
    },
    over(s) {
      s.group('class="m on"', () => sign(s, top[0], top[1] + 6, 2.08, -3));
    },
  });
};

export const switching = (tall = false) => {
  const [w, h] = tall ? [1000, 1180] : [1500, 780];
  return panel({
    w,
    h,
    label:
      'How it works now: a track from the visitors comes to a switch. It leads to the main server, and a second track leads to the spare. A clock marks five minutes above the switch.',
    draw(s) {
      s.fill(all(w, h), C.shade);
      s.fill(
        tall
          ? [
              [0, 470],
              [w, 380],
              [w, h],
              [0, h],
            ]
          : [
              [0, 300],
              [w, 230],
              [w, h],
              [0, h],
            ],
        C.white,
      );
      const look = tall
        ? camera({ at: [0, 3.0, -4.4], to: [0, 0.2, 0.4], w, h, zoom: 1.0, cy: 0.56 })
        : camera({ at: [0, 2.5, -5.4], to: [0, 0.35, 0.3], w, h, zoom: 0.98, cy: 0.53 });
      const g = (x: number, z: number): P => look([x, 0, z]);
      const track = (line: [number, number][], live: boolean) => {
        const long = line.length - 1;
        for (let i = 0; i < long * 5; i++) {
          const k = Math.floor(i / 5);
          const t = (i % 5) / 5;
          const [a, b] = [line[k], line[k + 1]];
          const [x, z] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const [nx, nz] = [(-(b[1] - a[1]) / l) * 0.24, ((b[0] - a[0]) / l) * 0.24];
          s.line([g(x + nx, z + nz), g(x - nx, z - nz)], {
            w: 15,
            from: 1,
            to: 1,
            c: live ? C.ink : C.shade,
          });
        }
        for (const side of [-0.13, 0.13]) {
          const rail = line.map(([x, z], i): P => {
            const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(long, i + 1)]];
            const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
            return g(x + (-(b[1] - a[1]) / l) * side, z + ((b[0] - a[0]) / l) * side);
          });
          curve(s, rail, { w: 17, from: 1, to: 1 });
          if (live) curve(s, rail, { w: 7, from: 1, to: 1, c: C.green });
        }
      };
      const main: [number, number][] = tall
        ? [
            [-0.25, -1.9],
            [-0.25, -1.1],
            [-0.35, -0.5],
            [-0.62, 0.1],
            [-0.72, 0.8],
          ]
        : [
            [-3.1, -0.7],
            [-2.0, -0.72],
            [-1.2, -0.6],
            [-0.2, 0.0],
            [0.5, 0.3],
            [0.62, 0.6],
          ];
      const extra: [number, number][] = tall
        ? [
            [-0.25, -1.1],
            [-0.1, -0.55],
            [0.42, -0.1],
            [0.82, 0.5],
          ]
        : [
            [-1.2, -0.62],
            [-0.2, -0.95],
            [0.9, -0.98],
            [1.7, -0.75],
            [1.82, -0.4],
          ];
      track(extra, false);
      track(main, true);
      const big = tall ? { x: -0.72, z: 1.3 } : { x: 0.7, z: 1.05 };
      const small = tall ? { x: 0.92, z: 0.86 } : { x: 1.88, z: -0.05 };
      const b = server(s, look, big, tall ? [0.9, 1.3, 0.7] : [1, 1.35, 0.8], { rows: 4, w: 9 });
      const door = on(b.front, 0.3, 0, 0.4, 0.17);
      s.fill(door, C.ink);
      const c = server(s, look, small, tall ? [0.5, 0.6, 0.45] : [0.52, 0.6, 0.45], {
        rows: 2,
        w: 8,
      });
      s.fill(on(c.front, 0.25, 0, 0.5, 0.2), C.ink);
      // The switch
      const box = block(
        s,
        look,
        tall ? { x: 0.42, z: -1.05 } : { x: -1.15, z: -1.2 },
        [0.44, 0.2, 0.26],
        { top: C.dusk, front: C.pink, w: 8 },
      );
      const p = box.top(0.5, 0.5);
      s.line([p, [p[0] - 66, p[1] - 118]], { w: 20, from: 1, to: 1 });
      s.round(oval(p[0] - 70, p[1] - 126, 26), C.pink).loop(oval(p[0] - 70, p[1] - 126, 26), {
        w: 8,
      });
      clock(s, tall ? 790 : 330, tall ? 205 : 200, tall ? 112 : 104, 5 / 60, {
        stem: false,
        slice: C.green,
      });
    },
  });
};
