import { describe, expect, it, mock } from 'bun:test';
import { certificates, community, projects, smaller } from '../../src/views/facts/facts.ts';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio.ts';
import * as content from '../../src/views/Guess/content.ts';

// The fonts only exist inside Next's build
mock.module('next/font/local', () => ({
  default: () => ({ variable: '', style: { fontFamily: 'sans-serif' } }),
}));
const { scenes } = await import('../../src/views/Guess/scenes.ts');

const { works, more, jobs, skills, papers, photos, labels } = content;
const hrefs = [...works.flatMap((w) => w.links.map((l) => l.href)), ...more.map((m) => m.href)];
const words = JSON.stringify(content);

describe('what the page shows', () => {
  it('has every project, big and small', () => {
    for (const { name, href } of [...projects, ...smaller])
      expect([name, hrefs.includes(href)]).toEqual([name, true]);
  });
  it('has every job, certificate, community and skill', () => {
    expect(jobs).toHaveLength(portfolioData.experience.length + 1);
    expect(papers.map((x) => x.name)).toEqual([...certificates, ...community].map((x) => x.name));
    expect(skills.flatMap((g) => g.list)).toHaveLength(portfolioData.skills.length);
  });
  it('has something on the board for each of them', () => {
    const boards = [
      ...works.flatMap((w) => [w.board, ...w.story.map((s) => s.board)]),
      ...more.map((m) => m.id),
      ...jobs.map((j) => j.board),
      ...papers.map((x) => x.board),
    ];
    for (const board of boards)
      expect([board, board in scenes || board in photos]).toEqual([board, true]);
    for (const board of boards) expect([board, Boolean(labels[board]?.[0])]).toEqual([board, true]);
  });
  it('says what he led on the wallet before anything about how it works', () => {
    const wallet = works.find((w) => w.id === 'city-wallet');
    expect(wallet.caption).toMatch(/I led/);
    expect(wallet.story[0].text).toMatch(/I led/);
  });
  it('uses no dash as punctuation', () => {
    expect(words).not.toMatch(/[\u2013\u2014]| - /);
  });
});
