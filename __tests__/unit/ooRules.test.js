import { describe, expect, it } from 'bun:test';
import { along, fit, pack, pay, reels, rolled, scaled, turnTo } from '../../src/views/Oo/rules.ts';

const area = (r) => Math.PI * r * r;

describe('the way down the page', () => {
  const tops = [0, 1000, 2000, 3500];

  it('stands exactly at a stop when you jump to it', () => {
    tops.forEach((top, i) => expect(along(top, tops)).toBe(i));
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
});

describe('the drawing', () => {
  it('fits its box into any space, in the middle, without stretching', () => {
    const wide = fit({ w: 10, h: 5 }, { x: 0, y: 0, w: 1000, h: 1000 });
    expect(wide).toEqual({ s: 100, x: 0, y: 250 });
    const tall = fit({ w: 10, h: 5 }, { x: 40, y: 20, w: 1000, h: 300 });
    expect(tall).toEqual({ s: 60, x: 240, y: 20 });
  });

  it('draws amounts as areas: ten times the money is ten times the paint', () => {
    expect(area(3) / area(scaled(3, 60, 6))).toBeCloseTo(10, 6);
  });
});

describe('two payments of 10 from a wallet with 100', () => {
  it('loses one when both read the balance first', () => {
    expect(pay(100, [10, 10], false)).toEqual([90, 90]);
  });

  it('keeps both when the database does the maths', () => {
    expect(pay(100, [10, 10], true)).toEqual([90, 80]);
  });
});

describe('the tape', () => {
  const hub = 0.8;
  const full = 3;

  it('is all on the first reel at the start and all on the second at the end', () => {
    expect(reels(0, hub, full)).toEqual([full, hub]);
    const [a, b] = reels(1, hub, full);
    expect(a).toBeCloseTo(hub, 9);
    expect(b).toBeCloseTo(full, 9);
  });

  it('never gets longer or shorter while it winds', () => {
    const tape = area(full) - area(hub);
    for (let t = 0; t <= 1; t += 0.05) {
      const [a, b] = reels(t, hub, full);
      expect(area(a) + area(b) - area(hub) * 2).toBeCloseTo(tape, 6);
    }
  });
});

describe('the wheels', () => {
  it('turn once for every length of their own rim', () => {
    expect(rolled(2 * Math.PI * 3, 3)).toBeCloseTo(Math.PI * 2, 9);
  });

  it('turn more often when they are small', () => {
    expect(rolled(10, 1)).toBeCloseTo(rolled(10, 2) * 2, 9);
  });
});

describe('the dial', () => {
  it('brings the chosen hole to the top by the short way', () => {
    const step = (Math.PI * 2) / 8;
    expect(turnTo(0, 1, 8)).toBeCloseTo(-step, 9);
    expect(turnTo(0, 7, 8)).toBeCloseTo(step, 9);
  });

  it('keeps going from where it is, also after many turns', () => {
    const far = 40.3;
    for (let i = 0; i < 8; i++) {
      const to = turnTo(far, i, 8);
      expect(Math.abs(to - far)).toBeLessThanOrEqual(Math.PI + 1e-9);
      const left = (to + (i * Math.PI * 2) / 8) / (Math.PI * 2);
      expect(Math.abs(left - Math.round(left))).toBeLessThan(1e-9);
    }
  });
});

describe('words inside a circle', () => {
  const widths = [90, 60, 74, 120, 40, 66, 82, 58, 96, 70, 110, 52, 64, 88];
  const r = 190;
  const line = 34;
  const gap = 10;
  const spots = pack(widths, r, line, gap);

  it('places every word', () => {
    expect(spots).toHaveLength(widths.length);
  });

  it('keeps every word inside', () => {
    spots.forEach(({ x, y }, i) => {
      for (const sx of [-1, 1])
        for (const sy of [-1, 1])
          expect(Math.hypot(x + (sx * widths[i]) / 2, y + (sy * line) / 2)).toBeLessThanOrEqual(r);
    });
  });

  it('never lets two words touch', () => {
    spots.forEach((a, i) =>
      spots.slice(i + 1).forEach((b, k) => {
        const apart = Math.abs(a.x - b.x) - (widths[i] + widths[i + 1 + k]) / 2;
        expect(Math.abs(a.y - b.y) >= line - 0.01 || apart >= gap - 0.01).toBe(true);
      }),
    );
  });

  it('says so when they do not fit', () => {
    expect(pack(widths, 80, line, gap)).toBeNull();
  });
});
