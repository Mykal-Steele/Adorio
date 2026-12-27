import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';

import {
  certificates,
  community,
  jobs,
  projects,
  skillNotes,
  smaller,
} from '../../concepts/shared/facts.ts';
import page from '../../concepts/panels/page.ts';
import { stories } from '../../concepts/panels/stories.ts';
import { reading, seen } from '../../concepts/panels/where.ts';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio.ts';

const plain = (html) =>
  html
    .replace(/<svg[\s\S]*?<\/svg>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ');
const words = plain(page.body);
const found = (r) => words.match(new RegExp(r, 'gi')) ?? [];
const section = (id) => page.body.split(`id="${id}"`)[1].split('</section>')[0];
const css = readFileSync(
  new URL('../../concepts/panels/style.css', import.meta.url),
  'utf8',
).replace(/\/\*[\s\S]*?\*\//g, '');

describe('getting around', () => {
  it('lists every project with a jump to it before the first story', () => {
    const before = page.body.split('class="story"')[0];
    for (const { id, name } of projects) {
      expect(before).toContain(`href="#${id}"`);
      expect(plain(before)).toContain(name);
      expect(page.body).toContain(`id="${id}"`);
    }
  });
  it('says who he is, where, and from when he is free on the first screen', () => {
    const first = plain(section('top').split('id="projects"')[0]);
    for (const w of [
      'Oakar Oo',
      'backend',
      'KMUTT',
      'Bangkok',
      'Issa Compass',
      'June 2027',
      'me@oakar.dev',
      'Resume',
    ])
      expect(first).toContain(w);
  });
  it('has a target for every link inside the page', () => {
    for (const [, id] of page.body.matchAll(/<a [^>]*href="#([\w-]+)"/g))
      expect(page.body).toContain(`id="${id}"`);
  });
  it('ends with every way to reach him and the other versions', () => {
    const last = section('contact');
    for (const l of [
      'mailto:me@oakar.dev',
      '/resume',
      'github.com/Mykal-Steele',
      'linkedin.com/in/oakaroo',
      'concepts.oakar.dev',
    ])
      expect(last).toContain(l);
  });
});

describe('the stories', () => {
  const main = [
    'nfc-attendance',
    'smartcity-financial',
    'adorio',
    'chronochunk',
    'coding-challenges',
    'cognimax',
  ];
  const cells = (s) => s.rows.flatMap((r) => r.cells.map((c) => ({ ...c, dark: r.dark })));
  it('covers all ten projects', () => {
    expect(stories.map((s) => s.id).sort()).toEqual(projects.map((p) => p.id).sort());
  });
  it('tells the six main ones in three to six panels, the real picture included', () => {
    for (const id of main) {
      const panels = cells(stories.find((s) => s.id === id)).filter((c) => c.art || c.photo);
      expect(panels.length).toBeGreaterThanOrEqual(3);
      expect(panels.length).toBeLessThanOrEqual(6);
    }
  });
  it('goes dark once where something goes wrong and never ends there', () => {
    for (const id of main) {
      const { rows } = stories.find((s) => s.id === id);
      expect(rows.filter((r) => r.dark).length).toBe(1);
      expect(rows[0].dark).toBeFalsy();
      expect(rows.at(-1).dark).toBeFalsy();
    }
  });
  it('gives each project its facts in words: what it is, his part, what it is made with, a link', () => {
    for (const { id } of projects) {
      const s = stories.find((x) => x.id === id);
      const text = plain(section(id));
      for (const part of [s.what, s.part, 'My part', 'Made with']) expect(text).toContain(part);
      expect(s.links.length).toBeGreaterThan(0);
      for (const l of s.links) expect(section(id)).toContain(l.label);
    }
  });
  it('puts words next to every panel, so the story works without the drawings', () => {
    for (const s of stories)
      for (const c of cells(s)) if (c.art) expect(c.says?.length ?? 0).toBeGreaterThan(20);
  });
  it('describes every drawing for people who can’t see it', () => {
    const svgs = page.body.match(/<svg [^>]*>/g);
    expect(svgs.length).toBeGreaterThan(40);
    for (const s of svgs) expect(s).toMatch(/aria-label="[^"]{12,}"|aria-hidden="true"/);
  });
});

describe('everything else he has', () => {
  it('shows the smaller projects, jobs, certificates and community', () => {
    for (const { name } of [...smaller, ...jobs, ...certificates, ...community])
      expect(words).toContain(name);
  });
  it('shows all 27 skills with what he did with them', () => {
    expect(portfolioData.skills.length).toBe(27);
    for (const s of portfolioData.skills) {
      expect(words).toContain(s.name);
      expect(words).toContain(skillNotes[s.id]);
    }
  });
});

describe('the words', () => {
  it('quotes him word for word', () => {
    const source = readFileSync(
      new URL('../../src/views/Portfolio/data/portfolio.ts', import.meta.url),
      'utf8',
    ).replace(/\s+/g, ' ');
    const quotes = words.match(/“[^”]{12,}”/g);
    expect(quotes.length).toBeGreaterThanOrEqual(4);
    for (const q of quotes) expect(source).toContain(q.slice(1, -1));
  });
  it('only writes in the drawings what is really there', () => {
    const real = [
      'slanted',
      'C² = a² + b²',
      '25 50 75 100',
      'Ready to Scan',
      'OK',
      'CHECKED IN',
      'Adorio',
      'lol',
      'bro',
      'lmao',
      '1:39:19',
      '1:40:40',
      'npm create adorex',
      '"my-app" is ready!',
      'The code runner is starting up.',
      'It takes about 24 seconds,',
      'then you can run your code.',
      'oakar.dev/h/',
      'TypeScript',
      'Express',
      'Prisma',
      'SQLite',
    ];
    const written = new Set(
      [...page.body.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) =>
        m[1].replace(/&quot;/g, '"'),
      ),
    );
    expect(written.size).toBeGreaterThan(10);
    // Plain amounts, or just the sign, may stand on coins and slips
    for (const t of written) if (!/^(\$|[+$]?\d+)$/.test(t)) expect(real).toContain(t);
  });
  it('keeps the unequal time next to the chess engine', () => {
    expect(words).toMatch(/4\.4 seconds/);
    expect(words).toMatch(/Given the same time, Stockfish wins at least as fast/);
    expect(found('faster than Stockfish|beats? Stockfish')).toEqual([]);
  });
  it('talks about the course search in the past', () => {
    expect(found('it searches (all|our|the) lectures|answers from our')).toEqual([]);
  });
  it('claims nothing about spending the same money twice', () => {
    expect(found('double.?spend|below zero|spend the same|twice the money')).toEqual([]);
  });
  it('has no dashes, no missing values and no shouting', () => {
    expect(found('[—–]')).toEqual([]);
    expect(words).not.toMatch(/undefined|NaN|\[object|null/);
    expect(css).not.toMatch(/uppercase/);
  });
  it('never prints a drawing function instead of the drawing', () => {
    expect(words).not.toMatch(/=>|function|draw\(/);
  });
  it('keeps the unequal time in the same words as the good result', () => {
    const told = stories.find((s) => s.id === 'cognimax').rows[0].cells.map((c) => c.says);
    expect(told.find((t) => t.includes('22 moves'))).toMatch(/same time/);
  });
  it('lets no thing talk and never comments on the reader', () => {
    expect(
      found('Dear |Yours |you again|click here|you’re still|keep scrolling|scroll down'),
    ).toEqual([]);
  });
  it('gives only his public address', () => {
    expect(
      found('[\\w.]+@[\\w.]+')
        .map((m) => m.replace(/\.$/, ''))
        .every((m) => m === 'me@oakar.dev'),
    ).toBe(true);
  });
});

describe('moving parts', () => {
  it('shows the finished picture when scripts are off or movement is unwanted', () => {
    // Every starting state hangs on a class only the script sets. The moon and the server's light are gone in the end.
    const gone = /^\s*\.m\.moon,\s*\.m\.off\s*$/;
    const rules = [...css.matchAll(/([^{}]*\.m\.[^{}]*)\{([^}]*)\}/g)];
    expect(rules.filter((r) => gone.test(r[1]) && /opacity: 0/.test(r[2])).length).toBe(1);
    for (const rule of rules)
      if (/opacity: 0|transform: /.test(rule[2]) && !gone.test(rule[1]))
        expect(rule[1]).toMatch(/\.moves /);
    expect(page.html ?? '').not.toContain('moves');
  });
  it('plays a panel once, when enough of it is in view', () => {
    const done = new Set();
    expect(seen('a', 0.3, done)).toBe(false);
    expect(seen('a', 0.7, done)).toBe(true);
    expect(seen('a', 0.9, done)).toBe(false);
  });
  it('knows which part someone is reading', () => {
    const tops = [
      ['top', 0],
      ['one', 900],
      ['two', 2000],
    ];
    expect(reading(tops, 0, 800)).toBe('top');
    expect(reading(tops, 700, 800)).toBe('one');
    expect(reading(tops, 1500, 800)).toBe('one');
    expect(reading(tops, 5000, 800)).toBe('two');
  });
});
