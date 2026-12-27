import { describe, expect, it } from 'bun:test';
import {
  asked,
  checks,
  dots,
  foreseen,
  lean,
  machines,
  odds,
  queued,
  wallet,
  LANES,
} from '../../src/views/Guess/toys.ts';

const at = (...times) => times.map((t) => ({ x: 0, y: 0, t }));

describe('paying when the database does the maths', () => {
  it('takes ten off for every payment, however fast they come', () => {
    expect(queued(at(1, 1, 1.05), 9).balance).toBe(70);
  });
  it('lands them one after the other', () => {
    const taps = at(1, 1);
    const seen = [];
    for (let t = 1; t < 4; t += 0.02) seen.push(queued(taps, t).balance);
    expect([...new Set(seen)]).toEqual([100, 90, 80]);
  });
  it('never goes below nothing', () => {
    expect(queued(at(...Array(14).fill(1)), 60).balance).toBe(0);
  });
});

describe('the wallet', () => {
  const left = (...times) => times.map((t) => ({ x: 200, y: 500, t }));
  const right = (...times) => times.map((t) => ({ x: 600, y: 500, t }));
  it('starts with 120 baht', () => {
    expect(wallet([], 3).balance).toBe(120);
  });
  it('gets 100 more from the code on the left, once it has been scanned', () => {
    expect(wallet(left(1), 1.1).balance).toBe(120);
    expect(wallet(left(1), 3).balance).toBe(220);
  });
  it('pays 25 for the metro on the right', () => {
    expect(wallet(right(1), 3).balance).toBe(95);
    expect(wallet([...left(1), ...right(2)], 5).balance).toBe(195);
  });
  it('never pays more than there is', () => {
    expect(wallet(right(1, 2, 3, 4, 5, 6), 9).balance).toBe(20);
    expect(wallet(right(1, 2, 3, 4, 5, 6), 9).short).toBe(true);
    expect(wallet(right(1), 9).short).toBe(false);
  });
});

describe('the program that checks the servers', () => {
  it('stays in while every check passes', () => {
    expect(checks([], 6).state).toBe('in');
  });
  it('forgives one miss and is out after two', () => {
    const seen = [];
    for (let t = 0; t < 8; t += 0.05) {
      const { results, state } = checks(at(1), t);
      const misses = results.filter((ok) => !ok).length;
      seen.push([misses, state]);
    }
    expect(seen.filter(([misses]) => misses === 1).every(([, state]) => state === 'in')).toBe(true);
    expect(seen.filter(([misses]) => misses >= 2).every(([, state]) => state === 'out')).toBe(true);
  });
  it('is back after two passes', () => {
    expect(checks(at(1, 5), 20).state).toBe('back');
  });
});

describe('odd numbers up to 10', () => {
  it('passes with the five odd ones, in any order', () => {
    expect(odds([9, 1, 3, 7, 5]).passed).toBe(true);
    expect(odds([9, 1, 3, 7]).passed).toBe(false);
  });
  it('does not take an even one', () => {
    const { picked, passed } = odds([1, 3, 4, 5, 7, 9]);
    expect(picked.has(4)).toBe(false);
    expect(passed).toBe(true);
  });
});

describe('one miss and it’s over', () => {
  const lane = (i, t) => ({ x: LANES[i], y: 600, t });
  // Plays along until `n` dots are hit
  const play = (n) => {
    const taps = [{ x: 0, y: 0, t: 1 }];
    for (let k = 0; k < n; k++) {
      const next = dots(taps, taps.at(-1).t).notes.find((note) => !note.hit);
      taps.push(lane(next.lane, next.at));
    }
    return taps;
  };
  it('counts every dot that was hit in time', () => {
    const taps = play(6);
    expect(dots(taps, taps.at(-1).t + 0.05)).toMatchObject({ score: 6, over: false });
  });
  it('is over as soon as one gets past', () => {
    const taps = play(3);
    expect(dots(taps, taps.at(-1).t + 5)).toMatchObject({ score: 3, over: true });
  });
  it('is over after a wrong lane', () => {
    const taps = play(2);
    const next = dots(taps, taps.at(-1).t).notes.find((note) => !note.hit);
    taps.push(lane((next.lane + 3) % LANES.length, next.at));
    expect(dots(taps, next.at + 0.01)).toMatchObject({ score: 2, over: true });
  });
  it('starts again with the next press', () => {
    const taps = play(3);
    const later = taps.at(-1).t + 6;
    taps.push({ x: 0, y: 0, t: later });
    expect(dots(taps, later + 0.1)).toMatchObject({ score: 0, over: false });
  });
});

describe('leaning towards what you pick', () => {
  it('starts with the middle one', () => {
    expect(lean([]).best).toBe(1);
  });
  it('changes its mind after two picks of another one', () => {
    expect(lean([0]).best).toBe(1);
    expect(lean([0, 0]).best).toBe(0);
  });
});

describe('the engine’s bet before you move', () => {
  it('bets on the middle one first, and is right when you go there', () => {
    expect(foreseen([1])).toEqual([true]);
    expect(foreseen([2])).toEqual([false]);
  });
  it('has learned after two of the same', () => {
    expect(foreseen([0, 0, 0])).toEqual([false, false, true]);
  });
  it('is caught out when you change', () => {
    expect(foreseen([1, 1, 1, 0]).at(-1)).toBe(false);
  });
});

describe('asking the class bot', () => {
  it('has found nothing before anybody asks', () => {
    expect(asked([], 9).far).toBe(0);
  });
  it('brings the same piece forward on every press', () => {
    for (const taps of [at(1), at(1, 3), at(1, 1.1, 1.2, 5)])
      expect(asked(taps, 9)).toEqual({ piece: 'Slide 12', far: 1 });
  });
  it('looks again from the start on a new press', () => {
    expect(asked(at(1, 5), 5).far).toBe(0);
  });
});

describe('two machines', () => {
  it('moves the site to the spare when Azure is pushed over', () => {
    expect(machines([0])).toEqual({ up: [false, true], runs: 1 });
  });
  it('never leaves the site without a machine', () => {
    for (const pushes of [[1], [0, 1], [0, 1, 0, 1], [0, 0, 0], [1, 1, 0]]) {
      const { up, runs } = machines(pushes);
      expect(up[runs]).toBe(true);
    }
  });
  it('stands a fallen one up again and stays where it is', () => {
    expect(machines([0, 0])).toEqual({ up: [true, true], runs: 1 });
  });
});
