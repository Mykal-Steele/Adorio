import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { asked, rooms } from '../../src/views/Crane/content.ts';

const at = new URL('../../src/views/Crane/', import.meta.url);
const source = readdirSync(at, { recursive: true })
  .filter((name) => /\.(tsx?|css)$/.test(name))
  .map((name) => readFileSync(new URL(name, at), 'utf8'))
  .join('\n');
const bot = rooms.find((r) => r.id === 'class-bot');
const told = [bot.lead, ...bot.notes].join(' ');

describe('the class bot', () => {
  it('is never said to write rules or ban words', () => {
    expect(source).not.toMatch(
      /banned|\bbans?\b|formal letter|own rules|rules? from|learned from|not allowed|a rule needs|that night|\blol\b|\blmao\b|\bbro\b/i,
    );
  });
  it('says what friends use it for, what was hard and how a question is read now', () => {
    expect(told).toMatch(/sum up a busy channel/);
    expect(told).toMatch(/how much there is to read/);
    expect(told).toMatch(/SQLite/);
    expect(told).toMatch(/only the parts it needs/);
  });
  it('takes a question, and names the piece the answer came from', () => {
    expect(bot.act).toBe('Ask it');
    expect(asked.pieces).toContain('Slide 12');
    expect(asked.says.toLowerCase()).toContain(asked.pieces[asked.answer].toLowerCase());
  });
});
