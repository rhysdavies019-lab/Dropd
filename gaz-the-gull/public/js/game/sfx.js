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
  lose(t) { [392, 370, 349, 262].forEach((f, i) => this.tone(t + i * 0.3, f, f * 0.97, 0.4, 'sawtooth', 0.08)); }
}
