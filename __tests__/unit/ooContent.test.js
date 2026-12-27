import { describe, expect, it, mock } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio.ts';
import { certificates, community, jobs, projects, smaller } from '../../src/views/facts/facts.ts';
import { papers, small, stories } from '../../src/views/Oo/content.ts';

// The fonts only exist inside Next's build
mock.module('next/font/local', () => ({
  default: () => ({ variable: '', style: { fontFamily: 'sans-serif' } }),
}));
const { default: Oo } = await import('../../src/views/Oo/Oo.tsx');
const { looks } = await import('../../src/views/Oo/stops.ts');
const { makers } = await import('../../src/views/Oo/roles.ts');
const page = renderToStaticMarkup(createElement(Oo));
const has = (words) => page.includes(renderToStaticMarkup(words));

const at = new URL('../../src/views/Oo/', import.meta.url);
const source = readdirSync(at, { recursive: true })
  .filter((name) => /\.tsx?$/.test(name))
  .map((name) => readFileSync(new URL(name, at), 'utf8').replace(/^\s*\/\/.*$/gm, ''))
  .join('\n');

describe('the certificates', () => {
  it('each have a place on them for the glass to rest', () => {
    expect(papers.length).toBe(portfolioData.certificates.length);
    for (const { read } of papers)
      for (const part of read) {
        expect(part).toBeGreaterThan(0.1);
        expect(part).toBeLessThan(0.9);
      }
  });
});

describe('what the page shows', () => {
  it('leaves no gap where something has no date', () => {
    expect(page).not.toMatch(/undefined|NaN|\[object/);
  });
  it('has every project, big and small', () => {
    for (const { name, href } of [...projects, ...smaller])
      expect([
        name,
        page.includes(renderToStaticMarkup(createElement('a', { href })).slice(3, -5)),
      ]).toEqual([name, true]);
  });
  it('has a hole in the dial for everything without a stop of its own', () => {
    // The site itself has the wheels
    expect(small).toHaveLength(projects.length + smaller.length - stories.length - 1);
    for (const { said } of small) expect(said.length).toBeLessThan(95);
  });
  it('has every job, community, certificate and skill, and the resume', () => {
    for (const { name } of [...jobs, ...community, ...certificates, ...portfolioData.skills])
      expect([name, has(name)]).toEqual([name, true]);
    for (const { text } of jobs) expect([text, has(text)]).toEqual([text, true]);
    for (const { href } of certificates) expect(page).toContain(renderToStaticMarkup(href));
    expect(page).toContain('href="/resume"');
  });
  it('has a drawing and colours for every part of the page', () => {
    const sections = page.match(/<section/g).length;
    expect([makers.length, looks.length]).toEqual([sections, sections]);
  });
});

describe('the wallet', () => {
  const wallet = stories.find((t) => t.id === 'smart-city-wallet');
  it('says what he led and built first', () => {
    expect(wallet.lead).toMatch(/^I led the team of three/);
    expect(wallet.lead).toMatch(/PromptPay/);
  });
  it('never shows a payment that got lost', () => {
    expect(source).not.toMatch(/Both read 100|Both wrote 90|never counted|Send both/);
  });
});

describe('how it talks', () => {
  it('plays no part for the visitor', () => {
    for (const words of [
      /never got to sleep/i,
      /lazy server/i,
      /asleep|Awake|Wake it/,
      /never seen/i,
      /by itself/i,
      /you’re in class/i,
      /fair fight/i,
      /For a moment/i,
      /both eyes/i,
      /good luck/i,
      /they’ll show you/i,
      /what somebody meant/i,
    ])
      expect([words.source, words.test(source)]).toEqual([words.source, false]);
  });
  it('uses no dash as punctuation', () => {
    expect(page).not.toMatch(/[\u2013\u2014]| - /);
  });
});
