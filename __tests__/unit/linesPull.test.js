import { describe, expect, it } from 'bun:test';
import page from '../../concepts/lines/page.ts';
import { cards, rowShare, sewn, stage, stops, strip } from '../../concepts/lines/pull.ts';
import { lines } from '../../concepts/lines/lines.ts';

const at = (phone, id) => stops(phone).findIndex((s) => s.ids === id);

describe('one push, one project', () => {
  it('should give every project one stop on a laptop', () => {
    expect(stops(false).length).toBe(lines.length + 1);
    for (const { id } of lines) expect(at(false, id)).toBeGreaterThan(0);
  });
  it('should give a project two stops on a phone, the line and then what it does', () => {
    expect(stops(true).length).toBe((lines.length + 1) * 2);
    for (const { id } of lines) {
      const q = at(true, id);
      const k = cards.indexOf(id);
      expect([stage(true, q, k), stage(true, q + 1, k)]).toEqual([0, 1]);
      expect([strip(true, q), strip(true, q + 1)]).toEqual([k, k]);
    }
  });
  it('should have the whole line sewn and the cloth straight at every stop', () => {
    for (const phone of [true, false])
      stops(phone).forEach((s, q) => {
        expect(strip(phone, q)).toBe(s.card);
        expect(sewn(phone, q, s.card)).toBe(1);
      });
  });
});

describe('the pull', () => {
  it('should unpick the end of the line, and leave most of it to read', () => {
    for (const q of [2.1, 2.2, 1.9, 1.8]) {
      expect(sewn(false, q, 2)).toBeLessThan(0.95);
      expect(sewn(false, q, 2)).toBeGreaterThan(0.6);
    }
  });
  it('should move the cloth a little at first, the same in both directions', () => {
    expect(strip(false, 2.2) - 2).toBeGreaterThan(0.03);
    expect(strip(false, 2.2) - 2).toBeLessThan(0.15);
    expect(2 - strip(false, 1.8)).toBeCloseTo(strip(false, 2.2) - 2, 9);
  });
  it('should never move the cloth backwards or let it jump', () => {
    for (const phone of [true, false]) {
      let before = 0;
      for (let q = 0; q <= stops(phone).length - 1; q += 0.01) {
        const y = strip(phone, q);
        expect(y).toBeGreaterThanOrEqual(before);
        expect(y - before).toBeLessThan(0.03);
        before = y;
      }
    }
  });
  it('should not have sewn anything on a cloth that is still out of the window', () => {
    for (let k = 1; k < cards.length; k++) expect(sewn(false, k - 1, k)).toBe(0);
  });
  it('should sew row after row, and unpick the last one first', () => {
    expect([0, 1, 2].map((i) => rowShare(1, i, 3))).toEqual([1, 1, 1]);
    expect([0, 1, 2].map((i) => rowShare(0, i, 3))).toEqual([0, 0, 0]);
    const [a, b, c] = [0, 1, 2].map((i) => rowShare(0.5, i, 3));
    expect([a, c]).toEqual([1, 0]);
    expect(b).toBeCloseTo(0.5, 9);
  });
});

describe('the page', () => {
  it('should have its cards in the order of the stops', () => {
    const found = [...page.body.matchAll(/data-card="([^"]+)"/g)].map((m) => m[1]);
    expect(found).toEqual(cards);
  });
  it('should have the story of every project on the back of its cloth', () => {
    for (const l of lines) {
      const [, section] = page.body.match(
        new RegExp(`<section[^>]*id="${l.id}"[^>]*>([\\s\\S]*?)</section>`),
      );
      const back = section.slice(section.indexOf('class="face back"'));
      for (const x of l.links) expect(back).toContain(x.label);
      expect(back).toContain('class="tale"');
      expect(section).toContain('data-turn');
    }
  });
});
