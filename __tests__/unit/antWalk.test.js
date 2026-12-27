import { describe, expect, it } from 'bun:test';
import { Vector3 } from 'three';
import { block, tube, World } from '../../src/views/Ant/solid.ts';

const v = (x, y, z) => new Vector3(x, y, z);

describe('what the ant stands on', () => {
  const world = new World([block(v(0, 0, 0), v(4, 1, 4)), tube([v(0, 5, 0), v(6, 5, 0)], 0.2)]);

  it('knows how far away the nearest thing is', () => {
    expect(world.far(v(0, 3, 0))).toBeCloseTo(1.8, 5);
    expect(world.far(v(0, 1.6, 0))).toBeCloseTo(1.1, 5);
    expect(world.far(v(7.2, 5, 0))).toBeCloseTo(1, 5);
    expect(world.far(v(0, 0, 0))).toBeLessThan(0);
  });

  it('knows which way is off the surface', () => {
    expect(world.off(v(0, 1, 0)).y).toBeCloseTo(1, 2);
    expect(world.off(v(0, -1, 0)).y).toBeCloseTo(-1, 2);
    expect(world.off(v(3, 5, 0.5)).z).toBeCloseTo(1, 2);
  });

  it('takes a turned block', () => {
    const slope = new World([block(v(0, 0, 0), v(10, 1, 10), v(0, 0, -Math.PI / 6))]);
    const off = slope.off(v(0.5, 0.9, 0));
    expect(off.x).toBeCloseTo(0.5, 2);
    expect(off.y).toBeCloseTo(Math.cos(Math.PI / 6), 2);
  });
});
