import { describe, expect, it } from 'bun:test';

import { people, stand, scenes } from '../../concepts/everyone/places.ts';
import page from '../../concepts/everyone/page.ts';
import { pair, walk, WALK_MAX } from '../../concepts/everyone/walk.ts';
import {
  certificates,
  community,
  jobs,
  projects,
  skillNotes,
  smaller,
} from '../../concepts/shared/facts.ts';

const sizes = {
  laptop: { w: 1440, h: 810 },
  small: { w: 1280, h: 640 },
  phone: { w: 390, h: 844 },
};
const inside = (s, z) => s.x >= 0 && s.x <= z.w && s.y >= 0 && s.y <= z.h;

for (const [name, z] of Object.entries(sizes))
  describe(`where everybody stands on a ${name}`, () => {
    it('should place the same crowd in every scene, so nobody is made or lost', () => {
      for (const id of scenes) expect(stand(id, z).length).toBe(people);
    });
    it('should keep people off each other', () => {
      for (const id of scenes) {
        const here = stand(id, z).filter((s) => inside(s, z));
        const near = z.w < 860 ? 7 : 12;
        for (let i = 0; i < here.length; i++)
          for (let j = i + 1; j < here.length; j++) {
            const d = Math.hypot(here[i].x - here[j].x, here[i].y - here[j].y);
            if (d < near) throw new Error(`${id}: ${i} and ${j} are ${d.toFixed(1)} px apart`);
          }
      }
    });
    it('should never stand on the words', () => {
      for (const id of scenes.filter((s) => s !== 'top')) {
        for (const s of stand(id, z).filter((p) => inside(p, z)))
          if (z.w < 860) expect(s.y).toBeLessThan(z.h * 0.5);
          else expect(s.x).toBeGreaterThan(z.w * 0.42);
      }
    });
  });

describe('the counts he gave', () => {
  const on = (id) => stand(id, sizes.laptop).filter((s) => inside(s, sizes.laptop));
  it('should seat exactly 18 first-years, and him in front of them', () => {
    expect(on('coding-challenges').length).toBe(19);
  });
  it('should have more than 50 in the city class', () => {
    expect(on('smartcity-financial').length).toBeGreaterThan(50);
  });
  it('should have between 30 and 40 at the start line', () => {
    expect(on('create-adorex').length).toBeGreaterThanOrEqual(30);
    expect(on('create-adorex').length).toBeLessThanOrEqual(40);
  });
  it('should have about 20 in the feed, 60 graded students and one person per skill', () => {
    expect(on('social').length).toBe(20);
    expect(on('work').length).toBe(60);
    expect(on('skills').length).toBe(Object.keys(skillNotes).length);
  });
});

describe('walking from one place to the next', () => {
  const a = { x: 100, y: 100 };
  const b = { x: 900, y: 500 };
  it('should start where they are and end exactly where they should be', () => {
    expect(walk(a, b, 0.2, 0)).toMatchObject({ x: 100, y: 100 });
    expect(walk(a, b, 0.2, WALK_MAX)).toMatchObject({ x: 900, y: 500, there: true });
  });
  it('should all be there in time, however far they go', () => {
    expect(WALK_MAX).toBeLessThanOrEqual(2.6);
    expect(walk({ x: -300, y: 0 }, { x: 3000, y: 2000 }, 1, WALK_MAX).there).toBe(true);
  });
  it('should give each person one place and each place one person', () => {
    const from = stand('top', sizes.laptop);
    const to = stand('social', sizes.laptop);
    const got = pair(from, to);
    expect([...got].sort((x, y) => x - y)).toEqual(from.map((_, i) => i));
  });
});

describe('what the page has to hold before any script runs', () => {
  const words = page.body
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ');
  it('should name everything he made, did and passed', () => {
    for (const { name } of [...projects, ...smaller, ...jobs, ...certificates, ...community])
      expect(words).toContain(name);
    for (const note of Object.values(skillNotes)) expect(words).toContain(note);
  });
  it('should quote him word for word', () => {
    expect(words).toContain('I love working on things people actually use.');
  });
  it('should say who he is and list the ten projects on the first screen', () => {
    const top = page.body.slice(0, page.body.indexOf('class="part"'));
    for (const s of ['Oakar Oo', 'KMUTT in Bangkok', 'Issa Compass', 'June 2027', 'me@oakar.dev'])
      expect(top).toContain(s);
    for (const { id } of projects) expect(top).toContain(`href="#${id}"`);
  });
  it('should say that Stockfish wins in the same time', () => {
    expect(words).toContain('Given the same time, Stockfish wins at least as fast');
  });
  it('should give the ways to reach him, and no dashes as punctuation', () => {
    for (const href of [
      'mailto:me@oakar.dev',
      'https://oakar.dev/resume',
      'https://github.com/Mykal-Steele',
      'linkedin.com/in/oakaroo',
      'https://concepts.oakar.dev',
    ])
      expect(page.body).toContain(href);
    expect(words).not.toMatch(/[—–]/);
  });
});
