import { describe, expect, it } from 'bun:test';
import { along, spots, nearest, drop, GAP, onward, rest } from '../../src/views/Crane/path.ts';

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

  it('shows the rest of a long text first, and only then goes on', () => {
    const tops = [0, 1000, 2300];
    const extra = [0, 300, 0];
    for (const y of [1000, 1150, 1300]) expect(along(y, tops, extra)).toBe(1);
    expect(along(1800, tops, extra)).toBeCloseTo(1.5, 5);
    expect(along(2300, tops, extra)).toBe(2);
    expect(rest(1, 900, tops, extra)).toBe(0);
    expect(rest(1, 1150, tops, extra)).toBe(150);
    expect(rest(1, 1900, tops, extra)).toBe(300);
  });

  it('goes on to the next stop after any real scroll, whichever way it went', () => {
    expect(onward(245, tops, true)).toBe(1);
    expect(onward(60, tops, true)).toBe(1);
    expect(onward(850, tops, true)).toBe(1);
    expect(onward(1200, tops, true)).toBe(2);
    expect(onward(1900, tops, false)).toBe(1);
    expect(onward(3440, tops, false)).toBe(2);
  });

  it('stays put when it only slipped a little, and at both ends', () => {
    expect(onward(20, tops, true)).toBe(0);
    expect(onward(1990, tops, false)).toBe(2);
    expect(onward(3500, tops, true)).toBe(3);
    expect(onward(3600, tops, true)).toBe(3);
    expect(onward(0, tops, false)).toBe(0);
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
