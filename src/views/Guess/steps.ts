// The names of the projects stay still while you scroll, and the board goes through them
export const scrolledTo = (y: number, long: number, many: number) =>
  Math.min(many - 1, Math.max(0, Math.floor((y / long) * many)));

// Which part of the page you're reading: the last one that has come up past the middle
export function part(tops: number[], y: number, high: number, long: number) {
  if (y > 0 && y + high >= long - 2) return tops.length - 1;
  return Math.max(
    0,
    tops.findLastIndex((top) => top <= y + high * 0.5),
  );
}
