import { describe, expect, it } from 'bun:test';
import page from '../../concepts/panels/page.ts';
import { cut, ids, sheets } from '../../concepts/panels/turn.ts';
import { stories } from '../../concepts/panels/stories.ts';

describe('one push, one window', () => {
  it('should lose no panel and keep them in order', () => {
    for (const s of stories) {
      const told = sheets(s).flatMap((x) => x.cells);
      expect(told).toEqual(s.rows.flatMap((r) => r.cells));
    }
  });
  it('should never put more than two panels in one window', () => {
    for (const s of stories)
      for (const { cells } of sheets(s)) {
        expect(cells.length).toBeGreaterThan(0);
        expect(cells.length).toBeLessThan(3);
      }
  });
  it('should start every story with its facts next to its first drawing', () => {
    for (const s of stories) {
      const [first, ...others] = sheets(s);
      expect(first.facts).toBe(true);
      expect(first.cells[0].art).toBeDefined();
      expect(others.some((o) => o.facts)).toBe(false);
    }
  });
  it('should give a link to a project the window it starts in', () => {
    const at = (id) => ids().indexOf(id);
    expect(at('projects')).toBe(1);
    let k = 2;
    for (const s of stories) {
      expect(at(s.id)).toBe(k);
      k += sheets(s).length;
    }
    expect(ids().length).toBe(k);
  });
  it('should have as many windows in the page as stops', () => {
    expect(page.body.match(/data-window/g).length).toBe(ids().length);
  });
});

describe('the cut between two windows', () => {
  it('should be closed while a window is still to come, and open once it is there', () => {
    expect(cut(3, 4)).toBe(0);
    expect(cut(4, 4)).toBe(1);
    expect(cut(5, 4)).toBe(1);
    expect(cut(2, 4)).toBe(0);
  });
  it('should show a sliver of the next window on a small pull, and no more', () => {
    expect(cut(3.2, 4)).toBeGreaterThan(0.03);
    expect(cut(3.2, 4)).toBeLessThan(0.15);
  });
  it('should open without a jump', () => {
    let before = 0;
    for (let q = 3; q <= 4; q += 0.01) {
      const open = cut(q, 4);
      expect(open).toBeGreaterThanOrEqual(before);
      expect(open - before).toBeLessThan(0.03);
      before = open;
    }
  });
});

describe('what a visitor can do in a drawing', () => {
  it('should offer it only where something in the drawing moves, and there every time', () => {
    for (const c of stories.flatMap((s) => s.rows.flatMap((r) => r.cells))) {
      const moves = /class="m /.test(c.art?.[0] ?? '');
      expect(`${c.says} ${Boolean(c.does)}`).toBe(`${c.says} ${moves}`);
    }
  });
});
