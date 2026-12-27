import { projects } from '../facts/facts';
import { cans, goods } from './goods';

// The way through the page: where it stops, and how everything looks between two stops. It all
// comes from where the page is, so it holds still when you do and runs back when you go back.

export type Stop =
  | { kind: 'front' }
  | { kind: 'sealed'; good: number }
  | { kind: 'open'; good: number }
  | { kind: 'small' }
  | { kind: 'cans' };

const indexOf = (id: string) => goods.findIndex((good) => good.id === id);
export const small = goods.flatMap((good, i) => (good.kind === 'small' ? [i] : []));
export const big = projects.map((p) => indexOf(p.id)).filter((i) => i >= 0 && !small.includes(i));

export const stops: Stop[] = [
  { kind: 'front' },
  ...big.flatMap((good): Stop[] => [
    { kind: 'sealed', good },
    { kind: 'open', good },
  ]),
  { kind: 'small' },
  { kind: 'cans' },
];
export const SMALL = stops.length - 2;
export const CANS = stops.length - 1;

// The stop a project, a can or a skill is on, or -1
export function stopOf(id: string) {
  const good = indexOf(id);
  if (small.includes(good)) return SMALL;
  if (good >= 0) return stops.findIndex((s) => s.kind === 'sealed' && s.good === good);
  return cans.some((can) => can.id === id || can.skills.some((x) => x.id === id)) ? CANS : -1;
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const part = (x: number, from: number, to: number) => clamp((x - from) / (to - from));
export const soft = (t: number) => t * t * (3 - 2 * t);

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

export interface Look {
  // The stop above, and how far it is to the one under it
  at: number;
  f: number;
  // How dark the machine is behind what you hold
  dark: number;
  // The next packet: pushed to the edge of its shelf, fallen into the tray, up in your hand
  coil: number;
  fall: number;
  rise: number;
  // What you held before, on its way out
  gone: number;
  // The packet in your hand: how far it's torn, how far the piece is away, how far the picture is out
  rip: number;
  off: number;
  out: number;
  // How visible the words of each stop are
  words: number[];
}

const DARK = 0.88;

export function look(u: number): Look {
  const at = Math.min(stops.length - 1, Math.max(0, Math.floor(u + 1e-9)));
  const f = Math.max(0, at === stops.length - 1 ? 0 : u - at);
  const opens = stops[at].kind === 'sealed';
  const words = stops.map((_, i) =>
    i === at
      ? 1 - part(f, 0.04, opens ? 0.4 : 0.46)
      : i === at + 1
        ? part(f, opens ? 0.46 : 0.66, 0.96)
        : 0,
  );
  const open = stops[at].kind === 'open' ? 1 : 0;
  if (opens)
    return {
      at,
      f,
      dark: DARK,
      coil: 0,
      fall: 0,
      rise: 0,
      gone: 0,
      rip: part(f, 0, 0.34),
      off: part(f, 0.34, 0.86),
      out: soft(part(f, 0.36, 1)),
      words,
    };
  const before = at ? DARK : 0;
  const lit = part(f, 0.03, 0.24);
  const back = part(f, 0.5, 0.92);
  return {
    at,
    f,
    dark: before * (1 - soft(lit)) + DARK * soft(back),
    coil: part(f, 0, 0.3),
    fall: part(f, 0.3, 0.54),
    rise: soft(part(f, 0.56, 1)),
    gone: part(f, 0.04, 0.44) ** 1.8,
    rip: open,
    off: open,
    out: open,
    words,
  };
}
