import { describe, expect, it } from 'bun:test';
import { Mind } from '../../src/views/Guess/mind.ts';

// The words of the first screen, roughly where they stand
const words = [
  { id: 'box', x: 40, y: 200, w: 520, h: 80 },
  { id: 'wallet', x: 130, y: 320, w: 640, h: 80 },
  { id: 'coding', x: 40, y: 440, w: 660, h: 80 },
  { id: 'chrono', x: 220, y: 560, w: 480, h: 80 },
  { id: 'cogni', x: 90, y: 680, w: 380, h: 80 },
  { id: 'hi', x: 1300, y: 20, w: 80, h: 40 },
];
const middle = (t) => ({ x: t.x + t.w / 2, y: t.y + t.h / 2 });

// A hand reaching for something: slow, fast, slow (the usual minimum-jerk curve)
let clock = 1000;
function reach(mind, from, to, ms, stopAt = 1) {
  const guesses = [];
  for (let t = 0; t <= ms * stopAt; t += 16) {
    const u = t / ms;
    const s = 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5;
    mind.hand(from.x + (to.x - from.x) * s, from.y + (to.y - from.y) * s, clock + t);
    guesses.push(mind.guess(clock + t));
  }
  clock += ms + 900;
  return guesses;
}

describe('guessing from the way a mouse moves', () => {
  it('is right by the time most reaches are two thirds done', () => {
    let right = 0;
    let all = 0;
    for (const from of words)
      for (const to of words) {
        if (from === to) continue;
        const mind = new Mind();
        mind.look(words);
        const far = Math.hypot(middle(to).x - middle(from).x, middle(to).y - middle(from).y);
        const guesses = reach(mind, middle(from), middle(to), 260 + far * 0.55, 0.66);
        all++;
        if (guesses.at(-1) === to.id) right++;
      }
    expect(right / all).toBeGreaterThan(0.8);
  });

  it('is still right most of the time when the hand curves and shakes', () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
    let right = 0;
    let all = 0;
    for (let round = 0; round < 10; round++)
      for (const from of words)
        for (const to of words) {
          if (from === to) continue;
          const mind = new Mind();
          mind.look(words);
          const a = {
            x: from.x + from.w * (0.5 + random() * 0.8),
            y: middle(from).y + random() * 40,
          };
          const b = { x: to.x + to.w * (0.5 + random() * 0.8), y: middle(to).y + random() * 40 };
          const bow = random() * 0.16;
          const ms = 300 + Math.hypot(b.x - a.x, b.y - a.y) * (0.5 + random() * 0.4);
          for (let t = 0; t <= ms * 0.7; t += 16) {
            const u = t / ms;
            const s = 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5;
            const side = Math.sin(Math.PI * s) * bow;
            const x = a.x + (b.x - a.x) * s - (b.y - a.y) * side + random() * 2;
            const y = a.y + (b.y - a.y) * s + (b.x - a.x) * side + random() * 2;
            mind.hand(Math.round(x), Math.round(y), clock + t);
            mind.guess(clock + t);
          }
          all++;
          if (mind.guess(clock + ms * 0.7) === to.id) right++;
          clock += 3000;
        }
    expect(right / all).toBeGreaterThan(0.7);
  });

  it('is there before the mouse is', () => {
    const mind = new Mind();
    mind.look(words);
    const guesses = reach(mind, middle(words[0]), middle(words[4]), 600);
    const first = guesses.indexOf('cogni') * 16;
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(420);
  });

  it('keeps its guess while the mouse lies still', () => {
    const mind = new Mind();
    mind.look(words);
    reach(mind, middle(words[4]), middle(words[1]), 500);
    const seen = new Set();
    for (let i = 0; i < 60; i++) seen.add(mind.guess(clock + i * 16));
    expect([...seen]).toEqual(['wallet']);
  });

  it('can be fooled by a fake', () => {
    const mind = new Mind();
    mind.look(words);
    const guesses = reach(mind, middle(words[0]), middle(words[4]), 600, 0.7);
    expect(guesses.at(-1)).toBe('cogni');
  });

  it('never guesses something that is not there', () => {
    const mind = new Mind();
    expect(mind.guess(0)).toBe(null);
    mind.look(words);
    reach(mind, middle(words[0]), middle(words[4]), 600);
    mind.look(words.slice(0, 2));
    expect(['box', 'wallet']).toContain(mind.guess(clock));
  });
});

