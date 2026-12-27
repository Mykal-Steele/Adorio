import { describe, expect, it } from 'bun:test';

import { change, drawing, known, words } from '../../concepts/lines/letters.ts';
import {
  bait,
  checks,
  Game,
  hours,
  wall,
  wallet,
  moved,
  worth,
} from '../../concepts/lines/demos.ts';
import { lines, messages, room } from '../../concepts/lines/lines.ts';
import { pictures } from '../../concepts/lines/pictures.ts';
import page from '../../concepts/lines/page.ts';
import { certificates, community, jobs, projects, smaller } from '../../concepts/shared/facts.ts';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio.ts';

const plain = page.body
  .replace(/<script[\s\S]*?<\/script>/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/\s+/g, ' ');
const found = (re) => plain.match(re) ?? [];

describe('letters made of stitches', () => {
  it('should have every sign a keyboard can type into the name field', () => {
    for (const c of 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_. ')
      expect(known(c)).toBe(true);
  });
  it('should never put a stitch outside its row, or two in one place', () => {
    for (let i = 32; i < 127; i++) {
      const c = String.fromCharCode(i);
      if (c === ' ' || !known(c)) continue;
      const p = words(c);
      expect(p.stitches.length).toBeGreaterThan(0);
      for (const [x, y] of p.stitches) {
        expect(x).toBeLessThan(p.w);
        expect(y).toBeLessThan(p.h);
      }
      expect(new Set(p.stitches.map(([x, y]) => `${x},${y}`)).size).toBe(p.stitches.length);
    }
  });
  it('should draw letters that all look different', () => {
    const shapes = new Map();
    for (let i = 33; i < 127; i++) {
      const c = String.fromCharCode(i);
      if (!known(c)) continue;
      const shape = JSON.stringify(words(c).stitches);
      expect(`${c} like ${shapes.get(shape) ?? 'nothing else'}`).toBe(`${c} like nothing else`);
      shapes.set(shape, c);
    }
  });
  it('should sew from left to right, letter by letter', () => {
    const p = words('on');
    const first = words('o').stitches.length;
    const w = words('o').w;
    for (const [x] of p.stitches.slice(0, first)) expect(x).toBeLessThan(w);
    for (const [x] of p.stitches.slice(first)) expect(x).toBeGreaterThan(w);
  });
  it('should refuse a letter it has no stitches for', () => {
    expect(() => words('é')).toThrow();
  });
});

describe('changing a word', () => {
  it('should only touch the stitches that differ', () => {
    const { out, in: sewn } = change(words('= 2;'), words('= 1;'));
    const equals = words('=').stitches.length;
    expect(out.length).toBeLessThan(words('= 2;').stitches.length - equals + 1);
    const after = new Set(words('= 2;').stitches.map(String));
    for (const s of out) after.delete(String(s));
    for (const s of sewn) after.add(String(s));
    expect([...after].sort()).toEqual(words('= 1;').stitches.map(String).sort());
  });
  it('should do nothing when the word stays the same', () => {
    expect(change(words('lol'), words('lol'))).toEqual({ out: [], in: [] });
  });
  it('should leave dots in a drawing as bare cloth', () => {
    expect(drawing('r.\n.b', { r: 'red', b: 'blue' })).toEqual({
      w: 2,
      h: 2,
      stitches: [
        [0, 0, 'red'],
        [1, 1, 'blue'],
      ],
    });
  });
});

describe('what each line does', () => {
  it('should take both payments off the balance now, and lose one the way it was before', () => {
    expect(wallet('now', 500, [100, 50])).toEqual({ left: 350, lost: 0 });
    expect(wallet('before', 500, [100, 50])).toEqual({ left: 450, lost: 100 });
  });
  it('should move to the spare after two failed checks in a row, and back after two good ones', () => {
    const run = checks([1, 1, 0, 1, 1, 0, 0, 1, 1, 1], 2);
    expect(run.map((c) => c.spare)).toEqual([0, 0, 0, 0, 0, 0, 1, 1, 0, 0].map(Boolean));
  });
  it('should move at every single failed check when the number is 1', () => {
    const run = checks([1, 1, 0, 1, 1, 0, 0, 1, 1, 1], 1);
    expect(run.map((c) => c.spare)).toEqual([0, 0, 1, 1, 0, 1, 1, 1, 0, 0].map(Boolean));
  });
  it('should add up the four replies to the number the engine wrote down', () => {
    expect(worth(bait.replies)).toBeCloseTo(0.876, 3);
  });
  it('should keep every post in its column when more arrive', () => {
    expect(wall(6, 'now')).toEqual([
      [1, 3, 5],
      [2, 4, 6],
    ]);
    expect(moved(6, 10, 'now')).toEqual([]);
    expect(wall(6, 'before')).toEqual([
      [1, 2, 3],
      [4, 5, 6],
    ]);
    expect(moved(6, 10, 'before')).toEqual([4, 5]);
  });
  it('should turn 6 dollars at 22 cents an hour into 27 hours', () => {
    expect(hours(6, 0.22)).toBe(27);
  });
});

describe('the bot’s number game', () => {
  it('should say what the bot says, and count down from ten tries', () => {
    const game = new Game(100, 42);
    expect(game.guess(30)).toEqual({ says: 'nah that aint it', hint: 'higher', tries: 9 });
    expect(game.guess(80)).toEqual({ says: 'nah that aint it', hint: 'lower', tries: 8 });
    expect(game.guess(42)).toEqual({ says: 'YOOO U GOT IT!!', tries: 8, done: true });
  });
  it('should end after ten wrong guesses', () => {
    const game = new Game(100, 42);
    for (let i = 1; i < 10; i++) game.guess(i);
    expect(game.guess(10)).toEqual({ says: 'rip game over', tries: 0, done: true });
  });
  it('should not count a guess after the end, or one that is no number', () => {
    const game = new Game(100, 42);
    expect(game.guess(NaN)).toBeNull();
    expect(game.guess(0)).toBeNull();
    expect(game.guess(101)).toBeNull();
    game.guess(42);
    expect(game.guess(42)).toBeNull();
  });
});

describe('everything fits on the cloth', () => {
  const all = [
    ...lines.flatMap((l) => [l.rows, ...(l.choices ?? []).map((c) => c.rows ?? [])]).flat(),
    ...messages.flatMap((m) => m.rows.map((text) => ({ text }))),
  ];
  it('should have stitches for every letter', () => {
    for (const { text } of all) for (const c of text) expect(`${c} ${known(c)}`).toBe(`${c} true`);
  });
  it('should keep every line of a project large enough to read on a small phone', () => {
    // 360 px wide with 20 px on each side: a stitch under 3 px turns letters into dust
    for (const { text } of lines.flatMap((l) => l.rows)) {
      expect(`${text} ${(320 / words(text).w).toFixed(1) >= 3.4}`).toBe(`${text} true`);
    }
    expect(room).toBeGreaterThanOrEqual(Math.max(...all.map(({ text }) => words(text).w)));
  });
});

describe('what is only printed', () => {
  const spots = (stitches) => stitches.map(([x, y]) => `${x},${y}`);
  it('should show the hours the machine was off, so a month always has 720', () => {
    const [needed, always] = pictures['coding-challenges'];
    expect(new Set(spots([...needed.stitches, ...needed.blank])).size).toBe(720);
    expect(needed.stitches.length).toBe(27);
    expect(always.stitches.length).toBe(720);
  });
  it('should show where the next four posts go, on the same spots they then get', () => {
    const [six, ten] = pictures.social;
    expect(spots([...six.stitches, ...six.blank]).sort()).toEqual(spots(ten.stitches).sort());
  });
});

describe('a whole portfolio', () => {
  it('should have one line for each of the ten projects, in the page before any script', () => {
    expect(lines.map((l) => l.id).sort()).toEqual(projects.map((p) => p.id).sort());
    for (const l of lines) {
      expect(plain).toContain(l.name);
      for (const r of l.rows) expect(plain).toContain(r.text);
    }
  });
  it('should name every smaller project, job, group, certificate and skill', () => {
    for (const { name } of [...smaller, ...jobs, ...community, ...certificates])
      expect(plain).toContain(name);
    expect(portfolioData.skills.length).toBe(27);
    for (const s of portfolioData.skills) expect(plain).toContain(s.name);
  });
  it('should say who he is and how to reach him before the projects start', () => {
    const top = plain.slice(0, plain.indexOf(lines[0].rows[0].text));
    for (const word of [
      'Oakar Oo',
      'backend',
      'KMUTT',
      'Bangkok',
      'Issa Compass',
      'June 2027',
      'Resume',
      'me@oakar.dev',
    ])
      expect(top).toContain(word);
  });
  it('should have his full name as ordinary text on the first screen, not only sewn', () => {
    const [, first] = page.body.match(/<section class="first"[^>]*>([\s\S]*?)<\/section>/);
    expect(first.replace(/<h1[\s\S]*?<\/h1>/, '')).toContain('Oakar Oo');
  });
  it('should give every skill its own letter', () => {
    const skills = page.body.slice(
      page.body.indexOf('id="skills"'),
      page.body.indexOf('id="certificates"'),
    );
    expect(skills.match(/class="sew"/g).length).toBe(27);
  });
  it('should end with every way to reach him', () => {
    const end = page.body.slice(page.body.indexOf('id="contact"'));
    for (const link of [
      'mailto:me@oakar.dev',
      'https://oakar.dev/resume',
      'https://github.com/Mykal-Steele',
      'linkedin.com/in/oakaroo',
      'https://concepts.oakar.dev',
    ])
      expect(end).toContain(link);
  });
  it('should link only to parts that exist', () => {
    for (const [, id] of page.body.matchAll(/href="#([\w-]+)"/g))
      expect(page.body).toContain(`id="${id}"`);
  });
});

describe('the words', () => {
  it('should leave nothing unfinished in the text', () => {
    expect(found(/undefined|NaN|\[object|null/g)).toEqual([]);
  });
  it('should have no long dashes', () => {
    expect(found(/.{0,20}[—–].{0,20}/g)).toEqual([]);
  });
  it('should keep the unequal time next to the chess engine', () => {
    expect(plain).toMatch(/same time.{0,60}Stockfish wins at least as fast/i);
    expect(found(/faster than Stockfish|beats Stockfish/gi)).toEqual([]);
  });
  it('should talk about the class bot’s course search in the past tense', () => {
    expect(found(/It searches|it answers from our/gi)).toEqual([]);
  });
  it('should not say that nobody can spend the same money twice', () => {
    expect(found(/double.?spend|below zero|spend the same money/gi)).toEqual([]);
  });
  it('should say he is one of the three on the wallet, and where a changed line is not one of his', () => {
    expect(found(/I led the three/g)).toEqual([]);
    expect(plain).toContain('team of three');
    expect(plain).toContain('If it were 1');
  });
  it('should never tell the visitor to click, or comment on them', () => {
    expect(found(/click here|scroll down|scroll to|you clicked|you again/gi)).toEqual([]);
  });
});
