import { describe, expect, it } from 'bun:test';

import { certificates, jobs, projects, skillNotes, smaller } from '../../concepts/shared/facts.ts';
import { drawings } from '../../concepts/inks/draw.ts';
import page from '../../concepts/inks/page.ts';
import { sides } from '../../concepts/inks/sides.ts';

const words = page.body
  .replace(/<svg[\s\S]*?<\/svg>/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ');

describe('the two plates', () => {
  it('should have a drawing with a pink and a blue half for every project', () => {
    for (const { id } of projects) {
      expect(drawings[id]?.pink?.length).toBeGreaterThan(200);
      expect(drawings[id]?.blue?.length).toBeGreaterThan(200);
    }
  });
  it('should use only the ink of its own plate', () => {
    for (const { pink, blue } of Object.values(drawings)) {
      expect(pink).not.toMatch(/blue|var\(--b\)/);
      expect(blue).not.toMatch(/pink|var\(--p\)/);
    }
  });
  it('should say in words what each half shows, so nobody needs the picture', () => {
    for (const { id } of projects) {
      expect(sides[id].see.length).toBeGreaterThan(20);
      expect(sides[id].build.length).toBeGreaterThan(20);
      expect(words).toContain(sides[id].see);
      expect(words).toContain(sides[id].build);
    }
  });
  it('should let the plates be looked at one by one, with real buttons that say which is on', () => {
    for (const ink of ['both', 'pink', 'blue'])
      expect(page.body).toMatch(
        new RegExp(`<button[^>]*data-ink="${ink}"[^>]*aria-pressed="(true|false)"`),
      );
    expect(page.body.match(/aria-pressed="true"/g)?.length).toBe(1);
  });
});

describe('what the page has to hold before any script runs', () => {
  it('should name everything he made, did and passed', () => {
    for (const { name } of [...projects, ...smaller, ...jobs, ...certificates])
      expect(words).toContain(name);
    for (const note of Object.values(skillNotes)) expect(words).toContain(note);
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
  it('should keep to what is true', () => {
    expect(words).toMatch(/same time.{0,60}Stockfish wins at least as fast/i);
    expect(words).not.toMatch(/faster than Stockfish|double.?spend|below zero|gmail/i);
    expect(words).not.toMatch(/[—–]/);
  });
});
