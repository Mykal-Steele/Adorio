import { describe, expect, it } from 'bun:test';

import { BREAK, bulge, drawn, edge, pan } from '../../concepts/request/push.ts';

const steps = Array.from({ length: 201 }, (_, i) => i / 200);

describe('how a push feels on Request', () => {
  it('should give way at the point where the shared push code lets a page turn', () => {
    // The page is pulled 0.22 of the way at most before it turns, see hand.ts
    expect(BREAK).toBe(0.22);
  });
  it('should move the page only a little while the edge still holds', () => {
    expect(pan(0)).toBe(0);
    expect(pan(BREAK)).toBeGreaterThan(0.05);
    expect(pan(BREAK)).toBeLessThan(0.15);
    expect(pan(1)).toBe(1);
  });
  it('should never move the page backwards or in a jump', () => {
    for (let i = 1; i < steps.length; i++) {
      const by = pan(steps[i]) - pan(steps[i - 1]);
      expect(by).toBeGreaterThanOrEqual(0);
      expect(by).toBeLessThan(0.01);
    }
  });
  it('should bend the edge exactly as far as the request has pushed into it', () => {
    for (const f of steps.filter((f) => f <= BREAK))
      expect(bulge(f, 60)).toBeCloseTo(drawn(f, 900, 60), 6);
  });
  it('should bend further the harder the pull, and be straight again at the next stop', () => {
    expect(bulge(0, 60)).toBe(0);
    expect(bulge(0.1, 60)).toBeLessThan(bulge(0.2, 60));
    expect(bulge(BREAK, 60)).toBeCloseTo(60, 6);
    expect(bulge(0.6, 60)).toBeLessThan(12);
    expect(Math.abs(bulge(1, 60))).toBe(0);
  });
  it('should have the request at the end of its line at the next stop', () => {
    expect(drawn(0, 900, 60)).toBe(0);
    expect(drawn(1, 900, 60)).toBe(900);
    for (let i = 1; i < steps.length; i++)
      expect(drawn(steps[i], 900, 60)).toBeGreaterThan(drawn(steps[i - 1], 900, 60));
  });
  it('should draw the edge from side to side, lowest under the request', () => {
    const d = edge(1000, 700, 300, 50);
    expect(d).not.toMatch(/NaN|undefined/);
    expect(d.startsWith('M0 0')).toBe(true);
    expect(d).toContain('300 50');
    expect(d).toContain('L1000 0');
  });
  it('should keep the bend inside the window when the line runs along the side', () => {
    const numbers = edge(390, 664, 24, 50)
      .match(/-?\d+(\.\d+)?/g)
      .map(Number);
    expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0);
  });
});
