import { describe, expect, it } from 'bun:test';

import {
  back,
  board,
  bridge,
  classic,
  forward,
  playTo,
  whoIsWhere,
} from '../../concepts/langton/ant.ts';

// A wall as big as it needs to be: only the light tiles are kept
const wall = (light = []) => {
  const set = new Set(light.map(([x, y]) => `${x},${y}`));
  return {
    get: (x, y) => (set.has(`${x},${y}`) ? 1 : 0),
    flip: (x, y) => (set.has(`${x},${y}`) ? set.delete(`${x},${y}`) : set.add(`${x},${y}`)),
    all: () => [...set].sort(),
  };
};
const NORTH = 0;
const EAST = 1;
const WEST = 3;

describe('the rule', () => {
  it('should turn a dark tile light and go right', () => {
    const w = wall();
    const ant = { x: 0, y: 0, d: NORTH };
    forward(ant, w);
    expect(w.get(0, 0)).toBe(1);
    expect(ant).toEqual({ x: 1, y: 0, d: EAST });
  });
  it('should turn a light tile dark and go left', () => {
    const w = wall([[0, 0]]);
    const ant = { x: 0, y: 0, d: NORTH };
    forward(ant, w);
    expect(w.get(0, 0)).toBe(0);
    expect(ant).toEqual({ x: -1, y: 0, d: WEST });
  });
  it('should be able to walk back exactly the way it came', () => {
    const w = wall([
      [2, 1],
      [0, 3],
      [-4, 0],
    ]);
    const before = w.all();
    const ant = { x: 0, y: 0, d: NORTH };
    for (let i = 0; i < 5000; i++) forward(ant, w);
    expect(w.all()).not.toEqual(before);
    for (let i = 0; i < 5000; i++) back(ant, w);
    expect(ant).toEqual({ x: 0, y: 0, d: NORTH });
    expect(w.all()).toEqual(before);
  });
});

describe('the long run on an empty wall', () => {
  it('should wander for about 10,000 steps and then build a bridge', () => {
    const run = classic(12000, NORTH);
    // On the bridge the same 104 steps come again and again, two tiles further on each time
    const again = (n) => {
      const [ax, ay] = run.at(n);
      const [bx, by] = run.at(n + 104);
      return Math.abs(ax - bx) === 2 && Math.abs(ay - by) === 2;
    };
    expect(run.road).toBeGreaterThan(9500);
    expect(run.road).toBeLessThan(10700);
    for (let n = run.road; n < 11800; n++) expect(again(n)).toBe(true);
    expect(again(run.road - 1)).toBe(false);
  });
  it('should go in a different corner for each way the ant looks at the start', () => {
    const corners = [0, 1, 2, 3].map((d) => {
      const run = classic(12000, d);
      const [ax, ay] = run.at(11000);
      const [bx, by] = run.at(11104);
      return `${Math.sign(bx - ax)},${Math.sign(by - ay)}`;
    });
    expect(new Set(corners).size).toBe(4);
  });
});

describe('a bridge between two pictures', () => {
  it('should go the way it was asked to, as far as it was asked to', () => {
    for (const side of [1, -1]) {
      const cells = bridge(side, 40);
      const [x, y] = cells.at(-1);
      expect(y).toBeGreaterThanOrEqual(38);
      expect(Math.sign(x)).toBe(side);
      expect(Math.abs(Math.abs(x) - y)).toBeLessThan(12);
    }
  });
  it('should start on a clean wall, so nothing but the bridge is there', () => {
    const w = wall();
    for (const [x, y] of bridge(1, 30)) w.flip(x, y);
    const spots = w.all().map((s) => s.split(',').map(Number));
    // A straight strip: every light tile is close to the diagonal
    for (const [x, y] of spots) expect(Math.abs(x - y)).toBeLessThan(14);
    expect(spots.length).toBeGreaterThan(80);
  });
});

