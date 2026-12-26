export type Noise = 'big' | 'small' | 'ok' | 'new' | 'coin' | 'tick' | 'wake' | 'sleep';

// Small sounds made on the spot. Nothing plays before the first press.
export function createSound() {
  let ctx: AudioContext | null = null;
  let out: GainNode;
  let on = true;

  const tone = (
    f: number,
    at: number,
    long: number,
    loud: number,
    kind: OscillatorType,
    to = f,
  ) => {
    const t = ctx!.currentTime + at;
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.type = kind;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + long + 0.02);
  };

  return {
    wake() {
      if (!ctx) {
        ctx = new AudioContext();
        out = ctx.createGain();
        out.gain.value = 0.5;
        out.connect(ctx.destination);
      }
      void ctx.resume();
    },
    set(next: boolean) {
      on = next;
    },
    play(kind: Noise) {
      if (!ctx || !on || ctx.state !== 'running') return;
      // The two circles have a note each, a fifth apart
      if (kind === 'big') tone(196, 0, 0.34, 0.4, 'sine', 185);
      if (kind === 'small') tone(294, 0, 0.26, 0.34, 'sine', 284);
      // The notes the real box plays
      if (kind === 'ok') [2000, 3000].forEach((f, i) => tone(f, i * 0.12, 0.1, 0.1, 'square'));
      if (kind === 'new') tone(1500, 0, 0.2, 0.1, 'square');
      if (kind === 'coin') [1980, 2640].forEach((f, i) => tone(f, i * 0.05, 0.22, 0.12, 'sine'));
      if (kind === 'tick') tone(1700, 0, 0.03, 0.08, 'triangle');
      if (kind === 'wake') tone(220, 0, 0.45, 0.2, 'sine', 440);
      if (kind === 'sleep') tone(330, 0, 0.8, 0.2, 'sine', 165);
    },
    end() {
      void ctx?.close();
      ctx = null;
    },
  };
}
export type Sound = ReturnType<typeof createSound>;
