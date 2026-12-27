import { describe, expect, it } from 'bun:test';

import { aim } from '../../concepts/water/aim.ts';
import { CELL, distances, Water } from '../../concepts/water/water.ts';

// A picture of what's solid, one cell per character. # is solid.
function solid(rows) {
  const w = rows[0].length;
  const mask = new Uint8Array(w * rows.length);
  rows.forEach((r, y) => [...r].forEach((c, x) => (mask[y * w + x] = c === '#' ? 1 : 0)));
  return { w, h: rows.length, far: distances(mask, w, rows.length) };
}
// The same as a function of page pixels, the way the water asks
function ground(rows) {
  const { w, h, far } = solid(rows);
  return (x, y) => {
    const cx = Math.floor(x / CELL);
    const cy = Math.floor(y / CELL);
    return cx < 0 || cy < 0 || cx >= w || cy >= h ? 999 : far[cy * w + cx];
  };
}
let seed = 1;
const dice = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
// As much as the tap on the page gives: 36 px wide and 560 px a second
const pour = (water, { x, y, seconds, each = 2, floor = 1e9 }) => {
  for (let i = 0; i < seconds * 60; i++) {
    for (let k = 0; k < each; k++) water.add(x + (dice() - 0.5) * 36, y - k * 6, 0, 560, 0);
    water.step(1 / 60, -1e9, floor);
  }
};
const cup = [
  ...Array.from({ length: 80 }, () => '##'.padEnd(78, ' ') + '##'),
  ...Array.from({ length: 6 }, () => '#'.repeat(80)),
];

describe('distances', () => {
  it('should be below zero inside something solid and grow outside it, in pixels', () => {
    const { w, far } = solid([
      '.......',
      '.......',
      '..###..',
      '..###..',
      '..###..',
      '.......',
      '.......',
    ]);
    expect(far[3 * w + 3]).toBeLessThan(0);
    expect(far[1 * w + 3]).toBeGreaterThan(0);
    expect(far[0 * w + 3]).toBeCloseTo(far[1 * w + 3] + CELL, 0);
    expect(far[3 * w + 0]).toBeCloseTo(far[0 * w + 3], 0);
  });
  it('should be far everywhere when nothing is solid', () => {
    const { far } = solid(['....', '....']);
    expect(Math.min(...far)).toBeGreaterThan(50);
  });
});

