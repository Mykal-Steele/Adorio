import { describe, expect, it } from 'bun:test';
import { carried, Push, resist, WEIGHT, target, turning } from '../../src/views/Vending/hand.ts';
import wheel from './wheelEvents.json';
import { busy, dice, finger, pushes, roll } from './wheelStreams.js';

// Plays a list of [ms since the last event, delta] into a page that takes `turning` ms per page, and
// gives back the pages it turned and how far the page was pulled along the way
function play(events, { turning = 600, push = new Push(), rest = 1200 } = {}) {
  const turns = [];
  const pulled = [];
  let now = 1000;
  let busy = 0;
  let kept = 0;
  const go = (way) => {
    turns.push(way);
    busy = now + turning;
  };
  const wait = (ms) => {
    for (let left = ms; left > 0; left -= 16) {
      const dt = Math.min(16, left);
      now += dt;
      if (busy && now >= busy) {
        busy = 0;
        if (kept) go(kept);
        kept = 0;
      }
      if (!busy) {
        push.ease(now, dt / 1000);
        pulled.push(push.at);
      }
    }
  };
  for (const [ms, d, notch] of events) {
    wait(ms);
    const way = push.read(now, d, busy > 0, notch === true);
    if (way && busy) kept = way;
    else if (way) go(way);
    if (!busy) pulled.push(push.at);
  }
  wait(rest);
  return { turns, pulled, most: Math.max(0, ...pulled.map(Math.abs)), end: push.at };
}
const notches = (n, wait, d = 120) => Array.from({ length: n }, () => [wait, d, true]);
// The same push by 300 different hands, on a quick page and on a busy one
function hands(make) {
  const out = [];
  for (let seed = 1; seed <= 300; seed++)
    for (const slow of [false, true]) {
      const r = dice(seed);
      const events = make(r);
      out.push(play(slow ? busy(events, r) : events));
    }
  return out;
}
const pages = (runs) => [...new Set(runs.map((r) => r.turns.length))].sort();

describe('one push on a trackpad', () => {
  it('turns one page when it is hard, however long it rolls on', () =>
    expect(pages(hands(pushes.hard))).toEqual([1]));
  it('turns one page when it is gentle', () => expect(pages(hands(pushes.gentle))).toEqual([1]));
  it('turns at most one page when it is slight', () =>
    expect(Math.max(...pages(hands(pushes.slight)))).toBeLessThanOrEqual(1));
  it('turns one page when it is slow and keeps going', () => {
    const slow = () => Array.from({ length: 60 }, () => [16, 4]);
    expect(play(slow()).turns).toEqual([1]);
  });
  it('turns back the same way', () => {
    const back = (r) => pushes.hard(r).map(([ms, d]) => [ms, -d]);
    for (const { turns } of hands(back)) expect(turns).toEqual([-1]);
  });
  it('turns one page with a small slip the other way as the finger lifts', () => {
    const slip = (r) => [...finger(150, [0.3, 3, 3], r), [16, -3], [16, -2], ...roll(3)];
    expect(pages(hands(slip))).toEqual([1]);
  });
  it('turns one page when the page stands still for a third of a second meanwhile', () => {
    const e = [...finger(130, [0.5, 4, 4], dice(1)), ...roll(4)];
    for (let at = 9; at < 60; at += 3) {
      const late = e.slice(at, at + 20);
      const sum = late.reduce((a, [, d]) => a + d, 0);
      const { turns } = play([...e.slice(0, at), [late.length * 16.7, sum], ...e.slice(at + 20)]);
      expect(turns).toEqual([1]);
    }
  });
});

