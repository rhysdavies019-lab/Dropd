// The end of the round: the most dramatic part of the stream.
//
//  Nearly done (by how much dirt is left, game.config.json → hype.stages, default 10 / 5 / 2 %):
//    stage 1  Gaz perks up and sits forward: "We might actually do this…"
//    stage 2  dancing in his chair, the music starts building, a small countdown chip on screen
//    stage 3  full celebration: dancing, wings up, hype music, his room lights pulse, "DON'T. TOUCH. ANYTHING."
//             and the cleaner speeds up and goes straight for the last patches
//  then the floor's clean → the big 10…0 countdown (main.js) → win.
//
//  Mess during stage 2/3 or the countdown: the music dies with a record scratch and Gaz reacts, scaled by how
//  close he was and how big the gift was: annoyed → fuming → meltdown → legendary (under 1%, once a round).
//  The culprit goes straight on the WANTED poster; doing it again escalates ("DAVE. AGAIN?!").
//
//  A reset gift wipes the pool back to filthy: lights out, silence, total breakdown, pigeon threats.
//  During the countdown it gets its own, ultimate sequence.
//
// Every list (lines and whole sequences) is a shuffle bag, so the rage and the celebrations rotate round to round.
import { fill } from '../character/lines.js';
import { TIERS } from './events.js';

