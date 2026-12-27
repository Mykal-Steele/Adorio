import { CatmullRomCurve3, Vector3 } from 'three';
import { block, tube, World, type Solid } from './solid';
import { trail } from './walk';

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
const top = FLOOR + THICK / 2;

// A spot on the lid: along the slope from its middle, off its surface, and from back to front
const middle = v(0, (LEFT + RIGHT) / 2 + 0.3, 0);
export const lid = (u: number, off: number, z: number) =>
  v(
    middle.x + u * Math.cos(SLOPE) + off * Math.sin(SLOPE),
    middle.y - u * Math.sin(SLOPE) + off * Math.cos(SLOPE),
    z,
  );
const over = THICK / 2;
const under = -THICK / 2;
const tilt = v(0, 0, -SLOPE);

export interface Part {
  mid: Vector3;
  size: Vector3;
  turn?: Vector3;
}

export const parts = {
  screen: { mid: lid(-4, over + 0.05, -2), size: v(5.6, 0.3, 7.4), turn: tilt },
  buzzer: { mid: lid(0.6, over + 0.3, 5.6), size: v(1.5, 0.6, 1.5), turn: tilt },
  board: { mid: lid(-4, under - 0.12, -2), size: v(6, 0.24, 8.6), turn: tilt },
  slot: { mid: lid(-4.4, under - 0.4, -3.4), size: v(2.6, 0.32, 2.4), turn: tilt },
  plug: { mid: lid(-4.4, under - 0.9, 2.9), size: v(2.6, 1.8, 1.1), turn: tilt },
  reader: { mid: lid(6.2, under - 0.12, 2.4), size: v(4.2, 0.24, 4.3), turn: tilt },
  long: { mid: v(-3.2, top + 0.43, 0), size: v(5.5, 0.86, 16.4) },
  small: { mid: v(4.3, top + 0.43, 4.4), size: v(4.7, 0.86, 4.7) },
  chip: { mid: v(1, top + 2, 4.4), size: v(2.8, 0.16, 5.5) },
  legsLeft: { mid: v(-0.24, top + 1.4, 4.4), size: v(0.26, 1.1, 4.9) },
  legsRight: { mid: v(2.24, top + 1.4, 4.4), size: v(0.26, 1.1, 4.9) },
  can: { mid: v(1, top + 2.22, 3.4), size: v(1.8, 0.3, 2.4) },
  low: { mid: v(0, 1.75, 3.6), size: v(WIDE - 0.9, 2.6, THICK) },
  usb: { mid: v(5.9, THICK + 1.1, -1.2), size: v(4, 0.95, 1.7) },
  // What the box ran on during the hackathon
  bank: { mid: v(9.7, THICK + 1.15, -2.6), size: v(3.8, 2.3, 9.6) },
} satisfies Record<string, Part>;

const walls: Part[] = [
  { mid: v(0, THICK / 2, 0), size: v(WIDE, THICK, DEEP) },
  { mid: v(-WIDE / 2, LEFT / 2, 0), size: v(THICK, LEFT, DEEP) },
  { mid: v(WIDE / 2, RIGHT / 2, 0), size: v(THICK, RIGHT, DEEP) },
  { mid: lid(0, 0, 0), size: v(LID.long, THICK, LID.deep), turn: tilt },
];

const solid = ({ mid, size, turn }: Part) => block(mid, size, turn, 0.03);

// The back wall ends where the lid begins
const back: Solid = {
  mid: v(0, LEFT / 2, -DEEP / 2),
  reach: 19,
  far(x, y, z) {
    const roof = (LEFT + RIGHT) / 2 - (x / WIDE) * (LEFT - RIGHT);
    const a = Math.abs(x) - WIDE / 2;
    const b = Math.max(-y, (y - roof) * Math.cos(SLOPE));
    const c = Math.abs(z + DEEP / 2) - THICK / 2;
    const out = Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0));
    return out + Math.min(Math.max(a, b, c), 0);
  },
};
// The floor upstairs has a hole for the cable
export const HOLE = { x: -7.5, z: -6.5, wide: 1.35 };
const plain = block(v(0, FLOOR, 0), v(WIDE, THICK, DEEP), undefined, 0.03);
const floor: Solid = {
  ...plain,
  far: (x, y, z) => Math.max(plain.far(x, y, z), HOLE.wide - Math.hypot(x - HOLE.x, z - HOLE.z)),
};
const table: Solid = { mid: v(0, 0, 0), reach: 200, far: (_x, y) => y };

