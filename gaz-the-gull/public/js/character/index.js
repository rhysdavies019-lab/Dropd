// The Gaz cam character. One front for every way of drawing him (game.config.json → character.mode):
//   "sprites"  pose images in assets/character/poses/ brought to life in code (falls back to the stand-in
//              until an idle pose exists)
//   "model"    a rigged 3D Gaz from assets/character/gaz.glb (falls back to sprites, then the stand-in)
//   "standin"  the illustrated layered SVG
// Everything else (reactions, the streamer brain, the countdown) only ever calls run(state) and say(text),
// with the state names from states.js, so it never cares which mode is on.
import { GazCamRoom } from './room.js';
import { StandInRenderer, SpriteRenderer, ModelRenderer } from './renderers.js';
import { chain, canonical, DURATION } from './states.js';

// how each gesture sounds (and looks) when he says a line with it
export const GESTURE_EMOTION = {
  talk: 'chill', read_chat: 'chill', wave: 'chill', nod: 'chill', idle: 'chill',
  laugh: 'hype', celebrate: 'hype', dance: 'hype',
  point: 'smug', side_eye: 'smug',
  shock: 'outraged', rage: 'outraged',
  deadpan: 'deadpan', facepalm: 'muttering', slump: 'muttering',
};

export { GazCamRoom };

export class Character {
  // host: the element the Gaz cam fills. cfg: the "character" block of game.config.json
  static async create(host, cfg = {}, { log = () => {} } = {}) {
    const room = new GazCamRoom(host, { chatLines: cfg.chatLines ?? 7, showRoom: cfg.showRoom !== false });
    const mode = cfg.mode || 'sprites';
    let r = null;
    if (mode === 'model') {
      try { r = await ModelRenderer.create(room.charEl, cfg.model || {}); }
      catch (e) { log(`character: no 3D model (${e.message || e}), trying sprites`); }
    }
    if (!r && (mode === 'model' || mode === 'sprites')) {
      try { r = await SpriteRenderer.create(room.charEl, cfg.sprites || {}); } catch (e) { log(`character: sprites failed (${e.message || e})`); }
      if (!r && mode === 'sprites') log('character: no poses in assets/character/poses/ yet, using the illustrated stand-in');
    }
    if (!r) r = await StandInRenderer.create(room.charEl);
    room.host.dataset.renderer = r.name;
    // pose images that already have the mic and mug in them: don't draw a second set
    if (r.name === 'sprites' && cfg.sprites?.hideDeskProps !== false) room.host.classList.add('gc-pose-props');
    log(`character: ${r.name}`);
    return new Character(room, r, cfg);
  }

  constructor(room, renderer, cfg) {
    this.room = room; this.r = renderer; this.cfg = cfg;
    this.state = null; this.run_ = 0;
    this.speaking = null;
  }
  get name() { return this.r.name; }
  get busy() { return this.r.busy || !!this.speaking; }

  // play a state (any name from states.js, or an old alias). Resolves true when it finished, false if cut off.
  async run(name, opts = {}) {
    const want = canonical(name);
    const st = chain(want).find((s) => this.r.has(s)) || 'idle';
    this.state = want;
    const my = ++this.run_;
    if (want === 'rage' && !this.r.ownFeathers) this.room.burst('feathers', 18);
    if (want === 'celebrate' || want === 'dance') this.room.burst('confetti', want === 'dance' ? 50 : 70);
    const ms = opts.ms ?? (name === 'settle' ? 900 : DURATION[want]);
    const ok = await this.r.play(st, ms, opts);
    if (my === this.run_) this.state = null;
    return ok;
  }
  cancel() { this.run_++; this.r.cancel(); }   // (the voice carries on: cancel() is also used to switch animation mid-line)
  setMood(m) { this.mood = m; this.r.setMood(m); this.room.setMood(m); }
  recoverStep() { return this.r.recoverStep?.() || false; }

