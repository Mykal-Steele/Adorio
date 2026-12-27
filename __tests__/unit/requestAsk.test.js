import { describe, expect, it } from 'bun:test';

import { asks, press, says, start } from '../../concepts/request/ask.ts';
import { figures } from '../../concepts/request/figures.ts';
import page from '../../concepts/request/page.ts';
import { projects } from '../../concepts/shared/facts.ts';

const does = (id, ...what) => what.reduce((s, w) => press(id, s, ...[w].flat()), start(id));
const told = (id, ...what) => says(id, does(id, ...what));

describe('sending something through a project yourself', () => {
  it('should be possible in every project, with a real button or slider in the page', () => {
    for (const { id } of projects) {
      expect(asks[id]).toBeDefined();
      const part = page.body.split(`id="${id}"`)[1].split('</section>')[0];
      expect(part).toMatch(/<button|<input type="range"/);
      expect(part).toContain('<output');
    }
  });
  it('should already say what is in the drawing before anything is pressed', () => {
    for (const { id } of projects) {
      const part = page.body.split(`id="${id}"`)[1].split('</section>')[0];
      expect(says(id, start(id)).length).toBeGreaterThan(8);
      expect(part).toContain('<output');
    }
  });

  it('should count a card once however often it is tapped', () => {
    expect(told('nfc-attendance')).toBe('2 taps, 1 check-in.');
    expect(told('nfc-attendance', 'again', 'again')).toBe('4 taps, 1 check-in.');
  });
  it('should send a card the box has never seen to the sign-up code', () => {
    expect(told('nfc-attendance', 'new')).toMatch(/QR code/);
    expect(told('nfc-attendance', 'new', 'again')).toBe('2 taps, 1 check-in.');
  });
  it('should keep both payments when the database adds, and lose one when it is read first', () => {
    expect(told('smartcity-financial', 'add')).toContain('424');
    expect(told('smartcity-financial', 'read')).toContain('324');
    expect(told('smartcity-financial', 'read')).toMatch(/100 is gone/);
  });
  it('should send you to the spare only when the main server is off', () => {
    expect(told('adorio', 'off')).toMatch(/spare/);
    expect(told('adorio', 'on')).not.toMatch(/you got the spare/);
  });
  it('should tell where each piece of the lecture starts, 75 seconds apart', () => {
    expect(told('chronochunk', ['at', 0])).toContain('0:00:00');
    expect(told('chronochunk', ['at', 1])).toContain('0:01:15');
    expect(told('chronochunk', ['at', 48])).toContain('1:00:00');
  });
  it('should start at the piece that holds the answer from 1:39:19', () => {
    const at = start('chronochunk').n;
    const answer = 3600 + 39 * 60 + 19;
    expect(at * 75).toBeLessThanOrEqual(answer);
    expect((at + 1) * 75).toBeGreaterThan(answer);
    expect(told('chronochunk')).toContain('1:39:19');
  });
  it('should give the chance the engine gave each reply', () => {
    for (const [move, share] of [
      ['Qxb4', 41],
      ['f6', 28],
      ['Qh4', 16],
      ['Nf6', 15],
    ])
      expect(told('cognimax', move)).toContain(`${move} ${share}%`);
  });
  it('should let everybody in by a link, one at a time, and start over when it is full', () => {
    let s = start('uniloom');
    const first = s.n;
    s = press('uniloom', s, 'go');
    expect(s.n).toBe(first + 1);
    for (let i = 0; i < 20; i++) {
      s = press('uniloom', s, 'go');
      expect(s.n).toBeLessThanOrEqual(8);
      expect(s.n).toBeGreaterThanOrEqual(first);
    }
  });
  it('should count every visit to a file', () => {
    const n = start('hosting').n;
    expect(told('hosting', 'go', 'go')).toContain(String(n + 2));
  });

  describe('the heart, as the real code does it', () => {
    // The first tap waits 100 ms and leaves. Taps until 300 ms after the answer belong to it
    const taps = (...times) => times.reduce((s, t) => press('social', s, 'go', t), start('social'));
    it('should make one request of quick taps', () => {
      expect(says('social', taps(0, 90, 180, 300))).toBe('4 taps, 1 request.');
    });
    it('should send a new one when you tap again later', () => {
      expect(says('social', taps(0, 100, 2000))).toBe('3 taps, 2 requests.');
    });
    it('should say one tap when it was one', () => {
      expect(says('social', taps(0))).toBe('1 tap, 1 request.');
    });
  });
});

describe('the drawing after a press', () => {
  const states = {
    'nfc-attendance': [['again'], ['new'], Array(30).fill('again')],
    'smartcity-financial': [['add'], ['read']],
    adorio: [['off'], ['on']],
    chronochunk: [[['at', 0]], [['at', 33]], [['at', 99]]],
    'coding-challenges': [['open'], ['quiet']],
    cognimax: [['f6'], ['Qxb4'], ['Qh4'], ['Nf6']],
    uniloom: [['go'], Array(5).fill('go')],
    'create-adorex': [['pnpm'], ['yarn'], ['bun'], ['npm']],
    social: [[['go', 0]], Array.from({ length: 12 }, (_, i) => ['go', i * 90])],
    hosting: [['go'], Array(40).fill('go')],
  };
  it('should cover every project', () => {
    expect(Object.keys(states).sort()).toEqual(projects.map((p) => p.id).sort());
  });
  for (const [w, h] of [
    [340, 170],
    [340, 300],
    [720, 500],
    [1100, 640],
  ])
    it(`should still come in at the top, leave at the bottom and stay inside, ${w} by ${h}`, () => {
      for (const [id, runs] of Object.entries(states))
        for (const run of runs) {
          const { main, extras } = figures[id](w, h, does(id, ...run));
          expect(main[0][1]).toBe(0);
          expect(main.at(-1)[1]).toBe(h);
          for (const [x, y] of main) {
            expect(x).toBeGreaterThanOrEqual(12);
            expect(x).toBeLessThanOrEqual(w - 12);
            expect(y).toBeGreaterThanOrEqual(0);
            expect(y).toBeLessThanOrEqual(h);
          }
          for (const e of extras) expect(e.svg).not.toMatch(/NaN|undefined|Infinity/);
        }
    });
  it('should look different after every kind of press', () => {
    for (const [id, runs] of Object.entries(states)) {
      const seen = runs.map((r) => JSON.stringify(figures[id](720, 500, does(id, ...r))));
      expect(new Set(seen).size).toBe(seen.length);
    }
  });
  it('should go to the main server when it is on and to the spare when it is off', () => {
    const lowest = (s) =>
      figures.adorio(720, 500, does('adorio', s)).main.filter(([x]) => x > 720 * 0.42);
    expect(Math.max(...lowest('on').map(([, y]) => y))).toBeLessThan(250);
    expect(Math.max(...lowest('off').map(([, y]) => y))).toBeGreaterThan(250);
  });
  it('should never wake the machine when nobody comes', () => {
    const { main } = figures['coding-challenges'](720, 500, does('coding-challenges', 'quiet'));
    let was = 0;
    for (const [, y] of main) {
      expect(y).toBeGreaterThanOrEqual(was);
      was = y;
    }
  });
});
