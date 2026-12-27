import { stories, type Cell, type Story } from './stories';

// Every story as windows of a comic. The first one has the facts next to its first drawing.
export interface Sheet {
  facts: boolean;
  dark: boolean;
  cells: Cell[];
}

export const sheets = (s: Story): Sheet[] =>
  s.rows.flatMap((r, i) => {
    const windows: Cell[][] = [[]];
    for (const c of r.cells) {
      if (c.turn) windows.push([]);
      windows[windows.length - 1].push(c);
    }
    return windows.map((cells, j) => ({ facts: !i && !j, dark: Boolean(r.dark), cells }));
  });

// One per window. A link goes to the window its story starts in
export const ids = () => [
  '',
  'projects',
  ...stories.flatMap((s) => sheets(s).map((x) => (x.facts ? s.id : ''))),
];

// How far the next window is open. It comes in from the bottom, behind a slanted cut.
export const cut = (q: number, k: number) => {
  const x = Math.min(1, Math.max(0, q - (k - 1)));
  const a = x ** 1.6;
  return a / (a + (1 - x) ** 1.6);
};
