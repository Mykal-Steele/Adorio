import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'bun:test';

// Oakar said this story isn't true. What he wrote about the bot himself is in portfolio.ts
const gone = /\blmao\b|formal letter|own rules|banned “lol”/i;
const files = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const at = path.join(dir, f);
    if (statSync(at).isDirectory()) return files(at);
    return at.endsWith('.ts') ? [at] : [];
  });

describe('the class bot', () => {
  it('only tells what he tells himself', () => {
    const told = files('concepts').filter((f) => gone.test(readFileSync(f, 'utf8')));
    expect(told).toEqual([]);
  });
});
