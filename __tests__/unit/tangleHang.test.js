import { describe, expect, it } from 'bun:test';
import { Ring, springs } from '../../src/views/Tangle/hang.ts';

// One wire of points, hanging where `goal` says, with a pointer resting at `hand`
function hang({ from = 0, goal, seconds, fps = 60, combed = 0, ring = 0 }) {
  const pos = goal.map(([x, y]) => [x + from, y + from]);
  const vel = goal.map(() => [0, 0]);
  const dt = 1 / fps;
  const parts = Math.ceil(dt / 0.02);
  let most = 0;
  for (let t = 0; t < seconds; t += dt)
    for (let n = 0; n < parts; n++) {
      const { stiff, damp } = springs(combed, ring);
      goal.forEach(([gx, gy], i) => {
        [gx, gy].forEach((to, axis) => {
          vel[i][axis] += ((to - pos[i][axis]) * stiff - vel[i][axis] * damp) * (dt / parts);
          pos[i][axis] += vel[i][axis] * (dt / parts);
        });
        most = Math.max(most, pos[i][0] - gx);
      });
    }
  return { pos, speed: Math.max(...vel.flat().map(Math.abs)), most };
}
const wire = Array.from({ length: 40 }, (_, i) => [i * 0.05 - 1, Math.sin(i * 0.3) * 0.1]);

describe('wires at rest', () => {
  for (const fps of [60, 24])
    it(`stand still two seconds after a big move, at ${fps} frames a second`, () => {
      expect(hang({ from: 3, goal: wire, seconds: 2, fps }).speed).toBeLessThan(0.002);
    });
  it('arrive without swinging past their place', () => {
    expect(hang({ from: -3, goal: wire, seconds: 2 }).most).toBeLessThan(0.02);
  });
  it('arrive combed without ringing when nobody plucked them', () => {
    expect(hang({ from: 1, goal: wire, seconds: 1, combed: 1 }).speed).toBeLessThan(0.01);
  });
});

describe('a plucked wire', () => {
  it('sounds for a moment, then is quiet', () => {
    const ring = new Ring(3);
    ring.pluck(1);
    for (let t = 0; t < 0.4; t += 0.02) ring.step(0.02);
    expect(ring.of(1)).toBeGreaterThan(0.5);
    expect(ring.of(0)).toBe(0);
    for (let t = 0; t < 2.2; t += 0.02) ring.step(0.02);
    expect(ring.of(1)).toBe(0);
  });
  it('keeps swinging while it sounds, and is damped after', () => {
    expect(springs(1, 1).damp).toBeLessThan(8);
    expect(springs(1, 0).damp).toBeGreaterThan(30);
  });
});
