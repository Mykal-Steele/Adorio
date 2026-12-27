import { CatmullRomCurve3, Vector3 } from 'three';
import { block, World, type Solid } from './solid';

// The check-in box in centimetres, after the photos of the real one. x goes to the right,
// y up, and the open side looks at +z. Everything here is plain numbers, so it can be tested.

export const WIDE = 24.5;
export const DEEP = 21;
export const FLOOR = 10.8;
export const LEFT = 25;
export const RIGHT = 18.6;
export const THICK = 0.45;
export const SLOPE = Math.atan2(LEFT - RIGHT, WIDE);
export const LID = { long: Math.hypot(WIDE, LEFT - RIGHT) + 1.4, deep: DEEP + 1 };

// How high the ant carries its body
export const HIGH = 0.3;

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const TOP = FLOOR + THICK / 2;
export const BACK = -DEEP / 2 + THICK / 2;
export const DOOR = DEEP / 2 + THICK / 2;

// A spot on the lid: along the slope from its middle, off its surface, and from back to front
const middle = v(0, (LEFT + RIGHT) / 2 + 0.3, 0);
export const lid = (u: number, off: number, z: number) =>
  v(
    middle.x + u * Math.cos(SLOPE) + off * Math.sin(SLOPE),
    middle.y - u * Math.sin(SLOPE) + off * Math.cos(SLOPE),
    z,
  );
const over = THICK / 2;
const tilt = v(0, 0, -SLOPE);
// Things that lean back, so you look straight at them
export const LEAN = -0.58;

export interface Part {
  mid: Vector3;
  size: Vector3;
  turn?: Vector3;
}

export const parts = {
  screen: { mid: lid(-3.4, over + 0.05, -4), size: v(7.8, 0.3, 6.4), turn: tilt },
  buzzer: { mid: lid(3.4, over + 0.3, -3), size: v(1.5, 0.6, 1.5), turn: tilt },
  // On the back wall
  reader: { mid: v(-6.6, 17, BACK + 0.12), size: v(4.8, 4.8, 0.24) },
  memory: { mid: v(9, 14.6, BACK + 0.12), size: v(3.2, 4.6, 0.24) },
  // On the shelf
  long: { mid: v(-3, TOP + 0.43, -5.4), size: v(16.4, 0.86, 5.5) },
  mini: { mid: v(6.4, TOP + 0.43, 1.2), size: v(7.8, 0.86, 4.8) },
  chip: { mid: v(6.4, TOP + 1.02, 1.2), size: v(6.6, 0.3, 3.4) },
  can: { mid: v(8, TOP + 1.3, 1.2), size: v(2.6, 0.3, 2.1) },
  board: { mid: v(-6.2, TOP + 0.43, 4.8), size: v(9.4, 0.86, 7.4) },
  plugs: { mid: v(6.3, TOP + 0.5, 8.3), size: v(8.7, 1, 0.9) },
  // On the table
  foot: { mid: v(6.3, 0.35, DOOR + 1), size: v(8.7, 0.7, 1.2) },
  bank: { mid: v(10.6, 1.15, 18), size: v(4.4, 2.3, 8.6) },
  easel: { mid: v(0.6, 4.4, 38), size: v(17.6, 0.4, 10.4), turn: v(Math.PI / 2 + LEAN, 0, 0) },
  card: { mid: v(1.2, 2.8, 51), size: v(13, 0.12, 6.8), turn: v(Math.PI / 2 + LEAN, 0, 0) },
} satisfies Record<string, Part>;

export const door: Part = { mid: v(0, 5.4, DEEP / 2), size: v(WIDE, 10.8, THICK) };
const sides: Part[] = [
  { mid: v(0, THICK / 2, 0), size: v(WIDE, THICK, DEEP) },
  { mid: v(-WIDE / 2, LEFT / 2, 0), size: v(THICK, LEFT, DEEP) },
  { mid: v(WIDE / 2, RIGHT / 2, 0), size: v(THICK, RIGHT, DEEP) },
  { mid: v(0, FLOOR, 0), size: v(WIDE, THICK, DEEP) },
  door,
];
const roof: Part = { mid: lid(0, 0, 0), size: v(LID.long, THICK, LID.deep), turn: tilt };

