import { describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio';
import { goods, cans, goodByCode, small } from '../../src/views/Vending/goods';
import { boardAfter, game } from '../../src/views/Vending/chess';
import { bangkokClock, skyAt } from '../../src/views/Vending/hour';
import { jagged, liftAt, tearTo } from '../../src/views/Vending/tear';

describe('what the machine sells', () => {
  it('should have every project from the portfolio on a shelf', () => {
    const sold = goods.map((g) => g.id);
    for (const project of portfolioData.projects) expect(sold).toContain(project.id);
  });

  it('should have every other project on a shelf or in the list of small ones', () => {
    const named = [...goods, ...small].map((g) => g.name);
    for (const project of portfolioData.otherProjects) expect(named).toContain(project.name);
  });

  it('should have every skill on exactly one can', () => {
    const onCans = cans.flatMap((can) => can.skills.map((s) => s.name)).sort();
    expect(onCans).toEqual(portfolioData.skills.map((s) => s.name).sort());
  });

  it('should give each thing its own code on a four by four keypad', () => {
    const codes = [...goods, ...cans].map((g) => g.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) expect(code).toMatch(/^[A-D][1-4]$/);
    expect(goodByCode('A3').id).toBe('nfc-attendance');
    expect(goodByCode('E9')).toBeUndefined();
  });

  it('should only show pictures that exist, each with words for people who cannot see it', () => {
    for (const good of goods) {
      for (const card of good.inside) {
        if (card.src) expect(existsSync(`public${card.src}`)).toBe(true);
        expect(card.alt.length).toBeGreaterThan(15);
        expect(card.text.length).toBeGreaterThan(20);
      }
    }
  });

  it('should say how the engines compare on time next to the CogniMax result', () => {
    const words = goods
      .find((g) => g.id === 'cognimax')
      .inside.map((c) => c.text)
      .join(' ');
    expect(words).toContain('4.4 seconds');
    expect(words).toContain('30 ms');
    expect(words).toContain('at least as fast');
  });

  it('should only get stuck on the game that was never finished', () => {
    expect(goods.filter((g) => g.stuck).map((g) => g.id)).toEqual(['mistbound']);
  });
});

describe('the chess game in the packet', () => {
  it('should start from the normal opening position', () => {
    const start = boardAfter(0);
    expect(start.size).toBe(32);
    expect(start.get('e1')).toBe('K');
    expect(start.get('d8')).toBe('q');
  });

  it('should always move a piece of the side whose turn it is', () => {
    game.moves.forEach((move, i) => {
      const piece = boardAfter(i).get(move.from);
      expect(piece).toBeDefined();
      expect(piece === piece.toUpperCase()).toBe(i % 2 === 0);
    });
  });

  it('should never take a piece of its own', () => {
    game.moves.forEach((move, i) => {
      const board = boardAfter(i);
      const taken = board.get(move.to);
      if (!taken) return;
      expect(taken === taken.toUpperCase()).not.toBe(i % 2 === 0);
    });
  });

  it('should end on move 11 with the queen on e8 next to the black king', () => {
    expect(Math.ceil(game.moves.length / 2)).toBe(11);
    const end = boardAfter(game.moves.length);
    expect(end.get('e8')).toBe('Q');
    expect(end.get('d8')).toBe('k');
    expect(end.get('d6')).toBe('N');
  });
});

describe('the sky over the machine', () => {
  it('should read the time in Bangkok, seven hours ahead of UTC all year', () => {
    expect(bangkokClock(new Date('2026-12-27T17:05:00Z'))).toEqual({ hour: 0, minute: 5 });
    expect(bangkokClock(new Date('2026-07-01T05:30:00Z'))).toEqual({ hour: 12, minute: 30 });
  });

  it('should be dark at midnight and bright at noon', () => {
    expect(skyAt(0).day).toBe(0);
    expect(skyAt(12).day).toBe(1);
    expect(skyAt(0).lamp).toBeGreaterThan(skyAt(12).lamp);
  });

  it('should have no jump at midnight or anywhere else', () => {
    for (let h = 0; h < 24; h += 0.1) {
      const a = skyAt(h);
      const b = skyAt((h + 0.1) % 24);
      expect(Math.abs(a.day - b.day)).toBeLessThan(0.12);
      expect(Math.abs(a.lamp - b.lamp)).toBeLessThan(0.12);
    }
  });
});

describe('tearing a packet open', () => {
  it('should follow the finger across the packet and never go backwards', () => {
    expect(tearTo(0, 0.4)).toBeCloseTo(0.4, 5);
    expect(tearTo(0.4, 0.2)).toBeCloseTo(0.4, 5);
    expect(tearTo(0.9, 1.4)).toBe(1);
  });

  it('should lift only the part that is already torn', () => {
    expect(liftAt(0.8, 0.5)).toBe(0);
    expect(liftAt(0.1, 0.5)).toBeGreaterThan(liftAt(0.4, 0.5));
  });

  it('should tear along a rough line that is the same every time', () => {
    const line = Array.from({ length: 27 }, (_, i) => jagged(i));
    expect(line).toEqual(Array.from({ length: 27 }, (_, i) => jagged(i)));
    expect(new Set(line).size).toBeGreaterThan(10);
    for (const y of line) expect(Math.abs(y)).toBeLessThanOrEqual(1);
  });
});
