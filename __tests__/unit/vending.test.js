import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio';
import { FullList } from '../../src/views/Vending/FullList.tsx';
import { goods, cans, goodByCode } from '../../src/views/Vending/goods';
import { certificates, community, jobs, projects, smaller } from '../../src/views/facts/facts.ts';
import { boardAfter, game } from '../../src/views/Vending/chess';
import { bangkokClock, skyAt } from '../../src/views/Vending/hour';
import { jagged, liftAt, tearTo } from '../../src/views/Vending/tear';
import {
  checks,
  moved,
  oddNumbers,
  onePlace,
  walletSteps,
  rebalanced,
  winRates,
} from '../../src/views/Vending/demos';

describe('what the machine sells', () => {
  it('should have every project from the portfolio on a shelf', () => {
    const sold = goods.map((g) => g.id);
    for (const project of portfolioData.projects) expect(sold).toContain(project.id);
  });

  it('should have every skill on exactly one can', () => {
    const onCans = cans.flatMap((can) => can.skills.map((s) => s.name)).sort();
    expect(onCans).toEqual(portfolioData.skills.map((s) => s.name).sort());
  });

  it('should give each thing its own code on a four by four keypad', () => {
    const codes = [...goods, ...cans].map((g) => g.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) expect(code).toMatch(/^[A-D][1-4]$/);
    expect(goodByCode('A3').id).toBe('nfc-attendance');
    expect(goodByCode('E9')).toBeUndefined();
  });

  it('should only show pictures that exist, each with words for people who cannot see it', () => {
    for (const good of goods) {
      for (const card of good.inside) {
        if (card.src) expect(existsSync(`public${card.src}`)).toBe(true);
        expect(card.alt.length).toBeGreaterThan(15);
        expect(card.text.length).toBeGreaterThan(20);
      }
    }
  });

  it('should say how the engines compare on time next to the CogniMax result', () => {
    const words = goods
      .find((g) => g.id === 'cognimax')
      .inside.map((c) => c.text)
      .join(' ');
    expect(words).toContain('4.4 seconds');
    expect(words).toContain('30 ms');
    expect(words).toContain('at least as fast');
  });

  it('should only get stuck on the game that was never finished', () => {
    expect(goods.filter((g) => g.stuck).map((g) => g.id)).toEqual(['mistbound']);
  });
});

const folder = new URL('../../src/views/Vending/', import.meta.url);
const read = (name) =>
  readFileSync(new URL(name, folder), 'utf8').replace(/^\s*(\/\/.*|\{?\/\*.*\*\/\}?)$/gm, '');
const source = readdirSync(folder)
  .filter((name) => /\.tsx?$/.test(name))
  .map(read)
  .join('\n');

describe('the full list', () => {
  const list = renderToStaticMarkup(createElement(FullList, { shown: true, show: () => {} }));
  const has = (words) => list.includes(renderToStaticMarkup(words));

  it('should show every project, job, community and certificate, with what it is', () => {
    for (const { name, text } of [...projects, ...smaller, ...jobs, ...community, ...certificates])
      expect([name, has(name) && has(text)]).toEqual([name, true]);
    expect(projects.length + smaller.length).toBe(
      portfolioData.projects.length + portfolioData.otherProjects.length,
    );
    expect(certificates).toHaveLength(portfolioData.certificates.length);
  });

  it('should show every skill', () => {
    for (const { name } of portfolioData.skills) expect([name, has(name)]).toEqual([name, true]);
  });

  it('should have the resume one press away from anywhere', () => {
    expect(read('Vending.tsx')).toContain('href="/resume"');
  });
});

describe('how it talks', () => {
  it('should say what he built and led on the wallet first', () => {
    const wallet = goods.find((g) => g.id === 'smartcity-financial');
    expect(wallet.what).toMatch(/I led the team of three/);
    expect(wallet.what).toMatch(/top-ups/);
    expect(wallet.inside[0].drawn).toBe('payments');
    expect(wallet.inside.map((c) => c.text + c.alt).join(' ')).not.toMatch(/is lost|get lost|gone/);
  });

  it('should use plain words, with no part played for the visitor', () => {
    for (const words of [
      /sounds round'/,
      /ate your money/i,
      /handle with care/i,
      /stick it back/i,
      /there you go/i,
      /nobody sees/i,
      /happy beeps/i,
      /how to cook/i,
      /check the back of things/i,
      /May contain/,
      /biscuits/i,
      /now the honest part/i,
      /not sure\?/i,
    ])
      expect([words.source, words.test(source)]).toEqual([words.source, false]);
  });

  it('should use no dash as punctuation', () => {
    expect(JSON.stringify([goods, cans.map((c) => c.name)])).not.toMatch(/[\u2013\u2014]| - /);
  });
});

describe('what the buttons and links are called', () => {
  it('should never call a link the same thing as tearing a packet open', () => {
    for (const link of goods.flatMap((g) => g.links)) expect(link.label).not.toMatch(/^Open/);
  });

  it('should say in the first words that the check-in box came second', () => {
    expect(goodByCode('A3').what).toMatch(/2nd|second/);
  });

  it('should tell the story of the spare in the first words about Adorio', () => {
    expect(goodByCode('A1').what).toMatch(/spare/);
  });
});

