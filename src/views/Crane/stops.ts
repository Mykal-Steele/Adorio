import type { Fit } from './path';
import { BOARD, CAB, CRATES, roomX, ROOMS, TRUCK } from './places';

// One view for every stop. x is counted from the middle of the container.
export interface Pose extends Fit {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

export const FIRST = 1;
export const HOMES = FIRST + ROOMS;
export const SKILLS = HOMES + 1;
export const SMALL = SKILLS + 1;
export const CERTS = SMALL + 1;
export const JOBS = CERTS + 1;
export const END = JOBS + 1;

const room = (i: number): Pose => ({
  x: roomX(i),
  y: 1.6,
  z: 0.3,
  yaw: 0,
  pitch: 0.2,
  wide: 3.7,
  tall: 3.9,
});

export function poses(phone: boolean): Pose[] {
  return [
    phone
      ? { x: 0, y: 2.6, z: 0, yaw: -0.3, pitch: 0.14, wide: 17, tall: 8 }
      : { x: -0.4, y: 3.2, z: 0, yaw: -0.1, pitch: 0.14, wide: 18.5, tall: 11 },
    ...Array.from({ length: ROOMS }, (_, i) => room(i)),
    { x: -4, y: 2, z: 1, yaw: 0.12, pitch: 0.34, wide: 34, tall: 12 },
    { x: 8.2, y: 1.6, z: 1.4, yaw: 0.12, pitch: 0.2, wide: 3.8, tall: 4 },
    { x: CRATES + 0.8, y: 2.05, z: 0.6, yaw: 0, pitch: 0.17, wide: 8.6, tall: 5.4 },
    { x: BOARD, y: 2.2, z: 0.1, yaw: 0, pitch: 0.06, wide: 5.6, tall: 4.6 },
    { x: CAB + 0.4, y: 1.95, z: 0.6, yaw: 0.35, pitch: 0.12, wide: 7.4, tall: 5.2 },
    { x: TRUCK + 2.4, y: 3, z: 0, yaw: -0.06, pitch: 0.12, wide: 23.5, tall: 9.4 },
  ];
}