// Recorded from Chromium on Linux with rig/pad: a finger that moves so many millimetres
describe('a real trackpad', () => {
  const linux = () => new Push(WEIGHT.linux);
  const of = (name) =>
    play(
      wheel[name].map(([ms, d]) => [ms, d]),
      { push: linux() },
    );
  it('gives a little under 1.5 mm, more under 3 mm, and turns no page', () => {
    const [tiny, slight] = [of('tiny'), of('slight')];
    expect([...tiny.turns, ...slight.turns]).toEqual([]);
    expect(tiny.most).toBeGreaterThan(0.1);
    expect(slight.most).toBeGreaterThan(tiny.most * 1.5);
  });
  it('turns one page for a gentle, a hard and a slow one', () => {
    for (const name of ['gentle', 'hard', 'slow']) expect(of(name).turns).toEqual([1]);
  });
  it('turns the page for a crawl too, without hurry', () =>
    expect([1, 2]).toContain(of('crawl').turns.length));
  it('needs 4 to 8 mm, slow or quick', () => {
    for (const name of ['gentle', 'slow', 'crawl']) {
      const push = linux();
      let [now, px] = [0, 0];
      for (const [ms, d] of wheel[name]) {
        px += d;
        if (push.read((now += ms), d)) break;
      }
      expect(px / 50.4).toBeGreaterThan(4);
      expect(px / 50.4).toBeLessThan(8);
    }
  });
  it('turns one page for one notch of a mouse and for a quick spin', () => {
    for (const name of ['notch', 'spin'])
      expect(
        play(
          wheel[name].map(([ms, d, w]) => [ms, d, w % 120 === 0]),
          { push: linux() },
        ).turns,
      ).toEqual([1]);
  });
});

describe('a push that is not enough', () => {
  const short = Array.from({ length: 10 }, () => [16, 12]);
  it('moves the page a little, and it settles back', () => {
    const { turns, most, end } = play(short);
    expect(turns).toEqual([]);
    expect(most).toBeGreaterThan(0.2);
    expect(end).toBe(0);
  });
  it('settles softly, never in a jump', () => {
    const { pulled } = play(short);
    const drops = pulled.slice(1).map((p, i) => pulled[i] - p);
    expect(Math.max(...drops)).toBeLessThan(0.12);
  });
  it('stays where it is while the hand is still on it', () => {
    const { pulled } = play([...short, [120, 1]], { rest: 0 });
    expect(pulled.at(-1)).toBeGreaterThan(0.3);
  });
  it('is not lost when the next push comes right after', () => {
    expect(play([...short, [200, 6], ...short, ...short]).turns).toEqual([1]);
  });
  it('weighs the same when a busy page gets several events as one', () => {
    const [one, two] = [new Push(), new Push()];
    for (let i = 1; i <= 9; i++) one.read(i * 16, 8);
    two.read(16, 8);
    two.read(5 * 16, 32);
    two.read(9 * 16, 32);
    expect(two.at).toBeCloseTo(one.at, 6);
  });
});

describe('the wheel of a mouse', () => {
  it('turns a page with one notch', () => expect(play(notches(1, 500)).turns).toEqual([1]));
  it('turns one page when it is spun quickly', () =>
    expect(play(notches(6, 45)).turns).toEqual([1]));
  it('turns a page for each slow notch', () =>
    expect(play(notches(4, 900)).turns).toEqual([1, 1, 1, 1]));
  it('keeps going while the hand keeps turning, one page after the other', () => {
    const { turns } = play(notches(40, 100), { rest: 0 });
    expect(turns.length).toBeGreaterThanOrEqual(3);
    expect(turns.length).toBeLessThanOrEqual(7);
  });
});

