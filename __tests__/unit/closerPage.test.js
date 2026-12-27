import { existsSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';

import page from '../../concepts/closer/page.ts';
import { pictures } from '../../concepts/closer/pictures.ts';
import { stops, tell } from '../../concepts/closer/tell.ts';
import { holds, path, rest, view, depth } from '../../concepts/closer/zoom.ts';
import {
  certificates,
  community,
  jobs,
  projects,
  skillNotes,
  smaller,
} from '../../concepts/shared/facts.ts';

const stages = {
  laptop: { w: 860, h: 810 },
  'wide screen': { w: 1150, h: 1080 },
  'small laptop': { w: 760, h: 620 },
  phone: { w: 390, h: 370 },
  'small phone': { w: 360, h: 290 },
};
const corners = ({ w, h }) => [
  [0, 0],
  [w, 0],
  [w, h],
  [0, h],
];

for (const [name, stage] of Object.entries(stages))
  describe(`zooming on a ${name}`, () => {
    it('should fill the stage with a photo, and never cut a hole in it', () => {
      for (const pic of stops.map((s) => pictures[s.id])) {
        const r = rest(pic, stage);
        if (pic.photo) {
          expect(r.x).toBeLessThanOrEqual(0.01);
          expect(r.y).toBeLessThanOrEqual(0.01);
          expect(r.x + r.w).toBeGreaterThanOrEqual(stage.w - 0.01);
          expect(r.y + r.h).toBeGreaterThanOrEqual(stage.h - 0.01);
        } else expect(r.w).toBeGreaterThanOrEqual(stage.w - 0.01);
      }
    });
    it('should show the whole spot you zoom into before the zoom starts', () => {
      for (const pic of stops.slice(0, -1).map((s) => pictures[s.id])) {
        for (const [x, y] of path(pic, stage)) {
          expect(x, `${pic.src} x`).toBeGreaterThanOrEqual(-1);
          expect(x, `${pic.src} x`).toBeLessThanOrEqual(stage.w + 1);
          expect(y, `${pic.src} y`).toBeGreaterThanOrEqual(-1);
          expect(y, `${pic.src} y`).toBeLessThanOrEqual(stage.h + 1);
        }
      }
    });
    it('should start at rest and end with the next picture at rest', () => {
      for (const pic of stops.slice(0, -1).map((s) => pictures[s.id])) {
        const a = view(pic, stage, 0);
        expect(a.scale).toBeCloseTo(1, 6);
        expect(a.x).toBeCloseTo(0, 6);
        expect(a.y).toBeCloseTo(0, 6);
        const z = view(pic, stage, 1);
        expect(z.inner.scale).toBeCloseTo(1, 6);
        expect(z.inner.x).toBeCloseTo(0, 4);
        expect(z.inner.y).toBeCloseTo(0, 4);
      }
    });
    it('should have nothing left of the old picture when the zoom ends', () => {
      for (const pic of stops.slice(0, -1).map((s) => pictures[s.id])) {
        const { scale, x, y } = view(pic, stage, 1);
        const shape = path(pic, stage).map(([u, v]) => [u * scale + x, v * scale + y]);
        for (const c of corners(stage)) expect(holds(shape, c, 1), pic.src).toBe(true);
      }
    });
    it('should only ever go closer', () => {
      for (const pic of stops.slice(0, -1).map((s) => pictures[s.id]))
        for (let t = 0.05; t <= 1; t += 0.05)
          expect(view(pic, stage, t).scale).toBeGreaterThan(view(pic, stage, t - 0.05).scale);
    });
  });

describe('which picture you are at while you scroll', () => {
  const tops = [0, 1000, 2100, 3000];
  it('should rest on a picture while its words are in the middle', () => {
    tops.forEach((y, i) => {
      for (const near of [-90, 0, 90]) expect(depth(y + near, tops)).toBe(Math.max(0, i));
    });
  });
  it('should start to zoom with the first small pull when the page goes from stop to stop', () => {
    // A pull shows a tenth of the way before the page gives way
    expect(depth(0, tops, 0)).toBe(0);
    expect(depth(1000, tops, 0)).toBe(1);
    expect(depth(50, tops, 0)).toBeGreaterThan(0.004);
    expect(depth(110, tops, 0)).toBeGreaterThan(depth(50, tops, 0) * 2);
    expect(depth(110, tops, 0)).toBeLessThan(0.08);
  });
  it('should move without a jump and never go back while you scroll down', () => {
    let last = 0;
    for (let y = 0; y <= 3200; y += 5) {
      const d = depth(y, tops);
      expect(d).toBeGreaterThanOrEqual(last);
      expect(d - last).toBeLessThan(0.05);
      last = d;
    }
    expect(last).toBe(3);
  });
});

describe('what the page has to hold before any script runs', () => {
  const words = page.body
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ');
  it('should name everything he made, did and passed', () => {
    for (const { name } of [...projects, ...smaller, ...jobs, ...certificates, ...community])
      expect(words).toContain(name);
    for (const note of Object.values(skillNotes)) expect(words).toContain(note);
  });
  it('should have a real picture, with words for who can’t see it, for every project that has one', () => {
    for (const { id } of projects.filter((p) => p.id !== 'hosting')) {
      const pic = pictures[id];
      expect(existsSync(`public${pic.src}`), pic.src).toBe(true);
      expect(page.body).toContain(`src="${pic.src}"`);
      expect(pic.alt.length).toBeGreaterThan(20);
      expect(tell[id]).toBeDefined();
    }
  });
  it('should let you open every picture whole, also without a script', () => {
    const open = [...page.body.matchAll(/<a class="shot" href="([^"]+)"/g)].map((m) => m[1]);
    expect(open.length).toBeGreaterThanOrEqual(18);
    for (const src of open) expect(existsSync(`public${src}`), src).toBe(true);
  });
  it('should have a way from the first screen to every project', () => {
    const top = page.body.slice(0, page.body.indexOf('id="nfc-attendance"'));
    for (const { id } of projects) expect(top).toContain(`href="#${id}"`);
    for (const s of ['Oakar Oo', 'KMUTT in Bangkok', 'Issa Compass', 'June 2027', 'me@oakar.dev'])
      expect(top).toContain(s);
  });
  it('should say that Stockfish wins in the same time, and that the money is made up', () => {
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
    expect(words).not.toMatch(/[—–]/);
  });
});
