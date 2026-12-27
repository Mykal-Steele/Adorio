import { describe, expect, it } from 'bun:test';
import { hertz, string } from '../../src/views/Tangle/tune.ts';

// A piano in equal temperament with A4 at 440 Hz. The wires are its white keys from C3 up.
const WHITE = [0, 2, 4, 5, 7, 9, 11];
const key = (i) => 440 * 2 ** ((48 + Math.floor(i / 7) * 12 + WHITE[i % 7] - 69) / 12);
const cents = (a, b) => 1200 * Math.log2(a / b);

// The pitch you'd hear: how long the sound takes to repeat, over many turns so it's exact
function heard(data, sampleRate, near) {
  const from = Math.round(sampleRate * 0.05);
  const size = 4096;
  const like = (lag) => {
    let sum = 0;
    let a = 0;
    let b = 0;
    const whole = Math.floor(lag);
    const part = lag - whole;
    for (let i = from; i < from + size; i++) {
      const y = data[i + whole] * (1 - part) + data[i + whole + 1] * part;
      sum += data[i] * y;
      a += data[i] * data[i];
      b += y * y;
    }
    return sum / Math.sqrt(a * b);
  };
  const turns = 12;
  let best = [0, 0];
  for (let off = -60; off <= 60; off += 1) {
    const hz = near * 2 ** (off / 1200);
    const score = like((sampleRate / hz) * turns);
    if (score > best[0]) best = [score, hz];
  }
  return best[1];
}

describe('the notes of the wires', () => {
  it('are the white keys of a piano, one for each wire, the top one lowest', () => {
    for (let i = 0; i < 27; i++) expect(Math.abs(cents(hertz(i), key(i)))).toBeLessThan(0.01);
    expect(hertz(0)).toBeCloseTo(130.81, 1);
    expect(hertz(12)).toBeCloseTo(440, 3);
  });

  for (const rate of [44100, 48000])
    it(`sound in tune at ${rate} samples a second`, () => {
      const off = [];
      for (let i = 0; i < 27; i++) {
        const made = string(hertz(i), rate);
        const pitch = heard(made.data, rate, hertz(i) / made.speed) * made.speed;
        off.push([i, Math.round(cents(pitch, hertz(i)))]);
      }
      expect(off.filter(([, by]) => Math.abs(by) > 4)).toEqual([]);
    });

  it('ring for a while and then stop, the high ones too, without a click at the end', () => {
    for (const i of [0, 13, 26]) {
      const { data } = string(hertz(i), 48000);
      const loud = (from, to) => {
        let sum = 0;
        for (let n = Math.round(from * 48000); n < to * 48000; n++) sum += data[n] ** 2;
        return Math.sqrt(sum / ((to - from) * 48000));
      };
      expect(loud(0.4, 0.5)).toBeGreaterThan(loud(0, 0.1) * 0.05);
      expect(loud(1.2, 1.3)).toBeLessThan(loud(0, 0.1) * 0.5);
      expect(Math.abs(data.at(-1))).toBeLessThan(0.002);
      expect(Math.max(...data.map(Math.abs))).toBeLessThanOrEqual(1);
    }
  });
});
