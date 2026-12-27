import { describe, expect, it } from 'bun:test';
import { Turn, Twist } from '../../src/views/Tangle/turn.ts';

// Everything it passes on the way, one entry per frame
const watch = (thing, read, seconds = 3) => {
  const seen = [];
  for (let i = 0; i < seconds * 60; i++) {
    thing.step(1 / 60);
    seen.push(read(thing));
  }
  return seen;
};

describe('going to another drawing', () => {
  it('goes there in one go, never back and forth', () => {
    const turn = new Turn();
    turn.go(1);
    const along = watch(turn, (t) => (t.from === 1 ? 1 : t.along));
    for (let i = 1; i < along.length; i++) expect(along[i]).toBeGreaterThanOrEqual(along[i - 1]);
    expect(turn.from).toBe(1);
    expect(turn.still).toBe(true);
  });

  it('is there within a second', () => {
    const turn = new Turn();
    turn.go(5);
    watch(turn, () => 0, 1);
    expect(turn.near).toBe(5);
    expect(turn.away(5)).toBeLessThan(0.03);
  });

  it('skips the ones between when the page has gone past them', () => {
    const turn = new Turn();
    turn.go(1);
    watch(turn, () => 0, 0.1);
    turn.go(8);
    const near = new Set(watch(turn, (t) => t.near));
    expect([...near].filter((i) => i !== 0 && i !== 1 && i !== 8)).toEqual([]);
    expect(turn.near).toBe(8);
  });

  it('never jumps when you change your mind on the way', () => {
    const turn = new Turn();
    turn.go(1);
    watch(turn, () => 0, 0.35);
    const before = turn.along;
    turn.go(0);
    turn.step(1 / 60);
    // Turning round halfway: the same place, seen from the other end
    const now = turn.from === 0 ? turn.along : 1 - turn.along;
    expect(Math.abs(now - before)).toBeLessThan(0.12);
    watch(turn, () => 0);
    expect(turn.near).toBe(0);
  });

  it('turns the other way round on the way back', () => {
    const on = new Turn();
    on.go(1);
    const back = new Turn(1);
    back.go(0);
    expect(back.way).toBe(-on.way);
  });

  it('can be told not to move on the way', () => {
    const turn = new Turn();
    turn.go(5, true);
    expect([turn.near, turn.along, turn.still]).toEqual([5, 0, true]);
  });
});

describe('turning the wires by hand', () => {
  it('stays where it is for a small slip', () => {
    const twist = new Twist();
    twist.grab(100);
    twist.drag(105);
    expect(twist.angle).toBe(0);
    twist.drag(95);
    expect(twist.angle).toBe(0);
  });

  it('follows the hand from there, without a jump', () => {
    const twist = new Twist();
    twist.grab(100);
    twist.drag(107);
    expect(Math.abs(twist.angle)).toBeLessThan(0.02);
    twist.drag(207);
    const there = twist.angle;
    expect(Math.abs(there)).toBeGreaterThan(0.25);
    twist.drag(107);
    expect(Math.abs(twist.angle)).toBeLessThan(0.02);
  });

  it('comes back to the drawing when let go, without swinging past it', () => {
    const twist = new Twist();
    twist.grab(0);
    twist.drag(300);
    const start = twist.angle;
    twist.release();
    const seen = watch(twist, (t) => t.angle / start);
    expect(Math.min(...seen)).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeLessThanOrEqual(seen[i - 1]);
    expect(twist.still).toBe(true);
  });

  it('never turns further than you can still make sense of', () => {
    const twist = new Twist();
    twist.grab(0);
    twist.drag(9000);
    expect(Math.abs(twist.angle)).toBeLessThan(Math.PI);
  });
});