describe('the next push', () => {
  const r = dice(7);
  const hard = () => pushes.hard(r);
  it('counts after a rest', () =>
    expect(play([...hard(), [500, 2], ...hard()]).turns).toEqual([1, 1]));
  it('counts while the last one still rolls', () => {
    for (let seed = 1; seed < 200; seed++) {
      const q = dice(seed);
      const e = [...pushes.hard(q).slice(0, 50), ...pushes.hard(q)];
      expect(play(e).turns).toEqual([1, 1]);
    }
  });
  it('waits for the page to land, and three quick ones are not lost or doubled', () => {
    const quick = () => pushes.hard(r).slice(0, 14);
    const { turns } = play([...quick(), [160, 2], ...quick(), [160, 2], ...quick()]);
    expect(turns.length).toBeGreaterThanOrEqual(2);
    expect(turns.length).toBeLessThanOrEqual(3);
  });
  it('the other way counts at once', () => {
    const back = hard().map(([ms, d]) => [ms, -d]);
    expect(play([...hard().slice(0, 30), ...back]).turns).toEqual([1, -1]);
  });
  it('goes on page by page under a finger that never lifts', () => {
    const { turns } = play(finger(4000, [0.6, 0.6, 0.6], r), { rest: 0 });
    expect(turns.length).toBeGreaterThanOrEqual(3);
    expect(turns.length).toBeLessThanOrEqual(6);
  });
});

describe('the roll after the fingers lift, on the way up through the reading', () => {
  const swipe = (sizes) => {
    const push = new Push();
    let now = 1000;
    for (const s of sizes) push.follow((now += 14), -s);
    return { push, now };
  };
  it('has the speed the hand had, once no more events come', () => {
    const { push, now } = swipe([28, 28, 28, 28, 28, 28, 28, 28]);
    expect(push.left(now + 60)).toBeCloseTo(-2, 1);
  });
  it('is not there while events still come, so a computer that sends its own roll gets no second one', () => {
    const { push, now } = swipe([28, 28, 28, 28, 28, 28]);
    expect(push.left(now + 20)).toBe(0);
  });
  it('is not there when the fingers came to a stop before they lifted', () => {
    const { push, now } = swipe([28, 28, 28, 20, 12, 7, 4, 2, 1, 1, 1, 1]);
    expect(push.left(now + 60)).toBe(0);
  });
  it('is not there for a push that has done its work', () => {
    const { push, now } = swipe([28, 28, 28, 28, 28, 28]);
    push.spend();
    expect(push.left(now + 60)).toBe(0);
  });
});

describe('what the pull looks like', () => {
  it('follows the hand at first and gets heavier', () => {
    const [a, b, c, d] = [0, 0.25, 0.75, 1].map(resist);
    expect(a).toBe(0);
    expect(b - a).toBeGreaterThan((d - c) * 2);
    expect(d).toBe(1);
    expect(resist(-0.5)).toBe(-resist(0.5));
  });
  it('a turn starts from there, never goes back and lands without a jolt', () => {
    const at = Array.from({ length: 101 }, (_, i) => turning(i / 100));
    expect(at[0]).toBe(0);
    expect(at[100]).toBeCloseTo(1, 9);
    for (let i = 1; i <= 100; i++) expect(at[i]).toBeGreaterThan(at[i - 1]);
    expect(at[100] - at[99]).toBeLessThan(0.001);
  });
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

describe('where a finger wanted to go when it lets go', () => {
  // The last way is longer, a whole window to where the reading starts
  const stops = [0, 365, 730, 1394];
  it('on to the next stop, also when it was slow and short of halfway', () => {
    expect(carried(730, 830, stops)).toBe(1394);
    expect(carried(0, 60, stops)).toBe(365);
  });
  it('and back the same way', () => {
    expect(carried(1394, 1300, stops)).toBe(730);
    expect(carried(365, 200, stops)).toBe(0);
  });
  it('nowhere after a touch that hardly moved the page', () => {
    expect(carried(365, 365, stops)).toBe(null);
    expect(carried(365, 385, stops)).toBe(null);
    expect(carried(365, 350, stops)).toBe(null);
  });
  it('to the nearest stop ahead when it was pulled past one', () => {
    expect(carried(0, 700, stops)).toBe(730);
    expect(carried(0, 390, stops)).toBe(365);
  });
  it('leaves free reading alone', () => {
    expect(carried(2000, 2300, stops)).toBe(null);
    expect(carried(2000, 1700, stops)).toBe(null);
    expect(carried(1394, 1600, stops)).toBe(null);
  });
  it('stops at the top of the reading part on the way up', () =>
    expect(carried(1500, 1340, stops)).toBe(1394));
});
