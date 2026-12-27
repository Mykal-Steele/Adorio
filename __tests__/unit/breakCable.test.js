import { describe, expect, it, mock } from 'bun:test';
import * as THREE from 'three';

// The fonts only exist inside Next's build
mock.module('next/font/local', () => ({
  default: () => ({ variable: '', style: { fontFamily: 'sans-serif' } }),
}));
const { Cable } = await import('../../src/views/Break/kit.ts');

const plain = new THREE.MeshBasicMaterial();
const kit = { orange: plain, copper: plain, tape: plain };
// The cable from the main server to the switch, as it lies on the table
const lay = () =>
  new Cable(
    kit,
    new THREE.Group(),
    new THREE.Vector3(-3.535, 0.2, 2.55),
    new THREE.Vector3(-0.97, 0.2, 2.35),
    3.64,
    0.105,
    new THREE.Vector3(0, -0.2, 0.95),
    undefined,
    [
      { x0: -5.525, x1: -3.175, z0: 1.075, z1: 2.425 },
      { x0: -1.25, x1: 1.25, z0: 1.1, z1: 2.2 },
    ],
  );
// How far any part of it gets from where it was, over so many frames
function moves(cable, frames, each = () => {}) {
  const from = cable.pos.slice();
  let most = 0;
  for (let i = 0; i < frames; i++) {
    each();
    cable.step();
    for (let k = 0; k < from.length; k++) most = Math.max(most, Math.abs(cable.pos[k] - from[k]));
  }
  return most;
}
// One pixel on the screen is 0.01
const PIXEL = 0.01;

describe('a cable nobody touches', () => {
  it('doesn’t move when the page opens', () => {
    expect(moves(lay(), 300)).toBeLessThan(PIXEL);
  });
  it('lies still two seconds after a hand lets go of it', () => {
    const cable = lay();
    for (let i = 0; i < 40; i++) {
      cable.pull(-2.2, 3.3 + i * 0.01);
      cable.step();
    }
    cable.letGo();
    moves(cable, 120);
    expect(moves(cable, 240)).toBeLessThan(PIXEL);
  });
  it('lies still two seconds after it’s cut, and after it’s taped', () => {
    const cable = lay();
    cable.cut(12, false);
    moves(cable, 120);
    expect(moves(cable, 240)).toBeLessThan(PIXEL);
    cable.mend(false);
    moves(cable, 120);
    expect(moves(cable, 240)).toBeLessThan(PIXEL);
  });
  it('doesn’t shake in a hand that holds still', () => {
    const cable = lay();
    const hold = () => cable.pull(-2.2, 3.5);
    moves(cable, 120, hold);
    expect(moves(cable, 240, hold)).toBeLessThan(PIXEL);
  });
});
