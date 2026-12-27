import { describe, expect, it } from 'bun:test';

import { filled, stops } from '../../concepts/takes/stops.ts';
import { daysUntil, Gather, nextCheck, moves, since, wide } from '../../concepts/takes/time.ts';
import { bands } from '../../concepts/takes/bands.ts';
import page from '../../concepts/takes/page.ts';
import { certificates, jobs, projects, smaller } from '../../concepts/shared/facts.ts';

const at = (iso) => new Date(iso).getTime();

describe('the check that runs every five minutes', () => {
  it('should count down to the next five-minute mark', () => {
    expect(nextCheck(at('2026-12-27T05:00:01Z'))).toBe(299);
    expect(nextCheck(at('2026-12-27T05:04:59Z'))).toBe(1);
    expect(nextCheck(at('2026-12-27T05:32:30Z'))).toBe(150);
  });
  it('should start again at the mark itself', () => {
    expect(nextCheck(at('2026-12-27T05:05:00Z'))).toBe(300);
  });
});

describe('the days until he is free', () => {
  it('should count to 1 June 2027 in Bangkok', () => {
    expect(daysUntil(at('2027-05-31T12:00:00+07:00'))).toBe(1);
    expect(daysUntil(at('2026-12-27T12:00:00+07:00'))).toBe(156);
    expect(daysUntil(at('2027-05-31T23:59:00+07:00'))).toBe(1);
  });
  it('should be nothing once June has come', () => {
    expect(daysUntil(at('2027-06-01T00:00:00+07:00'))).toBe(0);
    expect(daysUntil(at('2027-09-01T00:00:00+07:00'))).toBe(0);
  });
});

describe('likes that wait a tenth of a second', () => {
  it('should send fast clicks as one request', () => {
    const sent = [];
    const likes = new Gather(100, (n) => sent.push(n));
    for (const t of [0, 40, 90, 150, 220]) likes.click(t);
    likes.tick(300);
    expect(sent).toEqual([]);
    likes.tick(320);
    expect(sent).toEqual([5]);
    likes.tick(900);
    expect(sent).toEqual([5]);
  });
  it('should send slow clicks one by one', () => {
    const sent = [];
    const likes = new Gather(100, (n) => sent.push(n));
    likes.click(0);
    likes.tick(100);
    likes.click(500);
    likes.tick(600);
    expect(sent).toEqual([1, 1]);
  });
});

describe('the two chess engines', () => {
  it('should let Stockfish finish 146 moves while CogniMax thinks about one', () => {
    expect(moves(0)).toEqual({ stockfish: 0, cognimax: 0 });
    expect(moves(30)).toEqual({ stockfish: 1, cognimax: 0 });
    expect(moves(4399).cognimax).toBe(0);
    expect(moves(4400)).toEqual({ stockfish: 146, cognimax: 1 });
  });
  it('should stop there', () => {
    expect(moves(60000)).toEqual({ stockfish: 146, cognimax: 1 });
  });
});

describe('how the page is put together', () => {
  it('should go from the shortest time to the longest', () => {
    const times = bands.map((b) => b.seconds);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(times[0]).toBe(0);
  });
  it('should set longer times in wider letters', () => {
    const widths = bands.map((b) => wide(b.seconds));
    for (let i = 1; i < widths.length; i++) expect(widths[i]).toBeGreaterThanOrEqual(widths[i - 1]);
    // Narrower than this and the letters close up into bars
    expect(widths[0]).toBe(85);
    expect(widths.at(-1)).toBe(150);
  });
  it('should stop at every band, and on a phone at its words first and then at what you can try', () => {
    const laptop = stops(false);
    expect(laptop.map((s) => s.id)).toEqual(['projects', ...bands.map((b) => b.id)]);
    expect(laptop.every((s) => !s.trying)).toBe(true);
    const phone = stops(true);
    expect(phone.slice(0, 2)).toEqual([
      { id: '', band: 0, trying: false },
      { id: 'projects', band: 0, trying: true },
    ]);
    bands.forEach((b, i) =>
      expect(phone.slice(2 + i * 2, 4 + i * 2)).toEqual([
        { id: b.id, band: i + 1, trying: false },
        { id: '', band: i + 1, trying: true },
      ]),
    );
    expect(phone.length).toBe(2 * (bands.length + 1));
  });
  it('should fill a band from left to right between two stops, and never two at once', () => {
    for (const small of [true, false]) {
      const all = stops(small);
      all.forEach((s, k) => {
        expect(filled(small, k, s.band)).toEqual({ here: 1, trying: s.trying ? 1 : 0 });
        if (!k) return;
        const half = filled(small, k - 0.5, s.band);
        expect(s.trying ? half.trying : half.here).toBeCloseTo(0.5, 6);
        for (let b = s.band + 1; b <= bands.length; b++)
          expect(filled(small, k, b)).toEqual({ here: 0, trying: 0 });
      });
    }
  });
  it('should have every project, job and certificate in the page itself, before any script', () => {
    const words = page.body.replace(/&amp;/g, '&');
    for (const { name } of [...smaller, ...jobs, ...certificates]) expect(words).toContain(name);
    for (const { id } of projects) expect(bands.some((b) => b.projects?.includes(id))).toBe(true);
  });
  it('should say how long someone has been here in minutes and seconds', () => {
    expect(since(0)).toBe('0:00');
    expect(since(9400)).toBe('0:09');
    expect(since(64000)).toBe('1:04');
    expect(since(3725000)).toBe('62:05');
  });
});

describe('the words', () => {
  const all = page.body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  it('should keep the unequal time next to the chess engine', () => {
    expect(all).toMatch(/same time.{0,60}Stockfish wins at least as fast/i);
    expect(all).not.toMatch(/faster than Stockfish|beats Stockfish/i);
  });
  it('should talk about the class bot’s search in the past tense', () => {
    expect(all).not.toMatch(/It searches|searches all/);
  });
  it('should not say that nobody can spend the same money twice', () => {
    expect(all).not.toMatch(/double.?spend|below zero|spend the same money/i);
  });
});
