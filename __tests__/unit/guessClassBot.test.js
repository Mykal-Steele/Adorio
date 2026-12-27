import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { works } from '../../src/views/Guess/content.ts';

const at = new URL('../../src/views/Guess/', import.meta.url);
const source = readdirSync(at, { recursive: true })
  .filter((name) => /\.(tsx?|css)$/.test(name))
  .map((name) => readFileSync(new URL(name, at), 'utf8'))
  .join('\n');
const bot = works.find((w) => w.id === 'class-bot');
const told = bot.story.map((part) => part.text).join(' ');

describe('the class bot', () => {
  it('is never said to write rules or ban words', () => {
    expect(source).not.toMatch(
      /banned|\bbans?\b|formal letter|own rules|a rule|write a rule|learned from|\blol\b|\blmao\b|\bbro\b/i,
    );
  });
  it('says what friends use it for, what was hard and how a question is read now', () => {
    expect(told).toMatch(/sum up a busy channel/);
    expect(told).toMatch(/how much there is to read/);
    expect(told).toMatch(/SQLite/);
    expect(told).toMatch(/only the parts it needs/);
  });
});
