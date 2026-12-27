import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { goods } from '../../src/views/Vending/goods';

const at = new URL('../../src/views/Vending/', import.meta.url);
const source = readdirSync(at, { recursive: true })
  .filter((name) => /\.(tsx?|css)$/.test(name))
  .map((name) => readFileSync(new URL(name, at), 'utf8'))
  .join('\n');
const bot = goods.find((g) => g.id === 'chronochunk');

describe('the class bot', () => {
  it('is never said to write rules or ban words', () => {
    expect(source).not.toMatch(
      /banned|\bbans?\b|formal letter|own rules|rules? from|learned from|\blol\b|\blmao\b|\bbro\b/i,
    );
  });
  it('has a note on how a question now reads only what it needs', () => {
    const { head, text } = bot.note;
    expect(`${head} ${text}`).toMatch(/every slide is described once/i);
    expect(text).toMatch(/only the parts it needs/);
    expect(text).toMatch(/0\.05 s/);
  });
});
