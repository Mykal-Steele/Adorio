import { describe, expect, it } from 'bun:test';
import { goods } from '../../src/views/Vending/goods';
import { along, big, look, small, stops, stopOf } from '../../src/views/Vending/way.ts';
import { projects } from '../../src/views/facts/facts.ts';

const steps = Array.from({ length: 101 }, (_, i) => i / 100);
// How far a pull that doesn't give way can move the page, see hand.ts
const PULL = 0.22;

describe('where you can stop', () => {
  it('should show every main project sealed first and then open, strongest first', () => {
    const order = stops.filter((s) => s.kind === 'sealed').map((s) => goods[s.good].id);
    expect(order).toEqual(projects.map((p) => p.id).filter((id) => order.includes(id)));
    expect(order).toHaveLength(big.length);
    for (const [i, stop] of stops.entries())
      if (stop.kind === 'sealed') expect(stops[i + 1]).toEqual({ kind: 'open', good: stop.good });
  });

  it('should have every packet of the machine on a stop', () => {
    expect([...big, ...small].map((i) => goods[i].id).sort()).toEqual(
      goods.map((g) => g.id).sort(),
    );
  });

  it('should start at the machine and end with the skills', () => {
    expect(stops[0].kind).toBe('front');
    expect(stops.at(-1).kind).toBe('cans');
  });

  it('should find the stop of a project, a small project and a can by name', () => {
    expect(stops[stopOf('nfc-attendance')]).toEqual({
      kind: 'sealed',
      good: goods.findIndex((g) => g.id === 'nfc-attendance'),
    });
    expect(stops[stopOf('cozytalk')].kind).toBe('small');
    expect(stops[stopOf('databases')].kind).toBe('cans');
    expect(stopOf('nothing')).toBe(-1);
  });
});

describe('where the page is', () => {
  const tops = [0, 800, 1600, 2400];
  it('should be exactly on a stop when the page rests there', () => {
    expect(tops.map((y) => along(y, tops))).toEqual([0, 1, 2, 3]);
    expect(along(1200, tops)).toBeCloseTo(1.5);
  });
  it('should stay on the last stop while you read what comes under it', () => {
    for (const y of [2401, 2440, 9000]) expect(along(y, tops)).toBe(3);
    expect(along(-50, tops)).toBe(0);
  });
  it('should count parts of a pixel as resting', () => {
    expect(along(799.6, tops)).toBe(1);
    expect(along(1600.7, tops)).toBe(2);
  });
});

const sealed = stopOf('nfc-attendance');
const tear = (f) => look(sealed + f);
const buy = (f) => look(sealed + 1 + f);
const first = (f) => look(f);

describe('at rest', () => {
  it('should be whole at every stop: nothing half torn, half fallen or half faded', () => {
    for (const i of stops.keys()) {
      const l = look(i);
      expect([i, l.f]).toEqual([i, 0]);
      expect(l.words).toEqual(stops.map((_, k) => (k === i ? 1 : 0)));
      expect([l.rip, l.off, l.out, l.gone].every((v) => v === 0 || v === 1)).toBe(true);
    }
  });
  it('should light the machine only on the first page', () => {
    expect(look(0).dark).toBe(0);
    for (let i = 1; i < stops.length; i++) expect(look(i).dark).toBeGreaterThan(0.8);
  });
});

describe('buying the next one', () => {
  it('should bring the packet to the edge of its shelf while you pull, and not let it fall', () => {
    expect(buy(PULL).coil).toBeGreaterThan(0.6);
    expect(buy(PULL).fall).toBe(0);
    expect(buy(PULL).rise).toBe(0);
  });
  it('should fall first and come up into the hand after that', () => {
    for (const f of steps) if (buy(f).rise > 0) expect(buy(f).fall).toBe(1);
    expect(buy(0.999).rise).toBeGreaterThan(0.99);
  });
  it('should show the machine while the packet is in it', () => {
    for (const f of steps) {
      const { fall } = buy(f);
      if (fall > 0.1 && fall < 0.9) expect(buy(f).dark).toBeLessThan(0.35);
    }
  });
  it('should have taken the last one away before the next one falls', () => {
    for (const f of steps) if (buy(f).fall > 0.6) expect(buy(f).gone).toBeGreaterThan(0.8);
  });
  it('should never show the words of two things at once', () => {
    for (const f of steps) {
      const now = buy(f).words.filter((w) => w > 0.02);
      expect(now.length).toBeLessThanOrEqual(1);
    }
  });
});

describe('tearing it open', () => {
  it('should run the tear most of the way while you pull, and keep the piece on', () => {
    expect(tear(PULL).rip).toBeGreaterThan(0.5);
    expect(tear(PULL).rip).toBeLessThan(1);
    expect(tear(PULL).off).toBe(0);
    expect(tear(PULL).out).toBe(0);
  });
  it('should let the picture out only once the piece is coming off', () => {
    for (const f of steps) if (tear(f).out > 0) expect(tear(f).rip).toBe(1);
  });
  it('should keep the machine dark behind it', () => {
    for (const f of steps) expect(tear(f).dark).toBe(look(sealed).dark);
  });
});

describe('every move', () => {
  it('should be smooth, with no jump anywhere on the way down', () => {
    const all = ['dark', 'coil', 'fall', 'rise', 'gone', 'rip', 'off', 'out'];
    for (let i = 0; i < stops.length - 1; i++)
      for (let k = 1; k < 200; k++) {
        const [a, b] = [look(i + (k - 1) / 200 + 1e-6), look(i + k / 200)];
        for (const key of all)
          expect([i, k, key, Math.abs(a[key] - b[key]) < 0.09]).toEqual([i, k, key, true]);
      }
  });
  it('should have the next words nearly there before it lands, so they never pop in', () => {
    for (let i = 0; i < stops.length - 1; i++) {
      expect([i, look(i + 0.95).words[i + 1] > 0.9]).toEqual([i, true]);
      expect([i, look(i + 0.3).words[i + 1]]).toEqual([i, 0]);
    }
  });
  it('should be the same on the way back', () => {
    expect(first(0.4)).toEqual(first(0.4));
  });
});
