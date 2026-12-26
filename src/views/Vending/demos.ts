// What the moving cards inside the packets show, worked out for real before it's drawn

// ---------- the feed

export interface Spot {
  column: number;
  row: number;
}
type Layout = (post: number, count: number) => Spot;

// How the browser used to do it: the first column gets the first half, whatever the count is
export const rebalanced: Layout = (post, count) => {
  const half = Math.ceil(count / 2);
  return post < half ? { column: 0, row: post } : { column: 1, row: post - half };
};

// How it works now: the number of a post decides its place, so more posts change nothing
export const onePlace: Layout = (post) => ({ column: post % 2, row: Math.floor(post / 2) });

// How many posts jump when the feed grows
export function moved(layout: Layout, from: number, to: number) {
  let count = 0;
  for (let i = 0; i < from; i++) {
    const a = layout(i, from);
    const b = layout(i, to);
    if (a.column !== b.column || a.row !== b.row) count++;
  }
  return count;
}

// ---------- the wallet

export interface Moment {
  who: 0 | 1;
  does: 'reads' | 'writes';
  balance: number;
}

// Two top-ups at the same moment. In code, both read the old balance before either writes.
export function payTogether(balance: number, a: number, b: number, by: 'code' | 'database') {
  if (by === 'code')
    return [
      { who: 0, does: 'reads', balance },
      { who: 1, does: 'reads', balance },
      { who: 0, does: 'writes', balance: balance + a },
      { who: 1, does: 'writes', balance: balance + b },
    ] as Moment[];
  return [
    { who: 0, does: 'writes', balance: balance + a },
    { who: 1, does: 'writes', balance: balance + a + b },
  ] as Moment[];
}

// ---------- the coding problem

// "Generate Odd Numbers" from the site, with a mistake in line 3 until it's fixed
export const oddNumbers = (fixed: boolean) => (n: number) => {
  const odd: number[] = [];
  for (let i = 1; fixed ? i <= n : i < n; i += 2) odd.push(i);
  return odd;
};

export const checks = (run: (n: number) => number[]) =>
  [
    { n: 10, wanted: [1, 3, 5, 7, 9] },
    { n: 5, wanted: [1, 3, 5] },
    { n: 0, wanted: [] as number[] },
  ].map(({ n, wanted }) => {
    const got = run(n);
    return { n, wanted, got, passed: got.join() === wanted.join() };
  });

// ---------- the engines

// Share of games won, in percent, from the last run in the report
export const winRates = [
  [600, 99, 100],
  [800, 97, 100],
  [1000, 100, 99],
  [1200, 100, 100],
  [1400, 97, 99],
  [1600, 100, 100],
  [1800, 98, 100],
  [2000, 95, 100],
].map(([rating, stockfish, cognimax]) => ({ rating, stockfish, cognimax }));
