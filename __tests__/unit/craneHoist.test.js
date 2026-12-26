import { describe, expect, it } from 'bun:test';
import { Hoist } from '../../src/views/Crane/hoist.ts';

const make = () => new Hoist({ left: -4, right: 4, floor: 0, roof: 6, top: 12 });
const run = (hoist, seconds, dt = 1 / 60, each = () => {}) => {
  for (let t = 0; t < seconds; t += dt) {
    each(t);
    hoist.step(dt);
  }
};

describe('the hoist', () => {
  it('stands on the ground until somebody takes it', () => {
    const hoist = make();
    run(hoist, 2);
    expect(hoist.y).toBe(0);
    expect(hoist.angle).toBe(0);
  });

  it('comes up to the hand and hangs straight in the end', () => {
    const hoist = make();
    hoist.hold(2, 4);
    run(hoist, 12);
    expect(hoist.x).toBeCloseTo(2, 1);
    expect(hoist.y).toBeCloseTo(4, 1);
    expect(Math.abs(hoist.angle)).toBeLessThan(0.02);
  });

  it('trails behind when it is pulled to the right', () => {
    const hoist = make();
    hoist.hold(-3, 4);
    run(hoist, 8);
    hoist.hold(3, 4);
    run(hoist, 0.35);
    // Hanging back to the left of the hook
    expect(hoist.x).toBeLessThan(hoist.hook);
    expect(hoist.angle).toBeLessThan(-0.03);
  });

  it('never swings through the legs or into the ground', () => {
    const hoist = make();
    let far = 0;
    let low = 9;
    run(hoist, 10, 1 / 60, (t) => {
      hoist.hold(Math.sin(t * 5) > 0 ? 90 : -90, 1);
      far = Math.max(far, Math.abs(hoist.x));
      low = Math.min(low, hoist.y);
    });
    expect(far).toBeLessThanOrEqual(5);
    expect(low).toBeGreaterThanOrEqual(0);
  });

  it('lands once, flat, and says how hard', () => {
    const hoist = make();
    hoist.hold(1, 5);
    run(hoist, 8);
    hoist.let();
    const hits = [];
    run(hoist, 8, 1 / 60, () => hoist.landed && hits.push(hoist.landed));
    expect(hits).toHaveLength(1);
    expect(hits[0]).toBeGreaterThan(0);
    expect(hoist.y).toBe(0);
    expect(hoist.angle).toBe(0);
  });

  it('moves the same on a slow computer', () => {
    const fast = make();
    const slow = make();
    for (const hoist of [fast, slow]) hoist.hold(3, 4);
    run(fast, 1.5, 1 / 60);
    run(slow, 1.5, 1 / 12);
    expect(Math.abs(fast.x - slow.x)).toBeLessThan(0.25);
    expect(Math.abs(fast.y - slow.y)).toBeLessThan(0.25);
  });
});
