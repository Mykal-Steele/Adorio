import { describe, expect, it, mock } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio.ts';
import { certificates, community, jobs, projects, smaller } from '../../src/views/facts/facts.ts';
import { crates, rooms } from '../../src/views/Crane/content.ts';
import { cityDay } from '../../src/views/Crane/rooms/purse.ts';
import { stack, under } from '../../src/views/Crane/stack.ts';
import { CERTS, END, JOBS, poses, SMALL } from '../../src/views/Crane/stops.ts';

// The fonts only exist inside Next's build
mock.module('next/font/local', () => ({
  default: () => ({ variable: '', style: { fontFamily: 'sans-serif' } }),
}));
const { default: Crane } = await import('../../src/views/Crane/Crane.tsx');
const page = renderToStaticMarkup(createElement(Crane));
const has = (words) => page.includes(renderToStaticMarkup(words));

const at = new URL('../../src/views/Crane/', import.meta.url);
const source = readdirSync(at, { recursive: true })
  .filter((name) => /\.tsx?$/.test(name))
  .map((name) => readFileSync(new URL(name, at), 'utf8').replace(/^\s*\/\/.*$/gm, ''))
  .join('\n');

describe('what the port shows', () => {
  it('leaves no gap where something has no date', () => {
    expect(page).not.toMatch(/undefined|NaN|\[object/);
  });
  it('has every project, big and small', () => {
    // The site itself is the container, so it has no link of its own
    for (const { name, href, id } of [...projects, ...smaller])
      if (id !== 'adorio')
        expect([
          name,
          page.includes(renderToStaticMarkup(createElement('a', { href })).slice(3, -5)),
        ]).toEqual([name, true]);
  });
  it('has every job, community, certificate and skill, and the resume', () => {
    for (const { name } of [...jobs, ...community, ...certificates, ...portfolioData.skills])
      expect([name, has(name)]).toEqual([name, true]);
    for (const { text } of jobs) expect([text, has(text)]).toEqual([text, true]);
    expect(page).toContain('href="/resume"');
  });
  it('has a crate for everything without a room, each standing on two others or the ground', () => {
    expect(crates).toHaveLength(projects.length + smaller.length - rooms.length - 1);
    expect(stack).toHaveLength(crates.length);
    for (const { caption } of crates) expect(caption.length).toBeGreaterThan(20);
    stack.forEach(([x, y], i) => {
      if (!y) return expect(under[i]).toBeUndefined();
      for (const [k, side] of under[i].map((k, n) => [k, n ? 1 : -1])) {
        const [ux, uy, , size] = stack[k];
        expect([i, k, uy + size <= y + 0.001, Math.sign(ux - x)]).toEqual([i, k, true, side]);
        expect(Math.abs(ux - x)).toBeLessThan(size / 2 + stack[i][3] / 2);
      }
    });
  });
  it('has a view for every part of the page', () => {
    const sections = page.match(/<section/g).length;
    for (const phone of [true, false]) expect(poses(phone)).toHaveLength(sections);
    expect([SMALL + 1, CERTS + 1, JOBS + 1]).toEqual([CERTS, JOBS, END]);
  });
});

describe('the wallet room', () => {
  const room = rooms.find((r) => r.id === 'city-wallet');
  it('says what he led and built first', () => {
    expect(room.lead).toMatch(/^I led the team of three/);
    expect(room.lead).toMatch(/PromptPay/);
  });
  it('tops up, sends, pays for the metro, and starts over', () => {
    const day = cityDay();
    expect(day.next()).toMatchObject({ does: 'top up', amount: 50, balance: 150 });
    expect(day.next()).toMatchObject({ does: 'send', amount: -20, balance: 130 });
    expect(day.next()).toMatchObject({ does: 'metro', amount: -30, balance: 100 });
    expect(day.next()).toMatchObject({ does: 'top up', amount: 50, balance: 150 });
  });
  it('never shows a payment that got lost', () => {
    expect(source).not.toMatch(/on the floor|is gone|Both tills|got lost/);
  });
});

describe('how it talks', () => {
  it('plays no part for the visitor', () => {
    for (const words of [
      /you’re early/i,
      /where should I put it/i,
      /never seen/i,
      /not a fair fight/i,
      /a bit faster in here/i,
      /lazy server/i,
      /let it sleep/i,
      /good luck/i,
      /Look at the/,
      /Put it down somewhere/i,
    ])
      expect([words.source, words.test(source)]).toEqual([words.source, false]);
  });
  it('uses no dash as punctuation', () => {
    expect(page).not.toMatch(/[\u2013\u2014]| - /);
  });
});
