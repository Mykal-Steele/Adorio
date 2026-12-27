export type Point = [number, number];

const n = (v: number) => Math.round(v * 10) / 10;

// One path through all the points, with round corners of radius r where there's room
export function bend(points: Point[], r: number): string {
  const p = points.filter((a, i) => {
    const b = points[i - 1];
    if (!b) return true;
    if (a[0] === b[0] && a[1] === b[1]) return false;
    const c = points[i + 1];
    return !c || (a[0] - b[0]) * (c[1] - a[1]) !== (a[1] - b[1]) * (c[0] - a[0]);
  });
  let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]];
    const one = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const two = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const k = Math.min(r, one / 2, two / 2);
    d += `L${n(b[0] + ((a[0] - b[0]) * k) / one)} ${n(b[1] + ((a[1] - b[1]) * k) / one)}Q${n(b[0])} ${n(b[1])} ${n(b[0] + ((c[0] - b[0]) * k) / two)} ${n(b[1] + ((c[1] - b[1]) * k) / two)}`;
  }
  const end = p[p.length - 1];
  return `${d}L${n(end[0])} ${n(end[1])}`;
}

// How far along the line you may be once the page has reached a height: [height, length], both only growing.
// A part that goes sideways or back up shares one height, and the line catches up by itself.
export function ways(points: Point[]): Point[] {
  const table: Point[] = [[points[0][1], 0]];
  let long = 0;
  let deep = points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    long += Math.hypot(b[0] - a[0], b[1] - a[1]);
    deep = Math.max(deep, b[1]);
    table.push([deep, long]);
  }
  return table;
}

export function reach(table: Point[], y: number): number {
  if (y <= table[0][0]) return 0;
  for (let i = 1; i < table.length; i++) {
    const [a, b] = [table[i - 1], table[i]];
    if (y < b[0]) return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]);
  }
  return table[table.length - 1][1];
}
