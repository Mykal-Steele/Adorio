import { describe, expect, it, mock } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { stops, strands } from '../../src/views/Tangle/stops.ts';
import { reading } from '../../src/views/Tangle/reading.ts';

mock.module('next/font/local', () => ({
  default: () => ({ variable: '', style: { fontFamily: 'sans-serif' } }),
}));
const { default: Tangle } = await import('../../src/views/Tangle/Tangle.tsx');
const page = renderToStaticMarkup(createElement(Tangle));
const plain = (html) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ');
const words = plain(page);
const tidy = (text) => text.replace(/\s+/g, ' ');

describe('somebody who only scrolls', () => {
  it('has every word about every stop on the page, nothing behind a button', () => {
    for (const stop of stops) {
      for (const line of stop.lines) expect(words).toContain(tidy(line));
      for (const part of stop.story ?? []) expect(words).toContain(tidy(part.text));
      for (const fact of stop.list ?? []) expect(words).toContain(tidy(fact.text));
      for (const link of stop.links ?? []) expect(page).toContain(`href="${link.href}"`);
    }
    expect(page).not.toMatch(/<(section|article|div)[^>]* (hidden|inert)/);
  });

  // Where each part starts, and the paragraphs in it that come with a photo
  const parts = [
    { top: 0 },
    { top: 900, slides: [1300, 1500, 1700] },
    { top: 2100, slides: [2500] },
    { top: 3000 },
  ];
  it('sees each drawing when its title comes up, and each photo with its paragraph', () => {
    expect(reading(parts, 0)).toEqual({ stop: 0, slide: null });
    expect(reading(parts, 899)).toEqual({ stop: 0, slide: null });
    expect(reading(parts, 900)).toEqual({ stop: 1, slide: null });
    expect(reading(parts, 1300)).toEqual({ stop: 1, slide: 0 });
    expect(reading(parts, 1650)).toEqual({ stop: 1, slide: 1 });
    expect(reading(parts, 2099)).toEqual({ stop: 1, slide: 2 });
    expect(reading(parts, 2100)).toEqual({ stop: 2, slide: null });
    expect(reading(parts, 99999)).toEqual({ stop: 3, slide: null });
  });
});

describe('finding your way', () => {
  const menu = page.split('aria-label="Main"')[1]?.split('</nav>')[0] ?? '';
  const way = page.split('aria-label="Next and back"')[1]?.split('</nav>')[0] ?? '';
  it('has the parts, the resume and the address in the menu', () => {
    for (const to of ['#check-in-box', '#work', '#skills', '#certificates', '#say-hi', '/resume'])
      expect([to, menu.includes(`href="${to}"`)]).toEqual([to, true]);
  });
  it('says where you are and what comes next, by name', () => {
    expect(way.match(/<li/g)?.length).toBe(stops.length);
    expect(way.match(/aria-current="step"/g)?.length).toBe(1);
    expect(plain(way)).toContain(stops[1].name);
  });
  it('has the resume and the address on the first screen', () => {
    const first = page.split('id="oakar"')[1].split('</section>')[0];
    expect(first).toContain('href="/resume"');
    expect(first).toContain('href="#say-hi"');
  });
  it('has every skill as something to press', () => {
    const skills = page.split('id="skills"')[1].split('</section>')[0];
    for (const { name } of strands)
      expect([name, plain(skills).includes(name)]).toEqual([name, true]);
    expect(skills.match(/<button/g)?.length).toBeGreaterThanOrEqual(strands.length);
  });
  it('never explains with words what to do with the mouse', () => {
    expect(words).not.toMatch(/drag the|press a name|click|hover/i);
  });
});
