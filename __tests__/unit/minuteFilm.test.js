import { describe, expect, it } from 'bun:test';

import {
  certificates,
  community,
  jobs,
  projects,
  skillNotes,
  smaller,
} from '../../concepts/shared/facts.ts';
import { cut, place } from '../../concepts/minute/cut.ts';
import { clock, FRAME, onTwos, scenes, sceneAt } from '../../concepts/minute/film.ts';
import page from '../../concepts/minute/page.ts';

describe('the film', () => {
  it('should last exactly a minute, with no gap and no overlap between scenes', () => {
    expect(scenes[0].from).toBe(0);
    for (let i = 1; i < scenes.length; i++) expect(scenes[i].from).toBeCloseTo(scenes[i - 1].to, 5);
    expect(scenes.at(-1).to).toBeCloseTo(60, 5);
  });
  it('should give every project its own scene, long enough to read its words', () => {
    for (const { id } of projects) {
      const s = scenes.find((x) => x.id === id);
      const words = `${s.title} ${s.line}`.split(/\s+/).length;
      // 4 words a second is a relaxed reader
      expect(s.to - s.from).toBeGreaterThanOrEqual(words / 4);
      expect(s.to - s.from).toBeGreaterThanOrEqual(4);
    }
  });
  it('should find the scene for any moment, also outside the minute', () => {
    expect(sceneAt(-3)).toBe(scenes[0]);
    expect(sceneAt(0)).toBe(scenes[0]);
    expect(sceneAt(scenes[4].from)).toBe(scenes[4]);
    expect(sceneAt(60)).toBe(scenes.at(-1));
    expect(sceneAt(99)).toBe(scenes.at(-1));
  });
  it('should move twelve times a second, like paper moved by hand', () => {
    expect(FRAME).toBeCloseTo(1 / 12, 6);
    expect(onTwos(1)).toBeCloseTo(1, 6);
    expect(onTwos(1.05)).toBeCloseTo(1, 6);
    expect(onTwos(1.09)).toBeCloseTo(13 / 12, 6);
  });
  it('should say the time the way a player does', () => {
    expect(clock(0)).toBe('0:00');
    expect(clock(7.9)).toBe('0:07');
    expect(clock(60)).toBe('1:00');
    expect(clock(-1)).toBe('0:00');
  });
  it('should draw every scene at every moment without a broken number', () => {
    for (const s of scenes)
      for (const p of s.parts)
        for (let t = 0; t <= s.to - s.from; t += 0.5) {
          const now = place(p.keys, t);
          if (now) for (const v of Object.values(now)) expect(Number.isFinite(v)).toBe(true);
          expect(p.svg).not.toMatch(/NaN|undefined/);
        }
  });
});

describe('moving a piece of paper', () => {
  const keys = [
    [1, 0, 0],
    [2, 100, 50, 90, 2],
  ];
  it('should not be there before its first moment', () => {
    expect(place(keys, 0.9)).toBe(null);
    expect(place(keys, 1)).toEqual({ x: 0, y: 0, r: 0, s: 1 });
  });
  it('should stay where it ended', () => {
    expect(place(keys, 2)).toEqual({ x: 100, y: 50, r: 90, s: 2 });
    expect(place(keys, 9)).toEqual({ x: 100, y: 50, r: 90, s: 2 });
  });
  it('should be past the middle halfway through, because it slows down', () => {
    const { x } = place(keys, 1.5);
    expect(x).toBeGreaterThan(50);
    expect(x).toBeLessThan(100);
  });
});

describe('cutting paper', () => {
  const square = [
    [0, 0],
    [100, 0],
    [100, 100],
    [0, 100],
  ];
  it('should cut the same piece the same way every time', () => {
    expect(cut(square, 3)).toBe(cut(square, 3));
    expect(cut(square, 3)).not.toBe(cut(square, 4));
  });
  it('should stay close to the shape that was asked for', () => {
    const all = cut(square, 3)
      .match(/-?\d+(\.\d+)?/g)
      .map(Number);
    expect(Math.min(...all)).toBeGreaterThan(-6);
    expect(Math.max(...all)).toBeLessThan(106);
  });
});

describe('what the page has to hold before any script runs', () => {
  const words = page.body
    .replace(/<svg[\s\S]*?<\/svg>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
  it('should name everything he made, did and passed', () => {
    for (const { name } of [...projects, ...smaller, ...jobs, ...certificates, ...community])
      expect(words).toContain(name);
    for (const note of Object.values(skillNotes)) expect(words).toContain(note);
  });
  it('should have a button to stop the film', () => {
    expect(page.body).toMatch(/<button[^>]*id="play"/);
  });
  it('should give the ways to reach him', () => {
    for (const href of [
      'mailto:me@oakar.dev',
      'https://oakar.dev/resume',
      'https://github.com/Mykal-Steele',
      'linkedin.com/in/oakaroo',
      'https://concepts.oakar.dev',
    ])
      expect(page.body).toContain(href);
  });
});