describe('letters that behave like water', () => {
  it('should fall when nothing holds them', () => {
    const water = new Water(100, () => 999);
    water.add(50, 0, 0, 0, 7);
    for (let i = 0; i < 30; i++) water.step(1 / 60, -1e9, 1e9);
    expect(water.y[0]).toBeGreaterThan(100);
    expect(water.x[0]).toBeCloseTo(50, 0);
    expect(water.glyph[0]).toBe(7);
  });
  it('should stay in a cup, lie flat in it, and never go through its walls', () => {
    const g = ground(cup);
    const water = new Water(600, g);
    pour(water, { x: 40 * CELL, y: 20, seconds: 3 });
    for (let i = 0; i < 240; i++) water.step(1 / 60, -1e9, 1e9);
    expect(water.n).toBe(360);
    let top = [1e9, 1e9, 1e9];
    for (let i = 0; i < water.n; i++) {
      expect(water.x[i]).toBeGreaterThan(0);
      expect(water.x[i]).toBeLessThan(80 * CELL);
      expect(water.y[i]).toBeLessThan(80.5 * CELL);
      const third = Math.min(2, Math.floor(water.x[i] / ((80 * CELL) / 3)));
      top[third] = Math.min(top[third], water.y[i]);
    }
    // Water finds its level: a heap of sand would be much higher in the middle
    expect(Math.max(...top) - Math.min(...top)).toBeLessThan(26);
  });
  it('should not get through a wall when a lot is poured in hard, only over the rim', () => {
    let through = 0;
    for (let s = 1; s <= 40; s++) {
      let a = s * 7919;
      const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
      const water = new Water(600, ground(cup));
      const outside = new Set();
      for (let t = 0; t < 240; t++) {
        for (let k = 0; k < 3 && t < 120; k++)
          water.add(40 * CELL + (r() - 0.5) * 14, 20 - k * 6, 0, 400, t * 3 + k);
        water.step(1 / 60, -1e9, 1e9);
        for (let i = 0; i < water.n; i++) {
          const inside = water.x[i] > 0 && water.x[i] < 80 * CELL && water.y[i] < 80.5 * CELL;
          if (inside || outside.has(water.glyph[i])) continue;
          outside.add(water.glyph[i]);
          if (water.y[i] > 30) through++;
        }
      }
    }
    expect(through).toBe(0);
  }, 20_000);
  it('should take up room, so more of it stands higher', () => {
    const level = (seconds) => {
      const water = new Water(900, ground(cup));
      pour(water, { x: 40 * CELL, y: 10, seconds });
      for (let i = 0; i < 240; i++) water.step(1 / 60, -1e9, 1e9);
      const ys = [...water.y.slice(0, water.n)].sort((a, b) => a - b);
      return ys[Math.floor(ys.length * 0.05)];
    };
    expect(level(1)).toBeGreaterThan(level(3) + 15);
  });
  it('should run down a slope and off its low end', () => {
    const slope = Array.from({ length: 50 }, (_, y) =>
      Array.from({ length: 100 }, (_, x) =>
        x < 80 && y > 15 + x * 0.12 && y < 24 + x * 0.12 ? '#' : ' ',
      ).join(''),
    );
    const water = new Water(500, ground(slope));
    pour(water, { x: 15 * CELL, y: 0, seconds: 1 });
    for (let i = 0; i < 300; i++) water.step(1 / 60, -1e9, 1e9);
    let right = 0;
    for (let i = 0; i < water.n; i++) if (water.x[i] > 78 * CELL) right++;
    expect(right / water.n).toBeGreaterThan(0.5);
  });
  it('should forget letters that left the part of the page you can see', () => {
    const water = new Water(500, () => 999);
    pour(water, { x: 50, y: 0, seconds: 1, floor: 300 });
    for (let i = 0; i < 90; i++) water.step(1 / 60, -200, 300);
    expect(water.n).toBe(0);
  });
  it('should never hold more letters than it may, and lose the oldest first', () => {
    const water = new Water(50, () => 999);
    for (let i = 0; i < 80; i++) water.add(i, 0, 0, 0, i);
    expect(water.n).toBe(50);
    expect([...water.glyph.slice(0, 50)].sort((a, b) => a - b)[0]).toBe(30);
  });
  it('should come to rest after the tap closes, so nothing has to be drawn', () => {
    const water = new Water(400, ground(cup));
    pour(water, { x: 40 * CELL, y: 20, seconds: 3 });
    let frames = 0;
    while (water.moving && frames < 60 * 8) {
      water.step(1 / 60, -1e9, 1e9);
      frames++;
    }
    expect(water.moving).toBe(false);
    water.add(100, 0, 0, 0, 1);
    expect(water.moving).toBe(true);
  });
  it('should be quick enough for a phone: 600 letters in well under 4 ms a frame here', () => {
    const water = new Water(600, ground(cup));
    pour(water, { x: 40 * CELL, y: 0, seconds: 4 });
    const from = performance.now();
    for (let i = 0; i < 120; i++) water.step(1 / 60, -1e9, 1e9);
    expect((performance.now() - from) / 120).toBeLessThan(4);
  });
});

describe('where the tap goes', () => {
  const view = 700;
  // Something solid from x0 to x1, y pixels under the tap
  const blocks = (list) => (x, y) =>
    list.some(([x0, x1, top]) => x > x0 && x < x1 && y > top && y < top + 200) ? -5 : 40;
  it('should move off something right under it, to where the water has room to fall', () => {
    const x = aim(
      blocks([
        [100, 700, 20],
        [800, 1200, 400],
      ]),
      400,
      0,
      view,
      1400,
      36,
    );
    expect(x).toBeGreaterThan(800);
    expect(x).toBeLessThan(1200);
  });
  it('should rather land on something in sight than fall past everything', () => {
    const x = aim(blocks([[500, 700, 350]]), 100, 0, view, 1400, 36);
    expect(x).toBeGreaterThan(500);
    expect(x).toBeLessThan(700);
  });
  it('should stay where it is when that is about as good', () => {
    expect(aim(blocks([[300, 1100, 400]]), 620, 0, view, 1400, 36)).toBe(620);
  });
  it('should only look between two places when it has to, like over the basin', () => {
    const x = aim(blocks([[600, 1000, 60]]), 900, 0, view, 1400, 36, 700, 1300);
    expect(x).toBeGreaterThan(1000);
    expect(x).toBeLessThanOrEqual(1300);
  });
  it('should keep the whole tap on the page', () => {
    const x = aim(blocks([[60, 1340, 5]]), 700, 0, view, 1400, 36);
    expect(x).toBeGreaterThanOrEqual(40);
    expect(x).toBeLessThanOrEqual(1360);
  });
});
