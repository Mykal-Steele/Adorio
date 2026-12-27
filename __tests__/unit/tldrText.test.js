import { describe, expect, it } from 'bun:test';

import { fit, levelAt, parse, read } from '../../concepts/tldr/text.ts';
import { stories } from '../../concepts/tldr/stories.ts';

describe('one text in three lengths', () => {
  const words = parse('*I build*{|,|,} _host_ *and run a site*{.|.|,} on my own.');
  it('should read as a whole sentence at every length', () => {
    expect(read(words, 1)).toBe('I build and run a site.');
    expect(read(words, 2)).toBe('I build, host and run a site.');
    expect(read(words, 3)).toBe('I build, host and run a site, on my own.');
  });
  it('should only ever add words, so nothing in the short one has to go', () => {
    const at = (level) => words.filter((w) => w.level <= level).map((w) => words.indexOf(w));
    for (const i of at(1)) expect(at(2)).toContain(i);
    for (const i of at(2)) expect(at(3)).toContain(i);
  });
});

describe('what the stories say', () => {
  const short = {
    top: 'I’m Oakar Oo and I build backends.',
    'nfc-attendance': 'Tap your card and you’re in class.',
    'smartcity-financial': 'The money part of a city app.',
    adorio: 'I build and run my own site.',
    chronochunk: 'A Discord bot that knew our lectures.',
    'coding-challenges': 'Java practice for first-years.',
    cognimax: 'A chess engine that plays the person.',
    uniloom: 'A work tracker for teams with coding agents.',
    'create-adorex': 'Type one line, get a backend.',
    social: 'A feed for me and my classmates.',
    hosting: 'Upload a file, get a link.',
    contact: 'I’m looking for an internship from June 2027.',
  };
  const middle = {
    top: 'I’m Oakar Oo, a Computer Science student in Bangkok, and I build backends.',
    'nfc-attendance': 'Tap your card on the box, it beeps, and you’re checked in to class.',
    'smartcity-financial': 'The money part of a smart city app: wallets, transfers and top-ups.',
    adorio: 'I build, host and run my own site and the small apps on it.',
    chronochunk:
      'A Discord bot that knew about 183 hours of our lectures and said where in them the answer was.',
    'coding-challenges':
      'Java practice for the first-years I mentored, checked right in the browser.',
    cognimax: 'A chess engine that guesses what you’ll answer and plays the person.',
    uniloom: 'A work tracker for teams that build with coding agents, and two commands set it up.',
    'create-adorex': 'Type one line, get a backend project that’s ready to start.',
    social: 'A feed for me and my classmates, with photos, likes and replies.',
    hosting: 'Upload a file, get a link to it, and see how often it’s opened.',
    contact: 'I’m looking for an internship from June 2027, in backend, infra or DevOps.',
  };
  for (const id of Object.keys(short)) {
    it(`should be right at the two short lengths: ${id}`, () => {
      expect(read(parse(stories[id]), 1)).toBe(short[id]);
      expect(read(parse(stories[id]), 2)).toBe(middle[id]);
    });
  }
  it('should be clean at full length: no double spaces, no dashes, every sentence finished', () => {
    for (const [id, story] of Object.entries(stories)) {
      const all = read(parse(story), 3);
      expect([id, /\s{2}|[*_{}|–—]|\s[.,:]/.test(all)]).toEqual([id, false]);
      expect([id, /[.]$/.test(all)]).toEqual([id, true]);
      expect(all.split(' ').length).toBeGreaterThan(20);
      expect(all.split(' ').length).toBeLessThan(62);
    }
  });
  it('should be straight about the chess engine, the made-up money and his team', () => {
    expect(read(parse(stories.cognimax), 3)).toContain(
      'Given the same time, Stockfish wins at least as fast.',
    );
    expect(read(parse(stories['smartcity-financial']), 3)).toContain('The money in it is made up.');
    expect(read(parse(stories['smartcity-financial']), 3)).toContain('team of three');
  });
});

describe('text that fills the box', () => {
  // Every letter half as wide as the text is high
  const wide = (words) => words.map((w) => w.length * 0.5);
  const lots = 'A feed for me and my classmates with photos likes and replies in it'.split(' ');
  const box = { w: 1300, h: 640 };
  const look = (words, b = box) => fit(wide(words), 0.25, b, 1);
  it('should keep every word inside, in order, with none on top of another', () => {
    for (const words of [lots, lots.slice(0, 3), ['Hello']]) {
      const { size, at } = look(words);
      expect(at.length).toBe(words.length);
      at.forEach(([x, y], i) => {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x + words[i].length * 0.5 * size).toBeLessThanOrEqual(box.w + 0.01);
        expect(y).toBeGreaterThanOrEqual(-0.01);
        expect(y + size).toBeLessThanOrEqual(box.h + 0.01);
        if (!i) return;
        const [px, py] = at[i - 1];
        if (py === y) expect(x).toBeGreaterThan(px + words[i - 1].length * 0.5 * size);
        else expect(y).toBeGreaterThanOrEqual(py + size - 0.01);
      });
    }
  });
  it('should be as big as it can be: a little bigger wouldn’t fit', () => {
    const { size } = look(lots);
    expect(fit(wide(lots), 0.25, { w: box.w / 1.03, h: box.h / 1.03 }, 1).size).toBeLessThan(size);
    const lines = new Set(look(lots).at.map((a) => a[1])).size;
    expect(lines * size).toBeGreaterThan(box.h * 0.6);
  });
  it('should get smaller when there are more words', () => {
    expect(look(lots).size).toBeLessThan(look(lots.slice(0, 5)).size);
  });
  it('should never get bigger than it’s told to', () => {
    expect(fit(wide(['Hi']), 0.25, box, 1, 120).size).toBe(120);
  });
});

describe('the length while you scroll', () => {
  it('should start short, end long and only grow', () => {
    expect(levelAt(0)).toBe(1);
    expect(levelAt(1)).toBe(3);
    let last = 1;
    for (let p = 0; p <= 1; p += 0.01) {
      expect(levelAt(p)).toBeGreaterThanOrEqual(last);
      last = levelAt(p);
    }
  });
  it('should stand still at each of the three lengths, long enough to read', () => {
    const still = (n) => {
      let c = 0;
      for (let p = 0; p <= 1; p += 0.001) if (Math.abs(levelAt(p) - n) < 0.001) c++;
      return c / 1000;
    };
    expect(still(1)).toBeGreaterThan(0.1);
    expect(still(2)).toBeGreaterThan(0.12);
    expect(still(3)).toBeGreaterThan(0.25);
  });
});
