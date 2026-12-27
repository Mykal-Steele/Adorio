// Which stop the page is on, with how far it is towards the next one behind the point
export function along(y: number, tops: number[]) {
  const last = tops.length - 1;
  if (last < 0 || y >= tops[last] - 1) return Math.max(0, last);
  const i = Math.max(
    0,
    tops.findLastIndex((top) => top <= y + 1),
  );
  const f = (y - tops[i]) / (tops[i + 1] - tops[i]);
  return Math.abs(y - tops[i]) < 1 || f < 0 ? i : i + f;
}