export interface Wire {
  name: string;
  colour: string;
  thick: number;
  points: Vector3[];
}

const RED = '#d8232c';
const INK = '#1b1c20';
const BLUE = '#1f55d6';
const SUN = '#f0b51c';
const GREEN = '#1c9a5b';
const WHITE = '#ece9e1';
const VIOLET = '#7d43ad';
const BROWN = '#80492a';
const ORANGE = '#ee7421';
const GREY = '#8d9196';
export const colours = [RED, INK, BLUE, SUN, GREEN, ORANGE, WHITE, VIOLET, BROWN, GREY];

const curve = (points: Vector3[], n = 26) =>
  new CatmullRomCurve3(points, false, 'centripetal').getSpacedPoints(n);

function wiring() {
  const wires: Wire[] = [];
  // The loose bundle from the screen down to the long board
  for (let i = 0; i < 18; i++) {
    const row = i % 9;
    const far = i > 8 ? 1 : 0;
    const from = lid(-5.5 + row * 0.27, under - 1.6, 2.68 + far * 0.44);
    const to = v(-5.5 + (row % 3) * 0.5 + far * 0.25, top + 0.7, 5.4 - Math.floor(row / 3) * 1.5);
    // Each one hangs a little differently, always the same way
    const lean = Math.sin(i * 2.4) * 1.5;
    const push = Math.cos(i * 1.7) * 1.1;
    wires.push({
      name: `loose ${i}`,
      colour: colours[(i * 7) % 10],
      thick: 0.1,
      points: curve([
        from,
        from.clone().add(v(0, -1.2, 0)),
        v(from.x + lean, 17.6 - (i % 4) * 0.5, from.z + push + 0.4),
        v(to.x + lean * 0.7, 14.6 + (i % 3) * 0.4, to.z + push * 0.8),
        to.clone().add(v(0, 1.5, 0)),
        to,
      ]),
    });
  }
  // The rainbow over the chip
  for (let i = 0; i < 10; i++) {
    const z = 6.1 - i * 0.42;
    const high = top + 4.6 + Math.sin(i * 1.9) * 0.45 + i * 0.1;
    wires.push({
      name: `rainbow ${i}`,
      colour: [RED, ORANGE, SUN, GREEN, BLUE, VIOLET, GREY, WHITE, INK, BROWN][i],
      thick: 0.1,
      points: curve([
        v(-1.7, top + 0.7, z),
        v(-1.7, top + 2.2, z),
        v(-0.4, high, z - 0.1),
        v(1.9, high + 0.1, z - 0.15),
        v(2.75, top + 2.2, z),
        v(2.75, top + 0.7, z),
      ]),
    });
  }
  // The black one that makes a big loop out to the right
  wires.push({
    name: 'loop',
    colour: INK,
    thick: 0.11,
    points: curve([
      v(-3, top + 0.7, 1),
      v(-3, top + 2.4, 1),
      v(2, top + 3.6, 0.6),
      v(8.4, top + 4.4, 1.8),
      v(9.6, top + 3, 0.2),
      v(6.2, top + 2.8, 1.6),
      v(5.6, top + 0.7, 2.5),
    ]),
  });
  // From the card reader back to the board
  [RED, SUN, INK, WHITE].forEach((colour, i) => {
    const from = lid(4.3, under - 0.15, 1.2 + i * 0.5);
    const to = v(-1.4 - i * 0.25, top + 0.7, -1.4 - i * 0.7);
    wires.push({
      name: `reader ${i}`,
      colour,
      thick: 0.1,
      points: curve([
        from,
        from.clone().add(v(0, -0.9, 0)),
        v(2 - i * 0.5, 16.4 - i * 0.5, 0.2 + i * 0.3),
        v(to.x + 0.5, 14.4 + i * 0.2, to.z),
        to.clone().add(v(0, 1.3, 0)),
        to,
      ]),
    });
  });
  // The cable downstairs
  wires.push({
    name: 'power',
    colour: INK,
    thick: 0.26,
    points: curve(
      [
        v(-5.6, top + 0.35, -7.4),
        v(-6.7, top + 0.5, -7),
        v(HOLE.x, FLOOR, HOLE.z),
        v(-7.6, 6.4, -6.2),
        v(-8.4, 1.2, -4.6),
        v(-6, 0.7, -1.4),
        v(-2, 0.72, -2.6),
        v(1.2, 0.8, -1.3),
        v(4.2, 1.55, -1.2),
      ],
      60,
    ),
  });
  return wires;
}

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