describe('the feed that kept shuffling', () => {
  it('should fill the first column before the second, the way the browser balanced it', () => {
    expect([0, 1, 2, 3].map((i) => rebalanced(i, 4).column)).toEqual([0, 0, 1, 1]);
  });

  it('should move posts you can already see when a page is added', () => {
    expect(moved(rebalanced, 4, 8)).toBeGreaterThan(0);
    expect(moved(rebalanced, 8, 12)).toBeGreaterThan(0);
  });

  it('should leave every post where it is once each one has its own place', () => {
    expect(moved(onePlace, 4, 8)).toBe(0);
    expect(moved(onePlace, 8, 12)).toBe(0);
  });
});

describe('what the wallet card shows', () => {
  it('should top up by QR code, send to a friend, then pay for the metro', () => {
    expect(walletSteps(100)).toEqual([
      { does: 'top up', amount: 50, balance: 150 },
      { does: 'send', amount: -20, balance: 130 },
      { does: 'metro', amount: -30, balance: 100 },
    ]);
  });

  it('should have a balance that is always the one before it plus the amount', () => {
    let before = 340;
    for (const { amount, balance } of walletSteps(before)) {
      expect(balance).toBe(before + amount);
      before = balance;
    }
  });
});

describe('the small problem you can run', () => {
  it('should fail only the test that ends on an odd number until line 3 is fixed', () => {
    expect(checks(oddNumbers(false)).map((c) => c.passed)).toEqual([true, false, true]);
    expect(checks(oddNumbers(true)).map((c) => c.passed)).toEqual([true, true, true]);
  });
});

describe('the honest chart', () => {
  it('should show what the report shows, both engines near 100% at eight ratings', () => {
    expect(winRates.map((r) => r.rating)).toEqual([600, 800, 1000, 1200, 1400, 1600, 1800, 2000]);
    expect(winRates.map((r) => r.stockfish)).toEqual([99, 97, 100, 100, 97, 100, 98, 95]);
    expect(winRates.map((r) => r.cognimax)).toEqual([100, 100, 99, 100, 99, 100, 100, 100]);
  });
});

describe('the chess game in the packet', () => {
  it('should start from the normal opening position', () => {
    const start = boardAfter(0);
    expect(start.size).toBe(32);
    expect(start.get('e1')).toBe('K');
    expect(start.get('d8')).toBe('q');
  });

  it('should always move a piece of the side whose turn it is', () => {
    game.moves.forEach((move, i) => {
      const piece = boardAfter(i).get(move.from);
      expect(piece).toBeDefined();
      expect(piece === piece.toUpperCase()).toBe(i % 2 === 0);
    });
  });

  it('should never take a piece of its own', () => {
    game.moves.forEach((move, i) => {
      const board = boardAfter(i);
      const taken = board.get(move.to);
      if (!taken) return;
      expect(taken === taken.toUpperCase()).not.toBe(i % 2 === 0);
    });
  });

  it('should end on move 11 with the queen on e8 next to the black king', () => {
    expect(Math.ceil(game.moves.length / 2)).toBe(11);
    const end = boardAfter(game.moves.length);
    expect(end.get('e8')).toBe('Q');
    expect(end.get('d8')).toBe('k');
    expect(end.get('d6')).toBe('N');
  });
});

describe('the sky over the machine', () => {
  it('should read the time in Bangkok, seven hours ahead of UTC all year', () => {
    expect(bangkokClock(new Date('2026-12-27T17:05:00Z'))).toEqual({ hour: 0, minute: 5 });
    expect(bangkokClock(new Date('2026-07-01T05:30:00Z'))).toEqual({ hour: 12, minute: 30 });
  });

  it('should be dark at midnight and bright at noon', () => {
    expect(skyAt(0).day).toBe(0);
    expect(skyAt(12).day).toBe(1);
    expect(skyAt(0).lamp).toBeGreaterThan(skyAt(12).lamp);
  });

  it('should look cool in the morning and warm in the evening', () => {
    const morning = skyAt(7);
    const evening = skyAt(18);
    expect(morning.air[2]).toBeGreaterThan(morning.air[0]);
    expect(evening.air[0]).toBeGreaterThan(evening.air[2]);
  });

  it('should have no jump at midnight or anywhere else', () => {
    for (let h = 0; h < 24; h += 0.1) {
      const a = skyAt(h);
      const b = skyAt((h + 0.1) % 24);
      expect(Math.abs(a.day - b.day)).toBeLessThan(0.12);
      expect(Math.abs(a.lamp - b.lamp)).toBeLessThan(0.12);
    }
  });
});

describe('tearing a packet open', () => {
  it('should follow the finger across the packet and never go backwards', () => {
    expect(tearTo(0, 0.4)).toBeCloseTo(0.4, 5);
    expect(tearTo(0.4, 0.2)).toBeCloseTo(0.4, 5);
    expect(tearTo(0.9, 1.4)).toBe(1);
  });

  it('should lift only the part that is already torn', () => {
    expect(liftAt(0.8, 0.5)).toBe(0);
    expect(liftAt(0.1, 0.5)).toBeGreaterThan(liftAt(0.4, 0.5));
  });

  it('should tear along a rough line that is the same every time', () => {
    const line = Array.from({ length: 27 }, (_, i) => jagged(i));
    expect(line).toEqual(Array.from({ length: 27 }, (_, i) => jagged(i)));
    expect(new Set(line).size).toBeGreaterThan(10);
    for (const y of line) expect(Math.abs(y)).toBeLessThanOrEqual(1);
  });
});
