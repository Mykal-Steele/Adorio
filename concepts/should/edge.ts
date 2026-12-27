import type { Test } from './tests';

export type Ends = 'passes' | 'fails' | 'waits';
export interface Layer {
  id: string;
  side: 'fails' | 'passes';
}

// The sides lie on top of each other, one stop each: red, then green, then the next one's red
export const layers = (tests: Pick<Test, 'id' | 'ends'>[]): Layer[] =>
  tests
    .filter((t) => t.ends !== 'waits')
    .flatMap((t) =>
      t.ends === 'passes'
        ? [
            { id: t.id, side: 'fails' as const },
            { id: t.id, side: 'passes' as const },
          ]
        : [{ id: t.id, side: 'fails' as const }],
    );

// How far side k has come up over the ones before it, with the page at stop q
export const risen = (q: number, k: number) => Math.min(Math.max(q - k + 1, 0), 1);

// What the row of marks says about each test
export const verdicts = (pile: Layer[], q: number) => {
  const out: Record<string, Ends> = {};
  pile.forEach((l, k) => {
    if (!(l.id in out)) out[l.id] = 'fails';
    if (l.side === 'passes' && risen(q, k) > 0.6) out[l.id] = 'passes';
  });
  return out;
};