describe('guessing without a mouse', () => {
  it('starts with the first one', () => {
    const mind = new Mind();
    mind.look(words);
    expect(mind.guess(0)).toBe('box');
  });

  it('expects something new after a word was opened', () => {
    const mind = new Mind();
    mind.look(words);
    mind.took('box');
    expect(mind.guess(0)).toBe('wallet');
  });

  it('leans towards the one that most people come for', () => {
    const mind = new Mind();
    const end = [
      { id: 'mail', x: 40, y: 400, w: 500, h: 80, likely: true },
      { id: 'resume', x: 40, y: 520, w: 80, h: 40 },
    ];
    mind.look(end);
    mind.took('mail');
    mind.took('docker');
    expect(mind.guess(0)).toBe('mail');
  });

  it('learns from somebody who works from the bottom up', () => {
    const mind = new Mind();
    mind.look(words.slice(0, 5));
    mind.took('cogni');
    mind.took('chrono');
    mind.took('coding');
    expect(mind.guess(0)).toBe('wallet');
  });
});

describe('keeping score', () => {
  it('counts a word it was on before the hand came', () => {
    const mind = new Mind();
    mind.look(words);
    reach(mind, middle(words[0]), middle(words[4]), 600, 0.7);
    mind.reached('cogni', clock);
    mind.took('cogni');
    expect(mind.score).toEqual({ his: 1, yours: 0 });
  });

  it('gives you the point when it was somewhere else', () => {
    const mind = new Mind();
    mind.look(words);
    reach(mind, middle(words[0]), middle(words[4]), 600, 0.7);
    mind.reached('hi', clock);
    mind.took('hi');
    expect(mind.score).toEqual({ his: 0, yours: 1 });
  });

  it('gives itself nothing for a guess at the last moment', () => {
    const mind = new Mind();
    mind.look(words);
    reach(mind, middle(words[0]), middle(words[1]), 500);
    expect(mind.guess(clock)).toBe('wallet');
    const { x, y } = middle(words[4]);
    for (let t = 0; t <= 60; t += 10) {
      mind.hand(x, y - 60 + t, clock + t);
      mind.guess(clock + t);
    }
    expect(mind.guess(clock + 60)).toBe('cogni');
    mind.reached('cogni', clock + 60);
    mind.took('cogni');
    expect(mind.score).toEqual({ his: 0, yours: 1 });
  });

  it('says how early it was', () => {
    const mind = new Mind();
    mind.look(words);
    mind.landed('box', 5000);
    mind.reached('box', 5340);
    mind.took('box');
    expect(mind.early).toBe(340);
  });
});

describe('on the way to the board', () => {
  const board = { id: 'board', x: 900, y: 100, w: 500, h: 500, shy: true };
  const from = { x: 200, y: 720 };
  it('knows the hand is going there before it arrives', () => {
    const mind = new Mind();
    mind.look([...words, board]);
    reach(mind, from, middle(board), 700, 0.6);
    expect(mind.bound('board')).toBe(true);
  });
  it('does not think so when the hand goes to a word', () => {
    for (const to of words.slice(0, 5)) {
      const mind = new Mind();
      mind.look([...words, board]);
      reach(mind, from, middle(to), 500, 0.6);
      expect(mind.bound('board')).toBe(false);
    }
  });
});

describe('a slow hand that points at the board', () => {
  const board = { id: 'board', x: 900, y: 100, w: 500, h: 500, shy: true };
  const go = (dx, dy) => {
    const mind = new Mind();
    mind.look([...words, board]);
    for (let i = 0; i <= 12; i++) mind.hand(300 + dx * i, 700 + dy * i, clock + i * 16);
    const now = clock + 12 * 16;
    clock += 2000;
    return [mind.toward('board', now), mind.toward('board', now + 400)];
  };
  it('counts while it moves that way, over whatever it crosses', () => {
    expect(go(5, -2)).toEqual([true, false]);
  });
  it('does not count when it goes up, down or away', () => {
    expect(go(0, -5)[0]).toBe(false);
    expect(go(1, 4)[0]).toBe(false);
    expect(go(-5, -1)[0]).toBe(false);
  });
});

describe('telling a hand that crosses from one that stays', () => {
  it('is moving in the middle of a reach and not after it', () => {
    const mind = new Mind();
    mind.look(words);
    const began = clock;
    reach(mind, { x: 300, y: 720 }, { x: 300, y: 240 }, 500, 0.5);
    expect(mind.moving(began + 250)).toBe(true);
    expect(mind.moving(began + 400)).toBe(false);
    reach(mind, { x: 300, y: 720 }, { x: 300, y: 240 }, 500);
    expect(mind.moving(clock - 900)).toBe(false);
  });
});
