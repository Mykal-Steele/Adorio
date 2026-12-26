// Every sound is made here when it's needed. There are no sound files.
export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  on = true;

  // Browsers only allow sound after a press or a key
  wake() {
    if (!this.on) return;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    if (typeof AudioContext === 'undefined') return;
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.out = ctx.createGain();
    this.out.gain.value = 0.3;
    this.out.connect(ctx.destination);
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  set(on: boolean) {
    this.on = on;
    if (on) this.wake();
  }

  private burst(
    hz: number,
    q: number,
    gain: number,
    long: number,
    type: BiquadFilterType = 'bandpass',
    after = 0,
  ) {
    const { ctx, out, noise } = this;
    if (!this.on || !ctx || !out || !noise) return;
    const t = ctx.currentTime + after;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const level = ctx.createGain();
    source.buffer = noise;
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = q;
    level.gain.setValueAtTime(gain, t);
    level.gain.exponentialRampToValueAtTime(0.0001, t + long);
    source.connect(filter).connect(level).connect(out);
    source.start(t, Math.random());
    source.stop(t + long);
  }

  private tone(
    from: number,
    to: number,
    gain: number,
    long: number,
    type: OscillatorType = 'sine',
    after = 0,
  ) {
    const { ctx, out } = this;
    if (!this.on || !ctx || !out) return;
    const t = ctx.currentTime + after;
    const osc = ctx.createOscillator();
    const level = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + long);
    level.gain.setValueAtTime(gain, t);
    level.gain.exponentialRampToValueAtTime(0.0001, t + long);
    osc.connect(level).connect(out);
    osc.start(t);
    osc.stop(t + long);
  }

  // The buzzer in the check-in box, with the notes from its own code
  private buzz(hz: number, long: number, after: number) {
    const { ctx, out } = this;
    if (!this.on || !ctx || !out) return;
    const at = ctx.currentTime + after;
    const osc = ctx.createOscillator();
    const level = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = hz;
    level.gain.setValueAtTime(0.09, at);
    level.gain.setValueAtTime(0, at + long);
    osc.connect(level).connect(out);
    osc.start(at);
    osc.stop(at + long + 0.02);
  }
  happy() {
    this.buzz(2000, 0.1, 0);
    this.buzz(3000, 0.1, 0.12);
  }
  strict() {
    this.buzz(800, 0.15, 0);
    this.buzz(800, 0.15, 0.2);
  }
  sad() {
    this.buzz(200, 0.4, 0);
    this.buzz(150, 0.4, 0.45);
  }
  ping() {
    this.buzz(1500, 0.2, 0);
  }

  snip() {
    this.burst(5200, 1.2, 0.3, 0.05);
    this.burst(3600, 3, 0.35, 0.05, 'bandpass', 0.07);
    this.tone(2400, 1800, 0.05, 0.08, 'triangle', 0.07);
  }

  // Hollow plastic sheet landing on wood
  clack(k: number) {
    this.burst(900, 1.6, 0.5 * k, 0.08);
    this.tone(190, 120, 0.3 * k, 0.12);
    this.burst(2600, 2, 0.16 * k, 0.05, 'bandpass', 0.012);
  }

  relay() {
    this.burst(2200, 3, 0.4, 0.03);
    this.burst(1300, 3, 0.3, 0.04, 'bandpass', 0.05);
  }

  servo(i: number) {
    this.tone(210 + i * 22, 330 + i * 26, 0.035, 0.16, 'sawtooth');
  }

  tape() {
    for (let i = 0; i < 16; i++)
      this.burst(1700 + Math.random() * 1500, 1.2, 0.12, 0.04, 'bandpass', i * 0.02);
  }

  tok(k: number) {
    this.burst(1500, 3, 0.22 * k, 0.07);
    this.tone(330, 210, 0.12 * k, 0.08);
  }

  click() {
    this.burst(2600, 2, 0.25, 0.04);
    this.tone(900, 700, 0.06, 0.05, 'triangle');
  }

  tick(k = 1) {
    this.burst(3400, 6, 0.16 * k, 0.03);
  }

  coin() {
    this.tone(2300, 2250, 0.09, 0.3, 'triangle');
    this.tone(3150, 3100, 0.06, 0.24, 'triangle', 0.06);
  }

  stamp() {
    this.tone(120, 48, 0.7, 0.18);
    this.burst(500, 0.8, 0.5, 0.1, 'lowpass');
  }

  slide() {
    this.burst(1100, 0.8, 0.09, 0.2);
  }

  dispose() {
    void this.ctx?.close();
    this.ctx = null;
  }
}
