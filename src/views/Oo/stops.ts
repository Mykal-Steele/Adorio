import { CREAM, INK, LEAF, NIGHT, SKY, TOMATO } from './pen';

export type Side = 'top' | 'left' | 'right' | 'small';

export interface Look {
  side: Side;
  ground: string;
  // Words, the big circle and the small one
  text: string;
  big: string;
  little: string;
  // Which of the two the next ground colour grows out of
  from: 0 | 1;
}

export const looks: Look[] = [
  { side: 'top', ground: TOMATO, text: INK, big: CREAM, little: CREAM, from: 0 },
  { side: 'left', ground: CREAM, text: INK, big: INK, little: TOMATO, from: 0 },
  { side: 'right', ground: LEAF, text: CREAM, big: CREAM, little: CREAM, from: 1 },
  { side: 'top', ground: NIGHT, text: CREAM, big: CREAM, little: CREAM, from: 1 },
  { side: 'right', ground: SKY, text: INK, big: INK, little: INK, from: 0 },
  { side: 'left', ground: CREAM, text: INK, big: INK, little: INK, from: 0 },
  { side: 'top', ground: TOMATO, text: INK, big: INK, little: INK, from: 1 },
  { side: 'left', ground: INK, text: CREAM, big: CREAM, little: SKY, from: 0 },
  { side: 'right', ground: SKY, text: INK, big: INK, little: TOMATO, from: 0 },
  { side: 'small', ground: CREAM, text: INK, big: INK, little: INK, from: 1 },
  { side: 'right', ground: TOMATO, text: INK, big: INK, little: CREAM, from: 0 },
  { side: 'left', ground: INK, text: CREAM, big: CREAM, little: CREAM, from: 0 },
];
export const WHEELS = 6;
export const SKILLS = 7;
export const DIAL = 8;
export const WORK = 9;
export const PAPERS = 10;
export const CONTACT = 11;
