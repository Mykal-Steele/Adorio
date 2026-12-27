// img/HOST-name.webp is my name the way that version writes it, with every letter in the same place in every file
export const CUTS = [
  { letter: 'O', x: 0, w: 276 },
  { letter: 'a', x: 276, w: 236 },
  { letter: 'k', x: 512, w: 246 },
  { letter: 'a', x: 758, w: 236 },
  { letter: 'r', x: 994, w: 200 },
  { letter: 'O', x: 1194, w: 276 },
  { letter: 'o', x: 1470, w: 236 },
];
export const WHOLE = 1706;

/** The seven versions the letters come from when the page opens */
export const FIRST = ['langton', 'minute', 'marble', 'everyone', 'lines', 'oo', 'break'];

/** Seven new versions, all different. The places in `keep` stay as they are. */
export function deal(hosts: string[], now: string[], keep: number[]): string[] {
  const next = now.map((h, i) => (keep.includes(i) ? h : ''));
  const free = hosts.filter((h) => !next.includes(h));
  for (let i = free.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [free[i], free[j]] = [free[j], free[i]];
  }
  next.forEach((h, i) => {
    if (h) return;
    const at = free.findIndex((f) => f !== now[i]);
    next[i] = free.splice(Math.max(0, at), 1)[0];
  });
  return next;
}

/** The letters in `held` keep their version after all. Whoever was going to get it takes the other one instead. */
export function settle(now: string[], next: string[], held: number[]): string[] {
  const end = [...next];
  for (const i of held) {
    const other = end.indexOf(now[i]);
    if (other >= 0) end[other] = end[i];
    end[i] = now[i];
  }
  return end;
}

/** Which part of the name in the bar a card writes: the left card has the first name, the right one the last name */
export const half = (column: number, columns: number): ('first' | 'last')[] =>
  columns < 2 ? ['first', 'last'] : [column === 0 ? 'first' : 'last'];
