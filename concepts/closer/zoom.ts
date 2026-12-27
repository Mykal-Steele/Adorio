import type { Picture } from './pictures';

// Every picture has a spot in it, and the next picture is inside that spot. All in pixels of the stage.

export interface Stage {
  w: number;
  h: number;
}
type P = [number, number];

// Where a picture sits when nothing moves. A photo fills the stage. A screenshot stays whole, or
// grows a little, and its own edge colour fills the rest.
export function rest(pic: Picture, { w, h }: Stage) {
  const cover = Math.max(w / pic.w, h / pic.h);
  const whole = Math.min(w / pic.w, h / pic.h);
  const wide = w / pic.w;
  const scale = pic.photo ? cover : Math.min(cover, Math.max(wide, whole * (pic.grow ?? 1)));
  const size = { w: pic.w * scale, h: pic.h * scale };
  const [u, v] = pic.look ?? [0.5, 0.5];
  // Look at the right part of it, but never past its edge
  const slide = (room: number, long: number, at: number) =>
    long <= room ? (room - long) / 2 : Math.min(0, Math.max(room - long, room / 2 - long * at));
  return { ...size, x: slide(w, size.w, u), y: slide(h, size.h, v) };
}

// The outline of the spot
export function path(pic: Picture, stage: Stage): P[] {
  const r = rest(pic, stage);
  const spot =
    'ring' in pic.spot
      ? Array.from({ length: 48 }, (_, i): P => {
          const [x, y, big] = (pic.spot as { ring: [number, number, number] }).ring;
          const a = (i / 48) * Math.PI * 2;
          return [x + Math.cos(a) * big, y + (Math.sin(a) * big * pic.w) / pic.h];
        })
      : pic.spot.shape;
  return spot.map(([x, y]) => [r.x + x * r.w, r.y + y * r.h]);
}

// Is a point inside an outline that goes clockwise and has no dents?
export function holds(shape: P[], [x, y]: P, slack = 0) {
  return shape.every(([ax, ay], i) => {
    const [bx, by] = shape[(i + 1) % shape.length];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    return ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / long >= -slack;
  });
}

// The biggest piece of the spot that has the shape of the stage. That piece is what fills the
// stage at the end, so nothing of the old picture is left by then.
export function inside(shape: P[], { w, h }: Stage) {
  const cx = shape.reduce((s, p) => s + p[0], 0) / shape.length;
  const cy = shape.reduce((s, p) => s + p[1], 0) / shape.length;
  let small = 0;
  let big = 1;
  for (let i = 0; i < 30; i++) {
    const k = (small + big) / 2;
    const fits = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].every(([u, v]) => holds(shape, [cx + (u * w * k) / 2, cy + (v * h * k) / 2]));
    if (fits) small = k;
    else big = k;
  }
  return { x: cx - (w * small) / 2, y: cy - (h * small) / 2, k: small };
}

// t goes from 0, at rest, to 1, inside the spot
export function view(pic: Picture, stage: Stage, t: number) {
  const { x, y, k } = inside(path(pic, stage), stage);
  const full = 1 / k;
  const scale = full ** t;
  // The one point that doesn't move
  const fx = (x * full) / (full - 1);
  const fy = (y * full) / (full - 1);
  const at = { scale, x: fx * (1 - scale), y: fy * (1 - scale) };
  return {
    ...at,
    inner: { scale: scale * k, x: x * scale + at.x, y: y * scale + at.y },
  };
}

// Which picture you're at. A whole number is a picture at rest, 2.5 is halfway into the fourth one.
// tops are the scroll positions where each part's words are in the middle.
// still is how much of the way a picture rests before and after its stop.
const REST = 0.16;
export function depth(y: number, tops: number[], still = REST) {
  if (y <= tops[0]) return 0;
  const i = tops.findLastIndex((top) => top <= y);
  if (i >= tops.length - 1) return tops.length - 1;
  const p = (y - tops[i]) / (tops[i + 1] - tops[i]);
  const t = Math.min(1, Math.max(0, (p - still) / (1 - still * 2)));
  return i + t * t * (3 - 2 * t);
}
