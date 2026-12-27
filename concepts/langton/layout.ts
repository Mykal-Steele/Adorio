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

// 0 when the top of a picture comes into the window, 1 once the picture is in the middle of it
export function boardAt(top: number, high: number, view: number) {
  const from = view * 0.92;
  const to = Math.max(view * 0.12, (view - high) / 2);
  return clamp((from - top) / (from - to));
}

// Slow enough to follow the first steps, then faster and faster
export const runAt = (p: number, steps: number) => Math.round(steps * clamp(p) ** 2.4);
