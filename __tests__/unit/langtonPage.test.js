import { existsSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';

import { classic } from '../../concepts/langton/ant.ts';
import { boardAt, grid, NARROW, runAt, tall, WIDE } from '../../concepts/langton/layout.ts';
import page from '../../concepts/langton/page.ts';
import { shapes } from '../../concepts/langton/shapes.ts';
import {
  certificates,
  community,
  jobs,
  projects,
  skillNotes,
  smaller,
} from '../../concepts/shared/facts.ts';
import { more } from '../../concepts/shared/more.ts';

const widths = [320, 360, 390, 430, 600, 768, 899, 900, 1024, 1280, 1440, 1920, 2560];

describe('the wall on every screen', () => {
  it('should use whole pixels for a tile and cover the full width', () => {
    for (const w of widths) {
      const g = grid(w);
      expect(Number.isInteger(g.t)).toBe(true);
      expect(g.cols * g.t).toBeGreaterThanOrEqual(w);
    }
  });
  it('should keep everything inside the screen, with a margin on both sides', () => {
    for (const w of widths) {
      const g = grid(w);
      expect(g.left * g.t, `${w}`).toBeGreaterThanOrEqual(7);
      expect((g.left + g.span) * g.t, `${w}`).toBeLessThanOrEqual(w - 6);
    }
  });
  it('should leave words beside a picture at least 280 px', () => {
    for (const w of widths) {
      const g = grid(w);
      if (g.wide) expect((WIDE.span - WIDE.board - WIDE.gap) * g.t, `${w}`).toBeGreaterThan(280);
    }
  });
  it('should have room for everything drawn in tiles', () => {
    const wide = Object.entries(shapes).filter(([n]) => n.endsWith('Wide'));
    const narrow = Object.entries(shapes).filter(([n]) => !n.endsWith('Wide'));
    expect(wide.length).toBeGreaterThan(1);
    for (const [name, rows] of wide) expect(rows[0].length, name).toBeLessThanOrEqual(WIDE.span);
    for (const [name, rows] of narrow)
      expect(rows[0].length, name).toBeLessThanOrEqual(NARROW.span);
    for (const rows of Object.values(shapes))
      for (const row of rows) expect(row.length).toBe(rows[0].length);
  });
  it('should fit the ant’s own mess next to the words that explain it', () => {
    const run = classic(12000, 3);
    const xs = run.path.slice(0, run.road).map((c) => c[0]);
    const across = Math.max(...xs) - Math.min(...xs) + 1;
    expect(across).toBeLessThanOrEqual(NARROW.span + 2);
    expect(across).toBeLessThanOrEqual(WIDE.board);
  });
  it('should give a picture the height that shows all of it', () => {
    expect(tall(1600, 1000, 56)).toBe(35);
    expect(Math.abs(tall(1440, 1091, 56) / 56 - 1091 / 1440)).toBeLessThan(0.01);
  });
});

describe('scrolling is time', () => {
  const view = 810;
  const high = 455;
  it('should not have started when a picture comes in, and be whole when it’s in the middle', () => {
    expect(boardAt(view, high, view)).toBe(0);
    expect(boardAt((view - high) / 2, high, view)).toBe(1);
    expect(boardAt(-high, high, view)).toBe(1);
  });
  it('should keep a picture whole for most of the time any of it is in the window', () => {
    // Laptop, a big screen, a phone, and a low window
    for (const [v, h] of [
      [810, 455],
      [950, 720],
      [844, 260],
      [620, 700],
    ]) {
      let seen = 0;
      let whole = 0;
      for (let top = v; top > -h; top--) {
        seen++;
        if (boardAt(top, h, v) === 1) whole++;
      }
      expect(whole / seen).toBeGreaterThan(0.65);
    }
  });
  it('should have a low picture whole as soon as all of it is in the window', () => {
    expect(boardAt(844 - 260, 260, 844)).toBe(1);
  });
  it('should also be whole in time when the picture is taller than the window', () => {
    expect(boardAt(60, 900, 620)).toBe(1);
  });
  it('should only go forward while you scroll down', () => {
    let last = 0;
    for (let top = view; top > -high; top -= 5) {
      const p = boardAt(top, high, view);
      expect(p).toBeGreaterThanOrEqual(last);
      last = p;
    }
    expect(last).toBe(1);
  });
  it('should show the first steps of the long run one by one, and all of them at the end', () => {
    expect(runAt(0, 9977)).toBe(0);
    expect(runAt(0.05, 9977)).toBeLessThan(40);
    expect(runAt(1, 9977)).toBe(9977);
  });
});

describe('what the page has to hold before any script runs', () => {
  const words = page.body
    .replace(/<script[\s\S]*?<\/script>|<noscript[\s\S]*?<\/noscript>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ');
  const gone = (list) => list.filter((w) => !words.includes(w));
  it('should name everything he made, did and passed', () => {
    const all = [...projects, ...smaller, ...more, ...jobs, ...certificates, ...community];
    expect(gone(all.map((f) => f.name))).toEqual([]);
    expect(gone(Object.values(skillNotes))).toEqual([]);
  });
  it('should have a real picture, with words for who can’t see it, for every project that has one', () => {
    for (const { id } of projects.filter((p) => p.id !== 'hosting')) {
      const part = page.body.split(`id="${id}"`)[1].split('</section>')[0];
      const [, src, alt] = part.match(/<img src="([^"]+)" alt="([^"]+)"/);
      expect(existsSync(`public${src}`), src).toBe(true);
      expect(alt.length).toBeGreaterThan(20);
    }
  });
  it('should say who he is on the first screen, with a way on', () => {
    const top = page.body.slice(0, page.body.indexOf('id="rule"'));
    for (const s of ['Oakar Oo', 'KMUTT', 'Bangkok', 'Issa Compass', 'June 2027', 'me@oakar.dev'])
      expect(top).toContain(s);
    for (const href of ['#projects', '#work', '#skills', '#contact', 'https://oakar.dev/resume'])
      expect(top).toContain(`href="${href}"`);
  });
  it('should give both halves of the rule and his own words about it', () => {
    expect(words).toContain('goes right');
    expect(words).toContain('goes left');
    expect(words).toContain('Langton’s Ant');
    expect(words).toContain('you can use them to make complicated structures');
  });
  it('should be straight about the chess engine and the made-up money', () => {
    expect(words).toContain('Given the same time, Stockfish wins at least as fast');
    expect(words).toContain('The money in it is made up');
  });
  it('should give the ways to reach him, and no dashes as punctuation', () => {
    for (const href of [
      'mailto:me@oakar.dev',
      'https://oakar.dev/resume',
      'https://github.com/Mykal-Steele',
      'linkedin.com/in/oakaroo',
      'https://concepts.oakar.dev',
    ])
      expect(page.body).toContain(href);
    expect(words.match(/.{12}[—–].{12}/g)).toBeNull();
  });
});

describe('the projects that were missing', () => {
  it('should never link the ones he still has to clean up, or claim more than there is', () => {
    const links = more.map((m) => m.href ?? '').join(' ');
    expect(links).not.toMatch(/movie-go|WebCrawler|ArduinoESP32|dotfiles|Dawlance/i);
    expect(more.map((m) => m.text).join(' ')).not.toMatch(/Kruskal|Thai\b/);
    for (const m of more) if (m.href) expect(m.goes).toBeDefined();
  });
});
