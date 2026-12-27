import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { stops } from '../../src/views/Tangle/stops';

const at = new URL('../../src/views/Tangle/', import.meta.url);
const source = readdirSync(at, { recursive: true })
  .filter((name) => /\.(tsx?|css)$/.test(name))
  .map((name) => readFileSync(new URL(name, at), 'utf8'))
  .join('\n');
const bot = stops.find((s) => s.id === 'chronochunk');
const told = [...bot.lines, ...bot.story.map((part) => part.text)].join(' ');

describe('the class bot', () => {
  it('is never said to write rules or ban words', () => {
    expect(source).not.toMatch(
      /banned|\bbans?\b|formal letter|own rules|rules? from|learned from|\blmao\b|\bbro\b/i,
    );
    expect(told).not.toMatch(/\blol\b/i);
  });
  it('says what was hard and how a question reads only what it needs', () => {
    expect(told).toMatch(/how much there is to read/);
    expect(told).toMatch(/SQLite/);
    expect(told).toMatch(/every slide is described once/i);
    expect(told).toMatch(/only the parts it needs/);
  });
});
