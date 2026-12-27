import { describe, expect, it } from 'bun:test';
import { Run, R } from '../../src/views/Marble/run';
import { layout } from '../../src/views/Marble/layout';

// The whole run in plain numbers. Every marble has to reach the tray, whatever people press.

const sizes = {
  laptop: { wide: 92, phone: false, gaps: [] },
  phone: { wide: 40, phone: true, gaps: Array(12).fill(34) },
};
const STEP = 1 / 60;

for (const [name, size] of Object.entries(sizes)) {
  const make = () => new Run(layout(size));
  const roll = (run, seconds, each = () => {}) => {
    for (let t = 0; t < seconds; t += STEP) {
      run.step(STEP);
      each(t);
    }
  };

  describe(`the marble run on a ${name}`, () => {
    it('has no gaps: each piece starts where the one before it ends', () => {
      const { pieces } = layout(size);
      for (const p of Object.values(pieces))
        for (const to of p.leads) {
          const next = pieces[to];
          expect(next, `${p.name} leads to ${to}`).toBeDefined();
          const from = p.at(p.off ?? p.long).at;
          expect(from.distanceTo(next.at(next.from ?? 0).at), `${p.name} to ${to}`).toBeLessThan(
            0.35,
          );
        }
    });

    it('gives an answer to the marble you asked, not to one that rolls past', () => {
      const lands = (run, marble) => {
        let slot = -1;
        run.onto = (_, m) => m === marble && (slot = Math.max(slot, m.slot));
        roll(run, 30);
        return slot;
      };
      const past = make();
      expect(lands(past, past.drop('bot in'))).toBe(-1);
      const asked = make();
      expect(lands(asked, asked.ask())).toBeGreaterThanOrEqual(0);
    });

    it('only goes down, except where something lifts it', () => {
      const { pieces } = layout(size);
      for (const p of Object.values(pieces))
        if (p.kind === 'roll' || p.kind === 'fall')
          for (let s = 0.5; s <= p.long; s += 0.5)
            expect(p.at(s).at.y, `${p.name} at ${s}`).toBeLessThan(p.at(s - 0.5).at.y + 0.001);
    });

    it('brings every marble to the tray', () => {
      const run = make();
      for (let i = 0; i < 25; i++) {
        run.drop();
        roll(run, 1.6);
      }
      roll(run, 150);
      expect(run.arrived).toBe(25);
      expect(run.marbles.filter((m) => !m.rest)).toHaveLength(0);
    }, 20000);

    it('takes between half a minute and two minutes from the name to the tray', () => {
      const run = make();
      const one = run.drop();
      let took = 0;
      roll(run, 150, (t) => {
        if (!one.rest) took = t;
      });
      expect(took).toBeGreaterThan(30);
      expect(took).toBeLessThan(120);
    }, 20000);

    it('never lets two marbles sit inside each other', () => {
      const run = make();
      let nearest = 9;
      for (let i = 0; i < 14; i++) {
        run.drop();
        roll(run, 0.5, () => {
          for (const a of run.marbles)
            for (const b of run.marbles)
              if (a !== b && a.piece === b.piece && !a.rest && !b.rest)
                nearest = Math.min(nearest, Math.abs(a.s - b.s));
        });
      }
      roll(run, 40, () => {
        for (const a of run.marbles)
          for (const b of run.marbles)
            if (a !== b && a.piece === b.piece && a.piece.kind !== 'swing' && !a.rest && !b.rest)
              nearest = Math.min(nearest, Math.abs(a.s - b.s));
      });
      expect(nearest).toBeGreaterThan(R * 1.7);
    }, 20000);

    it('never jumps: a marble moves a little at a time', () => {
      const run = make();
      const one = run.drop();
      let last = one.at.clone();
      let most = 0;
      roll(run, 100, () => {
        most = Math.max(most, one.at.distanceTo(last));
        last = one.at.clone();
      });
      expect(most).toBeLessThan(3.2);
    }, 20000);

    it('lets a card in once, and the same card a second time goes out the side', () => {
      const run = make();
      const [a, b] = run.sendTwice();
      const ways = new Map([
        [a, new Set()],
        [b, new Set()],
      ]);
      roll(run, 25, () => {
        for (const m of [a, b]) ways.get(m).add(m.piece.name);
      });
      expect(ways.get(a).has('checkin in')).toBe(true);
      expect(ways.get(a).has('checkin out')).toBe(false);
      expect(ways.get(b).has('checkin out')).toBe(true);
      expect(ways.get(b).has('checkin in')).toBe(false);
    }, 20000);

    it('takes two payments one after the other', () => {
      const run = make();
      const both = run.payTwice();
      const times = new Map();
      roll(run, 20, (t) => {
        const inside = run.marbles.filter((m) => m.piece.name === 'wallet wheel');
        expect(inside.length).toBeLessThan(2);
        for (const m of both) if (m.piece.name === 'wallet wheel' && !times.has(m)) times.set(m, t);
      });
      expect(times.size).toBe(2);
      const [x, y] = both.map((m) => times.get(m));
      expect(Math.abs(x - y)).toBeGreaterThan(0.4);
    }, 20000);

    it('switches the lift on when a marble lands and off when none came for a while', () => {
      const run = make();
      roll(run, 1);
      expect(run.lift.on).toBe(false);
      run.drop();
      let ran = false;
      roll(run, 90, () => (ran ||= run.lift.on));
      expect(ran).toBe(true);
      expect(run.lift.on).toBe(false);
    }, 20000);

    it('sends marbles to the host you picked', () => {
      const run = make();
      for (const host of [0, 3, 4]) {
        run.setHost(host);
        const m = run.drop();
        const seen = new Set();
        roll(run, 120, () => seen.add(m.piece.name));
        expect([...seen].filter((n) => n.startsWith('site lane'))).toEqual([`site lane ${host}`]);
      }
    }, 40000);
  });
}

describe('room for the words beside the wall', () => {
  const words = Array(12).fill(0);
  it('makes a part longer when its words are longer than the wood, so they never run into the next part', () => {
    words[9] = 70;
    const { stops } = layout({ wide: 92, phone: false, gaps: words });
    expect(stops[9].high).toBeGreaterThanOrEqual(70);
    expect(stops[10].top).toBeCloseTo(stops[9].top + stops[9].high, 5);
  });
  it('leaves the wood as it is when the words are shorter', () => {
    const plain = layout({ wide: 92, phone: false, gaps: [] });
    const { stops } = layout({ wide: 92, phone: false, gaps: Array(12).fill(20) });
    expect(stops.map((s) => s.high)).toEqual(plain.stops.map((s) => s.high));
  });
});
