// End-of-round music, made live with WebAudio (no files needed): a build-up that tightens as the pool gets cleaner,
// a full hype track, a victory fanfare, and the record scratch when someone ruins it.
// Your own song clips (audio.clips in game.config.json) take over any moment they're set for.
// Uses the Sfx audio context so the same volume and autoplay rules apply.
const NOTE = (n) => 440 * 2 ** ((n - 69) / 12);

export class Music {
  constructor(sfx, volume = 0.7) {
    this.sfx = sfx; this.volume = volume;
    this.mode = null;            // null | 'build' | 'hype'
    this.level = 0;              // build intensity 0..1
    this.step = 0; this.nextT = 0;
    this.timer = null;
    this.audio = {};             // game.config.json → audio (hero track + song clips)
    this.bufs = new Map();       // url → decoded AudioBuffer (or a pending promise)
    this.clipNow = null;
  }
  // ---------------------------------------------------------------- ducking: music dips while Gaz talks
  duckOut() {
    const ctx = this.sfx.ctx;
    if (!this.duckNode || this.duckNode.context !== ctx) { this.duckNode = ctx.createGain(); this.duckNode.connect(this.sfx.master); }
    return this.duckNode;
  }
  duck(on, level = 0.35) {
    const ctx = this.ctx; if (!ctx) return;
    const g = this.duckOut().gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setTargetAtTime(on ? level : 1, ctx.currentTime, on ? 0.08 : 0.35);
  }

