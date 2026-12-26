// Points along a drawn line. The browser's own getPointAtLength takes about a third of a
// millisecond, and the wires need 28,000 points before the first frame.

export interface Stroke {
  length: number;
  at: (distance: number) => [number, number];
}

const CURVE_STEPS = 24;

function walk(points: [number, number][]): Stroke {
  const far = [0];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    far.push(far[i - 1] + Math.hypot(bx - ax, by - ay));
  }
  const length = far[far.length - 1];
  return {
    length,
    at: (distance) => {
      if (distance <= 0) return points[0];
      if (distance >= length) return points[points.length - 1];
      let low = 0;
      let high = far.length - 1;
      while (high - low > 1) {
        const mid = (low + high) >> 1;
        if (far[mid] <= distance) low = mid;
        else high = mid;
      }
      const t = (distance - far[low]) / (far[high] - far[low]);
      const [ax, ay] = points[low];
      const [bx, by] = points[high];
      return [ax + (bx - ax) * t, ay + (by - ay) * t];
    },
  };
}

// Reads what the drawings use: M, L, C, Z, and A for half circles
export function strokesOf(d: string): Stroke[] {
  const strokes: Stroke[] = [];
  let points: [number, number][] = [];
  const finish = () => {
    if (points.length > 1) strokes.push(walk(points));
  };
  for (const [, letter, rest] of d.matchAll(/([A-Z])([^A-Z]*)/g)) {
    const n = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
    if (letter === 'M') {
      finish();
      points = [[n[0], n[1]]];
      continue;
    }
    const [x, y] = points[points.length - 1];
    if (letter === 'L') points.push([n[0], n[1]]);
    else if (letter === 'Z') points.push(points[0]);
    else if (letter === 'C') {
      for (let i = 1; i <= CURVE_STEPS; i++) {
        const t = i / CURVE_STEPS;
        const u = 1 - t;
        const mix = (a: number, b: number, c: number, e: number) =>
          u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * e;
        points.push([mix(x, n[0], n[2], n[4]), mix(y, n[1], n[3], n[5])]);
      }
    } else if (letter === 'A') {
      const cx = (x + n[5]) / 2;
      const cy = (y + n[6]) / 2;
      const start = Math.atan2(y - cy, x - cx);
      const turn = n[4] ? Math.PI : -Math.PI;
      for (let i = 1; i <= CURVE_STEPS; i++) {
        const angle = start + (turn * i) / CURVE_STEPS;
        points.push([cx + Math.cos(angle) * n[0], cy + Math.sin(angle) * n[0]]);
      }
    }
  }
  finish();
  return strokes;
}
