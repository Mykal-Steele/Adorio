import { describe, expect, it } from 'bun:test';
import { Vector3 } from 'three';
import { block, tube, World } from '../../src/views/Ant/solid.ts';
import { Walker, trail } from '../../src/views/Ant/walk.ts';

const v = (x, y, z) => new Vector3(x, y, z);
const HIGH = 0.3;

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

describe('walking', () => {
  it('goes over the edge and on along the underside', () => {
    const world = new World([block(v(0, 0, 0), v(8, 1, 8))]);
    const ant = new Walker(world, v(0, 1, 0), HIGH);
    let side = false;
    for (let i = 0; i < 400 && ant.up.y > -0.98; i++) {
      // Always straight ahead, whatever that is on this side
      ant.go(i ? ant.head.clone() : v(1, 0, 0), 0.05);
      expect(world.far(ant.at)).toBeCloseTo(HIGH, 1);
      if (ant.up.x > 0.95) side = true;
    }
    expect(side).toBe(true);
    expect(ant.up.y).toBeLessThan(-0.98);
    expect(ant.head.x).toBeLessThan(-0.95);
  });

  it('climbs a wall it walks into', () => {
    const world = new World([
      block(v(0, 0, 0), v(10, 1, 10)),
      block(v(5, 3, 0), v(1, 8, 10)),
    ]);
    const ant = new Walker(world, v(0, 1, 0), HIGH);
    for (let i = 0; i < 160; i++) ant.go(i ? ant.head.clone() : v(1, 0, 0), 0.05);
    expect(ant.up.x).toBeLessThan(-0.95);
    expect(ant.at.y).toBeGreaterThan(2);
  });

  it('walks along a wire without falling off', () => {
    const wire = [v(0, 0, 0), v(2, 1, 0), v(4, 0, 1), v(6, 2, 0)];
    const world = new World([tube(wire, 0.12)]);
    const ant = new Walker(world, v(0, 0.5, 0), HIGH);
    for (const to of wire.slice(1)) for (let i = 0; i < 60; i++) ant.toward(to, 0.05);
    expect(ant.at.distanceTo(wire[3])).toBeLessThan(HIGH + 0.35);
    expect(world.far(ant.at)).toBeCloseTo(HIGH, 1);
  });

  it('keeps its head at a right angle to its back', () => {
    const world = new World([block(v(0, 0, 0), v(8, 1, 8))]);
    const ant = new Walker(world, v(0, 1, 0), HIGH);
    for (let i = 0; i < 200; i++) {
      ant.go(v(1, 0.4, 0.3), 0.05);
      expect(Math.abs(ant.head.dot(ant.up))).toBeLessThan(1e-6);
      expect(ant.head.length()).toBeCloseTo(1, 6);
    }
  });
});

describe('a trail', () => {
  const world = new World([
    block(v(0, 0, 0), v(10, 1, 10)),
    tube([v(3, 0.4, 0), v(3, 3, 0), v(-3, 3, 0), v(-3, 5.3, 0)], 0.15),
    block(v(-4, 5.5, 0), v(3, 0.6, 3)),
  ]);
  const marks = [
    v(-3, 0.5, 3),
    v(3, 0.5, 0),
    v(3, 2.5, 0),
    v(-1, 3, 0),
    v(-3, 4.5, 0),
    v(-4, 5.2, 0),
    v(-5.5, 5.5, 0),
    v(-4.5, 5.8, 0),
  ];
  const way = trail(world, marks, HIGH);

  it('comes past every mark, in order', () => {
    expect(way.marks.length).toBe(marks.length);
    marks.forEach((mark, i) => {
      expect(way.spot(way.marks[i]).at.distanceTo(mark)).toBeLessThan(HIGH + 0.6);
      if (i) expect(way.marks[i]).toBeGreaterThan(way.marks[i - 1]);
    });
  });

  it('says so when a mark is on the far side of something', () => {
    const under = [v(-3, 5.2, 1), v(-4, 5.8, 0)];
    expect(() => trail(world, under, HIGH)).toThrow('No way to mark 1');
  });

  it('never leaves the surface or jumps', () => {
    let last = way.spot(0).at;
    for (let d = 0; d <= way.long; d += 0.1) {
      const { at, up, head } = way.spot(d);
      expect(at.distanceTo(last)).toBeLessThan(0.16);
      expect(world.far(at)).toBeGreaterThan(HIGH * 0.5);
      expect(world.far(at)).toBeLessThan(HIGH * 1.6);
      expect(Math.abs(up.dot(head))).toBeLessThan(0.02);
      last = at;
    }
  });
});
