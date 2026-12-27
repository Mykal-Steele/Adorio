import { describe, expect, it } from 'bun:test';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

import page from '../../concepts/all/page.ts';
import { sites } from '../../concepts/all/sites.ts';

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
      'href="https://oakar.dev"',
    ])
      expect(page.body).toContain(s);
  });
  it('should warn which ones are 3D, since those are heavier on an old phone', () => {
    expect(sites.some((s) => s.heavy)).toBe(true);
    expect(page.body.match(/class="heavy"/g)?.length).toBe(sites.filter((s) => s.heavy).length);
  });
});
