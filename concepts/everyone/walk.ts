interface Place {
  x: number;
  y: number;
}

// Seconds until everybody is where they should be
export const WALK_MAX = 2.4;

const order = (all: Place[]) =>
  all.map((_, i) => i).sort((a, b) => all[a].x + all[a].y * 0.35 - (all[b].x + all[b].y * 0.35));

// Who takes which place. People keep their left to right order, so the paths hardly cross.
export function pair(from: Place[], to: Place[]) {
  const places = order(to);
  const got: number[] = Array(from.length);
  order(from).forEach((who, i) => (got[who] = places[i]));
  return got;
}

// Where one person is, t seconds after everybody was told to go. late is 0 to 1.
export function walk(a: Place, b: Place, late: number, t: number) {
  const far = Math.hypot(b.x - a.x, b.y - a.y);
  const long = Math.min(0.5 + far / 700, WALK_MAX - 0.5);
  const p = Math.min(Math.max((t - late * 0.45) / long, 0), 1);
  const e = p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2;
  // Between a steady walk and a soft start and stop
  const at = p * 0.55 + e * 0.45;
  return { x: a.x + (b.x - a.x) * at, y: a.y + (b.y - a.y) * at, gone: far * at, there: p >= 1 };
}
