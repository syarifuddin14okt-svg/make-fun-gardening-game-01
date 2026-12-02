// SUNNYPATCH GARDEN — every sound synthesized with Web Audio. No audio files,
// no network: a handful of tiny oscillators and filtered noise bursts.

export function makeAudio() {
  const audio = {
    ctx: null,
    muted: false,
    ensure() {
      if (!this.ctx) {
        try {
          const AC = window.AudioContext ?? window.webkitAudioContext;
          this.ctx = new AC();
        } catch {
          this.ctx = null;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    },
    tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = null) {
      if (this.muted) return;
      const ctx = this.ensure();
      if (!ctx) return;
      const t0 = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    },
    noise(dur, vol = 0.08, when = 0, freq = 1200) {
      if (this.muted) return;
      const ctx = this.ensure();
      if (!ctx) return;
      const t0 = ctx.currentTime + when;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start(t0);
    },
    play(name) {
      if (this.muted) return;
      switch (name) {
        case 'till':
          this.noise(0.12, 0.1, 0, 500);
          this.tone(140, 0.1, 'triangle', 0.08, 0, 90);
          break;
        case 'plant':
          this.tone(520, 0.09, 'sine', 0.1, 0, 780);
          break;
        case 'water':
          this.noise(0.28, 0.09, 0, 2600);
          this.noise(0.2, 0.05, 0.08, 3400);
          break;
        case 'harvest':
          this.tone(660, 0.1, 'sine', 0.1);
          this.tone(880, 0.14, 'sine', 0.1, 0.08);
          break;
        case 'coin':
          this.tone(988, 0.09, 'square', 0.05);
          this.tone(1319, 0.16, 'square', 0.05, 0.07);
          break;
        case 'weed':
          this.noise(0.1, 0.07, 0, 900);
          break;
        case 'shoo':
          this.tone(700, 0.08, 'sine', 0.08, 0, 1200);
          break;
        case 'refill':
          this.tone(300, 0.16, 'sine', 0.09, 0, 620);
          this.noise(0.18, 0.05, 0.05, 2000);
          break;
        case 'day':
          [523, 659, 784].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.09, i * 0.09));
          break;
        case 'win':
          [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.1, i * 0.11));
          break;
        case 'error':
          this.tone(180, 0.14, 'sawtooth', 0.05, 0, 120);
          break;
        default:
          break;
      }
    },
  };
  return audio;
}
