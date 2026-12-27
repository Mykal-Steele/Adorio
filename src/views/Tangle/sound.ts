// Plucked wires and the check-in box's own beeps, made on the spot. Nothing is loaded.

import { hertz, string } from './tune';

export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private strings = new Map<number, { buffer: AudioBuffer; speed: number }>();
  on = true;

  // Browsers only allow sound after a press, so this is called from one
  wake() {
    if (!this.on) return;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.out = this.ctx.createGain();
      this.out.gain.value = 0.5;
      // Many wires at once stay as loud as a few
      const even = this.ctx.createDynamicsCompressor();
      this.out.connect(even).connect(this.ctx.destination);
    }
    void this.ctx.resume();
  }

  private wire(row: number) {
    const have = this.strings.get(row);
    if (have) return have;
    const ctx = this.ctx!;
    const { data, speed } = string(hertz(row), ctx.sampleRate);
    const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buffer.copyToChannel(data, 0);
    const made = { buffer, speed };
    this.strings.set(row, made);
    return made;
  }

  pluck(row: number, strength: number) {
    if (!this.on || !this.ctx || !this.out) return;
    const { buffer, speed } = this.wire(row);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.55 * strength;
    source.connect(gain).connect(this.out);
    source.start();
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