const DEFAULTS = { stages: [10, 5, 2], legendaryBelow: 1, focusSpeed: 1.15, musicVolume: 0.7, offenderOnPoster: true };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- what he says
export const HYPE_LINES = {
  party: ["{NAME}!!! OH WE ARE DANCING NOW!", "{NAME} YOU BEAUTIFUL HUMAN! PARTY AT THE POOL!", "Somebody stop me. Actually DON'T. Cheers {name}!", "{NAME}! That's the best thing that's happened to me all YEAR!", "Is this what joy feels like? {NAME}, I think I'm feeling JOY!"],
  party_after: ["Right. Composure. I'm composed. I'm NOT composed.", "My nan's going to see this. Worth it. {name}, legend.", "I've pulled something. Don't care. {NAME}!", "Okay okay okay. Back to work. One more spin. FINE, two."],
  chaos_party: ["{NAME}. You know what? FINE. If we're going down, we're going down DANCING!", "I'm not crying, I'm DANCING. There's a difference, {name}!", "This is a stress dance. Don't look at me. {NAME}!"],
  chaos_party_after: ["I hate it here. {name}, I hate it here.", "Okay. Dance over. Rage resumes. {NAME}!", "That was a cry for help, {name}. Nobody helped."],
  stage1: ["We might actually do this…", "Hang on. Hang on. Is that… nearly clean?", "Oh. Oh, we're close. Nobody breathe.", "Is it… is it happening? Chat, is it happening?"],
  stage1_again: ["Right. Close again. Don't get excited. I'm getting excited.", "Nearly back. Nobody. Move.", "We go again. Quietly. Very quietly."],
  stage2: ["Oh we are SO close. Chat. CHAT.", "Little dance? Little dance. Just a small one.", "I can see the tiles. I can SEE THE TILES.", "Five percent. FIVE. Don't you dare."],
  stage2_again: ["Back in it! Little dance, we've earned it. Again.", "And we're nearly back! Don't. Even. Think about it."],
  stage3: ["DON'T. TOUCH. ANYTHING.", "THIS IS IT! NOBODY TOUCH ANYTHING!", "LOOK AT IT! LOOK AT THAT FLOOR! HANDS OFF!", "WE'RE THERE! DON'T YOU DARE! DON'T! YOU! DARE!"],
  stage3_again: ["WE'RE BACK! AND THIS TIME NOBODY TOUCHES ANYTHING!", "AGAIN! WE'RE THERE AGAIN! HANDS. OFF."],
  countdown_tick: { 3: ["THREE…", "Three… don't you dare…", "THREE!"], 2: ["TWO…", "Two… nearly…", "TWO!"], 1: ["ONE…", "One… ONE…", "ONE!!!"] },

  annoyed: ["…{name}. Really.", "…Wow. Cheers, {name}.", "…{name}. Seriously?", "…I saw that, {name}. I saw that.", "…Unbelievable. {name}."],
  annoyed_again: ["{NAME}. AGAIN?!", "{name}. Again. Really. AGAIN.", "Oh it's {name} again. Course it is."],
  fuming: ["{name}! We were SO close!", "Oh you're joking, {name}! YOU'RE JOKING!", "{NAME}! I WAS DANCING!", "Nope. No. {name}, WHY?"],
  fuming_again: ["{NAME}! AGAIN?! WHAT DID I EVER DO TO YOU?!", "{name}, that's TWICE! TWICE!"],
  meltdown: ["{NAME}!!! WHY?! WHY WOULD YOU DO THAT?!", "NO! NO NO NO! {NAME}!!! I'M GOING TO LOSE IT!", "{NAME}!!! TWENTY MINUTES! TWENTY! MINUTES!", "THAT'S IT! {NAME}, YOU'RE ON THE POSTER! FOREVER!"],
  meltdown_again: ["{NAME}! AGAIN?! AGAIN?!?! I CAN'T! I CAN'T DO THIS!", "OF COURSE IT'S {NAME}! OF COURSE IT IS! AGAIN!"],
  meltdown_after: ["…I'm fine. I'm fine. I'm not fine.", "…Right. Right. Deep breaths.", "…I need a minute.", "…Back to work then. Brilliant."],
  legendary_quiet: ["…", "…{name}.", "…hello, {name}.", "…"],
  legendary_explode: ["{NAME}!!! I WAS NEARLY THERE!!! I'M GOING TO FIND YOU!!!", "WE WERE AT ZERO! ZERO!!! {NAME}!!!", "YOU! {NAME}! YOU ABSOLUTE! I CAN'T EVEN SAY IT ON STREAM!", "{NAME}!!! I'M PUTTING YOUR NAME ON EVERY WALL IN THIS BUILDING!"],
  reset_quiet: ["…", "…what.", "…no.", "…did someone just…"],
  reset_breakdown: ["IT'S ALL BACK! ALL OF IT! EVERY! SINGLE! BIT!", "{NAME}!!! THE WHOLE POOL! THE WHOLE! POOL!", "FROM THE START?! {NAME}, FROM THE START?!", "I CLEANED THAT! I CLEANED ALL OF THAT! {NAME}!!!"],
  pigeon: ["That's it. I quit. I'm going to become a pigeon.", "I'm done. I'm off to be a pigeon. Pigeons don't mop.", "You know what? Pigeon. I'm becoming a pigeon. Bins, chips, no mopping. Bye.", "Pigeon. That's the dream now. Just a pigeon on a roof. No pool."],
  ult_quiet: ["…we were counting down.", "…we were on the countdown.", "…chat. We were on the countdown."],
  ult_laugh: ["Ha. Haha. HAHAHAHA.", "Heh. Hehe. HAHAHAHAHA."],
  ult_floor: ["I live down here now.", "I'm just going to stay down here. Forever.", "Nope. Staying on the floor. Floor's nice. Floor doesn't reset."],
  ult_explode: ["{NAME}!!! THE COUNTDOWN!!! YOU RESET IT ON THE COUNTDOWN!!!", "ON! THE! COUNTDOWN! {NAME}!!! WHO DOES THAT?!", "{NAME}!!! YOU'VE GONE AND DONE IT NOW! THE WHOLE THING! ON THE COUNTDOWN!"],
  ult_pigeon: ["That's it. I'm a pigeon now. This is my last stream as a gull.", "Coo. That's all I say now. Coo. I'm a pigeon. Goodbye.", "Pigeon. Me. Starting tomorrow. Actually starting now. Coo."],

  panic: ["NO NO NO NO NO!", "NOT THE POOL! ANYTHING BUT THE POOL!", "{NAME}! DON'T YOU DARE!", "I CAN'T WATCH! I CAN'T WATCH!", "ALL THAT MOPPING! NO!", "THIS CAN'T BE HAPPENING!", "{NAME}, WHAT ARE YOU DOING?!"],
  panic_more: ["ANOTHER ONE?! {NAME}?!", "MORE?! WHY IS THERE MORE?!", "{NAME} TOO?! ARE YOU ALL IN ON THIS?!"],
  saved: ["{HERO}!!! YOU ABSOLUTE HERO!", "{HERO} SAVED IT! {HERO}! LEGEND!", "Oh {hero}. I could cry. You're going on the wall.", "{HERO}! I LOVE YOU! I'M NAMING THE DEEP END AFTER YOU!"],
  saved_after: ["Hero plaque. Right there. Forever.", "That's going on the wall, {hero}. Proper hero.", "Phew. PHEW. Right. Back to it."],
  win: ["WE DID IT! WE ACTUALLY DID IT!", "CLEAN! IT'S CLEAN! GET IN!", "LOOK AT THAT! SPOTLESS! I'M A GENIUS!", "YES! YES! THAT'S HOW YOU CLEAN A POOL!"],
  win_thanks: ["Massive thanks to {names} for the help!", "Big love to {names}, proper legends!", "Couldn't have done it without {names}. Well. I could. But cheers!", "Shout out to Team Gaz: {names}!"],
  win_solo: ["And I did that all on my own. As usual.", "No help. None. Just me and a scrubber. Respect."],
};

