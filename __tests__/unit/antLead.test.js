import { describe, expect, it } from 'bun:test';
import { HIGH, stopNames, worlds } from '../../src/views/Ant/place.ts';
import { D, screen, view } from '../../src/views/Ant/view.ts';
import { Lead, route } from '../../src/views/Ant/lead.ts';

const last = stopNames.length - 1;
const room = { w: 1440, h: 810, wide: 0.6, mid: 0.68, tall: 0.9, sink: () => 0.52 };
const degrees = (a, b) => (a.angleTo(b) * 180) / Math.PI;

// Walks one page turn the way the page does it: 900 ms, slow at both ends
function turn(from, to) {
  const ant = new Lead(...route(from));
  for (let i = 0; i < 60; i++) ant.follow(from, 1 / 60);
  const seen = [];
  for (let t = 0; t <= 1.6; t += 1 / 60) {
    const k = Math.min(1, t / 0.9);
    ant.follow(from + (to - from) * (k * k * (3 - 2 * k)), 1 / 60);
    seen.push({
      t,
      s: [...ant.s],
      at: ant.at.clone(),
      up: ant.up.clone(),
      head: ant.head.clone(),
    });
  }
  return seen;
}

describe('the ant on its way', () => {
  it('is in the free part of the picture at every stop', () => {
    stopNames.forEach((stop, i) => {
      const v = view(i, room);
      const [a, b] = route(i);
      const x = (a - v.a) / v.k / (room.w * room.wide);
      const y = (b - v.b) / v.k / (room.h * room.tall);
      expect([stop, Math.abs(x) < 0.5, Math.abs(y) < 0.5]).toEqual([stop, true, true]);
    });
  });
  it('starts to walk while you pull, and is back when you let go', () => {
    for (let i = 0; i < last; i++) {
      const [a, b] = route(i);
      const [c, d] = route(i + 0.2);
      expect([i, Math.hypot(a - c, b - d) > 0.3]).toEqual([i, true]);
    }
    const ant = new Lead(...route(3));
    for (const p of [3.1, 3.2, 3.1, 3]) for (let i = 0; i < 20; i++) ant.follow(p, 1 / 60);
    expect(Math.hypot(ant.s[0] - route(3)[0], ant.s[1] - route(3)[1])).toBeLessThan(0.02);
  });
  it('gets there within half a second after the page', () => {
    for (let i = 0; i < last; i++)
      for (const [from, to] of [
        [i, i + 1],
        [i + 1, i],
      ]) {
        const { s } = turn(from, to).find((x) => x.t >= 1.35);
        const [a, b] = route(to);
        expect([from, to, Math.hypot(s[0] - a, s[1] - b) < 0.3]).toEqual([from, to, true]);
      }
  });
  it('never flips over and never turns away from you', () => {
    for (let i = 0; i < last; i++) {
      const way = turn(i, i + 1);
      way.forEach((now, k) => {
        expect([i, k, now.up.dot(D) > 0.15]).toEqual([i, k, true]);
        if (k) expect([i, k, degrees(now.up, way[k - 1].up) < 16]).toEqual([i, k, true]);
        if (k) expect([i, k, degrees(now.head, way[k - 1].head) < 34]).toEqual([i, k, true]);
      });
    }
  });
  it('never jumps in the picture', () => {
    for (let i = 0; i < last; i++) {
      const way = turn(i, i + 1);
      for (let k = 1; k < way.length; k++) {
        const [a, b] = [screen(way[k - 1].at), screen(way[k].at)];
        expect([i, k, Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.4]).toEqual([i, k, true]);
      }
    }
  });
});

describe('leading it yourself', () => {
  it('gets to every spot you can see at every stop, and stands on something there', () => {
    stopNames.forEach((stop, i) => {
      const v = view(i, room);
      const world = worlds(i);
      for (const x of [-0.45, -0.15, 0.15, 0.45])
        for (const y of [-0.45, 0, 0.45]) {
          const goal = [v.a + x * room.w * room.wide * v.k, v.b + y * room.h * room.tall * v.k];
          const ant = new Lead(...route(i));
          let t = 0;
          for (; t < 6 && ant.toward(world, goal, 1 / 60); t += 1 / 60);
          expect([stop, x, y, Math.hypot(ant.s[0] - goal[0], ant.s[1] - goal[1]) < 0.2]).toEqual([
            stop,
            x,
            y,
            true,
          ]);
          for (let k = 0; k < 40; k++) ant.toward(world, goal, 1 / 60);
          expect([stop, x, y, Math.abs(world.far(ant.at) - HIGH) < 0.16]).toEqual([
            stop,
            x,
            y,
            true,
          ]);
        }
    });
  });
  it('goes straight there in the picture', () => {
    const world = worlds(5);
    const ant = new Lead(...route(5));
    const from = [...ant.s];
    const goal = [from[0] - 6, from[1] + 2];
    let off = 0;
    for (let k = 0; k < 400; k++) {
      ant.toward(world, goal, 1 / 60);
      const [x, y] = [ant.s[0] - from[0], ant.s[1] - from[1]];
      off = Math.max(off, Math.abs(x * 2 + y * 6) / Math.hypot(6, 2));
    }
    expect(off).toBeLessThan(0.1);
  });
});
