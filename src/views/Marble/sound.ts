export type Noise = 'tock' | 'knock' | 'yes' | 'no' | 'coin';

// Two octaves and a half of a scale where any two notes sound fine together
const SCALE = [0, 2, 4, 7, 9];
const pitch = (i: number) => 392 * 2 ** ((SCALE[i % 5] + 12 * Math.floor(i / 5) - 12) / 12);

// Wood on wood, made on the spot. It's off until somebody turns it on.
export function createSound() {
  let ctx: AudioContext | null = null;
  let out: GainNode;
  let on = false;
  let last = 0;

  const tone = (
    f: number,
    at: number,
    long: number,
    loud: number,
    kind: OscillatorType = 'sine',
  ) => {
    const t = ctx!.currentTime + at;
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.type = kind;
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + long + 0.02);
  };
  const ready = () => !!ctx && on && ctx.state === 'running';

  return {
    set(next: boolean) {
      on = next;
      if (!next) return;
      if (!ctx) {
        ctx = new AudioContext();
        out = ctx.createGain();
        out.gain.value = 0.5;
        out.connect(ctx.destination);
      }
      void ctx.resume();
    },
    // A wooden bar has one long tone and a short one two octaves up
    note(i: number) {
      if (!ready()) return;
      const f = pitch(i % 15);
      tone(f, 0, 0.55, 0.3);
      tone(f * 3.98, 0, 0.09, 0.12);
    },
    play(kind: Noise) {
      if (!ready()) return;
      const now = ctx!.currentTime;
      if (kind === 'tock' || kind === 'knock') {
        if (now - last < 0.045) return;
        last = now;
        const f = (kind === 'knock' ? 620 : 380) * (0.94 + Math.random() * 0.12);
        tone(f, 0, 0.07, kind === 'knock' ? 0.16 : 0.09, 'triangle');
        tone(f * 2.7, 0, 0.025, 0.05);
      }
      // The notes the real box plays
      if (kind === 'yes') [2000, 3000].forEach((f, i) => tone(f, i * 0.12, 0.1, 0.05, 'square'));
      if (kind === 'no') [1500, 1500].forEach((f, i) => tone(f, i * 0.14, 0.08, 0.05, 'square'));
      if (kind === 'coin') [1980, 2640].forEach((f, i) => tone(f, i * 0.05, 0.22, 0.12));
    },
    end() {
      void ctx?.close();
      ctx = null;
    },
  };
}
export type Sound = ReturnType<typeof createSound>;
