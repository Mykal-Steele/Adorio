import { describe, expect, it } from 'bun:test';
import { swiped, STEP, Turn, Wheel } from '../../src/views/Tangle/turn.ts';

const settle = (turn, seconds = 4) => {
  const seen = new Set();
  for (let i = 0; i < seconds * 60; i++) {
    turn.step(1 / 60);
    seen.add(turn.near);
  }
  return [...seen];
};
// A hand moving `steps` drawings along in half a second. Plus is a pull to the left.
const pull = (turn, steps) => {
  turn.grab();
  const seen = [];
  for (let i = 0; i < 30; i++) {
    turn.drag((steps * STEP) / 30, 1 / 60);
    seen.push(turn.near);
  }
  return seen;
};

describe('turning the wires by hand', () => {
  it('shows the next drawing when pulled to the left, and stays there', () => {
    const turn = new Turn(12);
    pull(turn, 0.7);
    turn.release();
    settle(turn);
    expect(turn.index).toBe(1);
    expect(turn.near).toBe(1);
  });

  it('shows a drawing when the first one is pulled to the right too', () => {
    const turn = new Turn(12);
    pull(turn, -0.7);
    turn.release();
    settle(turn);
    expect(turn.index).toBe(1);
  });

  it('goes back when a later one is pulled to the right', () => {
    const turn = new Turn(12, 4);
    pull(turn, -0.7);
    turn.release();
    settle(turn);
    expect(turn.index).toBe(3);
  });

  it('passes through every drawing on a long pull', () => {
    const turn = new Turn(12);
    const seen = pull(turn, 3);
    expect([...new Set(seen)]).toEqual([0, 1, 2, 3]);
    turn.release();
    settle(turn);
    expect(turn.index).toBe(3);
  });

  it('keeps going onward in the direction the first one was left in', () => {
    const turn = new Turn(12);
    expect([...new Set(pull(turn, -3))]).toEqual([0, 1, 2, 3]);
    turn.release();
    settle(turn);
    pull(turn, -0.7);
    turn.release();
    settle(turn);
    expect(turn.index).toBe(4);
    pull(turn, 0.7);
    turn.release();
    settle(turn);
    expect(turn.index).toBe(3);
  });

  it('goes on to the first after the last', () => {
    const turn = new Turn(12, 11);
    pull(turn, 0.8);
    turn.release();
    settle(turn);
    expect(turn.index).toBe(0);
  });

  it('falls back when it was only nudged', () => {
    const turn = new Turn(12, 2);
    pull(turn, 0.06);
    turn.release();
    settle(turn);
    expect(turn.index).toBe(2);
  });

  it('holds each drawing for a moment while the hand moves on', () => {
    const turn = new Turn(12);
    turn.grab();
    turn.drag(STEP * 0.1, 1 / 60);
    for (let i = 0; i < 30; i++) turn.step(1 / 60);
    expect(turn.along).toBeLessThan(0.05);
  });
});

describe('going straight to a drawing', () => {
  it('takes one turn, without passing the ones between', () => {
    const turn = new Turn(12, 1);
    turn.go(8);
    expect(settle(turn).sort()).toEqual([1, 8]);
    expect(turn.index).toBe(8);
  });

  it('changes its mind on the way', () => {
    const turn = new Turn(12, 1);
    turn.go(8);
    for (let i = 0; i < 20; i++) turn.step(1 / 60);
    turn.go(3);
    settle(turn);
    expect(turn.index).toBe(3);
    expect(turn.near).toBe(3);
  });

  it('can be told not to move on the way', () => {
    const turn = new Turn(12);
    turn.go(5, true);
    expect(turn.near).toBe(5);
    expect(turn.along).toBe(0);
  });
});

describe('scrolling', () => {
  const scroll = (wheel, from, pixels, ms) => {
    let steps = 0;
    const events = Math.round(ms / 16);
    for (let i = 0; i < events; i++) steps += wheel.roll(pixels / events, from + i * 16);
    return steps;
  };

  it('moves one drawing for one long scroll', () => {
    expect(scroll(new Wheel(), 1000, 600, 600)).toBe(1);
    expect(scroll(new Wheel(), 1000, 600, 1300)).toBe(1);
  });

  it('moves one more for each new scroll', () => {
    const wheel = new Wheel();
    expect(scroll(wheel, 1000, 300, 200)).toBe(1);
    expect(scroll(wheel, 1500, 300, 200)).toBe(1);
    expect(scroll(wheel, 2000, -300, 200)).toBe(-1);
  });

  it('moves for single clicks of a mouse wheel', () => {
    const wheel = new Wheel();
    expect(wheel.roll(100, 1000)).toBe(1);
    expect(wheel.roll(100, 1400)).toBe(1);
  });

  it('ignores a touch too light to mean anything', () => {
    expect(scroll(new Wheel(), 1000, 20, 100)).toBe(0);
  });
});

describe('swiped', () => {
  it('goes one on for a finger that moves up, and one back for down', () => {
    expect(swiped(0, -200)).toBe(1);
    expect(swiped(10, -45)).toBe(1);
    expect(swiped(-20, 120)).toBe(-1);
  });
  it('leaves a sideways pull to the wires', () => {
    expect(swiped(200, -40)).toBe(0);
    expect(swiped(-90, 80)).toBe(0);
  });
  it('takes a small slip for a tap', () => {
    expect(swiped(0, -20)).toBe(0);
    expect(swiped(3, 12)).toBe(0);
  });
});

describe('a quick swipe across a phone', () => {
  const swipe = (px, ms) => {
    const turn = new Turn(6);
    turn.grab();
    for (let i = 0; i < 12; i++) turn.drag((px / 12 / 242) * STEP, ms / 12 / 1000);
    turn.release();
    return turn.index;
  };
  it('turns to the next drawing, also when the finger goes nearly the whole width', () => {
    expect(swipe(120, 200)).toBe(1);
    expect(swipe(270, 300)).toBe(1);
    expect(swipe(300, 180)).toBe(1);
  });
  it('still goes on to the second one for a pull that really gets there', () => {
    expect(swipe(400, 900)).toBe(2);
  });
});
