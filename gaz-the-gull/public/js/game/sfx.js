// Placeholder synthesized SFX so Phase 1 already feels juicy.
// The full audio set (music, hype tracks, licensed files in /assets/audio) arrives with the audio pass.
export class Sfx {
  constructor(volume = 0.5) {
    this.volume = volume;
    this.ctx = null;
    // OBS / TikTok LIVE Studio allow autoplay; a normal browser tab needs one click first
    try { this.ctx = new AudioContext(); this.master = this.ctx.createGain(); this.master.gain.value = volume; this.master.connect(this.ctx.destination); } catch {}
    this.last = {};
  }
  unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  play(name) {
    if (!this.volume) return;
    if (!this.ctx || this.ctx.state !== 'running') return;   // waits for a click (OBS autoplays)
    const now = this.ctx.currentTime;
    if (this.last[name] && now - this.last[name] < 0.05) return;   // don't machine-gun
    this.last[name] = now;
    const fn = this[name];
    if (fn) fn.call(this, now);
  }
  tone(t, f0, f1, dur, type = 'sine', vol = 0.3) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  noise(t, dur, freq, vol = 0.3, q = 1) {
    const n = this.ctx.sampleRate * dur, buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
    s.connect(f).connect(g).connect(this.master); s.start(t);
  }
  splash(t) { this.noise(t, 0.35, 900, 0.5, 0.7); this.tone(t, 500, 120, 0.15, 'sine', 0.15); }
  pop(t) { this.tone(t, 500, 1300, 0.09, 'square', 0.12); this.tone(t + 0.05, 1500, 2200, 0.08, 'sine', 0.12); }
  swish(t) { this.noise(t, 0.18, 2500, 0.18, 2); }
  whiff(t) { this.noise(t, 0.2, 1800, 0.2, 3); this.tone(t, 300, 180, 0.18, 'triangle', 0.08); }
  win(t) { [523, 659, 784, 1046].forEach((f, i) => this.tone(t + i * 0.12, f, f, 0.3, 'square', 0.1)); }
  thunk(t) { this.tone(t, 180, 60, 0.15, 'sine', 0.3); this.noise(t, 0.08, 400, 0.2); }
  bin(t) { this.tone(t, 220, 90, 0.12, 'square', 0.12); this.noise(t + 0.05, 0.2, 700, 0.25); this.tone(t + 0.12, 700, 1100, 0.1, 'sine', 0.1); }
  squelch(t) { this.noise(t, 0.25, 350, 0.25, 4); this.tone(t, 140, 70, 0.2, 'sine', 0.1); }
  ting(t) { this.tone(t, 1800, 2400, 0.12, 'sine', 0.06); this.tone(t + 0.06, 2600, 3200, 0.15, 'sine', 0.04); }
  step(t) { this.noise(t, 0.05, 1200, 0.05, 2); }
  // Phase 2 gift effects
  squawk(t) { this.tone(t, 900, 1500, 0.12, 'sawtooth', 0.06); this.tone(t + 0.13, 1300, 800, 0.2, 'sawtooth', 0.06); }
  splat(t) { this.noise(t, 0.18, 500, 0.35, 2); this.tone(t, 260, 70, 0.12, 'sine', 0.15); }
  gurgle(t) { for (let i = 0; i < 4; i++) this.tone(t + i * 0.09, 120 + Math.random() * 80, 60, 0.12, 'sine', 0.15); this.noise(t, 0.5, 300, 0.12, 3); }
  boom(t) { this.tone(t, 120, 35, 0.45, 'sine', 0.5); this.noise(t, 0.35, 200, 0.4, 0.8); }
  buzz(t) { this.tone(t, 110, 105, 0.15, 'sawtooth', 0.05); this.noise(t, 0.05, 3000, 0.08, 2); }
  thunder(t) { this.noise(t, 2.2, 90, 0.7, 0.6); this.noise(t, 0.3, 400, 0.4, 0.8); }
  whoosh(t) { this.noise(t, 0.5, 700, 0.25, 0.6); }
  rain(t) { this.noise(t, 0.6, 5000, 0.07, 0.4); }
  gush(t) { this.noise(t, 1.4, 500, 0.4, 0.5); this.noise(t, 1.0, 1500, 0.2, 0.7); }
  squeak(t) { this.tone(t, 1400, 2000, 0.08, 'square', 0.06); this.tone(t + 0.09, 2000, 1300, 0.12, 'square', 0.06); }
  zap(t) { this.tone(t, 300, 1800, 0.25, 'sawtooth', 0.07); this.tone(t + 0.1, 900, 2600, 0.2, 'sine', 0.08); }
  engine(t) { this.tone(t, 55, 60, 0.6, 'sawtooth', 0.08); this.tone(t, 110, 115, 0.6, 'square', 0.03); }
  spray(t) { this.noise(t, 0.4, 3500, 0.2, 0.5); }
  // reset alarm: a two-tone siren blast
  // voice extras: a proper gull caw before a rage line, a long sigh before a deadpan one, a little giggle for hype
  caw(t) {
    for (const [d, f0, f1, len] of [[0, 1500, 900, 0.16], [0.18, 1700, 1000, 0.13], [0.34, 1400, 700, 0.26]]) {
      this.tone(t + d, f0, f1, len, 'sawtooth', 0.09); this.tone(t + d, f0 * 1.5, f1 * 1.5, len, 'square', 0.03);
      this.noise(t + d, len, f0, 0.12, 3);
    }
  }
  sigh(t) {
    const ctx = this.ctx, n = Math.floor(ctx.sampleRate * 1.1), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) { const k = i / n; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k * 0.7); }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(1300, t); f.frequency.exponentialRampToValueAtTime(450, t + 1.1);
    g.gain.value = 0.28; s.connect(f).connect(g).connect(this.master); s.start(t);
  }
  giggle(t) { for (let i = 0; i < 4; i++) this.tone(t + i * 0.09, 1100 - i * 60, 900 - i * 60, 0.07, 'triangle', 0.06); }
  alarm(t) { for (let i = 0; i < 2; i++) { this.tone(t + i * 0.4, 880, 880, 0.36, 'square', 0.07); this.tone(t + i * 0.4 + 0.2, 660, 660, 0.18, 'square', 0.07); } }
  lose(t) { [392, 370, 349, 262].forEach((f, i) => this.tone(t + i * 0.3, f, f * 0.97, 0.4, 'sawtooth', 0.08)); }
}
