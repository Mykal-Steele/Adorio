import { describe, expect, it, mock } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { works } from '../../src/views/Guess/content.ts';
import { part, scrolledTo } from '../../src/views/Guess/steps.ts';

mock.module('next/font/local', () => ({
  default: () => ({ variable: '', style: { fontFamily: 'sans-serif' } }),
}));
const { default: Guess } = await import('../../src/views/Guess/Guess.tsx');
const { acts } = await import('../../src/views/Guess/hands.ts');
const page = renderToStaticMarkup(createElement(Guess));

describe('somebody who only scrolls', () => {
  // The names stay still for this long, and the board goes through them
  const long = 2400;
  it('sees every project, in order, and gets as much time for each', () => {
    const met = [];
    const time = {};
    for (let y = 0; y <= long; y += 10) {
      const i = scrolledTo(y, long, works.length);
      if (met.at(-1) !== i) met.push(i);
      time[i] = (time[i] ?? 0) + 1;
    }
    expect(met).toEqual(works.map((_, i) => i));
    const all = Object.values(time);
    expect(Math.min(...all)).toBeGreaterThan(Math.max(...all) * 0.7);
  });
  it('stays on the last one after that, and on the first before it', () => {
    expect(scrolledTo(9999, long, 6)).toBe(5);
    expect(scrolledTo(-20, long, 6)).toBe(0);
  });
});

describe('what can be pressed', () => {
  const side = page.split('data-now=""')[1];
  it('has the project on the board written out with its buttons before anybody moves', () => {
    expect(side).toContain(works[0].story[0].text);
    expect(side).toContain(`href="#${works[0].id}"`);
    for (const { href } of works[0].links) expect(side).toContain(`href="${href}"`);
  });
  it('names what a press on the board does, for everything that takes one', () => {
    for (const [name, act] of Object.entries(acts))
      if (act.keys) expect([name, Boolean(act.does)]).toEqual([name, true]);
  });
  it('has the way to each part, the resume and the address in the menu', () => {
    const menu = page.split('aria-label="Main"')[1].split('</nav>')[0];
    for (const to of ['#projects', '#work', '#skills', '#certificates', '#contact', '/resume'])
      expect([to, menu.includes(`href="${to}"`)]).toEqual([to, true]);
  });
  it('never explains with words what to do with the mouse', () => {
    expect(page.replace(/<[^>]+>/g, ' ')).not.toMatch(/you’ll click|you’ll tap|hover|pick one to/i);
  });
});

describe('the menu says where you are', () => {
  // How far down the page each part starts
  const tops = [0, 3000, 4200, 5600, 6400, 7400];
  it('marks the part you are reading', () => {
    expect(part(tops, 0, 800, 9000)).toBe(0);
    expect(part(tops, 2400, 800, 9000)).toBe(0);
    expect(part(tops, 2900, 800, 9000)).toBe(1);
    expect(part(tops, 5000, 800, 9000)).toBe(2);
  });
  it('gets to the last one at the end of the page, even if that one is short', () => {
    expect(part([0, 3000, 8500], 8200, 800, 9000)).toBe(2);
  });
  it('is marked before anybody moves', () => {
    expect(page.split('aria-label="Main"')[1]).toMatch(/href="#projects"[^>]*aria-current="true"/);
  });
});
