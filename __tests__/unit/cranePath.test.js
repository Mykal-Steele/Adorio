import { describe, expect, it } from 'bun:test';
import { along, distance, spots, nearest, drop, GAP } from '../../src/views/Crane/path.ts';

describe('the way through the port', () => {
  const tops = [0, 1000, 2000, 3500];

  it('stands exactly at a stop when you jump to it', () => {
    tops.forEach((top, i) => expect(along(top, tops)).toBe(i));
  });

  it('waits at every stop before moving on, and arrives before the next one starts', () => {
    expect(along(120, tops)).toBe(0);
    expect(along(900, tops)).toBe(1);
    expect(along(500, tops)).toBeCloseTo(0.5, 5);
  });

  it('never goes backwards while you scroll down', () => {
    let last = -1;
    for (let y = -50; y < 4200; y += 7) {
      const p = along(y, tops);
      expect(p).toBeGreaterThanOrEqual(last);
      last = p;
    }
    expect(last).toBe(3);
  });

  it('steps back until both the width and the height fit', () => {
    const fov = 22;
    const tan = Math.tan((fov / 2) * (Math.PI / 180));
    // A wide screen is limited by its height, a phone by its width
    expect(distance({ wide: 4, tall: 5 }, 2, fov)).toBeCloseTo(5 / 2 / tan, 5);
    expect(distance({ wide: 4, tall: 5 }, 0.5, fov)).toBeCloseTo(8 / 2 / tan, 5);
  });

  it('puts the container on the plot it is let go over', () => {
    expect(nearest(-9)).toBe(3);
    expect(nearest(0.4)).toBe(4);
    expect(nearest(400)).toBe(5);
    expect(nearest(-400)).toBe(0);
    expect(spots[4]).toBe(0);
  });
});

describe('letting go of the container', () => {
  it('goes to the plot it was carried to', () => {
    expect(drop(4, spots[2] + 1)).toBe(2);
  });

  it('goes on to the neighbour after a short, clear throw', () => {
    expect(drop(3, spots[3] + GAP * 0.35)).toBe(4);
    expect(drop(3, spots[3] - GAP * 0.35)).toBe(2);
  });

  it('comes back down after a small nudge', () => {
    expect(drop(3, spots[3] + GAP * 0.15)).toBe(3);
  });

  it('stays on the quay at both ends', () => {
    expect(drop(0, spots[0] - GAP)).toBe(0);
    expect(drop(5, spots[5] + GAP)).toBe(5);
  });
});
