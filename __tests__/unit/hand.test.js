import { describe, expect, it } from 'bun:test';
import { Reader, target } from '../../concepts/shared/hand.ts';

// Feeds a list of [ms since the last event, delta] and counts the steps
const steps = (events, reader = new Reader()) => {
  let now = 1000;
  return events.map(([wait, d]) => reader.read((now += wait), d)).filter(Boolean);
};
const pad = (first, keep = 0.92, wait = 16) => {
  const out = [];
  for (let d = first; Math.abs(d) >= 1; d *= keep) out.push([wait, Math.round(d)]);
  return out;
};
const notches = (n, wait, d = 120) => Array.from({ length: n }, () => [wait, d]);

describe('what a hand on the wheel means', () => {
  it('one notch is one step', () => expect(steps(notches(1, 500))).toEqual([1]));
  it('one notch up is one step back', () => expect(steps(notches(1, 500, -120))).toEqual([-1]));
  it('a quick turn of the wheel is still one step', () =>
    expect(steps(notches(5, 50))).toEqual([1]));
  it('a flick on a trackpad is one step, however hard', () => {
    for (const first of [40, 140, 400]) expect(steps(pad(first))).toEqual([1]);
  });
  it('a second flick counts, also while the first one still rolls', () => {
    expect(steps([...pad(140).slice(0, 26), ...pad(160)])).toEqual([1, 1]);
  });
  it('a flick back counts at once', () => {
    expect(steps([...pad(140).slice(0, 12), ...pad(-140)])).toEqual([1, -1]);
  });
  it('a hand that keeps turning keeps going, at a pace you can follow', () => {
    const got = steps(notches(30, 100)).length;
    expect(got).toBeGreaterThanOrEqual(4);
    expect(got).toBeLessThanOrEqual(6);
  });
  it('slow single notches are one step each', () =>
    expect(steps(notches(4, 450))).toEqual([1, 1, 1, 1]));
  it('a touch by accident does nothing', () =>
    expect(
      steps([
        [500, 3],
        [16, 4],
        [16, 2],
      ]),
    ).toEqual([]));
  it('a slow small push adds up to a step', () =>
    expect(steps(Array.from({ length: 14 }, () => [16, 5]))).toEqual([1]));
});

describe('where a step goes', () => {
  const stops = [0, 500, 1000, 1500];
  it('to the next stop from a stop', () => expect(target(500, stops, 1)).toBe(1000));
  it('to the one before', () => expect(target(500, stops, -1)).toBe(0));
  it('from between two stops to the one in that direction', () => {
    expect(target(700, stops, 1)).toBe(1000);
    expect(target(700, stops, -1)).toBe(500);
  });
  it('nowhere past the ends, so the page scrolls on by itself', () => {
    expect(target(1500, stops, 1)).toBe(null);
    expect(target(0, stops, -1)).toBe(null);
    expect(target(2600, stops, 1)).toBe(null);
  });
  it('a pixel off still counts as on the stop', () => expect(target(501, stops, 1)).toBe(1000));
});