// ---------------------------------------------------------------- how he reacts (variants per level; a step can play a state,
// say a line (from the list named), trigger a room effect / sound, or just wait)
// big gifts: a dance party on the Gaz cam (Team Gaz) or a furious "fine, we'll DANCE then" (Team Chaos)
const PARTY = {
  gaz: [
    [{ st: 'shock', ms: 700 }, { fx: 'disco', fx2: 'boogie', fxMs: 9000, burst: 0, say: 'party', st: 'dance', ms: 3000 }, { fx: 'spin', fxMs: 900, st: 'dance', ms: 1000 }, { say: 'party_after', st: 'dance', ms: 3400 }],
    [{ fx: 'disco', fx2: 'spin', fxMs: 900, say: 'party', st: 'celebrate', ms: 2600 }, { fx: 'boogie', fxMs: 6500, st: 'dance', ms: 3200 }, { fx: 'spin', fxMs: 900, say: 'party_after', st: 'dance', ms: 3000 }],
    [{ st: 'shock', ms: 600 }, { st: 'deadpan', ms: 700 }, { fx: 'disco', fx2: 'boogie', fxMs: 9000, say: 'party', st: 'dance', ms: 3200 }, { fx: 'spin', fxMs: 900, st: 'dance', ms: 1100 }, { fx: 'spin', fxMs: 900, say: 'party_after', st: 'dance', ms: 3000 }],
  ],
  chaos: [
    [{ st: 'shock', ms: 900 }, { st: 'deadpan', ms: 1200 }, { fx: 'disco', fx2: 'boogie', fxMs: 7000, say: 'chaos_party', st: 'dance', ms: 3400 }, { fx: 'slam', sfx: 'thunk', say: 'chaos_party_after', st: 'rage', ms: 2600 }],
    [{ fx: 'shake', st: 'rage', ms: 1200 }, { fx: 'disco', fx2: 'boogie', fxMs: 6500, say: 'chaos_party', st: 'dance', ms: 3400 }, { fx: 'spin', fxMs: 900, st: 'dance', ms: 1000 }, { say: 'chaos_party_after', st: 'slump', ms: 2400 }],
  ],
};

// the voice / expression each kind of line gets (otherwise it follows the gesture)
const LINE_EMOTION = {
  annoyed: 'deadpan', fuming: 'outraged', meltdown: 'outraged', meltdown_after: 'muttering',
  legendary_quiet: 'deadpan', legendary_explode: 'outraged', legendary: 'outraged',
  reset_quiet: 'deadpan', reset_breakdown: 'muttering', pigeon: 'muttering', reset: 'outraged', reset_countdown: 'outraged',
  ult_quiet: 'deadpan', ult_laugh: 'hype', ult_floor: 'muttering', ult_explode: 'outraged', ult_pigeon: 'muttering',
  party: 'hype', party_after: 'smug', chaos_party: 'outraged', chaos_party_after: 'muttering',
};