describe('putting a picture together', () => {
  const sizes = [
    [56, 35],
    [36, 24],
    [34, 22],
  ];
  it('should end with every tile of the picture light and every other one dark', () => {
    for (const [cols, rows] of sizes) {
      const { mess, path } = board(cols, rows, 7);
      const w = wall(mess);
      for (const [x, y] of path) w.flip(x, y);
      expect(w.all().length).toBe(cols * rows);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) expect(w.get(x, y)).toBe(1);
    }
  });
  it('should follow the rule at every step, for every ant', () => {
    const { mess, path, ants } = board(56, 35, 3);
    const w = wall(mess);
    const now = Array.from({ length: ants }, () => null);
    path.forEach(([x, y], n) => {
      const who = n % ants;
      const was = now[who];
      if (was) {
        const step = [x - was.x, y - was.y];
        const moves = [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ];
        const d = moves.findIndex(([a, b]) => a === step[0] && b === step[1]);
        expect(d).toBeGreaterThanOrEqual(0);
        if (was.d !== null) expect(d).toBe((was.d + (was.light ? 3 : 1)) % 4);
        now[who] = { x, y, d, light: w.get(x, y) };
      } else now[who] = { x, y, d: null, light: w.get(x, y) };
      w.flip(x, y);
    });
  });
  it('should start with a real mess all over the picture', () => {
    for (const [cols, rows] of sizes) {
      const { mess } = board(cols, rows, 7);
      const inside = new Set(
        mess.filter(([x, y]) => x >= 0 && y >= 0 && x < cols && y < rows).map((c) => c.join()),
      );
      const gone = 1 - inside.size / (cols * rows);
      expect(gone).toBeGreaterThan(0.25);
      expect(gone).toBeLessThan(0.65);
      // No corner is left alone
      for (const [cx, cy] of [
        [0, 0],
        [cols / 2, 0],
        [0, rows / 2],
        [cols / 2, rows / 2],
      ]) {
        let holes = 0;
        for (let y = Math.floor(cy); y < Math.floor(cy + rows / 2); y++)
          for (let x = cx; x < cx + cols / 2; x++) if (!inside.has(`${x},${y}`)) holes++;
        expect(holes / ((cols * rows) / 4)).toBeGreaterThan(0.12);
      }
    }
  });
  it('should not walk far over the words beside the picture', () => {
    for (const [cols, rows] of sizes) {
      const { path } = board(cols, rows, 7);
      for (const [x, y] of path) {
        expect(x).toBeGreaterThan(-9);
        expect(x).toBeLessThan(cols + 8);
        expect(y).toBeGreaterThan(-9);
        expect(y).toBeLessThan(rows + 8);
      }
    }
  });
  it('should draw any shape, not only a full rectangle', () => {
    const shape = ['##..##', '#.##.#', '..##..'];
    const { mess, path } = board(6, 3, 5, shape);
    const w = wall(mess);
    for (const [x, y] of path) w.flip(x, y);
    const want = shape.flatMap((row, y) =>
      [...row].flatMap((c, x) => (c === '#' ? [`${x},${y}`] : [])),
    );
    expect(w.all()).toEqual(want.sort());
  });
});

describe('scrolling', () => {
  it('should come back to the same wall when you scroll back', () => {
    const { mess, path } = board(36, 24, 2);
    const w = wall(mess);
    const start = w.all();
    let n = 0;
    for (const to of [300, 2000, 900, path.length, 40, 0]) {
      n = playTo(path, n, to, w.flip);
      expect(n).toBe(to);
    }
    expect(w.all()).toEqual(start);
  });
  it('should know where each ant is and which way it looks', () => {
    const run = classic(500, NORTH);
    const [ant] = whoIsWhere(run.path, 1, 200);
    expect([ant.x, ant.y]).toEqual(run.at(200));
    const next = run.at(201);
    expect([Math.round(ant.x + ant.to[0]), Math.round(ant.y + ant.to[1])]).toEqual(next);
  });
});
