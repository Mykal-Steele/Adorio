import { describe, expect, it } from 'bun:test';

import { art } from '../../concepts/should/art.ts';
import { layers, risen, verdicts } from '../../concepts/should/edge.ts';
import page from '../../concepts/should/page.ts';
import { tests } from '../../concepts/should/tests.ts';
import {
  certificates,
  community,
  jobs,
  projects,
  skillNotes,
  smaller,
} from '../../concepts/shared/facts.ts';

const plain = (html) =>
  html
    .replace(/<svg[\s\S]*?<\/svg>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');

const deck = layers(tests);

describe('the pile of red and green sides', () => {
  it('should show each test red first and green next, in the order of the page', () => {
    expect(deck.length).toBe(projects.length * 2 + 1);
    for (const p of projects) {
      const i = deck.findIndex((l) => l.id === p.id);
      expect(deck[i].side).toBe('fails');
      expect(deck[i + 1]).toEqual({ id: p.id, side: 'passes' });
    }
  });
  it('should have exactly one whole side on top at every stop', () => {
    deck.forEach((_, stop) => {
      const up = deck.map((_, k) => risen(stop, k));
      expect(up.every((u) => u === 0 || u === 1)).toBe(true);
      expect(up.lastIndexOf(1)).toBe(stop);
    });
  });
  it('should move one edge at a time, and only up while the page goes down', () => {
    let last = deck.map(() => 0);
    for (let q = 0; q <= deck.length - 1; q += 0.05) {
      const up = deck.map((_, k) => risen(q, k));
      expect(up.filter((u) => u > 0 && u < 1).length).toBeLessThanOrEqual(1);
      up.forEach((u, k) => expect(u).toBeGreaterThanOrEqual(last[k]));
      last = up;
    }
  });
  it('should follow the hand all the way, with nothing held back', () => {
    for (let q = 0.1; q < 1; q += 0.1) expect(risen(q, 1)).toBeCloseTo(q, 5);
  });
});

describe('the verdict in the row of marks', () => {
  it('should turn to passed once the green side is up, and back when you go back', () => {
    const [first] = projects;
    const at = deck.findIndex((l) => l.id === first.id);
    expect(verdicts(deck, at)[first.id]).toBe('fails');
    expect(verdicts(deck, at + 1)[first.id]).toBe('passes');
    expect(verdicts(deck, deck.length - 1)[first.id]).toBe('passes');
  });
  it('should never pass the test that fails', () => {
    deck.forEach((_, q) => expect(verdicts(deck, q).stockfish).toBe('fails'));
  });
});

describe('the tests', () => {
  it('should be one per project, plus one that fails and one that has not run', () => {
    expect(tests.filter((t) => t.ends === 'passes').map((t) => t.id)).toEqual(
      expect.arrayContaining(projects.map((p) => p.id)),
    );
    expect(tests.filter((t) => t.ends === 'passes').length).toBe(projects.length);
    expect(tests.filter((t) => t.ends === 'fails').length).toBe(1);
    expect(tests.filter((t) => t.ends === 'waits').length).toBe(1);
  });
  it('should each say what the thing should do', () => {
    for (const t of tests) expect(t.should).toMatch(/\bshould(n’t)?\b/);
  });
  it('should own up that Stockfish wins in the same time', () => {
    const [honest] = tests.filter((t) => t.ends === 'fails');
    expect(honest.should).toContain('Stockfish');
    expect(plain(page.body)).toContain('Given the same time, Stockfish wins at least as fast');
  });
  it('should draw both sides of a passing test, and they should differ', () => {
    for (const t of tests.filter((x) => x.ends === 'passes')) {
      expect(art[t.id].without).not.toBe(art[t.id].with);
      expect(art[t.id].without + art[t.id].with).not.toMatch(/NaN|undefined/);
    }
  });
});

describe('what the page has to hold before any script runs', () => {
  const words = plain(page.body);
  it('should name everything he made, did and passed', () => {
    for (const { name } of [...projects, ...smaller, ...jobs, ...certificates, ...community])
      expect(words).toContain(name);
    for (const note of Object.values(skillNotes)) expect(words).toContain(note);
  });
  it('should say who he is and when he is free on the first screen', () => {
    const top = plain(page.body.slice(0, page.body.indexOf('class="test')));
    for (const s of ['Oakar Oo', 'KMUTT in Bangkok', 'Issa Compass', 'June 2027', 'me@oakar.dev'])
      expect(top).toContain(s);
  });
  it('should list all ten projects before the first one starts', () => {
    const top = page.body.slice(0, page.body.indexOf('class="test'));
    for (const { id } of projects) expect(top).toContain(`href="#${id}"`);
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
  it('should not lean on red and green alone, each side carries a word', () => {
    expect(words).toContain('Fails');
    expect(words).toContain('Passes');
    expect(words).toContain('Not run yet');
  });
  it('should have no dashes used as punctuation', () => {
    expect(words).not.toMatch(/[—–]/);
  });
});