const SEQ = {
  annoyed: [
    [{ st: 'shock', ms: 1100 }, { wait: 500 }, { say: 'annoyed', st: 'deadpan', ms: 2800 }],
    [{ st: 'shock', ms: 900 }, { st: 'side_eye', ms: 1500 }, { say: 'annoyed', st: 'deadpan', ms: 2600 }],
    [{ st: 'shock', ms: 800 }, { say: 'annoyed', st: 'facepalm', ms: 2800 }],
  ],
  fuming: [
    [{ st: 'shock', ms: 700 }, { say: 'fuming', st: 'point', ms: 2600 }, { fx: 'shake', st: 'rage', ms: 1500 }],
    [{ st: 'deadpan', ms: 1200 }, { fx: 'slam', sfx: 'thunk', say: 'fuming', st: 'rage', ms: 2600 }],
    [{ st: 'shock', ms: 900 }, { say: 'fuming', st: 'rage', ms: 2400 }, { st: 'facepalm', ms: 1700 }],
  ],
  meltdown: [
    [{ st: 'shock', ms: 600 }, { fx: 'shake', sfx: 'boom', burst: 26, say: 'meltdown', st: 'rage', ms: 3200 }, { fx: 'slam', sfx: 'thunk', st: 'rage', ms: 700 }, { fx: 'slam', sfx: 'thunk', fx2: 'tilt', fxMs: 7000, st: 'rage', ms: 800 }, { say: 'meltdown_after', st: 'slump', ms: 2600 }],
    [{ fx: 'shake', burst: 22, say: 'meltdown', st: 'rage', ms: 2800 }, { fx: 'tilt', fxMs: 7000, sfx: 'thunk', wait: 200 }, { fx: 'slam', sfx: 'thunk', st: 'rage', ms: 900 }, { fx: 'slam', sfx: 'thunk', burst: 14, st: 'rage', ms: 900 }, { say: 'meltdown_after', st: 'deadpan', ms: 2600 }],
    [{ st: 'shock', ms: 1000 }, { st: 'deadpan', ms: 900 }, { fx: 'slam', sfx: 'boom', fx2: 'tilt', fxMs: 7000, burst: 30, say: 'meltdown', st: 'rage', ms: 3400 }, { fx: 'shake', st: 'rage', ms: 900 }, { st: 'slump', ms: 2200 }],
  ],
  legendary: [
    [{ st: 'shock', ms: 1300 }, { fx: 'fall', sfx: 'thunk', wait: 1100 }, { fx: 'shake', sfx: 'boom', wait: 3600 }, { fx: 'climb', wait: 2800 }, { say: 'legendary_quiet', st: 'deadpan', ms: 3400 }, { wait: 700 },
      { fx: 'shake', sfx: 'boom', burst: 40, say: 'legendary_explode', st: 'rage', ms: 4000 }, { fx: 'slam', sfx: 'thunk', st: 'rage', ms: 800 }, { fx: 'slam', sfx: 'thunk', fx2: 'tilt', fxMs: 9000, burst: 20, st: 'rage', ms: 900 }, { say: 'meltdown_after', st: 'slump', ms: 2800 }],
    [{ st: 'shock', ms: 900 }, { st: 'deadpan', ms: 1800 }, { fx: 'fall', sfx: 'thunk', wait: 1200 }, { wait: 3800 }, { fx: 'climb', wait: 2800 }, { say: 'legendary_quiet', st: 'deadpan', ms: 3600 },
      { fx: 'slam', sfx: 'boom', fx2: 'tilt', fxMs: 9000, burst: 44, say: 'legendary_explode', st: 'rage', ms: 4200 }, { fx: 'shake', burst: 16, st: 'rage', ms: 1400 }, { say: 'meltdown_after', st: 'slump', ms: 2800 }],
  ],
  reset: [
    [{ fx: 'dark', fxMs: 3400, wait: 3400 }, { say: 'reset_quiet', st: 'shock', ms: 1800 }, { fx: 'shake', sfx: 'boom', burst: 36, say: 'reset_breakdown', st: 'rage', ms: 3800 },
      { fx: 'slam', sfx: 'thunk', st: 'rage', ms: 700 }, { fx: 'slam', sfx: 'thunk', fx2: 'tilt', fxMs: 12000, st: 'rage', ms: 800 }, { say: 'pigeon', st: 'slump', ms: 4400 }],
    [{ fx: 'dark', fxMs: 3800, wait: 3800 }, { st: 'deadpan', ms: 2200 }, { say: 'reset_quiet', st: 'shock', ms: 1500 }, { fx: 'slam', sfx: 'boom', fx2: 'tilt', fxMs: 12000, burst: 40, say: 'reset_breakdown', st: 'rage', ms: 4000 },
      { fx: 'shake', st: 'rage', ms: 1200 }, { say: 'pigeon', st: 'facepalm', ms: 4400 }],
  ],
  // reset on the countdown: the ultimate meltdown, always this one
  reset_countdown: [
    [{ fx: 'dark', fxMs: 5000, wait: 5000 }, { say: 'ult_quiet', st: 'deadpan', ms: 3000 }, { wait: 900 }, { say: 'ult_laugh', st: 'laugh', ms: 2600 },
      { fx: 'fall', sfx: 'thunk', wait: 1200 }, { wait: 2600 }, { say: 'ult_floor', st: 'slump', ms: 2800 }, { fx: 'climb', wait: 2800 },
      { fx: 'shake', sfx: 'boom', burst: 50, say: 'ult_explode', st: 'rage', ms: 4400 }, { fx: 'slam', sfx: 'thunk', st: 'rage', ms: 600 }, { fx: 'slam', sfx: 'thunk', st: 'rage', ms: 600 },
      { fx: 'slam', sfx: 'boom', fx2: 'tilt', fxMs: 14000, burst: 30, st: 'rage', ms: 900 }, { say: 'ult_pigeon', st: 'slump', ms: 4800 }],
  ],
};
// first-person body for each level (the camera / wings / scrubber)
const FP = {
  annoyed: ['stop_stare', 'head_shake'], fuming: ['double_take', 'rage_shake'], meltdown: ['rage_shake', 'drop'],
  legendary: ['stop_stare', 'drop', 'slump', 'look_up', 'rage_shake'], reset: ['look_up', 'drop', 'slump', 'rage_shake'],
  reset_countdown: ['stop_stare', 'drop', 'slump', 'look_up', 'rage_shake', 'slump'],
};
const LEVELS = ['annoyed', 'fuming', 'meltdown', 'legendary'];