const solid = ({ mid, size, turn }: Part) => block(mid, size, turn, 0.03);

// The back wall ends where the lid begins
const back: Solid = {
  mid: v(0, LEFT / 2, -DEEP / 2),
  reach: 19,
  far(x, y, z) {
    const line = (LEFT + RIGHT) / 2 - (x / WIDE) * (LEFT - RIGHT);
    const a = Math.abs(x) - WIDE / 2;
    const b = Math.max(-y, (y - line) * Math.cos(SLOPE));
    const c = Math.abs(z + DEEP / 2) - THICK / 2;
    const out = Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0));
    return out + Math.min(Math.max(a, b, c), 0);
  },
};
const table: Solid = { mid: v(0, 0, 0), reach: 200, far: (_x, y) => y };

const { screen, buzzer, ...rest } = parts;
const inside = [table, back, ...sides.map(solid), ...Object.values(rest).map(solid)];
const open = new World(inside);
const closed = new World([...inside, ...[roof, screen, buzzer].map(solid)]);

// The lid is on until the ant has left it, a little after the second stop
export const OFF = 1.34;
export const worlds = (p: number) => (p < OFF ? closed : open);
export const lift = (p: number) => {
  const t = Math.min(1, Math.max(0, (p - OFF) / (1.97 - OFF)));
  return t * t * (3 - 2 * t) * 27;
};

export interface Wire {
  name: string;
  colour: string;
  thick: number;
  points: Vector3[];
}
const RED = '#d8232c';
const INK = '#1b1c20';
export const colours = [
  RED,
  '#ee7421',
  '#f0b51c',
  '#1c9a5b',
  '#1f55d6',
  '#7d43ad',
  '#8d9196',
  '#ece9e1',
  INK,
  '#80492a',
];

const curve = (points: Vector3[], n = 22) =>
  new CatmullRomCurve3(points, false, 'centripetal').getSpacedPoints(n);

// One for each skill, from the shelf over its edge and down the door
export const skillWire = (i: number, count: number) => {
  const step = 8.2 / (count - 1);
  const x = parts.plugs.mid.x - 4.1 + i * step;
  const bow = 1.5 + Math.sin(i * 1.9) * 0.28;
  const out = Math.sin(i * 0.9) * 0.15;
  return curve([
    v(x, TOP + 0.8, 8.3),
    v(x, TOP + bow, 8.6),
    v(x, TOP + bow + 0.1, 10),
    v(x + out * 0.4, TOP - 0.2, DOOR + 1.15),
    v(x + out, 7, DOOR + 0.75 + Math.abs(out)),
    v(x - out, 3.4, DOOR + 0.85),
    v(x, 1.4, DOOR + 1),
    v(x, 0.5, DOOR + 1),
  ]);
};
export const wiring = (count: number): Wire[] => [
  ...Array.from({ length: count }, (_, i) => ({
    name: `skill ${i}`,
    colour: colours[i % 10],
    thick: 0.12,
    points: skillWire(i, count),
  })),
  // The cable on the table, there and back
  {
    name: 'power',
    colour: INK,
    thick: 0.24,
    points: curve(
      [
        v(-11, 0.24, DOOR + 0.2),
        v(-9.6, 0.24, 13.2),
        v(-5, 0.24, 14.2),
        v(0, 0.24, 13.8),
        v(5.4, 0.24, 14.4),
        v(7.6, 0.24, 16.4),
        v(5.2, 0.24, 18.4),
        v(0, 0.24, 18.8),
        v(-4.6, 0.24, 18.4),
        v(-6.2, 0.24, 20),
        v(-3, 0.24, 21.6),
        v(4, 0.24, 22),
        v(9.4, 0.3, 22.9),
        v(10.6, 0.9, 22.2),
      ],
      110,
    ),
  },
];