export function plan() {
  const wires = wiring();
  const wire = (name: string) => wires.find((w) => w.name === name)!.points;
  const world = new World([
    table,
    back,
    floor,
    ...walls.map(solid),
    ...Object.values(parts).map(solid),
    ...wires.map((w) => tube(w.points, w.thick)),
  ]);
  const f = LID.deep / 2;
  const down = wire('loose 8');
  const bow = wire('rainbow 2');
  const cable = wire('power');
  // A string is a stop, everything else is a spot on the way to it
  const route: (string | Vector3)[] = [
    lid(8.4, over, -5),
    'top',
    lid(4.5, over, -1.5),
    lid(0.4, over, 0.6),
    'check-in-box',
    lid(2.4, over, 7),
    lid(4, over, f - 0.4),
    lid(4, 0, f),
    lid(4.4, under, f - 0.6),
    lid(6, under, 5.6),
    lid(6.2, under - 0.24, 3.6),
    'city-wallet',
    lid(3.4, under, 5.4),
    lid(0.6, under, 0.5),
    lid(-1.8, under - 0.24, -1),
    'class-bot',
    lid(-2.9, under - 0.24, 1.6),
    lid(-3.1, under - 1.4, 2.9),
    ...down.slice(3, -5),
    v(down.at(-1)!.x + 0.3, top + 0.86, 1.9),
    v(-2.6, top + 0.86, 6.7),
    'homes',
    v(-1.2, top + 0.86, 6.75),
    v(-0.37, top + 1.4, 6.6),
    v(0.1, top + 2.08, 6.85),
    v(1, top + 2.08, 6),
    v(1, top + 2.2, 4.6),
    v(1, top + 2.37, 3.4),
    'coding-challenges',
    v(1.9, top + 2.2, 4),
    v(2.1, top + 2.08, 6.5),
    v(2.37, top + 1.4, 6.6),
    v(3.4, top + 0.86, 6.45),
    v(4.9, top + 0.86, 4.4),
    'chess-engine',
    v(3.3, top + 0.86, bow[0].z),
    ...bow.slice(13, -5).reverse(),
    'skills',
    ...bow.slice(5, 13).reverse(),
    v(-2.6, top + 0.86, 5),
    v(-2.4, top + 0.86, -7.6),
    v(-2.4, top + 0.4, -8.2),
    v(-2.4, top, -9.2),
    v(-2.4, top + 1.5, back.mid.z + over),
    v(0, 15.6, back.mid.z + over),
    'more',
    v(-3, 13, back.mid.z + over),
    v(-3.4, top, -9),
    v(-6.4, top, -8.2),
    ...cable.slice(4, 46),
    'work',
    ...cable.slice(46, 51),
    v(-0.2, THICK, -4.6),
    v(0, THICK, -9.4),
    v(0, 1.4, back.mid.z + over),
    v(0, 5, back.mid.z + over),
    'certificates',
    v(-4, 2, back.mid.z + over),
    v(-4.2, THICK, -9.4),
    v(-10, THICK, -6),
    v(-10.4, THICK, 2.6),
    v(-10.4, 1.8, 3.6 - over),
    v(-10.4, 3.05, 3.6),
    v(-10.4, 1.8, 3.6 + over),
    v(-10, THICK, 5),
    v(-6, THICK, 9.8),
    v(-6, THICK / 2, DEEP / 2),
    v(-6, 0, 12),
    v(-2.7, 0, 16.6),
    'contact',
  ];
  const spots = route.filter((r) => typeof r !== 'string');
  const way = trail(world, spots, HIGH);
  const marks: number[] = [];
  let k = -1;
  for (const r of route) {
    if (typeof r === 'string') marks.push(way.marks[k]);
    else k++;
  }
  // Only the sheets, for everything that has to stay out of the walls
  const shell = new World([table, back, floor, ...walls.map(solid)]);
  return { world, shell, way, marks, wires };
}
export type Plan = ReturnType<typeof plan>;
