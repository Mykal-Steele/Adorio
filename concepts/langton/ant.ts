// Langton's ant. On a dark tile it turns right, on a light tile it turns left.
// Either way it flips the tile and steps on. Everything on the page is made with this.

export type Cell = [number, number];
export interface Ant {
  x: number;
  y: number;
  // 0 up, 1 right, 2 down, 3 left
  d: number;
}
export interface Wall {
  get: (x: number, y: number) => number;
  flip: (x: number, y: number) => void;
}
export const MOVES: Cell[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

export function forward(ant: Ant, wall: Wall): Cell {
  const { x, y } = ant;
  ant.d = (ant.d + (wall.get(x, y) ? 3 : 1)) % 4;
  wall.flip(x, y);
  ant.x += MOVES[ant.d][0];
  ant.y += MOVES[ant.d][1];
  return [x, y];
}

// The same step undone. The tile it steps back onto says which way it had turned
export function back(ant: Ant, wall: Wall): Cell {
  ant.x -= MOVES[ant.d][0];
  ant.y -= MOVES[ant.d][1];
  const { x, y } = ant;
  wall.flip(x, y);
  ant.d = (ant.d + (wall.get(x, y) ? 1 : 3)) % 4;
  return [x, y];
}

function empty() {
  const light = new Set<number>();
  const key = (x: number, y: number) => (y + 5000) * 10000 + x + 5000;
  const wall: Wall = {
    get: (x, y) => (light.has(key(x, y)) ? 1 : 0),
    flip: (x, y) => {
      const k = key(x, y);
      if (!light.delete(k)) light.add(k);
    },
  };
  const all = () => [...light].map((k): Cell => [(k % 10000) - 5000, Math.floor(k / 10000) - 5000]);
  return { wall, all };
}

const LAP = 104;

// One ant on an empty wall. road is the step where the bridge begins
export function classic(steps: number, d: number) {
  const { wall } = empty();
  const ant: Ant = { x: 0, y: 0, d };
  const path: Cell[] = [];
  for (let i = 0; i < steps; i++) path.push(forward(ant, wall));
  const again = (n: number) =>
    Math.abs(path[n][0] - path[n + LAP][0]) === 2 && Math.abs(path[n][1] - path[n + LAP][1]) === 2;
  let road = steps - LAP - 1;
  while (road > 0 && again(road - 1)) road--;
  return { path, road, at: (n: number) => path[n] };
}

// Only the bridge, going down and to one side, from 0,0 on
export function bridge(side: 1 | -1, rows: number): Cell[] {
  for (let d = 0; d < 4; d++) {
    const run = classic(10600 + (rows / 2 + 6) * LAP, d);
    const [x, y] = run.at(run.road);
    const [x2, y2] = run.at(run.road + LAP);
    if (y2 < y || Math.sign(x2 - x) !== side) continue;
    const from = run.path.slice(run.road).map(([a, b]): Cell => [a - x, b - y]);
    const end = from.findIndex((c) => c[1] >= rows);
    return from.slice(0, end + 1);
  }
  return [];
}

const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const STRAY = 8;

// A crowd that puts a picture together. It starts from the finished picture and walks everybody
// backwards, so walking forwards by the rule has to end with it whole.
// mess: the light tiles at the start. path: the tiles they flip, one ant after the other
export function board(cols: number, rows: number, seed: number, shape?: string[], each = 330) {
  const across = Math.max(1, Math.round(cols / 8));
  const down = Math.max(1, Math.round(rows / 8));
  const ants = across * down;
  for (let go = 0; ; go++) {
    const roll = dice(seed * 1000 + go);
    const { wall, all } = empty();
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) if (!shape || shape[y][x] === '#') wall.flip(x, y);
    // Spread out evenly, so no part of the picture is left alone
    const crowd = Array.from(
      { length: ants },
      (_, i): Ant => ({
        x: Math.floor((((i % across) + 0.2 + roll() * 0.6) / across) * cols),
        y: Math.floor(((Math.floor(i / across) + 0.2 + roll() * 0.6) / down) * rows),
        d: Math.floor(roll() * 4),
      }),
    );
    const path: Cell[] = [];
    let far = false;
    for (let n = 0; n < each && !far; n++)
      for (let i = ants - 1; i >= 0; i--) {
        const [x, y] = back(crowd[i], wall);
        path.push([x, y]);
        far ||= x <= -STRAY || y <= -STRAY || x >= cols + STRAY - 1 || y >= rows + STRAY - 1;
      }
    if (far && go < 60) continue;
    return { mess: all(), path: path.reverse(), ants };
  }
}

// Scrolling is time. Forwards or backwards, the wall is always what the rule says at step `to`
export function playTo(path: Cell[], from: number, to: number, flip: Wall['flip']) {
  for (let n = from; n < to; n++) flip(path[n][0], path[n][1]);
  for (let n = from - 1; n >= to; n--) flip(path[n][0], path[n][1]);
  return to;
}

// Where every ant stands at step n, and where it goes next
export function whoIsWhere(path: Cell[], ants: number, n: number) {
  const out: { x: number; y: number; to: Cell }[] = [];
  const round = Math.min(Math.floor(n / ants), Math.floor(path.length / ants) - 2) * ants;
  for (let i = 0; i < ants && round >= 0; i++) {
    const [x, y] = path[round + i];
    const [a, b] = path[round + ants + i];
    out.push({ x, y, to: [a - x, b - y] });
  }
  return out;
}
