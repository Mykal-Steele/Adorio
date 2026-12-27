import { describe, expect, it } from 'bun:test';
import { HIGH, lid, plan, SLOPE, stopNames, WIDE } from '../../src/views/Ant/place.ts';

const { world, way, marks, wires } = plan();

describe('the box', () => {
  it('is as wide as the pencil on its wall says', () => {
    expect(WIDE).toBe(24.5);
  });
  it('has a lid that slopes down to the right', () => {
    expect(lid(-5, 0, 0).y).toBeGreaterThan(lid(5, 0, 0).y);
    expect(SLOPE).toBeGreaterThan(0.2);
    expect(SLOPE).toBeLessThan(0.3);
  });
  it('has every wire plugged in at both ends', () => {
    for (const { points, name } of wires) {
      const [a, b] = [points[0], points[points.length - 1]];
      // Its own thickness counts, so an end in the open is as far as the wire is thick
      expect([name, world.far(a) < -0.07, world.far(b) < -0.07]).toEqual([name, true, true]);
    }
  });
});

describe('the way through it', () => {
  it('has a place for every stop, one after the other', () => {
    expect(marks.length).toBe(stopNames.length);
    marks.forEach((far, i) => i && expect(far).toBeGreaterThan(marks[i - 1] + 3));
    expect(marks[0]).toBeLessThan(4);
    expect(marks.at(-1)).toBeLessThanOrEqual(way.long);
  });

  it('stays on things all the way and never jumps', () => {
    let last = way.spot(0).at;
    for (let d = 0; d <= way.long; d += 0.1) {
      const { at } = way.spot(d);
      expect(at.distanceTo(last)).toBeLessThan(0.17);
      expect(world.far(at)).toBeGreaterThan(HIGH * 0.4);
      expect(world.far(at)).toBeLessThan(HIGH * 1.7);
      last = at;
    }
  });

  it('is upside down under the lid and the right way up on the boards', () => {
    const up = (name) => way.spot(marks[stopNames.indexOf(name)]).up;
    expect(up('check-in-box').y).toBeGreaterThan(0.9);
    expect(up('city-wallet').y).toBeLessThan(-0.9);
    expect(up('class-bot').y).toBeLessThan(-0.9);
    for (const name of ['homes', 'coding-challenges', 'chess-engine', 'contact'])
      expect(up(name).y).toBeGreaterThan(0.9);
    expect(up('more').z).toBeGreaterThan(0.9);
  });
});
