// Plucked wires and the check-in box's own beeps, made on the spot. Nothing is loaded.

const SCALE = [0, 2, 4, 7, 9];

export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private strings = new Map<number, AudioBuffer>();
  on = false;

  // Browsers only allow sound after a press, so this is called from one
  async set(on: boolean) {
    this.on = on;
    if (!on) return;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.out = this.ctx.createGain();
      this.out.gain.value = 0.32;
      this.out.connect(this.ctx.destination);
    }
    await this.ctx.resume();
  }

  // Karplus-Strong: a burst of noise going round a short loop sounds like a string
  private string(note: number) {
    const ctx = this.ctx!;
    const cached = this.strings.get(note);
    if (cached) return cached;
    const hz = 98 * 2 ** ((Math.floor(note / 5) * 12 + SCALE[note % 5]) / 12);
    const loop = Math.round(ctx.sampleRate / hz);
    const buffer = ctx.createBuffer(1, Math.round(ctx.sampleRate * 1.6), ctx.sampleRate);
    const d = buffer.getChannelData(0);
    for (let i = 0; i < loop; i++) d[i] = Math.random() * 2 - 1;
    for (let i = loop; i < d.length; i++) d[i] = (d[i - loop] + d[i - loop + 1]) * 0.4965;
    const tail = ctx.sampleRate * 0.2;
    for (let i = 0; i < tail; i++) d[d.length - 1 - i] *= i / tail;
    this.strings.set(note, buffer);
    return buffer;
  }

  pluck(row: number, rows: number, strength: number) {
    if (!this.on || !this.ctx || !this.out) return;
    const source = this.ctx.createBufferSource();
    // The longest wire is on top and sounds the lowest
    source.buffer = this.string(Math.round((row / rows) * 19));
    const gain = this.ctx.createGain();
    gain.gain.value = 0.55 * strength;
    source.connect(gain).connect(this.out);
    source.start();
  }

  // A drawing falls into place under the hand
  catch() {
    if (!this.on || !this.ctx || !this.out) return;
    const at = this.ctx.currentTime;
    const tick = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    tick.type = 'triangle';
    tick.frequency.setValueAtTime(420, at);
    tick.frequency.exponentialRampToValueAtTime(130, at + 0.05);
    gain.gain.setValueAtTime(0.5, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.07);
    tick.connect(gain).connect(this.out);
    tick.start(at);
    tick.stop(at + 0.08);
  }

  // The two notes the box plays when a card is accepted
  checkedIn() {
    if (!this.on || !this.ctx || !this.out) return;
    [2000, 3000].forEach((hz, i) => {
      const at = this.ctx!.currentTime + i * 0.12;
      const beep = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      beep.type = 'square';
      beep.frequency.value = hz;
      gain.gain.setValueAtTime(0.06, at);
      gain.gain.setValueAtTime(0, at + 0.1);
      beep.connect(gain).connect(this.out!);
      beep.start(at);
      beep.stop(at + 0.12);
    });
  }

  dispose() {
    void this.ctx?.close();
  }
}
