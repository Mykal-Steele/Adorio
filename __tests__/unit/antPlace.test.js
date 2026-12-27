import { describe, expect, it } from 'bun:test';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio.ts';
import {
  lid,
  lift,
  OFF,
  SLOPE,
  skillWire,
  stopNames,
  WIDE,
  wiring,
  worlds,
} from '../../src/views/Ant/place.ts';
import { screen, view } from '../../src/views/Ant/view.ts';

const count = portfolioData.skills.length;
const wires = wiring(count);

describe('the box', () => {
  it('is as wide as the real one', () => {
    expect(WIDE).toBe(24.5);
  });
  it('has a lid that slopes down to the right', () => {
    expect(lid(-5, 0, 0).y).toBeGreaterThan(lid(5, 0, 0).y);
    expect(SLOPE).toBeGreaterThan(0.2);
    expect(SLOPE).toBeLessThan(0.3);
  });
  it('has a wire for every skill, plugged in at both ends', () => {
    expect(wires.filter(({ name }) => name.startsWith('skill'))).toHaveLength(count);
    for (const { points, name, thick } of wires) {
      if (name === 'power') continue;
      const [a, b] = [points[0], points.at(-1)];
      expect([name, worlds(7).far(a) < thick, worlds(7).far(b) < thick]).toEqual([
        name,
        true,
        true,
      ]);
    }
  });
  it('keeps the wires far enough apart to press one with a finger or a mouse', () => {
    const room = { w: 1440, h: 810, wide: 0.6, tall: 0.9 };
    const { k } = view(7, room);
    const xs = Array.from({ length: count }, (_, i) => screen(skillWire(i, count)[12])[0] / k);
    xs.forEach((x, i) => i && expect(x - xs[i - 1]).toBeGreaterThan(8));
  });
});

describe('the lid', () => {
  it('is on until the ant has left it, and out of the picture at the next stop', () => {
    expect(lift(0)).toBe(0);
    expect(lift(OFF)).toBe(0);
    const room = { w: 1440, h: 810, wide: 0.6, tall: 0.9 };
    const i = stopNames.indexOf('city-wallet');
    const { b, k } = view(i, room);
    const low = lid(12, 0, 11);
    low.y += lift(i);
    expect((screen(low)[1] - b) / k).toBeGreaterThan(810 / 2);
  });
  it('only goes up on the way down the page', () => {
    for (let p = 0; p < 11; p += 0.05) expect(lift(p + 0.05)).toBeGreaterThanOrEqual(lift(p));
  });
});
