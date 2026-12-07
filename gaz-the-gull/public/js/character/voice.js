// Gaz's voice. The main voice is the browser's own free one (speechSynthesis), made less robotic:
//  - each line has an emotion (chill, muttering, outraged, hype, smug, deadpan) that sets pitch / rate / volume
//  - long lines are cut into short phrases with tiny pauses between them (longer after "…", for comic timing)
//  - now and then a natural filler ("Right…", "Oh come ON!", "mate")
//  - a gull caw before a rage line, a sigh before a deadpan one, a giggle before some hype
//  - the beak flaps from each phrase's start to its end (and on every word, where the voice reports them)
//  - game music ducks while he talks
// Speech comes out of the computer's speakers (the default output device), which is what TikTok LIVE Studio's
// desktop audio captures. If speech fails or there are no voices, he just shows the subtitle and the panel says why.
// The paid ElevenLabs voice (server/tts.js) is only used when the server has both keys.
export const EMOTIONS = ['chill', 'muttering', 'outraged', 'hype', 'smug', 'deadpan'];
const EMO_DEFAULTS = {
  chill: { pitch: 1, rate: 1, volume: 1 },
  muttering: { pitch: 0.85, rate: 0.88, volume: 0.6 },
  outraged: { pitch: 1.25, rate: 1.18, volume: 1 },
  hype: { pitch: 1.2, rate: 1.22, volume: 1 },
  smug: { pitch: 0.93, rate: 0.9, volume: 0.9 },
  deadpan: { pitch: 0.8, rate: 0.82, volume: 0.85 },
};
const DEFAULTS = { enabled: true, volume: 1, maxWaitMs: 2500, phrasePauseMs: 140, maxPhraseWords: 8, fillers: 0.25, sfx: true, duckMusic: 0.35,
  browser: { voice: 'UK English Male', pitch: 1, rate: 1.05 } };
// tried in this order when the configured voice isn't there
const PREFERRED = [/google uk english male/i, /microsoft ryan/i, /microsoft george/i];
const MALE = /\b(male|man|ryan|george|thomas|oliver|arthur|daniel|harry|james|brian|alfie|guy|noah|rishi)\b/i;
const FEMALE = /\b(female|woman|hazel|susan|libby|sonia|mia|maisie|kate|serena|fiona|martha|emma|amy|olivia|sarah|zira|catherine)\b/i;