// shuffle bags for anything (lines or sequences)
const bags = new Map();
function draw(list) {
  if (!list?.length) return null;
  let b = bags.get(list);
  if (!b || !b.left.length) { const last = b?.last; const left = list.map((_, i) => i).sort(() => Math.random() - 0.5); if (left.length > 1 && left[0] === last) left.push(left.shift()); b = { left, last }; bags.set(list, b); }
  const i = b.left.shift(); b.last = i;
  return list[i];
}

export class Hype {
  // ctx: { cfg(), character(), streamer(), agent, reactions, music, sfx, log, banner(text, ms, cls), chip(text|null, stage),
  //        setWanted(name), cancelCountdown(), countdownRunning(), helpers() }
  constructor(ctx) {
    this.x = ctx;
    this.stage = 0; this.left = 100; this.t = 0;
    this.lockUntil = 0;           // no stage changes while a rage / reset sequence plays
    this.seqId = 0;
    this.newRound();
  }
  get c() { return { ...DEFAULTS, ...(this.x.cfg() || {}) }; }
  get ch() { return this.x.character(); }
  // the end-of-round tension is on: mess now gets the big reactions
  get active() { return this.stage >= 2 || this.x.countdownRunning(); }
  get busy() { return this.now < this.lockUntil; }
  get now() { return performance.now() / 1000; }

  newRound() {
    this.stage = 0; this.reached = 0; this.legendaryUsed = false;
    this.offenders = new Map(); this.handled = new Set(); this.ruined = 0;
    this.lockUntil = 0;
    this.x.music.stop(0.2);
    this.release();
    this.ch?.room.clearFx();
    this.x.chip(null);
    this.focus(false);
  }
  focus(on) {
    const a = this.x.agent;
    a.focused = on; a.focusMul = on ? this.c.focusSpeed : 1; a.patchTries = null;
  }
  // the streamer brain leaves the Gaz cam alone while the hype owns it
  hold() { const s = this.x.streamer(); if (s) s.countdown = 'on'; }
  release() { const s = this.x.streamer(); if (s) s.countdown = null; }

