import { describe, expect, it } from 'bun:test';

import { people, stand, scenes } from '../../concepts/everyone/places.ts';
import page from '../../concepts/everyone/page.ts';
import { around, cast, walk } from '../../concepts/everyone/walk.ts';
import { stops } from '../../concepts/everyone/stops.ts';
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
    for (const late of [0, 0.4, 1]) {
      expect(walk(a, b, late, 0)).toMatchObject({ x: 100, y: 100, gone: 0 });
      expect(walk(a, b, late, 1)).toMatchObject({ x: 900, y: 500, there: true });
    }
  });
  it('should never turn back on the way, so scrolling back walks them back', () => {
    for (const late of [0, 0.4, 1]) {
      let last = 0;
      for (let t = 0; t <= 1; t += 0.01) {
        const { gone } = walk(a, b, late, t);
        expect(gone).toBeGreaterThanOrEqual(last);
        last = gone;
      }
    }
  });
  it('should not send everybody off at the same moment', () => {
    expect(walk(a, b, 0, 0.2).gone).toBeGreaterThan(walk(a, b, 1, 0.2).gone);
  });
  it('should give each person one place in every scene, the same one each time you pass', () => {
    const all = scenes.map((id) => stand(id, sizes.laptop));
    const got = cast(all);
    const key = (s) => `${s.x.toFixed(3)} ${s.y.toFixed(3)}`;
    got.forEach((places, k) => expect(places.map(key).sort()).toEqual(all[k].map(key).sort()));
    expect(cast(all)).toEqual(got);
  });
});

describe('calling them over by holding the floor', () => {
  const tall = 40;
  const ring = around(people, tall);
  it('should have room for everybody without standing on each other or on the hand', () => {
    expect(ring.length).toBe(people);
    ring.forEach((p, i) => {
      expect(Math.hypot(p.x, p.y)).toBeGreaterThan(tall * 0.5);
      for (let j = 0; j < i; j++)
        expect(Math.hypot(p.x - ring[j].x, p.y - ring[j].y)).toBeGreaterThan(tall * 0.35);
    });
  });
  it('should fill up from the inside, so five people stand close too', () => {
    for (const p of ring.slice(0, 5)) expect(Math.hypot(p.x, p.y)).toBeLessThan(tall * 1.6);
  });
});

describe('the stops', () => {
  it('should give every project its own, in the order of the list', () => {
    for (const phone of [true, false]) {
      const named = stops(phone).flatMap((s) => s.ids);
      expect(named.filter((id) => projects.some((p) => p.id === id))).toEqual(
        projects.map((p) => p.id),
      );
      expect(new Set(named).size).toBe(named.length);
    }
  });
  it('should have the list of projects on the first screen, or one step after it on a phone', () => {
    expect(stops(true).findIndex((s) => s.ids.includes('projects'))).toBe(1);
    expect(stops(false).findIndex((s) => s.ids.includes('projects'))).toBe(1);
    expect(stops(true).length).toBe(stops(false).length + 1);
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
    const end = page.body.indexOf('class="card part"');
    expect(end).toBeGreaterThan(0);
    const top = page.body.slice(0, end);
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
