import { describe, expect, it } from 'bun:test';

import { ink, sample } from '../../concepts/panels/draw/ink.ts';
import { camera, ring } from '../../concepts/panels/draw/space.ts';

// The points a path goes through. After the start it's written in steps, each from the last point reached.
const points = (d) => {
  const all = [];
  let at = [0, 0];
  for (const [, letter, rest] of d.matchAll(/([Mlq])([^Mlqz]*)/g)) {
    const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    const each = letter === 'q' ? 4 : 2;
    for (let i = 0; i < n.length; i += each) {
      const from = letter === 'M' ? [0, 0] : at;
      for (let k = 0; k < each; k += 2) all.push([from[0] + n[i + k], from[1] + n[i + k + 1]]);
      at = all.at(-1);
    }
  }
  return all;
};

describe('the pen', () => {
  it('should draw the same line every time', () => {
    const line = [
      [10, 10],
      [300, 40],
    ];
    expect(ink(line)).toBe(ink(line));
  });
  it('should go from the first point to the last', () => {
    const at = sample(
      [
        [0, 0],
        [50, 80],
        [100, 0],
      ],
      true,
    );
    expect(at[0]).toEqual([0, 0]);
    expect(at.at(-1)).toEqual([100, 0]);
    expect(Math.min(...at.map(([x, y]) => Math.hypot(x - 50, y - 80)))).toBeLessThan(3);
  });
  it('should stay close to a straight line and never be thicker than asked', () => {
    const at = points(
      ink(
        [
          [0, 100],
          [400, 100],
        ],
        { w: 8 },
      ),
    );
    expect(at.length).toBeGreaterThan(8);
    for (const [, y] of at) expect(Math.abs(y - 100)).toBeLessThan(8);
    expect(Math.max(...at.map(([x]) => x))).toBeGreaterThan(395);
  });
  it('should cope with two points in one place', () => {
    expect(
      ink([
        [5, 5],
        [5, 5],
      ]),
    ).not.toMatch(/NaN|Infinity/);
  });
});

describe('the camera', () => {
  const look = camera({ at: [0, 1, -5], to: [0, 1, 0], w: 800, h: 600, zoom: 1 });
  it('should put what it looks at in the middle', () => {
    expect(look([0, 1, 0])).toEqual([400, 300]);
  });
  it('should keep up as up and right as right', () => {
    expect(look([0, 2, 0])[1]).toBeLessThan(300);
    expect(look([1, 1, 0])[0]).toBeGreaterThan(400);
  });
  it('should make things further away smaller', () => {
    const near = look([1, 1, 0])[0] - 400;
    const far = look([1, 1, 5])[0] - 400;
    expect(far).toBeGreaterThan(0);
    expect(far).toBeCloseTo(near / 2, 5);
  });
  it('should turn a round thing seen from the side into a flat oval', () => {
    const points = ring(look, [0, 0, 0], 1, 'y');
    const x = points.map((p) => p[0]);
    const y = points.map((p) => p[1]);
    const wide = Math.max(...x) - Math.min(...x);
    const high = Math.max(...y) - Math.min(...y);
    expect(high).toBeGreaterThan(0);
    expect(high).toBeLessThan(wide / 2);
  });
});
