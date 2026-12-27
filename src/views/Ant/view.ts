import { Vector3 } from 'three';
import { boxes, HIGH, stopNames } from './place';
import type { World } from './solid';

// The box is always seen from the same direction and without perspective, so between two stops
// the picture slides like a page does and nothing in it ever turns.

const YAW = 0.12;
const DOWN = 0.58;
// Towards you, to the right and up in the picture
export const D = new Vector3(
  Math.sin(YAW) * Math.cos(DOWN),
  Math.sin(DOWN),
  Math.cos(YAW) * Math.cos(DOWN),
);
export const R = new Vector3(Math.cos(YAW), 0, -Math.sin(YAW));
export const U = D.clone().cross(R);

export type Spot = [a: number, b: number];
// Where something is in the picture, in centimetres to the right and up
export const screen = (p: Vector3): Spot => [p.dot(R), p.dot(U)];

export interface Room {
  // The window in px, and which part of it is free next to the words
  w: number;
  h: number;
  wide: number;
  tall: number;
  // Where the middle of that part is, from the left and from the top
  mid: number;
  sink(stop: number): number;
  // How much of the height the picture has at a stop
  free(stop: number): number;
  // How much of it the whole box can take on the first page, if that's not the same
  first?: number;
  // Where the words start, in px from the top, or 0 when they're next to the picture
  words(stop: number): number;
}
export interface View {
  // The spot in the middle of the free part, and how many centimetres a px is
  a: number;
  b: number;
  k: number;
}

export const frames = stopNames.map((name) => {
  const all = boxes[name].corners.map(screen);
  const [a, b] = [all.map((s) => s[0]), all.map((s) => s[1])];
  const [left, right] = [Math.min(...a), Math.max(...a)];
  const [low, high] = [Math.min(...b), Math.max(...b)];
  return { a: (left + right) / 2, b: (low + high) / 2, w: right - left, h: high - low };
});

export function view(
  p: number,
  { w, h, wide, tall, first = tall }: Pick<Room, 'w' | 'h' | 'wide' | 'tall' | 'first'>,
): View {
  const near = (f: { w: number; h: number }, tall: number) =>
    Math.max(f.w / (w * wide), f.h / (h * tall));
  const size = Math.max(...frames.slice(1).map((f) => near(f, tall)));
  const i = Math.min(frames.length - 2, Math.max(0, Math.floor(p)));
  const t = Math.min(1, Math.max(0, p - i));
  const [from, to] = [frames[i], frames[i + 1]];
  const far = near(frames[0], first);
  return {
    a: from.a + (to.a - from.a) * t,
    b: from.b + (to.b - from.b) * t,
    k: i ? size : far * (size / far) ** t,
  };
}

// The picture sits on the right of the words, or above them where it's narrow. `needs` is how many
// px high the words of each stop are.
export function roomFor(w: number, h: number, needs: number[]): Room {
  if (w / h >= 0.85)
    return {
      w,
      h,
      wide: 0.57,
      tall: 0.9,
      mid: 0.71,
      sink: () => 0.52,
      free: () => 0.9,
      words: () => 0,
    };
  const head = 58 / h;
  const frees = needs.map((need) => Math.min(0.52, Math.max(0.2, (h - need - 26) / h - head)));
  return {
    w,
    h,
    wide: 1,
    mid: 0.5,
    tall: Math.min(...frees.slice(1)),
    first: frees[0],
    sink: (stop) => head + frees[stop] / 2,
    free: (stop) => frees[stop],
    words: (stop) => (head + frees[stop]) * h + 8,
  };
}

const FROM = 70;
const at = new Vector3();
// The first thing you see at a spot of the picture. The ant's belly is `high` above it.
export function hit(world: World, a: number, b: number, high = 0, into = new Vector3()) {
  at.copy(R).multiplyScalar(a).addScaledVector(U, b).addScaledVector(D, FROM);
  let gone = 0;
  for (let i = 0; i < 120 && gone < 160; i++) {
    const far = world.far(at) - high;
    if (far < 0.004) break;
    const step = Math.max(0.006, far * 0.96);
    at.addScaledVector(D, -step);
    gone += step;
  }
  return into.copy(at);
}
export const onto = (world: World, [a, b]: Spot, into?: Vector3) => hit(world, a, b, HIGH, into);
