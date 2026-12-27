// Where things stand on the wall, counted in tiles, and how far they are for a scroll position.

// span: tiles from the left edge of the words to the right edge of the pictures
export const WIDE = { span: 100, board: 56, gap: 6 };
export const NARROW = { span: 49, board: 49, gap: 0 };

export function grid(w: number) {
  const wide = w >= 900;
  const { span, board } = wide ? WIDE : NARROW;
  // A phone needs every pixel it has, so the wall gets as few extra tiles as possible there
  const t = Math.floor(w / (span + (wide ? 8 : 2)));
  const cols = Math.ceil(w / t);
  return { t, cols, wide, span, board, left: Math.floor((w / t - span) / 2) };
}

export const tall = (w: number, h: number, cols: number) => Math.round((cols * h) / w);

const clamp = (n: number) => Math.min(1, Math.max(0, n));

// Where the page rests: at every part, a second time at the lower end of one that's taller than
// the window, and where the reading begins
export function stopsOf(parts: { top: number; high: number }[], view: number, end: number) {
  const stops = parts.flatMap(({ top, high }) =>
    high > view + 2 ? [top, top + high - view] : [top],
  );
  return [...stops, end];
}

// How much of a picture is there, from 0 to 1. All of it while the page rests at its part, and
// less the further the page is pulled away. A browser can rest up to a pixel off
export const built = (y: number, first: number, last: number, view: number) =>
  clamp(1 - (Math.max(first - y - 1, y - last - 1, 0) / view) * 1.25);

// Slow enough to follow the first steps, then faster and faster
export const runAt = (p: number, steps: number) => Math.round(steps * clamp(p) ** 2.4);
