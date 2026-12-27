import { describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import versions from '../../concepts/versions.json';
import { sites } from '../../concepts/all/sites.ts';

const folder = (name) => join(import.meta.dir, '../../concepts', name, 'page.ts');
const load = async (name) => (await import(folder(name))).default;

describe('version numbers', () => {
  it('should have one for the collection page and for every site it links', () => {
    for (const host of ['all', ...sites.map((s) => s.host)])
      expect(versions[host]).toMatch(/^[1-9]\d*\.\d+$/);
  });
  it('should be on every page, on the link to the other versions', async () => {
    for (const { host } of sites.filter((s) => existsSync(folder(s.host)))) {
      const { body } = await load(host);
      expect(body).toMatch(
        new RegExp(
          `href="https://concepts\\.oakar\\.dev"[^>]*>(?:<i></i>)?Other versions \\(v${versions[host]}\\)<`,
        ),
      );
    }
  });
  it('should show on the collection page next to each address, with its own', async () => {
    const { body } = await load('all');
    for (const { host } of sites) expect(body).toContain(`${host}.oakar.dev (v${versions[host]})`);
    expect(body).toContain(`concepts.oakar.dev (v${versions.all})`);
  });
});
