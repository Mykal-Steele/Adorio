import { describe, expect, test } from 'bun:test';
import { Glob } from 'bun';
import { projects, skillNotes } from '../../concepts/shared/facts';

const files = [...new Glob('concepts/*/*.ts').scanSync('.')];
const words = await Promise.all(files.map(async (f) => [f, await Bun.file(f).text()]));

describe('facts that every version tells', () => {
  test('Java runs on the server, so no version says the browser checks it', () => {
    for (const [file, text] of words)
      expect([file, /check(s|ed) (your code )?right in the browser/.test(text)]).toEqual([
        file,
        false,
      ]);
    expect(projects.find((p) => p.id === 'coding-challenges').text).toContain('checked right away');
  });
  test('the box itself is C++, its backend is TypeScript', () => {
    expect(skillNotes.typescript).toContain('backend of the check-in box');
  });
  test('a deploy waits for the build and the tests only', () => {
    expect(skillNotes.githubactions).toMatch(/^The build and the tests have to pass/);
  });
  test('no version links the first chess report, which calls an unequal comparison fair', () => {
    for (const [file, text] of words)
      expect([file, text.includes('cogni-report')]).toEqual([file, false]);
  });
});
