import type { Tools } from './rooms/room';

export type Noise = Parameters<Tools['beep']>[0] | 'land' | 'winch' | 'horn';

// Small sounds made on the spot. Nothing plays before the first press, because browsers
// don't allow it and nobody asked.
export function createSound() {
  let ctx: AudioContext | null = null;
  let out: GainNode;
  let hiss: AudioBuffer;
  let on = true;

  const start = () => {
    if (ctx) return;
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0.5;
    out.connect(ctx.destination);
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  };
  const tone = (
    f: number,
    at: number,
    long: number,
    loud: number,
    kind: OscillatorType,
    till = f,
  ) => {
    const t = ctx!.currentTime + at;
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.type = kind;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(till, t + long);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + long + 0.02);
  };
  const noise = (f: number, long: number, loud: number) => {
    const t = ctx!.currentTime;
    const s = ctx!.createBufferSource();
    const b = ctx!.createBiquadFilter();
    const g = ctx!.createGain();
    s.buffer = hiss;
    b.type = 'lowpass';
    b.frequency.value = f;
    g.gain.setValueAtTime(loud, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    s.connect(b).connect(g).connect(out);
    s.start(t);
    s.stop(t + long);
  };

  return {
    wake() {
      start();
      void ctx!.resume();
    },
    get on() {
      return on;
    },
    set(next: boolean) {
      on = next;
    },
    play(kind: Noise, power = 1) {
      if (!ctx || !on || ctx.state !== 'running') return;
      // The notes the real box plays
      if (kind === 'ok') [2000, 3000].forEach((f, i) => tone(f, i * 0.12, 0.1, 0.12, 'square'));
      if (kind === 'new') tone(1500, 0, 0.2, 0.12, 'square');
      if (kind === 'tick') tone(2100, 0, 0.03, 0.12, 'triangle');
      if (kind === 'coin') [1980, 2640].forEach((f, i) => tone(f, i * 0.05, 0.22, 0.14, 'sine'));
      if (kind === 'wake') tone(180, 0, 0.7, 0.14, 'sawtooth', 420);
      if (kind === 'thud') {
        noise(700, 0.12, 0.4);
        tone(150, 0, 0.16, 0.4, 'sine', 60);
      }
      if (kind === 'winch') tone(92, 0, 0.35, 0.05, 'sawtooth', 128);
      if (kind === 'horn')
        for (const f of [233, 294, 349]) tone(f, 0, 0.55, 0.09, 'sawtooth', f * 0.985);
      if (kind === 'land') {
        noise(420, 0.5, 0.9 * power);
        tone(84, 0, 0.6, 0.9 * power, 'sine', 34);
        tone(331, 0.01, 0.9, 0.1 * power, 'triangle', 322);
        tone(517, 0.01, 0.6, 0.05 * power, 'triangle', 509);
      }
    },
    end() {
      void ctx?.close();
      ctx = null;
    },
  };
}
export type Sound = ReturnType<typeof createSound>;
