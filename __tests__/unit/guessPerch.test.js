import { describe, expect, it } from 'bun:test';
import { ground, seat } from '../../src/views/Guess/perch.ts';

// Tops are heights above the line the letters stand on, one for each strip of the letter
const h = { x: 0, w: 50, tops: [70, 70, 50, 50, 50] };
const a = { x: 50, w: 50, tops: [40, 50, 50, 50, 50] };
const t = { x: 100, w: 30, tops: [50, 65, 50] };
const word = [h, a, t];

describe('standing on letters', () => {
  it('stands higher on the tall part of an h than on an a', () => {
    expect(ground(word, 10, 8).top).toBe(70);
    expect(ground(word, 75, 8).top).toBe(50);
  });
  it('rests on the highest thing under its feet', () => {
    expect(ground(word, 40, 60).top).toBe(70);
  });
  it('knows which letters carry it', () => {
    expect(ground(word, 50, 20).on).toEqual([0, 1]);
    expect(ground(word, 75, 20).on).toEqual([1]);
  });
  it('finds nothing next to the word', () => {
    expect(ground(word, 400, 20)).toEqual({ top: 0, on: [] });
  });
});

describe('choosing a seat', () => {
  it('takes the letter closest to where it is', () => {
    expect(seat(word, 500, null, 20)).toBe(115);
    expect(seat(word, -90, null, 20)).toBe(25);
  });
  it('keeps out of the way of the hand', () => {
    expect(seat(word, 500, 118, 50)).toBe(25);
  });
  it('still sits down when the hand is over the whole word', () => {
    expect(word.map((l) => l.x + l.w / 2)).toContain(seat(word, 60, 60, 900));
  });
});