  // ---------------------------------------------------------------- stages (called whenever the dirt is measured)
  update(dt, left) {
    this.t += dt;
    this.left = left;
    if (this.busy || this.x.countdownRunning()) { if (this.stage >= 1 && !this.busy) this.x.chip(this.chipText(), this.stage); return; }
    const [s1, s2, s3] = this.c.stages;
    const want = left <= s3 ? 3 : left <= s2 ? 2 : left <= s1 ? 1 : 0;
    // a little stickiness going back down, so specks of new dirt don't flick the stages on and off
    const thr = [Infinity, s1, s2, s3];
    if (want > this.stage) this.enter(want);
    else if (want < this.stage && left > thr[this.stage] + 0.6) this.leave(want);
    if (this.stage >= 1) this.x.chip(this.chipText(), this.stage); else this.x.chip(null);
  }
  chipText() {
    const pct = this.left < 10 ? this.left.toFixed(1) : Math.round(this.left);
    return [`NEARLY THERE · ${pct}% LEFT`, `ALMOST… ${pct}% LEFT`, `DON'T TOUCH ANYTHING · ${pct}%`][this.stage - 1];
  }
  enter(stage) {
    const again = this.reached >= stage;
    this.reached = Math.max(this.reached, stage);
    const from = this.stage;
    this.stage = stage;
    const ch = this.ch, m = this.x.music;
    this.x.log(`hype: stage ${stage}${again ? ' (again)' : ''} at ${this.left.toFixed(1)}% left`);
    if (stage >= 1) ch?.fx('forward', true);
    if (stage === 1) {
      this.release();
      ch?.say(this.line('stage1', again), { gesture: 'talk', emotion: 'muttering' });   // a hushed, can't-believe-it whisper
    }
    if (stage === 2) {
      this.hold();
      m.play('build', 0.25);
      this.danceAfter(this.line('stage2', again), 'laugh');
    }
    if (stage === 3) {
      this.hold();
      m.play('hype');
      ch?.fx('hype', true);
      ch?.burst('confetti', 40);
      this.focus(true);
      this.danceAfter(this.line('stage3', again), 'celebrate');
    }
    if (from < 2 && stage >= 2) this.x.sfx.play('ting');
  }
  leave(stage) {
    this.stage = stage;
    const ch = this.ch;
    if (stage < 3) { ch?.fx('hype', false); this.focus(false); if (this.x.music.mode === 'hype') this.x.music.play('build', 0.6); }
    if (stage < 2) { this.x.music.stop(); this.release(); if (ch && ['dance', 'celebrate'].includes(ch.state)) ch.cancel(); }
    if (stage < 1) ch?.fx('forward', false);
  }
  // say the line, then dance until something changes
  async danceAfter(text, gesture) {
    const ch = this.ch; if (!ch) return;
    const my = ++this.seqId;
    await ch.say(text, { gesture });
    if (my === this.seqId && this.stage >= 2 && !this.busy) ch.run('dance', { ms: 120000 });
  }
  line(key, again) { return draw((again && HYPE_LINES[`${key}_again`]) || HYPE_LINES[key]); }

  // music builds as the last bits go
  tickMusic(left) {
    if (this.stage === 2 && !this.busy) { const [, s2, s3] = this.c.stages; this.x.music.setLevel(Math.min(1, 0.25 + 0.75 * (s2 - left) / Math.max(0.1, s2 - s3))); }
  }

  // ---------------------------------------------------------------- the countdown (main.js runs the numbers)
  countdownStart() {
    this.hold();
    if (this.x.music.mode !== 'hype') this.x.music.play('hype');
    this.ch?.fx('hype', true); this.ch?.fx('forward', true);
    this.x.chip(null);
  }
  countdownTick(n) {
    if (n > 3) return;
    this.x.music.roll(n === 1 ? 1.4 : 0.6);
    const text = draw(HYPE_LINES.countdown_tick[n]);
    if (text) this.ch?.speakOnly(text, 1.2, 'hype');
  }

