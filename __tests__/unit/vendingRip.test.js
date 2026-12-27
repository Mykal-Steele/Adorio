import { describe, expect, it } from 'bun:test';
import {
  area,
  atEdge,
  enough,
  finish,
  jag,
  NOTCH,
  SHEET,
  split,
  torn,
} from '../../src/views/Vending/rip.ts';

const whole = area(SHEET);
const lines = {
  'straight across the top': [
    [-0.1, 1.2],
    [0.5, 1.21],
    [1.1, 1.2],
  ],
  'from corner to corner': [
    [-0.05, -0.05],
    [0.5, 0.7],
    [1.05, 1.45],
  ],
  'straight down the middle': [
    [0.5, 1.5],
    [0.5, 0.7],
    [0.5, -0.1],
  ],
  'a corner off': [
    [0.6, 1.5],
    [0.8, 1.2],
    [1.1, 1.0],
  ],
  'a wave': Array.from({ length: 30 }, (_, i) => [i / 25 - 0.08, 0.7 + Math.sin(i / 3) * 0.25]),
  'in at the side and out at the same side': [
    [-0.1, 1],
    [0.6, 0.9],
    [0.6, 0.4],
    [-0.1, 0.3],
  ],
};

describe('a tear along any line', () => {
  for (const [name, path] of Object.entries(lines))
    it(`should make two pieces that fit together again: ${name}`, () => {
      const pieces = split(SHEET, path);
      expect(pieces).not.toBeNull();
      const [kept, off] = pieces.map(area);
      expect(kept + off).toBeCloseTo(whole, 3);
      expect(off).toBeGreaterThan(0.005);
      expect(kept).toBeGreaterThanOrEqual(off);
    });

  it('should go where the hand went, not along a line of its own', () => {
    const [, off] = split(SHEET, lines['a wave']);
    for (const [x, y] of lines['a wave'].filter(([x]) => x > 0.05 && x < 0.95)) {
      const near = Math.min(...off.map(([a, b]) => Math.hypot(a - x, b - y)));
      expect(near).toBeLessThan(0.05);
    }
  });

  it('should not come apart when the tear stops inside the packet', () => {
    expect(
      split(SHEET, [
        [-0.1, 1],
        [0.5, 1],
      ]),
    ).toBeNull();
  });

  it('should still work when the hand makes a loop on the way', () => {
    const loop = [[-0.1, 0.7]];
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20) * Math.PI * 2 - Math.PI / 2;
      loop.push([0.4 + Math.cos(a) * 0.15, 0.85 + Math.sin(a) * 0.15]);
    }
    loop.push([1.1, 0.7]);
    const pieces = split(SHEET, loop);
    // The loop is left out, so what's left is the line straight across the middle
    for (const piece of pieces) expect(area(piece)).toBeCloseTo(whole / 2, 2);
  });

  it('should have a rough edge that stays close to the line', () => {
    const rough = jag(
      [
        [0, 1],
        [1, 1],
      ],
      3,
    );
    expect(rough.length).toBeGreaterThan(30);
    const off = rough.map(([, y]) => Math.abs(y - 1));
    expect(Math.max(...off)).toBeGreaterThan(0.004);
    expect(Math.max(...off)).toBeLessThan(0.03);
    expect(
      jag(
        [
          [0, 1],
          [1, 1],
        ],
        3,
      ),
    ).toEqual(rough);
  });
});

describe('where a tear can start', () => {
  it('should start anywhere along the edge, also a little outside it', () => {
    for (const at of [
      [0.03, 0.7],
      [0.97, 0.2],
      [0.5, 1.36],
      [0.5, 0.04],
      [-0.05, 1],
      [1.05, 1.2],
    ])
      expect([at, atEdge(at)]).toEqual([at, true]);
  });
  it('should leave the middle for turning the packet round', () => {
    for (const at of [
      [0.5, 0.7],
      [0.3, 0.4],
      [0.7, 1],
    ])
      expect([at, atEdge(at)]).toEqual([at, false]);
    expect(atEdge([1.6, 0.7])).toBe(false);
  });
});

describe('letting go halfway', () => {
  it('should keep a short tear as it is and finish one that was nearly through', () => {
    expect(
      enough([
        [-0.05, 1],
        [0.2, 1],
      ]),
    ).toBe(false);
    expect(
      enough([
        [-0.05, 1],
        [0.42, 1],
      ]),
    ).toBe(false);
    expect(
      enough([
        [-0.05, 1],
        [0.75, 1],
      ]),
    ).toBe(true);
  });
  it('should finish in the direction the hand was going', () => {
    const path = finish([
      [-0.05, 1],
      [0.4, 1],
      [0.75, 1.02],
    ]);
    expect(split(SHEET, path)).not.toBeNull();
    const [x, y] = path.at(-1);
    expect(x).toBeGreaterThan(1);
    expect(y).toBeGreaterThan(1);
    expect(y).toBeLessThan(1.15);
  });
});

describe('the tear that scrolling makes', () => {
  it('should run across under the top seal and take off a strip', () => {
    const [kept, off] = split(SHEET, NOTCH);
    expect(area(off) / whole).toBeGreaterThan(0.06);
    expect(area(off) / whole).toBeLessThan(0.16);
    expect(area(kept)).toBeGreaterThan(area(off));
  });
  it('should be as long as the part of it that has been torn', () => {
    expect(torn(NOTCH, 0)).toHaveLength(0);
    expect(torn(NOTCH, 1)).toEqual(NOTCH);
    const half = torn(NOTCH, 0.5).at(-1)[0];
    expect(half).toBeGreaterThan(0.4);
    expect(half).toBeLessThan(0.6);
  });
});
