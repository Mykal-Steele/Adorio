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

  click() {
    this.burst(2600, 2, 0.25, 0.04);
    this.tone(900, 700, 0.06, 0.05, 'triangle');
  }

  tick() {
    this.burst(3200, 4, 0.12, 0.03);
  }

  motor(long: number) {
    const { ctx, out } = this;
    if (!this.on || !ctx || !out) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const wobble = ctx.createOscillator();
    const depth = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const level = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(52, t);
    osc.frequency.linearRampToValueAtTime(84, t + 0.12);
    osc.frequency.setValueAtTime(84, t + long - 0.12);
    osc.frequency.linearRampToValueAtTime(48, t + long);
    wobble.frequency.value = 17;
    depth.gain.value = 7;
    wobble.connect(depth).connect(osc.frequency);
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    level.gain.setValueAtTime(0.0001, t);
    level.gain.linearRampToValueAtTime(0.16, t + 0.06);
    level.gain.setValueAtTime(0.16, t + long - 0.08);
    level.gain.linearRampToValueAtTime(0.0001, t + long);
    osc.connect(filter).connect(level).connect(out);
    osc.start(t);
    wobble.start(t);
    osc.stop(t + long);
    wobble.stop(t + long);
  }

  tok(k: number) {
    this.burst(1500, 3, 0.22 * k, 0.07);
    this.tone(330, 210, 0.12 * k, 0.08);
  }

  scrape() {
    this.burst(3200, 0.8, 0.05, 0.16);
  }

  thud(k: number) {
    this.tone(130, 46, 0.75 * k, 0.2);
    this.burst(420, 0.8, 0.55 * k, 0.11, 'lowpass');
    this.burst(3800, 1, 0.07 * k, 0.1);
  }

  flap() {
    this.burst(900, 1.5, 0.16, 0.07);
    this.burst(700, 1.5, 0.1, 0.08, 'bandpass', 0.28);
  }

  crinkle() {
    for (let i = 0; i < 7; i++)
      this.burst(
        3500 + Math.random() * 4000,
        2,
        0.035 + Math.random() * 0.04,
        0.03,
        'bandpass',
        i * 0.028 + Math.random() * 0.02,
      );
  }

  tear(long: number) {
    const bits = Math.round(long * 60);
    for (let i = 0; i < bits; i++)
      this.burst(
        2200 + (i / bits) * 3600 + Math.random() * 900,
        1.4,
        0.07 + Math.random() * 0.08,
        0.035,
        'bandpass',
        (i / bits) * long,
      );
  }

  slide() {
    this.burst(2400, 0.7, 0.07, 0.14);
    this.burst(5200, 0.9, 0.03, 0.1, 'bandpass', 0.05);
  }

  // Plastic legs over wet concrete
  drag() {
    for (let i = 0; i < 5; i++)
      this.burst(520 + i * 40, 5, 0.09, 0.09, 'bandpass', i * 0.075 + Math.random() * 0.02);
  }

  purr() {
    for (let i = 0; i < 52; i++) {
      const swell = 0.6 + 0.4 * Math.sin(i / 7);
      this.burst(150, 1.2, 0.34 * swell, 0.034, 'lowpass', i * 0.046);
    }
  }

  coin() {
    this.tone(2300, 2250, 0.1, 0.35, 'triangle');
    this.tone(3150, 3100, 0.07, 0.28, 'triangle', 0.07);
  }

  // A motorbike somewhere behind you
  pass() {
    const { ctx, out } = this;
    if (!this.on || !ctx || !out) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const level = ctx.createGain();
    const where = ctx.createStereoPanner();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(94, t);
    osc.frequency.linearRampToValueAtTime(72, t + 3.2);
    filter.type = 'lowpass';
    filter.frequency.value = 300;
    level.gain.setValueAtTime(0.0001, t);
    level.gain.linearRampToValueAtTime(0.045, t + 1.5);
    level.gain.linearRampToValueAtTime(0.0001, t + 3.2);
    where.pan.setValueAtTime(-0.9, t);
    where.pan.linearRampToValueAtTime(0.9, t + 3.2);
    osc.connect(filter).connect(level).connect(where).connect(out);
    osc.start(t);
    osc.stop(t + 3.2);
  }

  // The two notes the real box plays when a card is accepted
  checkedIn() {
    const { ctx, out } = this;
    if (!this.on || !ctx || !out) return;
    [2000, 3000].forEach((hz, i) => {
      const at = ctx.currentTime + i * 0.12;
      const osc = ctx.createOscillator();
      const level = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = hz;
      level.gain.setValueAtTime(0.09, at);
      level.gain.setValueAtTime(0, at + 0.1);
      osc.connect(level).connect(out);
      osc.start(at);
      osc.stop(at + 0.12);
    });
  }

  dispose() {
    void this.ctx?.close();
    this.ctx = null;
  }
}
