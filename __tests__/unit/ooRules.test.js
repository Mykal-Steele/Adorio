import { describe, expect, it } from 'bun:test';
import {
  along,
  fit,
  cityDay,
  dialHoles,
  loupe,
  reels,
  rolled,
  scaled,
  sort,
  turnTo,
  thrown,
  journey,
  way,
  whole,
  strain,
} from '../../src/views/Oo/rules.ts';
import { start } from '../../src/views/Oo/content.ts';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio.ts';

const area = (r) => Math.PI * r * r;

describe('the way down the page', () => {
  const tops = [0, 1000, 2000, 3500];

  it('stands exactly at a stop when you jump to it', () => {
    tops.forEach((top, i) => expect(along(top, tops)).toBe(i));
  });

  it('shows a pull right away, in both directions, without a jump', () => {
    // A light push moves the page a few pixels, and the hardest one that doesn't turn it 14% of a window
    expect(along(1010, tops)).toBeCloseTo(1.01, 5);
    expect(along(990, tops)).toBeCloseTo(0.99, 5);
    expect(along(1140, tops)).toBeGreaterThan(1.1);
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

describe('a pull that is not enough to turn the page', () => {
  // The hardest one moves it 14% of the way
  const PULL = 0.14;
  it('moves the circles a little toward their next place, so there is something to pull against', () => {
    expect(way(PULL, 0.16, 0.78)).toBeGreaterThan(0.05);
    expect(way(PULL, 0.16, 0.78)).toBeLessThan(0.15);
    expect(1 - way(1 - PULL, 0.16, 0.78)).toBeGreaterThan(0.05);
  });
  it('leaves faces and words as they are, from both sides', () => {
    for (let t = 0; t <= PULL; t += 0.01) expect(whole(t)).toBeGreaterThan(0.85);
    expect(whole(0)).toBe(1);
  });
  it('has them gone before the next page is over them', () => {
    expect(whole(0.32)).toBe(0);
  });
  it('gets the circles all the way there, always forward', () => {
    let last = -1;
    for (let t = 0; t <= 1; t += 0.01) {
      const at = way(t, 0.24, 0.86);
      expect(at).toBeGreaterThan(last);
      last = at;
    }
    expect(way(0, 0.24, 0.86)).toBe(0);
    expect(way(1, 0.24, 0.86)).toBeCloseTo(1, 9);
  });
  it('stretches them most when it gives way, and not at rest', () => {
    expect(strain(0)).toBe(0);
    expect(strain(PULL)).toBeGreaterThan(0.8);
    expect(strain(1 - PULL)).toBeGreaterThan(0.8);
    expect(strain(0.5)).toBe(0);
    expect(strain(1)).toBe(0);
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

describe('the wallet', () => {
  it('tops up, sends to a friend and pays for the metro, then starts over', () => {
    const day = cityDay();
    expect(day.now()).toMatchObject({ kind: 'top up', amount: 50, before: 100, after: 150 });
    expect(day.next()).toMatchObject({ kind: 'send', amount: 20, before: 150, after: 130 });
    expect(day.next()).toMatchObject({ kind: 'metro', amount: 30, before: 130, after: 100 });
    expect(day.next()).toMatchObject({ kind: 'top up', amount: 50, before: 100, after: 150 });
  });
});

describe('the dial', () => {
  it('has round holes that don’t touch, however many there are', () => {
    for (const n of [6, 8, 11, 14]) {
      const { round, hole } = dialHoles(n);
      expect(2 * round * Math.sin(Math.PI / n)).toBeGreaterThan(hole * 2 + 6);
      expect(round + hole).toBeLessThan(334);
    }
  });
});

describe('the magnifying glass', () => {
  it('shows the place that lies under its middle, only bigger', () => {
    const paper = { x: 40, y: 60, w: 500, h: 400 };
    const { x, y, w, h } = loupe(paper, { x: 165, y: 260 }, 2.5);
    expect([w, h]).toEqual([1250, 1000]);
    // A quarter from the left and half way down, before and after
    expect((165 - x) / w).toBeCloseTo((165 - paper.x) / paper.w, 9);
    expect((260 - y) / h).toBeCloseTo((260 - paper.y) / paper.h, 9);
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

describe('the names in the two circles', () => {
  const line = 28;
  const gap = 4;
  const sets = [
    [50, 64, 44, 70, 48, 72, 68, 58, 60, 92, 66, 78, 64, 58, 110, 60, 84, 40],
    [88, 84, 62],
    [56, 98, 58],
  ];
  const layouts = {
    'side by side': [
      { x: 230, y: 240, r: 230 },
      { x: 495, y: 270, r: 155 },
    ],
    'one above the other': [
      { x: 177, y: 177, r: 177 },
      { x: 205, y: 390, r: 128 },
    ],
  };

  for (const [name, [big, lil]] of Object.entries(layouts)) {
    const spots = sort(big, lil, sets, line, gap);
    const corners = (x, y, w) =>
      [-1, 1].flatMap((sx) => [-1, 1].map((sy) => [x + (sx * w) / 2, y + (sy * line) / 2]));
    const inside = (c, [x, y]) => Math.hypot(x - c.x, y - c.y) <= c.r + 0.01;
    // The closest a name comes to the middle of a circle
    const clear = (c, x, y, w) =>
      Math.hypot(
        Math.max(0, Math.abs(x - c.x) - w / 2),
        Math.max(0, Math.abs(y - c.y) - line / 2),
      ) >=
      c.r - 0.01;

    it(`${name}: every name stands in its own part`, () => {
      expect(spots).toHaveLength(sets.flat().length);
      let k = 0;
      sets.forEach((widths, set) =>
        widths.forEach((w) => {
          const { x, y } = spots[k++];
          const all = corners(x, y, w);
          if (set < 2) expect(all.every((p) => inside(big, p))).toBe(true);
          if (set > 0) expect(all.every((p) => inside(lil, p))).toBe(true);
          if (set === 0) expect(clear(lil, x, y, w)).toBe(true);
          if (set === 2) expect(clear(big, x, y, w)).toBe(true);
        }),
      );
    });

    it(`${name}: no two names touch`, () => {
      const widths = sets.flat();
      spots.forEach((a, i) =>
        spots.slice(i + 1).forEach((b, k) => {
          const apart = Math.abs(a.x - b.x) - (widths[i] + widths[i + 1 + k]) / 2;
          expect(Math.abs(a.y - b.y) >= line - 0.01 || apart >= 0).toBe(true);
        }),
      );
    });
  }

  it('says so when they don’t fit', () => {
    expect(sort({ x: 80, y: 80, r: 80 }, { x: 170, y: 90, r: 50 }, sets, line, gap)).toBeNull();
  });
});

describe('the first lines of a skill', () => {
  it('are whole sentences from the start of the real story', () => {
    for (const { story } of portfolioData.skills) {
      const line = start(story);
      expect(story.startsWith(line)).toBe(true);
      expect(story.slice(line.length)).toMatch(/^(\s|$)/);
    }
  });
});

describe('the cart after a throw', () => {
  it('rolls to the closest home when it’s let go gently', () => {
    expect(thrown(1.2, 0, 4)).toBe(1);
    expect(thrown(1.7, 0, 4)).toBe(2);
  });
  it('gets one home further with a throw, however hard, so none is skipped', () => {
    expect(thrown(1.2, 0.9, 4)).toBe(2);
    expect(thrown(1.2, 40, 4)).toBe(2);
    expect(thrown(2.1, -40, 4)).toBe(1);
  });
  it('stays on the road', () => {
    expect(thrown(4.1, 9, 4)).toBe(4);
    expect(thrown(-0.1, -9, 4)).toBe(0);
  });
});

describe('a jump along the menu', () => {
  it('goes stop by stop while you scroll', () => {
    expect(journey(2, 2.4)).toBe(null);
    expect(journey(2, 3.4)).toBe(null);
  });
  it('goes straight there when it’s further, without the colours in between', () => {
    expect(journey(0, 7)).toEqual([0, 7]);
    expect(journey(9.8, 1)).toEqual([10, 1]);
  });
});
