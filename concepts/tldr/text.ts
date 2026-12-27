// One text in three lengths. *Words like this* are in all of them, _these_ in the two longer ones,
// the rest only in the longest. {a|b|c} after a word is what follows it at each length: a comma, a full stop.

export interface Word {
  text: string;
  level: 1 | 2 | 3;
  /** What comes right after it, at length 1, 2 and 3 */
  ends: [string, string, string];
}

export function parse(story: string): Word[] {
  const words: Word[] = [];
  for (const [part] of story.matchAll(/\*[^*]+\*|_[^_]+_|[^*_]+/g)) {
    const level = part[0] === '*' ? 1 : part[0] === '_' ? 2 : 3;
    const plain = level === 3 ? part : part.slice(1, -1);
    for (const [bit] of plain.matchAll(/\{[^}]*\}|[^\s{]+/g)) {
      if (bit[0] === '{')
        words[words.length - 1].ends = bit.slice(1, -1).split('|') as Word['ends'];
      else words.push({ text: bit, level, ends: ['', '', ''] });
    }
  }
  return words;
}

export const read = (words: Word[], level: number) =>
  words
    .filter((w) => w.level <= level)
    .map((w) => w.text + w.ends[level - 1])
    .join(' ');

export interface Box {
  w: number;
  h: number;
}
export interface Fit {
  size: number;
  /** Left and top of every word */
  at: [number, number][];
}

/** The biggest size at which the words still fit in the box. Widths, space and lead are for text of size 1. */
export function fit(widths: number[], space: number, box: Box, lead: number, most = 1e4): Fit {
  const set = (size: number): Fit | null => {
    const at: Fit['at'] = [];
    let x = 0;
    let y = 0;
    for (const w of widths) {
      const long = w * size;
      if (long > box.w) return null;
      if (x && x + long > box.w) {
        x = 0;
        y += lead * size;
      }
      at.push([x, y]);
      x += long + space * size;
    }
    return y + lead * size <= box.h ? { size, at } : null;
  };
  let low = 1;
  let high = Math.min(most, box.h);
  const best = set(high);
  if (best) return best;
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2;
    if (set(middle)) low = middle;
    else high = middle;
  }
  return set(low) ?? { size: low, at: widths.map(() => [0, 0]) };
}

const ease = (n: number) => n * n * (3 - 2 * n);

/** How long the text is at a scroll position from 0 to 1. It rests at 1, 2 and 3 */
export function levelAt(p: number) {
  const between = (from: number, to: number) =>
    ease(Math.min(1, Math.max(0, (p - from) / (to - from))));
  return 1 + between(0.12, 0.34) + between(0.48, 0.7);
}