export const stopNames = [
  'top',
  'check-in-box',
  'city-wallet',
  'class-bot',
  'homes',
  'coding-challenges',
  'chess-engine',
  'skills',
  'more',
  'work',
  'certificates',
  'contact',
];

// What each stop is about: the outside of it has to fit, and nothing may be in front of `seen`
const flat = (x: number, y: number, z: number, w: number, d: number) =>
  [-1, 1].flatMap((i) => [-1, 1].map((k) => v(x + (i * w) / 2, y, z + (k * d) / 2)));
const wall = (x: number, y: number, z: number, w: number, h: number) =>
  [-1, 1].flatMap((i) => [-1, 1].map((k) => v(x + (i * w) / 2, y + (k * h) / 2, z)));
const board = TOP + 0.86;
export const boxes: Record<string, { corners: Vector3[]; seen: Vector3[] }> = {
  top: {
    corners: [
      lid(-LID.long / 2, 0, -11),
      lid(LID.long / 2, 0, -11),
      v(-12.3, 0, DOOR),
      v(12.3, 0, DOOR),
    ],
    seen: [lid(-6, over, 5.4), lid(6, over, 5.4), v(0, 5, DOOR)],
  },
  'check-in-box': {
    corners: [lid(-8, over, -7.4), lid(1, over, -7.4), lid(-8, over, 0), lid(4.4, over, 0)],
    seen: [lid(-3.4, over + 0.2, -4), lid(3.4, over + 0.6, -3)],
  },
  'city-wallet': {
    corners: wall(-4.6, 16.6, BACK, 11.6, 7.4),
    seen: [v(-6.6, 17, BACK + 0.24), v(-1.4, 17.6, BACK)],
  },
  'class-bot': {
    corners: wall(6.4, 14.8, BACK, 9.6, 6.6),
    seen: [v(3.8, 14.8, BACK), v(9, 14.6, BACK + 0.24)],
  },
  homes: {
    corners: flat(-3, board, -5.4, 16.6, 5.6),
    seen: [v(-10, board, -4.4), v(4, board, -4.4)],
  },
  'coding-challenges': {
    corners: flat(3.4, board, 1.4, 13.8, 5.2),
    seen: [v(6.4, TOP + 1.17, 1.2), v(-0.6, TOP, 1.6)],
  },
  'chess-engine': {
    corners: flat(-6.2, board, 4.8, 9.6, 7.6),
    seen: [v(-6.2, board, 7.6), v(-6.2, board, 2)],
  },
  skills: {
    corners: [v(2, TOP + 1.6, 9), v(10.6, TOP + 1.6, 9), v(2, 3.2, 12), v(10.6, 3.2, 12)],
    seen: [v(6.3, 6, DOOR)],
  },
  more: {
    corners: wall(-4.9, 5.6, DOOR, 13.4, 9),
    seen: [v(-10, 9, DOOR), v(1, 2, DOOR)],
  },
  work: { corners: flat(0, 0, 18, 16.4, 12), seen: [v(0, 0, 16), v(-2, 0, 20)] },
  certificates: {
    corners: [v(-8, 0.4, 40.6), v(9.2, 0.4, 40.6), v(-8, 8.4, 35.6), v(9.2, 8.4, 35.6)],
    seen: [v(-7, 7.4, 36.4), v(8, 1.6, 39.9)],
  },
  contact: {
    corners: [v(-5.4, 0, 52.8), v(7.8, 0, 52.8), v(-5.4, 5.7, 49.3), v(7.8, 5.7, 49.3)],
    seen: [v(1.2, 2.8, 51.1)],
  },
};