const FILLERS = {
  outraged: { pre: ['Oh come ON! ', 'Are you JOKING? ', 'Oh, for… ', 'No. No no no. '], post: [' Honestly!', ' Unbelievable.'] },
  muttering: { pre: ['Right… ', 'Typical. ', 'Brilliant. ', 'Mm. '], post: [' …Anyway.', ' …Great.'] },
  chill: { pre: ['Right, ', 'So, ', 'Ey, '], post: [', mate.', ', yeah?'] },
  hype: { pre: ['YES! ', 'Oh mate! ', 'Come on! '], post: [' LET\'S GO!', ' Get in!'] },
  smug: { pre: ['Well, well… ', 'Oh dear. ', 'Hm. '], post: [', mate.', '. Obviously.'] },
  deadpan: { pre: ['Right. ', 'Cool. ', 'Great. '], post: [' …Fantastic.', ' …Lovely.'] },
};
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Voice {
  constructor(sfx, getCfg = () => ({}), { log = () => {}, music = () => null, report = () => {} } = {}) {
    this.sfx = sfx; this.getCfg = getCfg; this.log = log; this.music = music; this.report = report;
    this.now = null;          // what's playing: { stop() }
    this.server = null;       // true only when the server has both ElevenLabs keys
    this.problem = null;      // why the browser voice isn't working (shown in the panel)
    this.keep = [];           // utterances must be referenced or Chrome can drop their events
    fetch('/api/voice').then((r) => r.json()).then((v) => { this.server = !!v.server; }).catch(() => { this.server = false; });
    const ss = globalThis.speechSynthesis;
    if (ss) {
      ss.addEventListener?.('voiceschanged', () => this.announce());
      setTimeout(() => { this.announce(); if (!ss.getVoices().length) this.fail('this browser has no voices installed'); }, 3000);
    } else this.fail('this browser has no speechSynthesis');
  }
  get c() {
    const c = this.getCfg() || {};
    return { ...DEFAULTS, ...c, browser: { ...DEFAULTS.browser, ...(c.browser || {}) }, emotions: { ...EMO_DEFAULTS, ...(c.emotions || {}) } };
  }
  get on() { return this.c.enabled !== false; }
  fail(why) {
    if (this.problem === why) return;
    this.problem = why;
    this.log(`voice: ${why}. Showing subtitles only.`);
    this.announce();
  }

  // ---------------------------------------------------------------- which voice
  voices() { return globalThis.speechSynthesis?.getVoices() || []; }
  pickVoice(want = this.c.browser.voice) {
    const vs = this.voices(); if (!vs.length) return null;
    const w = String(want || '').trim().toLowerCase();
    return (w && (vs.find((v) => v.name.toLowerCase() === w) || vs.find((v) => v.name.toLowerCase().includes(w))))
      || PREFERRED.map((re) => vs.find((v) => re.test(v.name))).find(Boolean)
      || vs.find((v) => /en[-_]GB/i.test(v.lang) && MALE.test(v.name))
      || vs.find((v) => /en[-_]GB/i.test(v.lang) && !FEMALE.test(v.name))
      || vs.find((v) => /^en/i.test(v.lang) && MALE.test(v.name))
      || vs.find((v) => /^en/i.test(v.lang))
      || null;
  }
  // tell the test panel which voices this window has and which one is in use
  announce() {
    const v = this.pickVoice();
    if (v && this.problem === 'this browser has no voices installed') this.problem = null;
    this.report({
      voices: this.voices().map((x) => ({ name: x.name, lang: x.lang, local: x.localService })),
      current: v?.name || null, problem: this.problem, provider: this.server ? 'elevenlabs' : 'browser',
    });
  }

  // ---------------------------------------------------------------- the words
  // a filler now and then, matched to the mood (never on short lines like "THREE…")
  dress(text, emotion) {
    const words = text.split(/\s+/).length;
    const F = FILLERS[emotion];
    if (!F || words < 4 || Math.random() >= this.c.fillers) return text;
    const has = (f) => text.toLowerCase().includes(f.replace(/[^a-z' ]/gi, '').trim().toLowerCase());
    if (Math.random() < 0.65) {
      const pre = pickOne(F.pre);
      return has(pre) ? text : pre + text;
    }
    const post = pickOne(F.post);
    if (has(post)) return text;
    const end = (text.match(/[.!?…]+\s*$/) || ['.'])[0].trim();
    const base = text.replace(/[.!?…]*\s*$/, '');
    return post.startsWith(',') ? base + post : base + end + post;
  }
  // short phrases, each with the pause that should follow it
  phrases(text) {
    const P = this.c.phrasePauseMs, max = this.c.maxPhraseWords;
    const out = [];
    text = text.replace(/\.{3,}/g, '…');
    const lead = /^\s*…/.test(text) ? P * 3 : 0;          // "…Dave. Really." starts with a beat of silence
    for (const m of text.matchAll(/[^,.!?…;:]+[,.!?…;:]*/g)) {
      const raw = m[0].trim(); if (!raw) continue;
      const end = raw.slice(-1);
      const pause = end === '…' ? P * 3 : /[.!?]/.test(end) ? P * 1.6 : /[,;:]/.test(end) ? P * 0.8 : P * 0.5;
      const words = raw.split(/\s+/);
      for (let i = 0; i < words.length; i += max) {
        const part = words.slice(i, i + max);
        if (i + max < words.length && words.length - (i + max) < 3) { part.push(...words.slice(i + max)); i = words.length; }
        out.push({ text: part.join(' '), pause: i + max >= words.length ? pause : P * 0.4 });
      }
    }
    if (out.length) out[0].before = lead;
    return out.length ? out : [{ text, pause: 0 }];
  }

  // ---------------------------------------------------------------- getting a line ready
  // Resolves { kind, text (what he'll actually say, fillers and all), duration (s, an estimate for the browser
  // voice), play(onAmp) → Promise when finished, stop() } or null: subtitles only for this one.
  async prepare(text, emotion = 'chill', override = null) {
    if (!this.on || !text) return null;
    emotion = EMOTIONS.includes(emotion) ? emotion : 'chill';
    const clean = String(text).replace(/[*_~]/g, '').trim();
    if (this.server === true && !override) {
      const clip = await Promise.race([this.fromServer(clean), sleep(this.c.maxWaitMs).then(() => 'slow')]);
      if (clip && clip !== 'slow') return { ...clip, text: clean };
    }
    return this.fromBrowser(this.dress(clean, emotion), emotion, override);
  }

  fromBrowser(text, emotion, override) {
    const ss = globalThis.speechSynthesis;
    if (!ss) return null;
    const B = { ...this.c.browser, ...(override || {}) };
    const voice = this.pickVoice(B.voice);
    if (!voice) { this.fail('no voices available yet'); return null; }
    const E = this.c.emotions[emotion] || EMO_DEFAULTS.chill;
    const phrases = this.phrases(text);
    const rate = Math.max(0.3, Math.min(3, (B.rate || 1) * E.rate));
    const words = text.split(/\s+/).length;
    const lead = !this.c.sfx ? 0 : emotion === 'outraged' ? 520 : emotion === 'deadpan' ? 950 : 0;
    const pauses = phrases.reduce((s, p) => s + p.pause, 0);
    return {
      kind: 'browser', text, emotion,
      duration: Math.max(1.2, (words * 0.34) / rate + 0.35 + (pauses + lead) / 1000),
      play: (onAmp) => this.speakPhrases(phrases, { voice, B, E, emotion, rate, onAmp }),
    };
  }

  async speakPhrases(phrases, { voice, B, E, emotion, rate, onAmp }) {
    const ss = globalThis.speechSynthesis;
    this.stop();
    const my = (this.now = { stop: () => { my.dead = true; ss.cancel(); onAmp?.(0); } });
    this.duck(true);
    try {
      // a little sound first, so a big reaction feels alive
      if (this.c.sfx) {
        if (emotion === 'outraged') { this.sfx.play('caw'); await sleep(520); }
        else if (emotion === 'deadpan') { this.sfx.play('sigh'); await sleep(950); }
        else if (emotion === 'hype' && Math.random() < 0.35) this.sfx.play('giggle');
      }
      for (const [i, ph] of phrases.entries()) {
        if (my.dead) break;
        if (ph.before) await sleep(ph.before);
        const ok = await this.utter(ph.text, {
          voice, rate: rate * (1 + (Math.random() - 0.5) * 0.06),
          // a touch of pitch movement phrase to phrase, and a lift on questions
          pitch: Math.max(0.1, Math.min(2, (B.pitch || 1) * E.pitch * (1 + (Math.random() - 0.5) * 0.08) * (/\?$/.test(ph.text) ? 1.08 : 1))),
          volume: Math.max(0, Math.min(1, (this.c.volume ?? 1) * E.volume)),
          onAmp, my,
        });
        if (!ok) break;
        if (i < phrases.length - 1 && ph.pause) await sleep(ph.pause);
      }
    } finally {
      onAmp?.(0);
      if (this.now === my) { this.now = null; this.duck(false); }
    }
  }

  // one phrase; resolves true when it finished, false if it failed
  utter(text, { voice, rate, pitch, volume, onAmp, my }) {
    const ss = globalThis.speechSynthesis;
    return new Promise((done) => {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice; u.lang = voice.lang; u.rate = rate; u.pitch = pitch; u.volume = volume;
      this.keep.push(u); if (this.keep.length > 20) this.keep.shift();
      let flap = null, started = false, finished = false;
      const chars = [...text];
      const finish = (ok) => {
        if (finished) return; finished = true;
        clearInterval(flap); clearTimeout(watchdog); clearTimeout(hard); onAmp?.(0); done(ok);
      };
      // beak: flaps between the phrase's start and end, following its vowels; a word boundary gives it a kick
      u.onstart = () => {
        started = true;
        if (this.problem) { this.problem = null; this.announce(); }
        const t0 = performance.now(), est = Math.max(400, (chars.length * 62) / rate);
        flap = setInterval(() => {
          const c = chars[Math.min(chars.length - 1, Math.floor(((performance.now() - t0) / est) * chars.length))] || ' ';
          onAmp?.(/[aeiouyAEIOUY]/.test(c) ? 0.5 + Math.random() * 0.5 : /[\s,.!?…]/.test(c) ? 0.08 : 0.3);
        }, 75);
      };
      u.onboundary = () => onAmp?.(0.95);
      u.onend = () => finish(true);
      u.onerror = (e) => {
        if (my.dead || e.error === 'interrupted' || e.error === 'canceled') return finish(false);
        this.fail(e.error === 'not-allowed'
          ? 'the browser blocked speech until someone clicks the game window (the game-window script allows it)'
          : `speech failed (${e.error || 'unknown error'})`);
        finish(false);
      };
      // never started (stuck speech queue, blocked audio): give up on this line, subtitles carry on
      const watchdog = setTimeout(() => { if (!started && !my.dead) { ss.cancel(); this.fail('speech never started (no audio output, or the voice is unavailable)'); finish(false); } }, 4000);
      const hard = setTimeout(() => { if (!my.dead) finish(true); }, 4000 + (text.length * 160) / rate);
      if (ss.paused) ss.resume();
      ss.speak(u);
    });
  }

  // ---------------------------------------------------------------- the paid voice (only with both keys on the server)
  async fromServer(text) {
    const ctx = this.sfx.ctx;
    if (!ctx || ctx.state !== 'running') return null;
    try {
      const r = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
      if (r.status === 204 || !r.ok) return null;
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
          this.duck(true);
          const end = () => { clearInterval(timer); onAmp?.(0); this.duck(false); done(); };
          src.onended = end;
          src.start();
          this.now = { stop: () => { try { src.stop(); } catch { /* done */ } end(); } };
        }),
      };
    } catch { return null; }
  }

  duck(on) { this.music()?.duck?.(on, this.c.duckMusic); }
  stop() { const n = this.now; this.now = null; n?.stop(); this.duck(false); }
}
