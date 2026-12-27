import { describe, expect, it } from 'bun:test';
import { along, onward } from '../../src/views/Ant/path.ts';

describe('the way down the page', () => {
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
});
