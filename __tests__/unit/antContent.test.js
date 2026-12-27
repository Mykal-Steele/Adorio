import { describe, expect, it, mock } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio.ts';
import { certificates, community, jobs, projects, smaller } from '../../src/views/facts/facts.ts';
import { homes, others, rooms, tapes } from '../../src/views/Ant/content.ts';
import { stopNames } from '../../src/views/Ant/place.ts';

// The fonts only exist inside Next's build
mock.module('next/font/local', () => ({
  default: () => ({ variable: '', style: { fontFamily: 'sans-serif' } }),
}));
const { default: Ant } = await import('../../src/views/Ant/Ant.tsx');
const page = renderToStaticMarkup(createElement(Ant));
const has = (words) => page.includes(renderToStaticMarkup(words));

const at = new URL('../../src/views/Ant/', import.meta.url);
const source = readdirSync(at)
  .filter((name) => /\.tsx?$/.test(name))
  .map((name) => readFileSync(new URL(name, at), 'utf8').replace(/^\s*\/\/.*$/gm, ''))
  .join('\n');

describe('what the box shows', () => {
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
  it('has every job, community, certificate and skill, and the resume', () => {
    for (const { name } of [...jobs, ...community, ...certificates, ...portfolioData.skills])
      expect([name, has(name)]).toEqual([name, true]);
    for (const { text } of jobs) expect([text, has(text)]).toEqual([text, true]);
    expect(page).toContain('href="/resume"');
    expect(page).toContain('mailto:me@oakar.dev');
  });
  it('has a part of the page for every stop, in the order the ant gets there', () => {
    const ids = [...page.matchAll(/<section id="([^"]+)"/g)].map(([, id]) => id);
    expect(ids).toEqual(stopNames);
  });
  it('has something to do at every project', () => {
    for (const { id, act } of rooms) expect([id, has(act)]).toEqual([id, true]);
    for (const { host } of homes) expect([host, has(host)]).toEqual([host, true]);
  });
  it('writes every other project and every job on something in the box', () => {
    expect(others).toHaveLength(projects.length + smaller.length - rooms.length - 1);
    expect(tapes).toHaveLength(jobs.length - 1);
  });
});

describe('how it talks', () => {
  it('says what he led and built first', () => {
    const { lead } = rooms.find((r) => r.id === 'city-wallet');
    expect(lead).toMatch(/^I led the team of three/);
  });
  it('never tells a story about the ant or the visitor', () => {
    expect(page.replace(/<[^>]+>/g, ' ')).not.toMatch(/\bants?\b/i);
    expect(source).not.toMatch(/say\(\s*\d,[^)]*\bant\b/);
  });
  it('has no long dashes and nothing in capitals but real names', () => {
    expect(page).not.toMatch(/[\u2013\u2014]/);
    expect(source).not.toMatch(/[\u2013\u2014]/);
    expect(readFileSync(new URL('ant.module.css', at), 'utf8')).not.toMatch(/uppercase/);
  });
  it('never puts his personal email or phone on the page', () => {
    expect(source + page).not.toMatch(/gmail|\+66|\b0\d{8,9}\b/);
  });
});
