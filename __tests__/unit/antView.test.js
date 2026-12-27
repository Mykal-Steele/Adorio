import { describe, expect, it } from 'bun:test';
import { boxes, stopNames, worlds } from '../../src/views/Ant/place.ts';
import { D, hit, R, screen, U, view } from '../../src/views/Ant/view.ts';

const last = stopNames.length - 1;
const LAPTOP = { w: 1440, h: 810, wide: 0.6, mid: 0.68, tall: 0.9, sink: () => 0.52 };
const PHONE = { w: 390, h: 844, wide: 1, mid: 0.5, tall: 0.4, sink: () => 0.28 };
const steps = Array.from({ length: last * 50 + 1 }, (_, i) => i / 50);

describe('the way you look at the box', () => {
  it('has one direction, from the front and above, and it stands upright', () => {
    expect(D.length()).toBeCloseTo(1);
    expect(D.z).toBeGreaterThan(0.75);
    expect(D.y).toBeGreaterThan(0.4);
    expect(R.y).toBe(0);
    expect(U.y).toBeGreaterThan(0.8);
  });
  for (const [name, room] of Object.entries({ laptop: LAPTOP, phone: PHONE })) {
    const at = (p) => view(p, room);
    it(`only slides on a ${name}, never the wrong way, and at most one window at a time`, () => {
      for (let i = 1; i < last; i++) {
        const [now, next] = [at(i), at(i + 1)];
        const down = (now.b - next.b) / now.k;
        const side = Math.abs(now.a - next.a) / now.k;
        expect([stopNames[i], down >= -1, down <= room.h, side <= room.w]).toEqual([
          stopNames[i],
          true,
          true,
          true,
        ]);
      }
    });
    it(`comes nearer once on a ${name}, after the first page, and keeps that size`, () => {
      expect(at(0).k).toBeGreaterThan(at(1).k);
      for (let i = 2; i <= last; i++) expect(at(i).k).toBeCloseTo(at(1).k, 6);
    });
    it(`goes as evenly as the page does on a ${name}`, () => {
      for (const p of steps.slice(51, -1)) {
        const i = Math.floor(p);
        const [from, to, now] = [at(i), at(i + 1), at(p)];
        expect(now.a).toBeCloseTo(from.a + (to.a - from.a) * (p - i), 5);
        expect(now.b).toBeCloseTo(from.b + (to.b - from.b) * (p - i), 5);
      }
    });
    it(`has what a stop is about in the free part of the picture on a ${name}`, () => {
      stopNames.forEach((stop, i) => {
        const v = at(i);
        for (const corner of boxes[stop].corners) {
          const [a, b] = screen(corner);
          const x = (a - v.a) / v.k / (room.w * room.wide);
          const y = (b - v.b) / v.k / (room.h * room.tall);
          expect([stop, Math.abs(x) <= 0.505, Math.abs(y) <= 0.52]).toEqual([stop, true, true]);
        }
      });
    });
  }
  it('has nothing in front of what a stop is about', () => {
    stopNames.forEach((stop, i) => {
      const world = worlds(i);
      for (const spot of boxes[stop].seen) {
        const there = hit(world, ...screen(spot));
        expect([stop, spot.toArray(), there.distanceTo(spot) < 0.6]).toEqual([
          stop,
          spot.toArray(),
          true,
        ]);
      }
    });
  });
});