  // ---------------------------------------------------------------- someone made a mess
  // returns true when the hype took care of it (so the normal gift reaction is skipped)
  onMess(ev) {
    if (!ev) return false;
    if (this.handled.has(ev.id ?? ev)) return true;
    if (!this.active) return false;
    this.handled.add(ev.id ?? ev);
    const cd = this.x.countdownRunning();
    const left = this.left;
    const close = cd || left < this.c.legendaryBelow ? 3 : left <= this.c.stages[2] ? 2 : 1;
    const rank = ev.type === 'gift' ? Math.max(1, TIERS.indexOf(ev.tier) + 1) : 1;
    const big = rank >= 3;
    let level = close === 3 ? 'legendary' : big ? 'meltdown' : close === 2 ? 'fuming' : 'annoyed';
    const name = ev.nickname || 'someone';
    const times = (this.offenders.get(name) || 0) + 1;
    this.offenders.set(name, times);
    const again = times > 1;
    if (again && level !== 'legendary') level = LEVELS[Math.min(2, LEVELS.indexOf(level) + 1)];
    if (level === 'legendary') { if (this.legendaryUsed) level = 'meltdown'; else this.legendaryUsed = true; }
    this.rage(level, ev, { again, inCountdown: cd, close });
    return true;
  }
  rage(level, ev, { again = false, inCountdown = false } = {}) {
    const name = ev?.nickname || 'someone';
    this.ruined++;
    this.x.log(`hype: ${level}${again ? ' (repeat offender)' : ''} — ${name} at ${this.left.toFixed(1)}% left${inCountdown ? ' (on the countdown)' : ''}`);
    this.x.music.scratch();
    if (inCountdown) this.x.cancelCountdown();
    if (this.c.offenderOnPoster) this.x.setWanted(name);
    if (level === 'meltdown' || level === 'legendary') this.x.banner(again ? `${name.toUpperCase()}\nAGAIN?!` : `RUINED BY\n${name.toUpperCase()}`, 2600, 'rage');
    this.x.reactions.react({ nickname: name, team: 'chaos', tier: 'huge', coins: level === 'legendary' ? 9999 : 1500, fp: FP[level], noRig: true });
    this.stage = 0;
    this.x.chip(null);
    this.focus(false);
    this.play(SEQ[level], { name, again }, (again && HYPE_LINES[`${level}_again`]) ? { [level]: `${level}_again` } : {});
  }

  // ---------------------------------------------------------------- big gifts: the dance party
  // main.js calls this for big / huge gifts outside the end of the round. Returns true if the party is on.
  party(ev) {
    if (this.active || this.busy || !this.ch) return false;
    const now = this.now, c = this.c;
    if (now - (this.lastParty || -1e9) < (c.partyCooldown ?? 15)) return false;
    this.lastParty = now;
    const team = ev.team === 'gaz' ? 'gaz' : 'chaos', name = ev.nickname || 'someone';
    this.x.log(`hype: dance party for ${name} (${team} ${ev.tier})`);
    this.ch.burst('confetti', ev.tier === 'huge' ? 120 : 70);
    this.x.sfx.play('win');
    const m = this.x.music;
    if (!m.mode && !m.hero) {
      m.clip(team === 'gaz' ? 'party' : 'chaosParty').then((ok) => { if (!ok && !m.mode) { m.play('hype'); setTimeout(() => { if (m.mode === 'hype' && !this.active) m.stop(0.8); }, 9500); } });
    }
    this.play(PARTY[team], { name });
    return true;
  }

  // ---------------------------------------------------------------- reset: the whole pool back to filthy
  reset(ev, { during = this.active } = {}) {
    const name = ev?.nickname || 'someone';
    this.x.log(`hype: RESET by ${name}${during ? ' ON THE COUNTDOWN' : ''}`);
    if (this.x.music.mode) this.x.music.scratch(); else this.x.music.stop(0);
    if (this.x.countdownRunning()) this.x.cancelCountdown();
    this.x.setWanted(name);
    this.handled.add(ev?.id ?? ev);
    this.stage = 0; this.reached = 0; this.legendaryUsed = false; this.offenders = new Map();
    this.focus(false);
    this.x.chip(null);
    const key = during ? 'reset_countdown' : 'reset';
    this.x.reactions.react({ nickname: name, team: 'chaos', tier: 'huge', coins: 99999, fp: FP[key], noRig: true });
    this.play(SEQ[key], { name });
    return during;
  }

