import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { rooms } from '../../src/views/Marble/content.ts';

const at = new URL('../../src/views/Marble/', import.meta.url);
const source = readdirSync(at, { recursive: true })
  .filter((name) => /\.(tsx?|css)$/.test(name))
  .map((name) => readFileSync(new URL(name, at), 'utf8'))
  .join('\n');
const bot = rooms.find((r) => r.id === 'class-bot');
const told = [bot.lead, ...bot.notes].join(' ');

describe('the class bot', () => {
  it('is never said to write rules or ban words', () => {
    expect(source).not.toMatch(
      /banned|\bbans?\b|formal letter|own rules|rules? from|learned from|\blol\b|\blmao\b|\bbro\b/i,
    );
  });
  it('says where its answers come from and what friends use it for', () => {
    expect(told).toMatch(/183 hours/);
    expect(told).toMatch(/minute|page|slide/);
    expect(told).toMatch(/sum up a busy channel/);
  });
  it('says what was hard and how a question reads only what it needs', () => {
    expect(told).toMatch(/how much there is to read/);
    expect(told).toMatch(/SQLite/);
    expect(told).toMatch(/only the parts it needs/);
  });
});
