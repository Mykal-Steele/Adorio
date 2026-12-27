import { describe, expect, it, mock } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { rooms } from '../../src/views/Crane/content.ts';
import { along, at, fits } from '../../src/views/Crane/path.ts';
import { FIRST, HOMES, poses, SKILLS } from '../../src/views/Crane/stops.ts';

mock.module('next/font/local', () => ({
  default: () => ({ variable: '', style: { fontFamily: 'sans-serif' } }),
}));
const { default: Crane } = await import('../../src/views/Crane/Crane.tsx');
const page = renderToStaticMarkup(createElement(Crane));
const ids = [...page.matchAll(/<section id="([^"]+)"/g)].map(([, id]) => id);
const part = (id) => page.split(`<section id="${id}"`)[1].split('</section>')[0];

describe('finding your way', () => {
  it('starts with the projects, right after hello', () => {
    expect(FIRST).toBe(1);
    expect(ids.slice(1, 1 + rooms.length)).toEqual(rooms.map((r) => r.id));
    expect(ids[HOMES]).toBe('homes');
    expect(ids[SKILLS]).toBe('skills');
  });
  it('has one button on the first screen that goes to the projects, and the resume beside it', () => {
    expect(part('top')).toContain(`href="#${rooms[0].id}"`);
    expect(part('top')).toContain('href="/resume"');
  });
  it('never tells people to scroll or what to press', () => {
    expect(page.replace(/<[^>]+>/g, ' ')).not.toMatch(
      /scroll (down|to)|click|you can drag|\bpress /i,
    );
  });
  it('names where Next goes, and shows how far along you are', () => {
    const way = page.split('data-way')[1].split('</nav>')[0];
    expect(way).toContain(rooms[0].name);
    expect(way.match(/<li/g)).toHaveLength(ids.length);
  });
  it('builds every project the same way: name, what it is, one button, links', () => {
    for (const { id } of rooms) {
      const html = part(id);
      const order = ['<h2', 'data-lead', 'data-act', 'data-links'].map((x) => html.indexOf(x));
      expect([id, order.every((x) => x > 0)]).toEqual([id, true]);
      expect([id, order]).toEqual([id, [...order].sort((a, b) => a - b)]);
      expect(html.match(/data-act/g)).toHaveLength(1);
    }
  });
  it('shows the words of the stop you scrolled to, and never a gap between two', () => {
    const tops = ids.map((_, i) => i * 800);
    for (let y = 0; y <= tops.at(-1); y += 9) {
      const now = at(along(y, tops));
      expect(now).toBe(Math.round(y / 800));
    }
    expect(page.match(/data-here="true"/g)).toHaveLength(1);
  });
});

describe('the picture', () => {
  const FOV = 22;
  // Where a spot on the thing you look at ends up on the screen
  const project = (view, dx, dy, high) => {
    const k = high / 2 / Math.tan((FOV * Math.PI) / 360) / view.far;
    return [view.side + dx * k, view.up + dy * k];
  };
  it('always fits in the part of the window the words leave free', () => {
    for (const [wide, high, free] of [
      [1440, 810, { x: 0, y: 76, w: 940, h: 720 }],
      [1024, 640, { x: 0, y: 70, w: 600, h: 560 }],
      [390, 844, { x: 0, y: 56, w: 390, h: 330 }],
      [667, 375, { x: 0, y: 50, w: 300, h: 320 }],
    ])
      for (const pose of poses(wide < high)) {
        const view = fits(pose, free, high, FOV);
        for (const [x, y] of [
          project(view, -pose.wide / 2, -pose.tall / 2, high),
          project(view, pose.wide / 2, pose.tall / 2, high),
        ]) {
          expect(x).toBeGreaterThanOrEqual(free.x - 0.5);
          expect(x).toBeLessThanOrEqual(free.x + free.w + 0.5);
          expect(y).toBeGreaterThanOrEqual(free.y - 0.5);
          expect(y).toBeLessThanOrEqual(free.y + free.h + 0.5);
        }
      }
  });
});
