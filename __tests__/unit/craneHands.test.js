import { describe, expect, it } from 'bun:test';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio.ts';
import { start } from '../../src/views/Crane/content.ts';
import { drop, GAP, haul, spots, sideways } from '../../src/views/Crane/path.ts';
import { Loose } from '../../src/views/Crane/loose.ts';

describe('the first lines of a skill', () => {
  it('are the real first lines, whole, for every skill', () => {
    for (const { story } of portfolioData.skills) {
      const line = start(story);
      expect(story.startsWith(line)).toBe(true);
      expect(line).toMatch(/[.!?]$/);
      // The next thing after it is a new sentence, not the rest of a name like Next.js
      expect(story.slice(line.length)).toMatch(/^(\s|$)/);
    }
  });
});

describe('a finger on the container', () => {
  it('scrolls the page when it goes up or down, and carries when it goes sideways', () => {
    expect(sideways(2, -30)).toBe(false);
    expect(sideways(-12, 25)).toBe(false);
    expect(sideways(30, 6)).toBe(true);
    expect(sideways(-30, -9)).toBe(true);
  });

  it('gets it to the next spot with the same swipe left and right', () => {
    for (const wide of [320, 390, 430]) {
      const far = haul(wide * 0.36, wide);
      expect(haul(-wide * 0.36, wide)).toBe(-far);
      expect(drop(2, spots[2] + far)).toBe(3);
      expect(drop(2, spots[2] - far)).toBe(1);
    }
  });

  it('never skips a home in one swipe across the screen', () => {
    expect(haul(390, 390)).toBeLessThan(GAP * 2.5);
    expect(haul(200, 390)).toBeLessThan(GAP * 1.5);
  });
});

describe('a crate off the pile', () => {
  const run = (crate, seconds, each) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      crate.step(1 / 60);
      each?.(crate);
    }
  };

  it('follows the hand', () => {
    const crate = new Loose(1, 2, 0, 1.5);
    crate.hold(3, 3);
    run(crate, 0.6);
    expect(crate.x).toBeCloseTo(3, 1);
    expect(crate.y).toBeCloseTo(3, 1);
    expect(crate.away).toBe(true);
  });

  it('falls, never goes into the ground, and is back in its place within six seconds', () => {
    for (const [x, y] of [
      [4, 5],
      [-6, 1],
      [30, 40],
      [1, -9],
    ]) {
      const crate = new Loose(1, 2, 0, 1.5);
      crate.hold(x, y);
      run(crate, 0.4);
      crate.let();
      run(crate, 6, (c) => expect(c.y).toBeGreaterThanOrEqual(0.749));
      expect(crate.away).toBe(false);
      expect([crate.x, crate.y, crate.z]).toEqual([1, 2, 0]);
    }
  });

  it('can be caught again on its way back', () => {
    const crate = new Loose(1, 2, 0, 1.5);
    crate.hold(4, 4);
    run(crate, 0.4);
    crate.let();
    run(crate, 1);
    crate.hold(2, 4);
    run(crate, 0.6);
    expect(crate.x).toBeCloseTo(2, 1);
  });
});
