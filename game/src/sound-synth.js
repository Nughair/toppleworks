// All sound is synthesised live with WebAudio — no audio files, so the game
// stays fully offline. Impacts thud in proportion to their energy, glass
// tinkles, balloons pop, and the explosion is a filtered noise burst.
export class SoundSynth {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastThud = 0;
  }

  /** Create the context on the first user gesture (browser autoplay rule). */
  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  noise(dur, gain = 0.2, freq = 800) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(60, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start(t);
  }

  /** Collision thud; intensity 0..1 from the impact speed. Throttled so stacks don't buzz. */
  thud(intensity) {
    const now = performance.now();
    if (now - this.lastThud < 55) return;
    this.lastThud = now;
    const v = Math.min(1, intensity);
    this.noise(0.09 + v * 0.1, 0.05 + v * 0.22, 300 + v * 500);
    this.tone(70 + v * 40, 0.1, 'triangle', 0.05 + v * 0.1, 40);
  }

  click() { this.tone(660, 0.05, 'square', 0.05); }
  place() { this.tone(330, 0.07, 'triangle', 0.09, 220); }
  pop() { this.noise(0.06, 0.18, 2400); this.tone(520, 0.08, 'sine', 0.1, 130); }
  glassBreak() { this.noise(0.22, 0.16, 5200); this.tone(1900, 0.18, 'sine', 0.05, 900); }
  explosion() { this.noise(0.55, 0.5, 900); this.tone(120, 0.5, 'sine', 0.3, 30); }
  springBoing() { this.tone(180, 0.22, 'square', 0.06, 620); }
  starChime(n) {
    [523, 659, 784].slice(0, Math.max(1, n)).forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.22, 'sine', 0.1), i * 110);
    });
  }
}
