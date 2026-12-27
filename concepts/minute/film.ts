import { scenes as made, type Made } from './scenes';

export const FRAME = 1 / 12;
export interface Scene extends Made {
  from: number;
  to: number;
}

let at = 0;
export const scenes: Scene[] = made.map((s) => {
  const from = at;
  at += s.long;
  return { ...s, from, to: at };
});
export const LONG = at;

// The moment each scene is finished and nothing moves any more. The page stops there
export const rests = scenes.map((s) => {
  const moves = s.parts.flatMap((p) => [p.until ?? 0, ...p.keys.map((k) => k[0])]);
  return Math.min(s.from + Math.max(...moves) + FRAME, s.to - FRAME);
});
// How much of the way to the next stop still shows the last picture, while the next sheet comes up
const HOLD = 0.4;
// How much of the window that sheet covers. Slow at first, so a small pull only lifts its edge
export function covered(q: number) {
  const k = Math.min(Math.max(Math.floor(q), 0), rests.length - 1);
  return k < rests.length - 1 && q - k < HOLD ? Math.max((q - k) / HOLD, 0) ** 2 : 0;
}
export function timeAt(q: number) {
  const k = Math.min(Math.max(Math.floor(q), 0), rests.length - 1);
  const part = q - k;
  if (part <= 0 || k === rests.length - 1) return rests[k];
  const cut = scenes[k].to;
  return part < HOLD
    ? rests[k] + (part / HOLD) * (cut - rests[k])
    : cut + ((part - HOLD) / (1 - HOLD)) * (rests[k + 1] - cut);
}
export function stopAt(t: number) {
  const k = rests.findLastIndex((r) => t >= r);
  if (k < 0) return 0;
  if (k === rests.length - 1) return k;
  const cut = scenes[k].to;
  return t < cut
    ? k + ((t - rests[k]) / (cut - rests[k])) * HOLD
    : k + HOLD + ((t - cut) / (rests[k + 1] - cut)) * (1 - HOLD);
}

export const sceneAt = (t: number) => scenes.findLast((s) => t >= s.from) ?? scenes[0];
export const onTwos = (t: number) => Math.floor(t / FRAME + 1e-6) * FRAME;
export function clock(t: number) {
  const s = Math.max(0, Math.floor(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
