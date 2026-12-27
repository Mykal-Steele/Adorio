import type { Fit } from './path';
import { roomX, ROOMS } from './places';
import { BOARD, CAB, CRATES, TRUCK } from './places';

// One view for every stop. x is counted from the middle of the container.
export interface Pose extends Fit {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  // How far down the screen the thing you look at sits
  up: number;
}

export const FIRST = 2;
export const SKILLS = FIRST + ROOMS;
export const SMALL = SKILLS + 1;
export const CERTS = SMALL + 1;
export const JOBS = CERTS + 1;
export const END = JOBS + 1;

// On a wide screen the outer rooms sit off centre, so the words never hang over the ramp's edge
const room = (i: number, phone: boolean): Pose => ({
  x: roomX(i) + (phone ? 0 : [1.7, 0.5, 0, -0.5, -1.7][i]),
  y: 1.45,
  z: 0.3,
  yaw: 0,
  pitch: phone ? 0.21 : 0.25,
  wide: phone ? 3.3 : 3.6,
  tall: phone ? 7.2 : 5.2,
  up: phone ? 0.255 : 0.35,
});

export function poses(phone: boolean): Pose[] {
  const list: Pose[] = [
    phone
      ? { x: 7, y: 1.95, z: 0.25, yaw: 1.3, pitch: 0.12, wide: 4.7, tall: 9, up: 0.38 }
      : { x: -0.4, y: 2.7, z: 0, yaw: -0.1, pitch: 0.14, wide: 23, tall: 12.8, up: 0.4 },
    phone
      ? { x: -3, y: 1.6, z: 1, yaw: 0.42, pitch: 0.42, wide: 22, tall: 20, up: 0.4 }
      : { x: -8.5, y: 2, z: 1, yaw: 0.12, pitch: 0.36, wide: 40, tall: 17, up: 0.4 },
    ...Array.from({ length: ROOMS }, (_, i) => room(i, phone)),
    {
      x: 8.2,
      y: 1.5,
      z: 1.4,
      yaw: 0.12,
      pitch: 0.2,
      wide: 3.4,
      tall: phone ? 7 : 5.4,
      up: phone ? 0.2 : 0.33,
    },
    {
      x: CRATES + 0.8,
      y: 2.05,
      z: 0.6,
      yaw: 0,
      pitch: 0.17,
      wide: 9,
      tall: phone ? 10 : 8.2,
      up: phone ? 0.24 : 0.32,
    },
    {
      x: BOARD,
      y: 2.2,
      z: 0.1,
      yaw: 0,
      pitch: 0.06,
      wide: 5.6,
      tall: phone ? 9 : 6.2,
      up: phone ? 0.24 : 0.315,
    },
    {
      x: CAB + 0.4,
      y: 1.95,
      z: 0.6,
      yaw: 0.35,
      pitch: 0.12,
      wide: phone ? 6.4 : 8,
      tall: phone ? 13 : 7.6,
      up: phone ? 0.25 : 0.34,
    },
    phone
      ? { x: TRUCK + 5, y: 2.7, z: 0, yaw: 0.04, pitch: 0.12, wide: 5.6, tall: 10, up: 0.33 }
      : { x: TRUCK + 5.2, y: 2.8, z: 0, yaw: -0.06, pitch: 0.12, wide: 15, tall: 9.4, up: 0.37 },
  ];
  return list;
}
