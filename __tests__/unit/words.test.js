import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';

const read = (folder) => {
  const at = new URL(`../../src/views/${folder}/`, import.meta.url);
  return readdirSync(at)
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => readFileSync(new URL(f, at), 'utf8'))
    .join('\n')
    .replace(/\s+/g, ' ');
};
const page = read('Vending') + read('facts');
const found = (words) => page.match(new RegExp(words, 'gi')) ?? [];

describe('the words on the page', () => {
  it('never guesses anything about whoever is reading', () => {
    expect(
      found(/at your (level|rating)|a player like you|your next move|you’ll play next/),
    ).toEqual([]);
  });
  it('says he was one of the three on the wallet', () => {
    expect(found(/I led the three/)).toEqual([]);
    expect(found(/I led the team of three/)).not.toEqual([]);
  });
  it('ties the 4,120 games to the count, never to the test with equal time', () => {
    expect(found(/That’s the result/)).toEqual([]);
  });
  it('only says what the sources say', () => {
    expect(
      found(/student card'|your student card|everyone measures|what the class had just learned/i),
    ).toEqual([]);
  });
  it('gives no thing a voice', () => {
    expect(
      found(
        /Dear (friend|Sir)|Yours faithfully|my behaviour|I refer you|Back to sleep|Asleep when|wake it|Didn’t see that|says hi\b/,
      ),
    ).toEqual([]);
  });
});
