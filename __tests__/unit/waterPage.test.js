import { afterAll, describe, expect, it } from 'bun:test';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { build } from '../../concepts/build.js';

import {
  certificates,
  community,
  jobs,
  projects,
  skillNotes,
  smaller,
} from '../../concepts/shared/facts.ts';
import { more } from '../../concepts/shared/more.ts';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio.ts';
import page from '../../concepts/water/page.ts';
import { spell } from '../../concepts/water/spell.ts';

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
    const top = page.body.slice(0, page.body.indexOf('id="tap"'));
    for (const s of ['Oakar Oo', 'KMUTT', 'Bangkok', 'Issa Compass', 'June 2027', 'me@oakar.dev'])
      expect(top).toContain(s);
    for (const href of ['#projects', '#work', '#skills', '#contact', 'https://oakar.dev/resume'])
      expect(top).toContain(`href="${href}"`);
  });
  it('should have the line of his that the page is made from, word for word', () => {
    expect(words).toContain(
      'like opening a tap and the water just flows out. I know this is a weird comparison, but it’s real haha.',
    );
  });
  it('should give the water something to run over in every project: the name, the picture and the words', () => {
    for (const { id } of projects) {
      const part = page.body.split(`id="${id}"`)[1].split('</section>')[0];
      expect(part).toContain('data-solid="letters"');
      if (id !== 'hosting') expect(part).toMatch(/data-solid="box" data-tilt="-?[1-9]/);
      expect(part).toContain('data-solid="roof"');
    }
  });
  it('should name the tap for someone who can’t see it, and leave it out until it works', () => {
    expect(page.body).toMatch(/<button[^>]*class="tap"[^>]*aria-pressed="false"[^>]*hidden/);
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

describe('a link to the page in a chat', () => {
  const folder = mkdtempSync(join(tmpdir(), 'water-'));
  const made = build('water', folder).then(() => readFileSync(join(folder, 'index.html'), 'utf8'));
  afterAll(() => rmSync(folder, { recursive: true, force: true }));

  it('should name the page, its address and a picture that exists', async () => {
    const html = await made;
    expect(html).toContain('<link rel="canonical" href="https://water.oakar.dev/">');
    expect(html).toContain('content="https://water.oakar.dev/img/card.jpg"');
    const card = readFileSync(join(folder, 'img/card.jpg'));
    expect(card.length).toBeGreaterThan(10_000);
    expect(card.length).toBeLessThan(300_000);
  });
});

describe('what the water says', () => {
  it('should spell the words of a project in order, over and over', () => {
    const next = spell(['SQL', 'Bun']);
    expect([...Array(8)].map(() => next()).join('')).toBe('SQLBunSQ');
  });
  it('should say the tools each project was really made with', () => {
    for (const { id } of projects) {
      const part = page.body.split(`id="${id}"`)[1].split('>')[0];
      const says = part.match(/data-says="([^"]+)"/)[1].split('|');
      expect(says, id).toEqual(portfolioData.projects.find((p) => p.id === id).stack);
    }
  });
});
