import { describe, expect, it } from 'bun:test';
import { drawings } from '../../src/views/Tangle/drawings';
import { stops, strands } from '../../src/views/Tangle/stops';
import { strokesOf } from '../../src/views/Tangle/stroke';
import { existsSync } from 'node:fs';

describe('strokes', () => {
  it('should walk a bent line at an even pace', () => {
    const [stroke] = strokesOf('M0 0 L30 0 L30 10');
    expect(stroke.length).toBeCloseTo(40, 5);
    expect(stroke.at(0)).toEqual([0, 0]);
    expect(stroke.at(20)).toEqual([20, 0]);
    expect(stroke.at(35)).toEqual([30, 5]);
    expect(stroke.at(40)).toEqual([30, 10]);
  });

  it('should stay on the ends when asked for a point past them', () => {
    const [stroke] = strokesOf('M5 5 L15 5');
    expect(stroke.at(-3)).toEqual([5, 5]);
    expect(stroke.at(99)).toEqual([15, 5]);
  });

  it('should close a shape back to where it started', () => {
    const [stroke] = strokesOf('M0 0 L10 0 L10 10 L0 10 Z');
    expect(stroke.length).toBeCloseTo(40, 5);
    expect(stroke.at(40)).toEqual([0, 0]);
  });

  it('should draw a circle from two half arcs', () => {
    const [stroke] = strokesOf('M12 5 A7 7 0 1 1 -2 5 A7 7 0 1 1 12 5');
    expect(stroke.length).toBeCloseTo(2 * Math.PI * 7, 1);
    for (let i = 0; i <= 20; i++) {
      const [x, y] = stroke.at((stroke.length * i) / 20);
      expect(Math.hypot(x - 5, y - 5)).toBeCloseTo(7, 1);
    }
  });

  it('should follow a curve', () => {
    const [stroke] = strokesOf('M0 0 C0 10 20 10 20 0');
    const [x, y] = stroke.at(stroke.length / 2);
    expect(x).toBeCloseTo(10, 1);
    expect(y).toBeCloseTo(7.5, 1);
  });

  it('should make a stroke of its own from every move', () => {
    expect(strokesOf('M0 0 L5 0 M9 9 L9 20')).toHaveLength(2);
  });
});

describe('stops', () => {
  it('should have a drawing with no more strokes than there are wires', () => {
    for (const stop of stops.filter((s) => s.drawing !== 'comb')) {
      const strokes = drawings[stop.drawing].flatMap(strokesOf);
      expect(strokes.length, stop.id).toBeGreaterThan(0);
      expect(strokes.length, stop.id).toBeLessThanOrEqual(strands.length);
    }
  });

  it('should only show pictures that exist', () => {
    const missing = stops
      .flatMap((s) => s.slides ?? [])
      .filter((slide) => !existsSync(`public${slide.src}`));
    expect(missing).toEqual([]);
  });

  it('should point every part of a story at a picture the stop has', () => {
    for (const stop of stops) {
      for (const part of stop.story ?? []) {
        if (part.slide !== undefined) expect(stop.slides?.[part.slide], stop.id).toBeDefined();
      }
    }
  });
});
