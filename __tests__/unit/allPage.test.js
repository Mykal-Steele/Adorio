import { describe, expect, it } from 'bun:test';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

import page from '../../concepts/all/page.ts';
import { CUTS, FIRST, WHOLE, deal, half, settle } from '../../concepts/all/cut.ts';
import { groups, sites } from '../../concepts/all/sites.ts';

const here = join(import.meta.dir, '../../concepts/all');

describe('the page with every version', () => {
  it('should link every version to its own address, by a name and one line about it', () => {
    expect(new Set(sites.map((s) => s.host)).size).toBe(sites.length);
    for (const s of sites) {
      expect(s.host).toMatch(/^[a-z0-9-]+$/);
      expect(page.body).toContain(`href="https://${s.host}.oakar.dev"`);
      expect(page.body).toContain(s.name);
      expect(s.line.length).toBeGreaterThan(25);
      expect(s.line.length).toBeLessThan(130);
    }
  });
  it('should show each one as it looks on a laptop and on a phone, in pictures that load fast', () => {
    for (const s of sites)
      for (const file of [`${s.host}.webp`, `${s.host}-phone.webp`]) {
        expect(page.body).toContain(`/img/${file}`);
        expect(existsSync(join(here, 'img', file))).toBe(true);
        expect(statSync(join(here, 'img', file)).size).toBeLessThan(130_000);
      }
  });
  it('should say who he is and reach his resume and mail without opening a version', () => {
    for (const s of [
      'Oakar Oo',
      'June 2027',
      'mailto:me@oakar.dev',
      'https://oakar.dev/resume',
      'href="https://github.com/Mykal-Steele"',
      'href="https://www.linkedin.com/in/oakaroo"',
      'href="https://oakar.dev"',
    ])
      expect(page.body).toContain(s);
  });
  it('should put every version in exactly one group, and say which group wants a laptop', () => {
    const titles = groups.map((g) => g.title);
    expect(sites.every((s) => groups.filter((g) => g.key === s.group).length === 1)).toBe(true);
    for (const g of groups) {
      expect(sites.some((s) => s.group === g.key)).toBe(true);
      expect(page.body).toContain(`<h2>${g.title}</h2>`);
    }
    expect(titles.join(' ')).toContain('laptop');
    const places = sites.map((s) => page.body.indexOf(`<li data-host="${s.host}"`));
    expect(places.every((p) => p > 0)).toBe(true);
    const start = (key) => page.body.indexOf(`<h2>${groups.find((g) => g.key === key).title}</h2>`);
    sites.forEach((s, i) => {
      const g = groups.findIndex((x) => x.key === s.group);
      expect(places[i]).toBeGreaterThan(start(s.group));
      if (groups[g + 1]) expect(places[i]).toBeLessThan(start(groups[g + 1].key));
    });
  });
});

describe('his name, cut out of the versions', () => {
  it('should spell his name with seven letters that each open the version they came from', () => {
    expect(CUTS.map((c) => c.letter).join('')).toBe('OakarOo');
    expect(FIRST.length).toBe(7);
    expect(new Set(FIRST).size).toBe(7);
    const tiles = [
      ...page.body.matchAll(/<a class="tile" href="https:\/\/([a-z0-9-]+)\.oakar\.dev"/g),
    ];
    expect(tiles.map((t) => t[1])).toEqual(FIRST);
    for (const host of FIRST) expect(sites.some((s) => s.host === host)).toBe(true);
  });
  it('should still be read as his name by someone who hears the page', () => {
    expect(page.body).toMatch(/<h1[^>]*>Oakar Oo<\/h1>/);
  });
  it('should have the whole name from every version, small enough for a phone', () => {
    for (const s of sites) {
      const file = join(here, 'img', `${s.host}-name.webp`);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeLessThan(70_000);
    }
  });
  it('should cut the picture where the letters meet, with nothing left over', () => {
    let x = 0;
    for (const c of CUTS) {
      expect(c.x).toBe(x);
      x += c.w;
    }
    expect(x).toBe(WHOLE);
  });
  it('should deal seven different versions, and change every letter that is free to change', () => {
    const hosts = sites.map((s) => s.host);
    for (let n = 0; n < 200; n++) {
      const next = deal(hosts, FIRST, []);
      expect(new Set(next).size).toBe(7);
      next.forEach((h, i) => expect(h).not.toBe(FIRST[i]));
    }
  });
  it('should never change the letter someone is pointing at', () => {
    const hosts = sites.map((s) => s.host);
    for (let n = 0; n < 200; n++) {
      const next = deal(hosts, FIRST, [3]);
      expect(next[3]).toBe(FIRST[3]);
      expect(new Set(next).size).toBe(7);
    }
  });
  it('should never show a version twice, even when someone points at a letter while the pictures load', () => {
    const hosts = sites.map((s) => s.host);
    for (let n = 0; n < 500; n++) {
      const held = [n % 7, (n * 3 + 1) % 7].slice(0, 1 + (n % 2));
      const end = settle(FIRST, deal(hosts, FIRST, []), held);
      for (const i of held) expect(end[i]).toBe(FIRST[i]);
      expect(new Set(end).size).toBe(7);
    }
  });
  it('should take the first name from the left card and the last name from the right one', () => {
    expect(half(0, 2)).toEqual(['first']);
    expect(half(1, 2)).toEqual(['last']);
    expect(half(0, 1)).toEqual(['first', 'last']);
  });
});

describe('the short films on the cards', () => {
  it('should have one for every version, short and light', () => {
    for (const s of sites) {
      const file = join(here, 'img', `${s.host}.mp4`);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeLessThan(700_000);
    }
  });
  it('should cost nothing until a card is near, so none of them is in the page itself', () => {
    expect(page.body).not.toContain('<video');
    expect(page.body).not.toContain('.mp4');
  });
});