  // Gaz says something: subtitle typed out, a gesture state while he talks, his voice in the line's emotion,
  // and a little cartoon emote by his head (anger mark, sparkles, "…") so his expression changes with the line.
  // emotion: chill | muttering | outraged | hype | smug | deadpan (worked out from the gesture if not given)
  async say(text, { gesture = 'talk', ms, interrupt = true, emotion, voice } = {}) {
    if (!text) return false;
    if (this.speaking && !interrupt) return false;
    this.stopTalk();
    const token = (this.speaking = { text });
    emotion ||= GESTURE_EMOTION[canonical(gesture)] || 'chill';
    const clip = await this.voice?.prepare(text, emotion, voice).catch(() => null);
    if (this.speaking !== token) return false;                 // something else spoke while the line was got ready
    const said = clip?.text || text;
    const words = said.split(/\s+/).length;
    const dur = clip ? Math.max(ms || 0, clip.duration * 1000 + 250) : (ms ?? Math.max(1600, Math.min(7000, words * 330 + 600)));
    this.room.caption(said, dur / 1000);
    this.room.emote(emotion, Math.min(dur, 3500));
    const speech = clip ? clip.play((a) => { if (this.speaking === token) this.r.setTalk(a); }) : null;
    if (!clip) this.envelope(said, dur, token);
    this.onSay?.(said);
    const ok = await this.run(gesture, { ms: dur });
    // the browser voice's timing is only an estimate: let him finish the sentence (keeps talking in idle)
    if (speech && ok && this.speaking === token) await Promise.race([speech, new Promise((r) => setTimeout(r, 5000))]);
    if (this.speaking === token) this.stopTalk(false);
    return ok;
  }
  // words over whatever animation is already playing (no gesture of its own): subtitle + voice + beak
  async speakOnly(text, seconds, emotion = 'chill') {
    if (!text) return;
    const clip = await this.voice?.prepare(text, emotion).catch(() => null);
    const said = clip?.text || text;
    const dur = clip ? clip.duration + 0.25 : (seconds ?? Math.max(1.4, said.split(/\s+/).length * 0.33 + 0.6));
    this.room.caption(said, dur);
    this.room.emote(emotion, Math.min(dur * 1000, 3000));
    if (clip) return clip.play((a) => this.r.setTalk(a));
    const token = { text }; this.envelope(said, dur * 1000, token, true);
  }
  // a syllable-ish made-up mouth movement: open on vowels, shut on gaps and punctuation
  envelope(text, dur, token, free = false) {
    clearInterval(this.talkTimer);
    const chars = [...text], step = dur / Math.max(1, chars.length);
    let i = 0;
    this.talkTimer = setInterval(() => {
      if (!free && this.speaking !== token) return clearInterval(this.talkTimer);
      const c = chars[Math.floor(i)] || ' ';
      i += Math.max(1, 70 / step);
      const amp = /[aeiouyAEIOUY]/.test(c) ? 0.55 + Math.random() * 0.45 : /[.,!?…]/.test(c) ? 0 : /\s/.test(c) ? 0.08 : 0.25;
      this.r.setTalk(amp);
      if (i >= chars.length) { clearInterval(this.talkTimer); this.r.setTalk(0); }
    }, 70);
  }
  stopTalk(stopVoice = true) { clearInterval(this.talkTimer); this.talkTimer = null; this.speaking = null; this.r.setTalk(0); if (stopVoice) this.voice?.stop(); }
  setTalk(a) { this.r.setTalk(a); }

  // the room bits, passed through
  addChat(user, text, id) { return this.room.addChat(user, text, id); }
  highlightChat(id) { this.room.highlightChat(id); }
  setWanted(name) { this.room.setWanted(name); }
  setHero(name) { this.room.setHero(name); }
  fx(name, on, ms) { this.room.fx(name, on, ms); if (name === 'tilt' && on && this.r.rig) this.r.rig.props.headsetWonky = 1; }
  burst(kind, n) { this.room.burst(kind, n); }
}
