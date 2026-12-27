import { describe, expect, it } from 'bun:test';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio.ts';
import { certificates, community, jobs, projects, smaller } from '../../src/views/facts/facts.ts';

const all = [...projects, ...smaller, ...jobs, ...certificates, ...community];

describe('the facts behind the page', () => {
  it('have every project of the site, in the same order for both lists', () => {
    expect(projects.map((p) => p.id).sort()).toEqual(
      portfolioData.projects.map((p) => p.id).sort(),
    );
    expect(smaller.map((p) => p.name).sort()).toEqual(
      portfolioData.otherProjects.map((p) => p.name).sort(),
    );
  });
  it('have every job, certificate and community', () => {
    expect(jobs).toHaveLength(portfolioData.experience.length + 1);
    expect(certificates.map((c) => c.href)).toEqual(
      portfolioData.certificates.map((c) => c.verifyUrl),
    );
    expect(community).toHaveLength(portfolioData.community.length);
  });
  it('are short enough to read in a list', () => {
    for (const { name, text } of all) {
      expect(name.length).toBeGreaterThan(2);
      expect(text.length).toBeGreaterThan(15);
      expect(text.length).toBeLessThan(190);
    }
  });
  it('have a name of their own', () => {
    const names = all.map((x) => x.name);
    expect(new Set(names).size).toBe(names.length);
  });
  it('never use a dash as punctuation', () => {
    for (const { text } of all) expect(text).not.toMatch(/[\u2013\u2014]| - /);
  });
});
