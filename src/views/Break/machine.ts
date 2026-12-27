import type * as THREE from 'three';
import type { Kit } from './kit';
import type { Damage } from './rules';
import type { Sound } from './sound';

// Something on a machine you can press, drag or point at
export interface Hit {
  mesh: THREE.Object3D;
  // Shown next to the pointer. Return null while it does nothing.
  name: () => string | null;
  press?: () => void;
  release?: () => void;
  hover?: (on: boolean) => void;
  // Where the pointer is, on a flat plane at the height it was picked up
  drag?: (at: THREE.Vector3) => void;
  drop?: () => void;
  // Which way a finger may pull it. Everything else a finger does scrolls the page.
  touch?: 'any' | 'side';
  // It already says what it is, so there's no label at the pointer
  quiet?: boolean;
}

export interface Machine {
  group: THREE.Group;
  // Room it needs: across, front to back, and up
  size: [number, number, number];
  hits: Hit[];
  step(dt: number, time: number): void;
  // The same things you can do by hand, for the buttons beside the machine
  act(name: string): void;
  // Acts out a part of the story while you read it
  tell?(part: number): void;
}

export interface Bench {
  kit: Kit;
  sound: Sound;
  calm: boolean;
  narrow: boolean;
  damage: Damage;
  // Puts a line beside the machine
  say(text: string): void;
  // Tells the page which buttons make sense now
  offer(...names: string[]): void;
  saved(): void;
  wait(run: () => void, ms: number): void;
  shake(power: number): void;
  // The bulb over the table at night
  lamp: { on: boolean };
  // Tapes the name back up
  mend(): void;
}
