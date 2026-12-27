import { describe, expect, it } from 'bun:test';

import { Guests } from '../../concepts/langton/guests.ts';

// A wall of tiles, and a crowd of ants that visitors put on it
function setup(cols = 113, rows = 400, light = [], round = 0) {
  const wall = new Set(light);
  const key = (x, y) => y * cols + x;
  const guests = new Guests({
    get: (x, y) => (wall.has(key(x, y)) ? 1 : 0),
    flip: (x, y) => {
      if (!wall.delete(key(x, y))) wall.add(key(x, y));
    },
    inside: (x, y) => x >= 0 && y >= 0 && x < cols && y < rows,
    round,
  });
  const run = (seconds) => {
    for (let i = 0; i < seconds * 60 && guests.busy; i++) guests.step(1 / 60);
  };
  return { wall, guests, run };
}
const where = (g) => g.ants.map((a) => [a.x, a.y]);

describe('an ant that a visitor puts down', () => {
  it('should show its first steps one by one', () => {
    const { guests, run } = setup();
    guests.put(56, 200, 1, 1);
    run(0.5);
    expect(guests.steps).toBeGreaterThan(2);
    expect(guests.steps).toBeLessThan(40);
  });
  it('should be building its bridge within eight seconds, while the visitor still watches', () => {
    for (const right of [-1, 1])
      for (const down of [-1, 1]) {
        const { guests, run } = setup(400, 400);
        guests.put(200, 200, right, down);
        run(8);
        expect(guests.ants[0].bridge).toBe(true);
        expect(guests.steps).toBeGreaterThan(10_000);
      }
  });
  it('should build its bridge towards the side it was asked to', () => {
    for (const right of [-1, 1])
      for (const down of [-1, 1]) {
        const { guests, run } = setup(400, 400);
        guests.put(200, 200, right, down);
        run(16);
        expect(Math.sign(guests.ants[0].x - 200)).toBe(right);
        expect(Math.sign(guests.ants[0].y - 200)).toBe(down);
      }
  });
  it('should slow down on the bridge, so you can see it being built', () => {
    const { guests, run } = setup(400, 400);
    guests.put(200, 200, 1, 1);
    run(8);
    const from = guests.steps;
    run(1);
    expect(guests.steps - from).toBeLessThan(1600);
    expect(guests.steps - from).toBeGreaterThan(400);
  });
  it('should walk off the edge in the end and leave the bridge standing', () => {
    const { wall, guests, run } = setup();
    guests.put(56, 200, 1, 1);
    run(40);
    expect(guests.busy).toBe(false);
    expect(guests.ants[0].gone).toBe(true);
    expect(wall.size).toBeGreaterThan(500);
  });
});

describe('more than one ant', () => {
  it('should walk on the same wall, so one changes where the other goes', () => {
    const alone = setup();
    alone.guests.put(56, 200, 1, 1);
    alone.run(3);
    const both = setup();
    both.guests.put(56, 200, 1, 1);
    both.guests.put(60, 203, -1, 1);
    both.run(3);
    expect(where(both.guests)[0]).not.toEqual(where(alone.guests)[0]);
  });
  it('should break a bridge and start something new when one runs into another', () => {
    const { guests, run } = setup(400, 400);
    guests.put(150, 200, 1, 1);
    run(9);
    expect(guests.ants[0].bridge).toBe(true);
    // Something right in the way of the first one
    guests.put(guests.ants[0].x + 12, guests.ants[0].y + 12, 1, 1);
    let broke = false;
    for (let i = 0; i < 60 * 6 && !broke; i++) {
      guests.step(1 / 60);
      broke = !guests.ants[0].bridge;
    }
    expect(broke).toBe(true);
  });
  it('should let a visitor put down a lot of them', () => {
    const { guests } = setup();
    for (let i = 0; i < 30; i++) guests.put(20 + i * 2, 200, 1, 1);
    expect(guests.ants.length).toBe(30);
  });
  it('should be quick enough with thirty at full speed: well under 4 ms a frame here', () => {
    const { guests, run } = setup();
    for (let i = 0; i < 30; i++) guests.put(20 + i * 2, 100 + i * 6, i % 2 ? 1 : -1, 1);
    run(4);
    const from = performance.now();
    run(1);
    expect((performance.now() - from) / 60).toBeLessThan(4);
  });
});

describe('the narrow wall of a phone', () => {
  it('should let an ant come back in on the other side, so it still gets to a bridge', () => {
    for (const x of [3, 25, 40, 48]) {
      const { guests } = setup(51, 1200, [], 51);
      guests.put(x, 300, x < 25 ? 1 : -1, 1);
      let built = false;
      for (let i = 0; i < 60 * 15 && !built; i++) {
        guests.step(1 / 60);
        built = guests.ants[0].bridge;
      }
      expect(built).toBe(true);
    }
  });
  it('should still stop some time, and walk back to exactly the same wall', () => {
    const { wall, guests, run } = setup(51, 1200, [5, 700, 15_400], 51);
    guests.put(40, 300, -1, 1);
    run(60);
    expect(guests.busy).toBe(false);
    guests.home();
    run(4);
    expect([...wall].sort((a, b) => a - b)).toEqual([5, 700, 15_400]);
  });
});

describe('walking them all back', () => {
  it('should leave the wall exactly as it was, and be done within four seconds', () => {
    const light = Array.from({ length: 900 }, (_, i) => i * 37);
    const { wall, guests, run } = setup(113, 400, light);
    guests.put(40, 150, 1, 1);
    run(2);
    guests.put(70, 160, -1, 1);
    guests.put(50, 170, 1, -1);
    run(12);
    guests.home();
    run(4);
    expect(guests.busy).toBe(false);
    expect(guests.ants.length).toBe(0);
    expect([...wall].sort((a, b) => a - b)).toEqual(light);
  });
  it('should still be right when the page itself turned tiles in the meantime', () => {
    const { wall, guests, run } = setup();
    guests.put(56, 200, 1, 1);
    run(3);
    const own = 200 * 113 + 57;
    if (!wall.delete(own)) wall.add(own);
    guests.home();
    run(4);
    expect([...wall]).toEqual([own]);
  });
});
