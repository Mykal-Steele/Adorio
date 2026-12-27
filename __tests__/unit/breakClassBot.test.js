import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { asking, stops } from '../../src/views/Break/stops.ts';
import { noDamage } from '../../src/views/Break/rules.ts';

const at = new URL('../../src/views/Break/', import.meta.url);
const source = readdirSync(at, { recursive: true })
  .filter((name) => /\.(tsx?|css)$/.test(name))
  .map((name) => readFileSync(new URL(name, at), 'utf8'))
  .join('\n');
const bot = stops.find((s) => s.id === 'chronochunk');
const told = [bot.title, bot.lead, bot.first, ...bot.story.map((p) => p.text)].join(' ');

describe('the class bot', () => {
  it('is never said to write rules or ban words', () => {
    expect(source).not.toMatch(
      /banned|\bbans?\b|formal letter|own rules|write a rule|writes a rule|who made these|learned from the day|\blol\b|\blmao\b|\bbro\b/i,
    );
    expect(Object.keys(noDamage())).not.toContain('lol');
  });
  it('says what friends use it for, what was hard and how a question is read now', () => {
    expect(told).toMatch(/sum up a busy channel/);
    expect(told).toMatch(/how much there is to read/);
    expect(told).toMatch(/SQLite/);
    expect(told).toMatch(/only the parts it needs/);
  });
  it('answers a question with the piece it came from and names it', () => {
    const piece = asking.pieces[asking.answer];
    expect(piece).toBe('1:40:40');
    expect(asking.from).toContain(piece);
    expect(asking.says).toContain(piece);
    expect(bot.first).toContain('Ask it');
  });
});
