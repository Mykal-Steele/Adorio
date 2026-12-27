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

export const sceneAt = (t: number) => scenes.findLast((s) => t >= s.from) ?? scenes[0];
export const onTwos = (t: number) => Math.floor(t / FRAME + 1e-6) * FRAME;
export function clock(t: number) {
  const s = Math.max(0, Math.floor(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
