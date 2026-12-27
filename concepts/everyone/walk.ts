export interface Place {
  x: number;
  y: number;
}

const order = (all: Place[]) =>
  all.map((_, i) => i).sort((a, b) => all[a].x + all[a].y * 0.35 - (all[b].x + all[b].y * 0.35));

// Who takes which place. People keep their left to right order, so the paths hardly cross.
function pair(from: Place[], to: Place[]) {
  const places = order(to);
  const got: number[] = Array(from.length);
  order(from).forEach((who, i) => (got[who] = places[i]));
  return got;
}

// Everybody's own place in every scene, person by person
export function cast<T extends Place>(scenes: T[][]) {
  const all: T[][] = [];
  for (const places of scenes) {
    const last = all.at(-1);
    all.push(last ? pair(last, places).map((i) => places[i]) : places);
  }
  return all;
}

// Where one person is when the crowd is t of the way, 0 to 1. late is 0 to 1 too.
export function walk(a: Place, b: Place, late: number, t: number) {
  const p = Math.min(Math.max((t - late * 0.24) / 0.72, 0), 1);
  const e = p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2;
  // Between a steady walk and a soft start and stop
  const at = p * 0.55 + e * 0.45;
  return {
    x: a.x + (b.x - a.x) * at,
    y: a.y + (b.y - a.y) * at,
    gone: Math.hypot(b.x - a.x, b.y - a.y) * at,
    there: p >= 1,
  };
}

// Places around the hand, the nearest first. The floor is seen from above, so it's a flat circle.
export const around = (n: number, tall: number): Place[] =>
  Array.from({ length: n }, (_, i) => {
    const far = tall * (0.72 + 0.36 * (Math.sqrt(i + 1) - 1));
    const a = i * 2.39996;
    return { x: Math.cos(a) * far, y: Math.sin(a) * far * 0.8 };
  });
