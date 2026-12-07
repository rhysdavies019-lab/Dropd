// Gaz's voice. Each line is fetched from the server (/api/tts → ElevenLabs, cached) and played through the
// game's WebAudio, so OBS / TikTok LIVE Studio pick it up with the rest of the game sound. His beak follows
// the real loudness of the audio. With no ElevenLabs key it falls back to the browser's own voice
// (speechSynthesis, pitched up), or to subtitles only (game.config.json → voice).
const DEFAULTS = { enabled: true, browserFallback: true, volume: 1, maxWaitMs: 2500, browser: { pitch: 1.6, rate: 1.12, voice: '' } };

export class Voice {
  constructor(sfx, getCfg = () => ({})) {
    this.sfx = sfx; this.getCfg = getCfg;
    this.now = null;          // what's playing: { stop() }
    this.server = null;       // does the server have a real voice? (null: not asked yet)
    fetch('/api/voice').then((r) => r.json()).then((v) => { this.server = !!v.server; }).catch(() => { this.server = false; });
  }
  get c() { const c = this.getCfg() || {}; return { ...DEFAULTS, ...c, browser: { ...DEFAULTS.browser, ...(c.browser || {}) } }; }
  get on() { return this.c.enabled !== false; }

  // get a line ready to say. Resolves { duration (s), play(onAmp) → Promise (ends when he's finished), stop() },
  // or null: no voice for this one (subtitles + the made-up beak movement instead)
  async prepare(text) {
    if (!this.on || !text) return null;
    const clean = String(text).replace(/[*_~]/g, '').trim();
    if (this.server !== false) {
      const clip = await Promise.race([this.fromServer(clean), new Promise((r) => setTimeout(() => r('slow'), this.c.maxWaitMs))]);
      if (clip && clip !== 'slow') return clip;
      if (clip === 'slow') return null;            // the server is slow right now: don't hold Gaz up, subtitles only
    }
    return this.c.browserFallback ? this.fromBrowser(clean) : null;
  }
  async fromServer(text) {
    const ctx = this.sfx.ctx;
    if (!ctx || ctx.state !== 'running') return null;
    try {
      const r = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
      if (r.status === 204) { this.server = false; setTimeout(() => { this.server = null; }, 60000); return null; }
      if (!r.ok) return null;
      const buf = await ctx.decodeAudioData(await r.arrayBuffer());
      return {
        kind: 'audio', duration: buf.duration,
        play: (onAmp) => new Promise((done) => {
          this.stop();
          const src = ctx.createBufferSource(), an = ctx.createAnalyser(), g = ctx.createGain();
          src.buffer = buf; an.fftSize = 512; g.gain.value = this.c.volume;
          src.connect(an); an.connect(g).connect(this.sfx.master);
          const data = new Uint8Array(an.fftSize);
          const timer = setInterval(() => {
            an.getByteTimeDomainData(data);
            let sum = 0; for (const v of data) sum += ((v - 128) / 128) ** 2;
            onAmp?.(Math.min(1, Math.sqrt(sum / data.length) * 5));
          }, 45);
          const end = () => { clearInterval(timer); onAmp?.(0); done(); };
          src.onended = end;
          src.start();
          this.now = { stop: () => { try { src.stop(); } catch { /* done */ } end(); } };
        }),
      };
    } catch { return null; }
  }
  fromBrowser(text) {
    const ss = globalThis.speechSynthesis;
    if (!ss) return null;
    const B = this.c.browser;
    const words = text.split(/\s+/).length;
    return {
      kind: 'browser', duration: Math.max(1.2, words * 0.36 / (B.rate || 1) + 0.4),
      play: (onAmp) => new Promise((done) => {
        this.stop();
        const u = new SpeechSynthesisUtterance(text);
        u.pitch = B.pitch; u.rate = B.rate; u.volume = Math.min(1, this.c.volume);
        const want = B.voice && ss.getVoices().find((v) => v.name.toLowerCase().includes(String(B.voice).toLowerCase()));
        const gb = ss.getVoices().find((v) => /en-GB/i.test(v.lang));
        if (want || gb) u.voice = want || gb;
        // no loudness to read here: flap the beak on each word
        let flap = null;
        u.onboundary = () => { onAmp?.(0.8); clearTimeout(flap); flap = setTimeout(() => onAmp?.(0.15), 120); };
        const end = () => { clearTimeout(flap); onAmp?.(0); done(); };
        u.onend = end; u.onerror = end;
        ss.speak(u);
        this.now = { stop: () => { ss.cancel(); end(); } };
      }),
    };
  }
  stop() { const n = this.now; this.now = null; n?.stop(); }
}