  // ---------------------------------------------------------------- the reset save window (main.js runs the clock)
  async panic(ev, { more = false } = {}) {
    const ch = this.ch; if (!ch) return;
    const name = ev?.nickname || 'someone';
    const my = ++this.seqId;
    this.lockUntil = this.now + 999;
    this.hold();
    if (!more) { ch.cancel(); ch.room.clearFx(); ch.fx('forward', true); }
    this.x.reactions.react({ nickname: name, team: 'chaos', tier: 'huge', coins: 3000, fp: more ? ['double_take'] : ['stop_stare', 'look_up', 'head_shake'], noRig: true });
    await ch.say(fill(draw(more ? HYPE_LINES.panic_more : HYPE_LINES.panic), { name }), { gesture: 'shock', ms: 2200, emotion: 'outraged' });
    // then keeps panicking until the window closes
    let i = 0;
    while (my === this.seqId) {
      const st = ['rage', 'shock', 'facepalm', 'shock'][i++ % 4];
      if (i % 2 === 0) { ch.fx('shake'); ch.burst('feathers', 8); }
      if (i % 3 === 0) await ch.say(fill(draw(HYPE_LINES.panic), { name }), { gesture: st, ms: 2000 });
      else await ch.run(st, { ms: 1300 });
    }
  }
  async saved(hero) {
    const ch = this.ch;
    const my = ++this.seqId;
    this.x.log(`hype: pool SAVED by ${hero}`);
    if (!ch) return;
    ch.cancel(); ch.room.clearFx();
    ch.setHero(hero);
    ch.burst('confetti', 80);
    this.x.reactions.react({ nickname: hero, team: 'gaz', tier: 'huge', coins: 3000, fp: ['look_up', 'fist_pump', 'happy_bounce'], noRig: true });
    this.lockUntil = this.now + 12;
    await ch.say(fill(draw(HYPE_LINES.saved), { hero }), { gesture: 'celebrate', ms: 3200 });
    if (my !== this.seqId) return;
    await ch.say(fill(draw(HYPE_LINES.saved_after), { hero }), { gesture: 'point', ms: 2600, emotion: 'hype' });
    if (my !== this.seqId) return;
    this.lockUntil = this.now + 1;
    this.release();
  }

  // ---------------------------------------------------------------- win
  async win() {
    this.x.music.victory();
    this.x.chip(null); this.focus(false); this.stage = 0;
    const ch = this.ch; if (!ch) return;
    this.hold();
    this.lockUntil = this.now + 60;
    const my = ++this.seqId;
    ch.cancel(); ch.room.clearFx(); ch.fx('hype', true);
    ch.burst('confetti', 90);
    await ch.say(draw(HYPE_LINES.win), { gesture: 'celebrate', ms: 3000 });
    if (my !== this.seqId) return;
    const helpers = this.x.helpers();
    const names = helpers.length ? helpers.slice(0, 3).join(', ').replace(/, ([^,]*)$/, ' and $1') : '';
    await ch.say(names ? fill(draw(HYPE_LINES.win_thanks), { names }) : draw(HYPE_LINES.win_solo), { gesture: 'wave', ms: 3200, emotion: 'hype' });
    if (my !== this.seqId) return;
    ch.run('dance', { ms: 6000 });
  }

  // ---------------------------------------------------------------- the sequence player
  async play(variants, vars, swap = {}) {
    const ch = this.ch;
    const steps = draw(variants);
    const my = ++this.seqId;
    const total = steps.reduce((s, st) => s + (st.ms || 0) + (st.wait || 0), 0);
    this.lockUntil = this.now + total / 1000 + 2;
    this.hold();
    ch?.cancel();
    ch?.room.clearFx();
    for (const st of steps) {
      if (my !== this.seqId || !ch) return;
      if (st.fx) ch.fx(st.fx, true, st.fx2 ? undefined : st.fxMs);
      if (st.fx2) ch.fx(st.fx2, true, st.fxMs);
      if (st.sfx) this.x.sfx.play(st.sfx);
      if (st.burst) ch.burst('feathers', st.burst);
      if (st.say) {
        const key = swap[st.say] || st.say;
        await ch.say(fill(draw(HYPE_LINES[key]) || '…', vars), { gesture: st.st || 'talk', ms: st.ms, emotion: st.emo || LINE_EMOTION[key.replace(/_again$/, '')] });
      } else if (st.st) await ch.run(st.st, { ms: st.ms });
      else if (st.wait) await sleep(st.wait);
    }
    if (my !== this.seqId) return;
    this.lockUntil = this.now + 1.5;
    this.release();
  }
}
