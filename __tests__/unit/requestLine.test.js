import { describe, expect, it } from 'bun:test';

import {
  certificates,
  community,
  jobs,
  projects,
  skillNotes,
  smaller,
} from '../../concepts/shared/facts.ts';
import { answer, readTrace } from '../../concepts/request/answer.ts';
import { start } from '../../concepts/request/ask.ts';
import { figures } from '../../concepts/request/figures.ts';
import { bend, reach, ways } from '../../concepts/request/line.ts';
import page from '../../concepts/request/page.ts';

const sizes = [
  ['laptop', 720, 500],
  ['phone', 340, 300],
  ['wide', 1100, 640],
];
const numbers = (d) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe('bending a line round its corners', () => {
  it('should start and end exactly at the first and last point', () => {
    const d = numbers(
      bend(
        [
          [10, 0],
          [10, 100],
          [200, 100],
          [200, 300],
        ],
        30,
      ),
    );
    expect(d.slice(0, 2)).toEqual([10, 0]);
    expect(d.slice(-2)).toEqual([200, 300]);
  });
  it('should make the corner smaller when there is no room for it', () => {
    const d = bend(
      [
        [0, 0],
        [0, 20],
        [500, 20],
        [500, 40],
      ],
      30,
    );
    expect(d).not.toMatch(/NaN|Infinity/);
    expect(Math.min(...numbers(d))).toBeGreaterThanOrEqual(0);
  });
  it('should go straight through points that lie on one line', () => {
    expect(
      bend(
        [
          [5, 0],
          [5, 50],
          [5, 90],
        ],
        30,
      ),
    ).toBe('M5 0L5 90');
  });
});

describe('the figure each project gets', () => {
  it('should have one for every project', () => {
    for (const { id } of projects) expect(typeof figures[id]).toBe('function');
  });
  for (const [name, w, h] of sizes)
    it(`should come in at the top, leave at the bottom and stay inside, on a ${name}`, () => {
      for (const { id } of projects) {
        const { main, extras } = figures[id](w, h, start(id));
        expect(main[0][1]).toBe(0);
        expect(main.at(-1)[1]).toBe(h);
        for (const [x, y] of main) {
          expect(x).toBeGreaterThanOrEqual(12);
          expect(x).toBeLessThanOrEqual(w - 12);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(y).toBeLessThanOrEqual(h);
        }
        for (const e of extras) {
          expect(e.at).toBeGreaterThanOrEqual(0);
          expect(e.at).toBeLessThanOrEqual(1);
          expect(e.svg).not.toMatch(/NaN|undefined|Infinity/);
        }
      }
    });
});

describe('following the page', () => {
  it('should never run backwards when the page is scrolled down', () => {
    // The line goes down, sideways, back up a bit, then down again
    const table = ways([
      [0, 0],
      [0, 100],
      [80, 100],
      [80, 40],
      [160, 40],
      [160, 300],
    ]);
    let last = -1;
    for (let y = -20; y < 340; y += 7) {
      const now = reach(table, y);
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
    expect(reach(table, -5)).toBe(0);
    expect(reach(table, 999)).toBe(table.at(-1)[1]);
  });
});

describe('what the page says about your own visit', () => {
  const trace = 'fl=1\nip=203.0.113.9\nts=1\ncolo=BKK\nhttp=http/3\nloc=TH\ntls=TLSv1.3\n';
  it('should name the city that answered and how long it took', () => {
    expect(readTrace(trace)).toEqual({ city: 'Bangkok', http: 'HTTP/3' });
    expect(answer({ city: 'Bangkok', http: 'HTTP/3' }, 23.4)).toBe(
      'You asked for this page, and Cloudflare in Bangkok answered in 23 ms.',
    );
  });
  it('should never carry the visitor’s address or country', () => {
    expect(JSON.stringify(readTrace(trace))).not.toMatch(/203\.0|TH/);
  });
  it('should stay true when it knows less', () => {
    expect(readTrace('<html>not a trace</html>')).toEqual({});
    expect(answer(readTrace('colo=XQZ\n'), 40)).toBe(
      'You asked for this page, and it answered in 40 ms.',
    );
    expect(answer({}, 0)).toBe('You asked for this page, and here it is.');
  });
});

describe('what the page has to hold before any script runs', () => {
  const words = page.body
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
  it('should name everything he made, did and passed', () => {
    for (const { name } of [...projects, ...smaller, ...jobs, ...certificates, ...community])
      expect(words).toContain(name);
    for (const note of Object.values(skillNotes)) expect(words).toContain(note);
  });
  it('should list all ten projects before the first one starts', () => {
    const top = page.body.slice(0, page.body.indexOf('class="part"'));
    for (const { id } of projects) expect(top).toContain(`href="#${id}"`);
  });
  it('should give the ways to reach him', () => {
    for (const href of [
      'mailto:me@oakar.dev',
      'https://oakar.dev/resume',
      'https://github.com/Mykal-Steele',
      'linkedin.com/in/oakaroo',
      'https://concepts.oakar.dev',
    ])
      expect(page.body).toContain(href);
  });
});