  // ---------------------------------------------------------------- song clips (your own audio files)
  // audio.clips.<moment> = { file, start, end, volume, loop }: only start..end of the file plays, fading in and
  // out, so you can pick the exact drop of a song. Moments: hype (stage 3 + the countdown, loops), win, bigClean,
  // rage. A moment with no file falls back to the built-in synth music (or nothing).
  setAudio(A = {}) { this.audio = A || {}; this.preload(); }
  clipCfg(name) { const c = this.audio.clips?.[name]; return c?.file ? c : null; }
  preload() {
    const ctx = this.sfx.ctx; if (!ctx) return;
    for (const c of Object.values(this.audio.clips || {})) if (c?.file) this.load(c.file).catch(() => {});
    if (this.audio.heroTrack) this.load(this.audio.heroTrack).catch(() => {});
  }
  load(url) {
    const ctx = this.sfx.ctx;
    if (!this.bufs.has(url)) this.bufs.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)));
    const p = this.bufs.get(url);
    p.catch(() => this.bufs.delete(url));
    return p;
  }
  // play a moment's clip; resolves true if it played (false: no file / not loaded, use the fallback)
  async clip(name, { loop } = {}) {
    const c = this.clipCfg(name), ctx = this.ctx;
    if (!c || !ctx) return false;
    let buf; try { buf = await this.load(c.file); } catch { return false; }
    this.clipStop(0.15);
    const start = Math.max(0, c.start || 0), end = Math.min(buf.duration, c.end > start ? c.end : buf.duration);
    const src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime, vol = c.volume ?? 0.9;
    const looping = loop ?? !!c.loop;
    src.buffer = buf;
    if (looping) { src.loop = true; src.loopStart = start; src.loopEnd = end; }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.3);
    if (!looping) { const f = Math.max(t + 0.35, t + (end - start) - 0.4); g.gain.setValueAtTime(vol, f); g.gain.linearRampToValueAtTime(0, f + 0.4); }
    src.connect(g).connect(this.duckOut());
    src.start(t, start, looping ? undefined : end - start + 0.05);
    const me = (this.clipNow = { name, src, g });
    src.onended = () => { if (this.clipNow === me) this.clipNow = null; };
    return true;
  }
  clipStop(fade = 0.3) {
    const c = this.clipNow, ctx = this.ctx; this.clipNow = null;
    if (!c || !ctx) return;
    const t = ctx.currentTime;
    c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(c.g.gain.value, t); c.g.gain.linearRampToValueAtTime(0, t + fade);
    try { c.src.stop(t + fade + 0.05); } catch { /* already stopped */ }
  }
  get ctx() { return this.sfx.ctx?.state === 'running' ? this.sfx.ctx : null; }
  bus() {
    const ctx = this.ctx; if (!ctx) return null;
    if (!this.out || this.out.context !== ctx) {
      this.out = ctx.createGain(); this.out.gain.value = this.volume;
      this.filter = ctx.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 18000;
      this.out.connect(this.filter).connect(this.duckOut());
    }
    return this.out;
  }

  // ---------------------------------------------------------------- tracks
  play(mode, level = 0) {
    this.level = level;
    if (this.mode === mode) return;
    this.mode = mode;
    if (this.clipNow?.name === 'hype' && mode !== 'hype') this.clipStop(0.4);
    if (mode === 'hype' && this.clipCfg('hype')) {
      // your song's hype section loops instead of the synth
      clearInterval(this.timer); this.timer = null;
      this.clip('hype', { loop: true }).then((ok) => { if (!ok && this.mode === 'hype') { this.mode = null; this.synthPlay('hype'); } });
      return;
    }
    this.synthPlay(mode);
  }
  synthPlay(mode) {
    this.mode = mode;
    const level = this.level;
    const ctx = this.ctx, out = this.bus();
    if (!ctx) return;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.3);
    this.filter.frequency.setTargetAtTime(mode === 'build' ? 1200 + level * 6000 : 18000, ctx.currentTime, 0.5);
    if (!this.timer) { this.nextT = ctx.currentTime + 0.05; this.step = 0; this.timer = setInterval(() => this.schedule(), 25); }
  }
  setLevel(level) {
    this.level = level;
    const ctx = this.ctx; if (ctx && this.filter && this.mode === 'build') this.filter.frequency.setTargetAtTime(1200 + level * 6000, ctx.currentTime, 1);
  }
  stop(fade = 0.6) {
    this.mode = null;
    this.clipStop(fade);
    const ctx = this.ctx;
    if (ctx && this.out) { this.out.gain.cancelScheduledValues(ctx.currentTime); this.out.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); }
    setTimeout(() => { if (!this.mode) { clearInterval(this.timer); this.timer = null; } }, fade * 1000 + 100);
  }
  // the music dies with a record scratch
  scratch() {
    const ctx = this.ctx;
    this.mode = null; clearInterval(this.timer); this.timer = null;
    this.clipStop(0.05);
    if (!ctx) return;
    if (this.out) { this.out.gain.cancelScheduledValues(ctx.currentTime); this.out.gain.setValueAtTime(0, ctx.currentTime + 0.02); }
    const t = ctx.currentTime;
    // two quick scrubs: band-passed noise swept up then down, with a squealing tone
    for (const [t0, f0, f1, d] of [[0, 600, 2600, 0.12], [0.13, 2400, 300, 0.22]]) {
      const n = Math.floor(ctx.sampleRate * d), buf = ctx.createBuffer(1, n, ctx.sampleRate), data = buf.getChannelData(0);
      for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = buf; f.type = 'bandpass'; f.Q.value = 6;
      f.frequency.setValueAtTime(f0, t + t0); f.frequency.exponentialRampToValueAtTime(f1, t + t0 + d);
      g.gain.setValueAtTime(0.55, t + t0); g.gain.exponentialRampToValueAtTime(0.01, t + t0 + d);
      s.connect(f).connect(g).connect(this.sfx.master); s.start(t + t0);
      this.sfx.tone(t + t0, f0 / 3, f1 / 3, d, 'sawtooth', 0.07);
    }
  }
  // victory fanfare (one-shot, about 4 s)
  victory() {
    this.mode = null; clearInterval(this.timer); this.timer = null;
    this.clipStop(0.2);
    if (this.clipCfg('win')) { this.clip('win').then((ok) => { if (!ok) this.fanfare(); }); return; }
    this.fanfare();
  }
  fanfare() {
    const ctx = this.ctx; if (!ctx) return;
    const out = this.bus();
    out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setValueAtTime(this.volume, ctx.currentTime);
    this.filter.frequency.setValueAtTime(18000, ctx.currentTime);
    const t = ctx.currentTime + 0.05, s = this.sfx;
    const seq = [[0, [72, 76, 79]], [0.18, [72, 76, 79]], [0.36, [72, 76, 79]], [0.6, [77, 81, 84]], [1.0, [76, 79, 84]], [1.35, [79, 83, 86]], [1.8, [84, 88, 91]]];
    for (const [dt, chord] of seq) for (const n of chord) s.tone(t + dt, NOTE(n), NOTE(n), dt === 1.8 ? 2.2 : 0.32, 'square', 0.05);
    for (let i = 0; i < 8; i++) this.drum(t + i * 0.225, 'kick');
    this.drum(t + 1.8, 'crash');
  }
  // a drumroll for the last numbers of the countdown
  roll(seconds = 1) {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < seconds * 22; i++) this.drum(t + i / 22, 'snare', 0.08 + (i / (seconds * 22)) * 0.12);
  }

  // ---------------------------------------------------------------- hero track (the reset save window)
  // Plays heroTrackStart..heroTrackEnd of audio.heroTrack: fades in over 0.3 s, fades out at the end of the
  // section (or when stopped), and loops the section if the window gets extended. No file: a synth build-up.
  async heroStart(A = {}, windowSeconds = 10) {
    this.heroStop(0.05);
    this.clipStop(0.2);
    const ctx = this.ctx; if (!ctx) return;
    this.mode = null; clearInterval(this.timer); this.timer = null;
    const my = (this.heroId = (this.heroId || 0) + 1);
    let buf = null;
    if (A.heroTrack) {
      try {
        buf = await this.load(A.heroTrack);
      } catch { buf = null; }
    }
    if (my !== this.heroId) return;
    if (!buf) { this.heroSynth = true; this.play('build', 1); this.filter.frequency.setValueAtTime(18000, ctx.currentTime); return; }
    const start = Math.max(0, A.heroTrackStart || 0), end = Math.min(buf.duration, A.heroTrackEnd > start ? A.heroTrackEnd : buf.duration);
    const src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime, vol = A.heroVolume ?? 0.9;
    src.buffer = buf; src.loop = true; src.loopStart = start; src.loopEnd = end;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.3);
    src.connect(g).connect(this.duckOut()); src.start(t, start);
    this.hero = { src, g, vol, t0: t, len: end - start };
    this.heroFadeAt(Math.min(end - start, windowSeconds));
  }
  // schedule the fade-out `seconds` from now (the section's end, or the window's)
  heroFadeAt(seconds) {
    const h = this.hero, ctx = this.ctx; if (!h || !ctx) return;
    const t = ctx.currentTime, g = h.g.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
    if (g.value < h.vol) g.linearRampToValueAtTime(h.vol, t + 0.3);
    const fade = Math.max(t + 0.35, t + seconds - 0.3);
    g.setValueAtTime(h.vol, fade); g.linearRampToValueAtTime(0, fade + 0.3);
  }
  // the window got longer: the section loops on until the new end
  heroExtend(remaining) { if (this.hero) this.heroFadeAt(remaining); }
  heroStop(fade = 0.3) {
    if (this.heroSynth) { this.heroSynth = false; this.stop(fade); }
    const h = this.hero, ctx = this.ctx; this.hero = null;
    if (!h || !ctx) return;
    const t = ctx.currentTime;
    h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(h.g.gain.value, t); h.g.gain.linearRampToValueAtTime(0, t + fade);
    h.src.stop(t + fade + 0.05);
  }

  // ---------------------------------------------------------------- the sequencer
  schedule() {
    const ctx = this.ctx; if (!ctx || !this.mode) return;
    const bpm = this.mode === 'hype' ? 128 : 96 + this.level * 28;
    const sixteenth = 60 / bpm / 4;
    while (this.nextT < ctx.currentTime + 0.12) { this.note(this.step, this.nextT, sixteenth); this.nextT += sixteenth; this.step++; }
  }
  note(i, t, len) {
    const s16 = i % 16, bar = Math.floor(i / 16) % 4, L = this.level;
    const roots = [57, 53, 60, 55];                           // Am F C G
    const root = roots[bar];
    if (this.mode === 'build') {
      // pulsing bass on eighths, kick on the beat once it's going, rising arpeggio that gets busier
      if (s16 % 2 === 0) this.synth(t, NOTE(root - 12), len * 1.6, 'sawtooth', 0.05 + L * 0.03);
      if (L > 0.3 && s16 % 4 === 0) this.drum(t, 'kick', 0.25 + L * 0.2);
      const every = L > 0.7 ? 1 : L > 0.35 ? 2 : 4;
      if (s16 % every === 0) { const arp = [0, 3, 7, 12, 15, 19, 24, 19][(i / every) % 8 | 0]; this.synth(t, NOTE(root + 12 + arp), len * 0.9, 'triangle', 0.035 + L * 0.02); }
      if (L > 0.6 && s16 % 2 === 1) this.drum(t, 'hat', 0.05);
      if (L > 0.85 && s16 >= 12) this.drum(t, 'snare', 0.05 + (s16 - 12) * 0.03);
    } else {
      // hype: four to the floor, offbeat open hats, clap on 2 and 4, driving bass, big lead stabs
      if (s16 % 4 === 0) this.drum(t, 'kick', 0.5);
      if (s16 % 4 === 2) this.drum(t, 'hat', 0.09);
      if (s16 === 4 || s16 === 12) this.drum(t, 'snare', 0.22);
      if (s16 % 2 === 1) this.synth(t, NOTE(root - 12), len * 1.2, 'sawtooth', 0.07);
      if ([0, 3, 6, 10, 12].includes(s16)) for (const n of [0, 4 + (bar === 0 ? -1 : 0), 7]) this.synth(t, NOTE(root + 24 + n), len * 1.4, 'square', 0.022);
    }
  }
  synth(t, f, d, type, vol) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + d + 0.02);
  }
  drum(t, kind, vol = 0.4) {
    const ctx = this.ctx, out = this.bus(); if (!ctx) return;
    if (kind === 'kick') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g).connect(out); o.start(t); o.stop(t + 0.2);
      return;
    }
    const d = kind === 'crash' ? 1.6 : kind === 'snare' ? 0.14 : 0.05;
    const n = Math.floor(ctx.sampleRate * d), buf = ctx.createBuffer(1, n, ctx.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n) ** (kind === 'crash' ? 1.5 : 3);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; f.type = kind === 'snare' ? 'bandpass' : 'highpass'; f.frequency.value = kind === 'snare' ? 1800 : 7000; g.gain.value = vol;
    s.connect(f).connect(g).connect(out); s.start(t);
  }
}
