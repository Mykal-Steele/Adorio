import { afterAll, describe, expect, it } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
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
import page from '../../concepts/tldr/page.ts';
import { stories } from '../../concepts/tldr/stories.ts';
import { parse, read } from '../../concepts/tldr/text.ts';

const plain = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<\/?(i|span)\b[^>]*>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ');

describe('what the page has to hold before any script runs', () => {
  const words = plain(page.body);
  const gone = (list) => list.filter((w) => !words.includes(w));
  it('should have every story in full, readable as normal text', () => {
    expect(gone(Object.values(stories).map((s) => read(parse(s), 3)))).toEqual([]);
  });
  it('should name everything he made, did and passed', () => {
    expect(
      gone(
        [...projects, ...smaller, ...more, ...jobs, ...community, ...certificates].map(
          (f) => f.name,
        ),
      ),
    ).toEqual([]);
    expect(gone(portfolioData.skills.map((s) => s.name))).toEqual([]);
    expect(gone(Object.values(skillNotes))).toEqual([]);
  });
  it('should have a picture, with words for who can’t see it, for every project that has one', () => {
    for (const p of portfolioData.projects.filter((p) => p.image)) {
      const tag = page.body.match(new RegExp(`<img src="${p.image.src}"[^>]*>`))?.[0];
      expect([p.id, tag?.match(/alt="([^"]+)"/)?.[1].length > 15]).toEqual([p.id, true]);
      expect(tag).toMatch(/width="\d+" height="\d+"/);
    }
  });
  it('should mark the words of the short version and only those', () => {
    const nfc = page.body.slice(page.body.indexOf('id="nfc-attendance"'));
    const runs = [...nfc.slice(0, nfc.indexOf('</p>')).matchAll(/data-l="1"[^>]*>([^<]+)/g)];
    expect(runs.map((r) => r[1]).join(' ')).toBe('Tap your card and you’re in class.');
  });
  it('should give the ways to reach him on the first screen and at the end, and no dashes', () => {
    const [first, last] = ['id="top"', 'id="contact"'].map(
      (id) => page.body.split(id)[1].split('</section>')[0],
    );
    for (const part of [first, last])
      for (const href of [
        'mailto:me@oakar.dev',
        'https://oakar.dev/resume',
        'github.com/Mykal-Steele',
      ])
        expect(part).toContain(href);
    expect(last).toContain('https://concepts.oakar.dev');
    expect(words).not.toMatch(/[—–]/);
  });
});

describe('a link to the page in a chat', () => {
  const folder = mkdtempSync(join(tmpdir(), 'tldr-'));
  const made = build('tldr', folder).then(() => readFileSync(join(folder, 'index.html'), 'utf8'));
  afterAll(() => rmSync(folder, { recursive: true, force: true }));
  it('should name the page, its address and a picture that exists', async () => {
    const html = await made;
    expect(html).toContain('<link rel="canonical" href="https://tldr.oakar.dev/">');
    expect(html).toContain('content="https://tldr.oakar.dev/img/card.jpg"');
    const card = readFileSync(join(folder, 'img/card.jpg'));
    expect(card.length).toBeGreaterThan(10_000);
    expect(card.length).toBeLessThan(300_000);
  });
});
