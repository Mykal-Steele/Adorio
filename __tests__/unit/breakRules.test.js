import { describe, expect, test } from 'bun:test';
import {
  createReader,
  createRunner,
  farewell,
  noDamage,
  readDamage,
  route,
  sendTwo,
  serving,
  winner,
} from '../../src/views/Break/rules';

describe('which host serves the site', () => {
  test('the main host serves while its cable is whole', () => {
    expect(serving({ main: true, spare: true })).toBe('main');
    expect(serving({ main: true, spare: false })).toBe('main');
  });
  test('the spare takes over when the main cable is cut', () => {
    expect(serving({ main: false, spare: true })).toBe('spare');
  });
  test('nothing serves when both cables are cut', () => {
    expect(serving({ main: false, spare: false })).toBeNull();
  });
});

describe('the switch, when somebody moves it by hand', () => {
  const both = { main: true, spare: true };
  test('it sends everyone where it was moved to', () => {
    expect(route(both, 'spare')).toBe('spare');
    expect(route(both, null)).toBe('main');
  });
  test('it never leaves anyone at a host that is down', () => {
    expect(route({ main: true, spare: false }, 'spare')).toBe('main');
    expect(route({ main: false, spare: true }, 'main')).toBe('spare');
    expect(route({ main: false, spare: false }, 'main')).toBeNull();
  });
});

describe('two payments from one wallet at the same moment', () => {
  test('when each one reads the balance first, one payment is lost', () => {
    expect(sendTwo(100, 10, false)).toEqual({ after: 90, wrongBy: 10 });
  });
  test('when the database does the subtracting, both count', () => {
    expect(sendTwo(100, 10, true)).toEqual({ after: 80, wrongBy: 0 });
  });
  test('a wallet that cannot pay for both sends nothing', () => {
    expect(sendTwo(10, 10, true)).toBeNull();
    expect(sendTwo(10, 10, false)).toBeNull();
  });
});

describe('the check-in box', () => {
  test('a card counts once, however often it is tapped', () => {
    const reader = createReader(['student']);
    expect(reader.tap('student')).toBe('in');
    expect(reader.tap('student')).toBe('already');
    expect(reader.tap('student')).toBe('already');
    expect(reader.here()).toBe(1);
  });
  test('a strange card gets a way to sign up, and counts on its next tap', () => {
    const reader = createReader(['student']);
    expect(reader.tap('stranger')).toBe('new');
    expect(reader.here()).toBe(0);
    expect(reader.tap('stranger')).toBe('in');
    expect(reader.here()).toBe(1);
  });
  test('without a network it refuses and counts nobody', () => {
    const reader = createReader(['student']);
    reader.network(false);
    expect(reader.tap('student')).toBe('offline');
    expect(reader.tap('stranger')).toBe('offline');
    expect(reader.here()).toBe(0);
    reader.network(true);
    expect(reader.tap('student')).toBe('in');
    expect(reader.tap('stranger')).toBe('new');
  });
});

describe('the code runner', () => {
  test('it turns itself off after 30 minutes without a run', () => {
    const runner = createRunner();
    runner.run();
    runner.pass(29);
    expect(runner.awake()).toBe(true);
    runner.pass(1);
    expect(runner.awake()).toBe(false);
  });
  test('a run starts the 30 minutes again', () => {
    const runner = createRunner();
    runner.run();
    runner.pass(20);
    runner.run();
    runner.pass(20);
    expect(runner.awake()).toBe(true);
  });
  test('it only costs money while it is awake', () => {
    const runner = createRunner();
    runner.run();
    runner.pass(600);
    expect(runner.cost()).toBeCloseTo(0.11, 5);
  });
  test('held awake for a month it costs $60, used or not', () => {
    const runner = createRunner();
    runner.hold(true);
    runner.pass(30 * 24 * 60);
    expect(runner.awake()).toBe(true);
    expect(runner.cost()).toBeCloseTo(60, 5);
    runner.hold(false);
    runner.pass(30);
    expect(runner.awake()).toBe(false);
  });
});

describe('a month of letting the runner sleep', () => {
  test('about 27 hours of class work comes to about $6', () => {
    const runner = createRunner();
    for (let i = 0; i < 54; i++) {
      runner.run();
      runner.pass(24 * 60);
    }
    expect(runner.cost()).toBeCloseTo(5.94, 5);
  });
});

describe('the chess race', () => {
  test('CogniMax only looks faster while it gets more time to think', () => {
    expect(winner(false)).toBe('cognimax');
    expect(winner(true)).not.toBe('cognimax');
  });
});

describe('what the site says at the end', () => {
  test('it notices when nothing was broken', () => {
    expect(farewell(noDamage())).toMatch(/didn.t break a single thing/);
  });
  test('taking the whole site down is mentioned before anything smaller', () => {
    expect(farewell({ ...noDamage(), cuts: 2, down: 1, taps: 5, fake: 10 })).toMatch(
      /took my whole site down/,
    );
  });
  test('money made from nothing is counted in baht', () => {
    expect(farewell({ ...noDamage(), fake: 30 })).toContain('30 baht');
  });
  test('every kind of damage gets its own line', () => {
    const lines = ['down', 'cuts', 'fake', 'awake', 'lol', 'fair', 'taps'].map((kind) =>
      farewell({ ...noDamage(), [kind]: 10 }),
    );
    expect(new Set(lines).size).toBe(lines.length);
  });
});

describe('damage kept between visits', () => {
  test('what was saved comes back', () => {
    const kept = { ...noDamage(), cuts: 2, main: false };
    expect(readDamage(JSON.stringify(kept))).toEqual(kept);
  });
  test('missing or broken storage means nothing is broken', () => {
    expect(readDamage(null)).toEqual(noDamage());
    expect(readDamage('{oops')).toEqual(noDamage());
    expect(readDamage('[]')).toEqual(noDamage());
    expect(readDamage('{"cuts":"many","main":"no"}')).toEqual(noDamage());
  });
});

describe('after fixing everything', () => {
  test('the goodbye does not say nothing was broken', () => {
    expect(farewell({ ...noDamage(), mended: true })).not.toBe(farewell(noDamage()));
    expect(farewell({ ...noDamage(), mended: true })).toContain('fixed');
  });
  test('breaking something again counts more than the fix', () => {
    const cut = { ...noDamage(), cuts: 1 };
    expect(farewell({ ...cut, mended: true })).toBe(farewell(cut));
  });
});
