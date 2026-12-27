import { describe, expect, it } from 'bun:test';
import page from '../../concepts/inks/page.ts';
import { cards, plates, stops } from '../../concepts/inks/press.ts';
import { projects } from '../../concepts/shared/facts.ts';

const at = (phone, id) => stops(phone).findIndex((s) => s.ids.split(' ').includes(id));

describe('one push, one project', () => {
  it('should give every project one stop on a laptop, and the box its photos', () => {
    expect(stops(false).length).toBe(projects.length + 2);
    for (const { id } of projects) expect(at(false, id)).toBeGreaterThan(0);
  });
  it('should show both plates in register at every stop on a laptop, and all the words', () => {
    stops(false).forEach((s, q) => {
      expect(plates(false, q, s.card)).toEqual({ pink: 0, blue: 0, see: 1, build: 1, name: 1 });
    });
  });
  it('should show one project at a time when the page is still', () => {
    for (const phone of [true, false])
      stops(phone).forEach((s, q) => {
        for (let card = 0; card < cards.length; card++) {
          if (card === s.card) continue;
          const { pink, blue, see, build, name } = plates(phone, q, card);
          expect([see, build, name]).toEqual([0, 0, 0]);
          expect(Math.min(Math.abs(pink), Math.abs(blue))).toBeGreaterThan(100);
        }
      });
  });
  it('should print what you see first on a phone, and what he builds on top of it', () => {
    for (const { id } of projects) {
      const q = at(true, id);
      const { card } = stops(true)[q];
      const first = plates(true, q, card);
      expect([first.pink, first.see, first.build, first.name]).toEqual([0, 1, 0, 1]);
      expect(Math.abs(first.blue)).toBeGreaterThan(100);
      expect(plates(true, q + 1, card)).toEqual({ pink: 0, blue: 0, see: 0, build: 1, name: 1 });
    }
  });
});

describe('the pull', () => {
  it('should take the plates apart in opposite directions while the words stay readable', () => {
    for (const q of [2.1, 2.2]) {
      const { pink, blue, see, build } = plates(false, q, 2);
      expect(pink).toBeLessThan(-2);
      expect(blue).toBeGreaterThan(2);
      expect(Math.abs(pink)).toBeLessThan(14);
      expect([see, build]).toEqual([1, 1]);
    }
  });
  it('should get heavier for the eye the further it goes, with no jump on the way', () => {
    let before = 0;
    for (let i = 1; i <= 100; i++) {
      const { blue } = plates(false, 2 + i / 100, 2);
      expect(blue).toBeGreaterThan(before);
      expect(blue - before).toBeLessThan(3);
      before = blue;
    }
  });
  it('should never have the words of two projects on top of each other', () => {
    for (const phone of [true, false])
      for (let q = 0; q < stops(phone).length - 1; q += 0.02) {
        const seen = cards.flatMap((_, k) => {
          const { see, build } = plates(phone, q, k);
          const two = stops(phone).filter((s) => s.card === k).length === 2;
          return two ? [see, build] : [Math.max(see, build)];
        });
        expect(seen.filter((x) => x > 0).length).toBeLessThan(2);
      }
  });
});

describe('the page', () => {
  it('should have its cards in the order of the stops', () => {
    const found = [...page.body.matchAll(/data-card="([^"]+)"/g)].map((m) => m[1]);
    expect(found).toEqual(cards);
  });
});
