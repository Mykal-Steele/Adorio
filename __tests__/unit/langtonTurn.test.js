import { describe, expect, it } from 'bun:test';

import { built, stopsOf } from '../../concepts/langton/layout.ts';

const VIEW = 800;

describe('where Langton’s page stops', () => {
  it('should give every window-sized part one stop, and the reading part the last one', () => {
    const parts = [
      { top: 0, high: 800 },
      { top: 800, high: 800 },
      { top: 1600, high: 760 },
    ];
    expect(stopsOf(parts, VIEW, 2360)).toEqual([0, 800, 1600, 2360]);
  });
  it('should stop a second time at the lower end of a part that is taller than the window', () => {
    expect(stopsOf([{ top: 800, high: 1100 }], VIEW, 1900)).toEqual([800, 1100, 1900]);
  });
  it('should not stop twice for a pixel or two', () => {
    expect(stopsOf([{ top: 800, high: 802 }], VIEW, 1602)).toEqual([800, 1602]);
  });
});

describe('how much of a picture the ants have put together', () => {
  it('should be all of it at its own stop, and between two stops of the same part', () => {
    expect(built(800, 800, 800, VIEW)).toBe(1);
    expect(built(900, 800, 1100, VIEW)).toBe(1);
  });
  it('should be all of it when a browser rests a part of a pixel away', () => {
    expect(built(800, 800.6, 800.6, VIEW)).toBe(1);
    expect(built(801, 800.2, 800.2, VIEW)).toBe(1);
  });
  it('should come apart a little on a small pull, and still be easy to recognise', () => {
    // The hardest pull that doesn't turn the page moves it 14% of the window, see hand.ts
    const pulled = built(800 + VIEW * 0.14, 800, 800, VIEW);
    expect(pulled).toBeLessThan(0.92);
    expect(pulled).toBeGreaterThan(0.7);
  });
  it('should be the same going up and going down', () => {
    expect(built(700, 800, 800, VIEW)).toBe(built(900, 800, 800, VIEW));
  });
  it('should not have begun a whole window away, and never leave 0 to 1', () => {
    expect(built(0, 800, 800, VIEW)).toBe(0);
    for (let y = -2000; y < 4000; y += 37) {
      const b = built(y, 800, 1100, VIEW);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThanOrEqual(1);
    }
  });
});
