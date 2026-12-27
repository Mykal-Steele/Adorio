import { describe, expect, test } from 'bun:test';
import {
  createReader,
  createRunner,
  farewell,
  noDamage,
  outOf,
  pulled,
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

describe('a loose cable next to the boxes', () => {
  const boxes = [
    { x0: -5, x1: -3, z0: 1, z1: 2 },
    { x0: -1, x1: 1, z0: 1, z1: 2 },
  ];
  const inside = ([x, z]) =>
    boxes.some((b) => x > b.x0 + 1e-6 && x < b.x1 - 1e-6 && z > b.z0 && z < b.z1 - 1e-6);
  test('stays where it is when nothing is in the way', () => {
    expect(outOf(boxes, 0, 3, 0.1)).toEqual([0, 3]);
    expect(outOf(boxes, -2, 1.5, 0.1)).toEqual([-2, 1.5]);
  });
  test('comes out at the front, with room for its own thickness', () => {
    const [x, z] = outOf(boxes, 0, 1.9, 0.1);
    expect(x).toBe(0);
    expect(z).toBeCloseTo(2.1);
  });
  test('comes out at the side when that is closer', () => {
    const [x, z] = outOf(boxes, 0.95, 1.4, 0.1);
    expect(x).toBeCloseTo(1.1);
    expect(z).toBe(1.4);
  });
  test('never ends up in a box or behind it', () => {
    for (let x = -5; x <= 1; x += 0.13)
      for (let z = 1.01; z < 2; z += 0.07) {
        const out = outOf(boxes, x, z, 0.1);
        expect(inside(out)).toBe(false);
        expect(out[1]).toBeGreaterThanOrEqual(1);
      }
  });
});

describe('pulling at a cable', () => {
  const a = { x: 0, z: 0, long: 2 };
  const b = { x: 3, z: 0, long: 2 };
  test('goes with the hand while it’s long enough', () => {
    expect(pulled(a, b, 1.5, 1)).toEqual({ x: 1.5, z: 1, snap: false });
  });
  test('gets tight, but holds, when the hand goes a little too far', () => {
    const { x, z, snap } = pulled(a, b, 1.5, 1.7);
    expect(snap).toBe(false);
    expect(Math.hypot(x, z)).toBeLessThanOrEqual(2.02);
    expect(Math.hypot(x - 3, z)).toBeLessThanOrEqual(2.02);
    expect(z).toBeGreaterThan(1);
  });
  test('snaps when the hand keeps going', () => {
    expect(pulled(a, b, 1.5, 4).snap).toBe(true);
    expect(pulled(a, b, -2, 0).snap).toBe(true);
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
