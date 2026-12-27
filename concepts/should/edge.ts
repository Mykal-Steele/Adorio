export type Ends = 'passes' | 'fails' | 'waits';

// How much of the part is still red, from how far you've scrolled through it.
// It holds a moment, goes up, and leaves time to read the green side.
const hold = 0.12;
const done = 0.62;
export function edge(p: number) {
  const x = Math.min(Math.max((p - hold) / (done - hold), 0), 1);
  return 1 - x * x * (3 - 2 * x);
}

export function verdict(ends: Ends, p: number): Ends {
  if (ends !== 'passes') return ends;
  return edge(p) < 0.4 ? 'passes' : 'fails';
}
