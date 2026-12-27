import { describe, expect, it } from 'bun:test';

import { art } from '../../concepts/should/art.ts';
import { edge, verdict } from '../../concepts/should/edge.ts';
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

describe('the edge between failing and passing', () => {
  it('should start all red and be all green well before the part leaves', () => {
    expect(edge(0)).toBe(1);
    expect(edge(0.7)).toBe(0);
    expect(edge(1)).toBe(0);
  });
  it('should hold still for a moment first, so the failing side can be read', () => {
    expect(edge(0.08)).toBe(1);
  });
  it('should only go up while the page goes down', () => {
    let last = 1;
    for (let p = 0; p <= 1; p += 0.01) {
      expect(edge(p)).toBeLessThanOrEqual(last);
      last = edge(p);
    }
  });
  it('should stay in the picture for any place on the page', () => {
    for (const p of [-3, -0.1, 1.2, 40]) {
      expect(edge(p)).toBeGreaterThanOrEqual(0);
      expect(edge(p)).toBeLessThanOrEqual(1);
    }
  });
});

describe('the verdict in the row of marks', () => {
  it('should fail until the green side covers most of the part', () => {
    expect(verdict('passes', 0)).toBe('fails');
    expect(verdict('passes', 1)).toBe('passes');
  });
  it('should never pass a test that fails, however far you scroll', () => {
    for (const p of [0, 0.5, 1]) expect(verdict('fails', p)).toBe('fails');
  });
  it('should leave a test that has not run yet alone', () => {
    for (const p of [0, 0.5, 1]) expect(verdict('waits', p)).toBe('waits');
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
