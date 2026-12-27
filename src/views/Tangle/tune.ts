// The note of every wire, and the sound of a plucked string at exactly that pitch.

const WHITE = [0, 2, 4, 5, 7, 9, 11];
// C3, counted in semitones the way MIDI does. A4 is 69.
const LOWEST = 48;

// The wires are the white keys of a piano. The longest one is on top and sounds the lowest.
export const hertz = (row: number) =>
  440 * 2 ** ((LOWEST + Math.floor(row / 7) * 12 + WHITE[row % 7] - 69) / 12);

// Karplus-Strong: a burst of noise going round a short loop sounds like a string. A loop is a
// whole number of samples long, which is never quite the right note, so `speed` says how much
// faster or slower it has to be played to be in tune.
export function string(hz: number, sampleRate: number) {
  // Mixing in the sample before makes the string lose its brightness as it rings. A short, high
  // string goes round so often that it needs much less of that.
  const mix = Math.min(0.5, Math.max(0.03, 65 / hz));
  // It also makes the loop that much longer
  const loop = Math.round(sampleRate / hz - mix);
  const speed = (hz * (loop + mix)) / sampleRate;
  // Low strings ring longer than high ones
  const long = Math.min(2.8, Math.max(2, 2.8 * (130.8 / hz) ** 0.35));
  const data = new Float32Array(Math.round(sampleRate * long));

  // Softer than plain noise, and always the same, so a wire sounds alike every time
  const burst = new Float32Array(loop);
  let seed = loop;
  let last = 0;
  let middle = 0;
  for (let i = 0; i < loop; i++) {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    last += (seed / 0x3fffffff - 1 - last) * 0.6;
    burst[i] = last;
    middle += last / loop;
  }
  // Plucked at a fifth of its length, like a guitar
  const at = Math.max(1, Math.round(loop / 5));
  let most = 0;
  for (let i = 0; i < loop; i++) {
    data[i] = burst[i] - middle - (burst[(i + loop - at) % loop] - middle) * 0.7;
    most = Math.max(most, Math.abs(data[i]));
  }
  for (let i = 0; i < loop; i++) data[i] *= 0.9 / most;

  // Every time round it loses a little, so that it's a thousand times softer at the end
  const keep = 0.001 ** (1 / (hz * long));
  for (let i = loop; i < data.length; i++)
    data[i] = (data[i - loop] * (1 - mix) + (i > loop ? data[i - loop - 1] : 0) * mix) * keep;
  const tail = Math.round(sampleRate * 0.15);
  for (let i = 0; i < tail; i++) data[data.length - 1 - i] *= i / tail;
  return { data, speed };
}
