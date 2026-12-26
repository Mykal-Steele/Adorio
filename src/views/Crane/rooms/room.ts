import type * as THREE from 'three';
import type { Kit } from '../kit';

// What a room gets to work with
export interface Tools {
  kit: Kit;
  calm: boolean;
  // Runs after a while, in the room's own time, so a room out of sight stands still
  after(seconds: number, run: () => void): void;
  // One line next to the button, for what just happened
  say(text: string): void;
  // What the button does next
  offer(name: string): void;
  beep(kind: 'ok' | 'new' | 'thud' | 'tick' | 'coin' | 'wake'): void;
}

export interface RoomScene {
  act(): void;
  step(dt: number, time: number): void;
  // Everything you can press
  hits: THREE.Object3D[];
  // Things you can carry around in the room, on a plane this far from its middle
  loose?: { things: THREE.Object3D[]; z: number };
  hold?(thing: number, x: number, y: number): void;
  let?(): void;
  // Where the real picture hangs, and how wide it is
  wall: { x: number; y: number; wide: number };
}

export type MakeRoom = (to: THREE.Group, tools: Tools) => RoomScene;
