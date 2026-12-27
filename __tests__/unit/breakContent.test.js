import { describe, expect, it, mock } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio.ts';
import { certificates, community, jobs, projects, smaller } from '../../src/views/facts/facts.ts';
import { bits, drawers, home, stops } from '../../src/views/Break/stops.ts';

// The fonts only exist inside Next's build
mock.module('next/font/local', () => ({
  default: () => ({ variable: '', style: { fontFamily: 'sans-serif' } }),
}));
const { bitMakers } = await import('../../src/views/Break/bits.ts');

const at = new URL('../../src/views/Break/', import.meta.url);
const page = readFileSync(new URL('Break.tsx', at), 'utf8');
// Everything a visitor can read: the page, and what the machines say
const source = readdirSync(at)
  .filter((name) => /\.tsx?$/.test(name))
  .map((name) => readFileSync(new URL(name, at), 'utf8').replace(/^\s*\/\/.*$/gm, ''))
  .join('\n');

describe('what the table shows', () => {
  it('has every project, big and small', () => {
    const hrefs = [
      ...[home, ...stops].flatMap((stop) => stop.links.map((link) => link.href)),
      ...bits.map((bit) => bit.href),
    ];
    for (const { name, href } of [...projects, ...smaller])
      expect([name, hrefs.includes(href)]).toEqual([name, true]);
  });
  it('has something to play with for each small project', () => {
    for (const { id } of bits) expect([id, id in bitMakers]).toEqual([id, true]);
  });
  it('has every skill, and lists the jobs, certificates and communities', () => {
    expect(drawers.flatMap((d) => d.skills)).toHaveLength(portfolioData.skills.length);
    expect(jobs.length + certificates.length + community.length).toBeGreaterThan(14);
    for (const list of ['jobs.map', 'papers.map', 'community.map'])
      expect([list, page.includes(list)]).toEqual([list, true]);
  });
  it('says what he built and led on the wallet first', () => {
    const wallet = stops.find((stop) => stop.id === 'smartcity-financial');
    expect(wallet.lead).toMatch(/I led/);
    expect(wallet.title).not.toMatch(/=/);
    expect(wallet.story[0].text).toMatch(/top.*up/i);
  });
});

describe('how it talks', () => {
  it('never tells the visitor what they just did or felt', () => {
    for (const words of [
      /you’re still reading/i,
      /we should talk/i,
      /nobody has to know/i,
      /go on, try/i,
      /watch my money/i,
      /good luck\.'/i,
      /suspicious/i,
      /you again/i,
      /nobody’s home/i,
      /good night/i,
    ])
      expect([words.source, words.test(source)]).toEqual([words.source, false]);
  });
  it('uses no dash as punctuation', () => {
    expect(JSON.stringify([home, stops, bits])).not.toMatch(/[\u2013\u2014]| - /);
  });
});
