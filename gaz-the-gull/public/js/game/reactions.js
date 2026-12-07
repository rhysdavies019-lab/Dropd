// Gaz's reactions to what viewers do. Every gift effect triggers one.
// A reaction is a sequence: a first-person body move (the camera / wings / scrubber, run by agent.react)
// plus one or more desk-cam states on the rig. Sequences are drawn from a shuffle bag per team + tier,
// so the same one doesn't come round again until the others have played.
// (Phase 5 grows this into the full variation system: more sequences, no repeats within 30 min, legendaries.)
import { TIERS } from './events.js';

// fp: first-person body move(s), played in order. rig: desk-cam states, played in order.
export const SEQUENCES = {
  chaos: {
    small: [
      { id: 'side-eye',      fp: ['glance'],               rig: ['side_eye'] },
      { id: 'clock-it',      fp: ['stop_stare'],           rig: ['stare'] },
      { id: 'tut',           fp: ['head_shake'],           rig: ['side_eye', 'settle'] },
      { id: 'wait-what',     fp: ['double_take'],          rig: ['freeze', 'side_eye'] },
      { id: 'unbothered',    fp: ['glance'],               rig: ['deadpan'] },
      { id: 'sigh',          fp: ['sigh'],                 rig: ['stare', 'settle'] },
    ],
    medium: [
      { id: 'double-take',   fp: ['double_take'],          rig: ['freeze', 'disbelief'] },
      { id: 'shake-head',    fp: ['head_shake', 'sigh'],   rig: ['disbelief', 'settle'] },
      { id: 'facepalm',      fp: ['facepalm'],             rig: ['side_eye', 'settle'] },
      { id: 'dead-stare',    fp: ['stop_stare'],           rig: ['freeze', 'stare'] },
      { id: 'slump',         fp: ['slump'],                rig: ['disbelief'] },
      { id: 'look-up',       fp: ['look_up', 'head_shake'],rig: ['stare', 'side_eye'] },
    ],
    big: [
      { id: 'drop-it',       fp: ['drop'],                 rig: ['freeze', 'meltdown'] },
      { id: 'rage',          fp: ['rage_shake'],           rig: ['meltdown'] },
      { id: 'give-up',       fp: ['slump'],                rig: ['disbelief', 'collapse'] },
      { id: 'floored',       fp: ['drop'],                 rig: ['collapse'] },
      { id: 'palm-melt',     fp: ['facepalm', 'sigh'],     rig: ['meltdown', 'settle'] },
      { id: 'triple',        fp: ['double_take', 'rage_shake'], rig: ['freeze', 'disbelief', 'meltdown'] },
    ],
    huge: [
      { id: 'total-loss',    fp: ['stop_stare', 'drop'],   rig: ['freeze', 'meltdown', 'collapse'] },
      { id: 'rage-quit',     fp: ['rage_shake', 'slump'],  rig: ['meltdown', 'collapse'] },
      { id: 'why-me',        fp: ['look_up', 'drop'],      rig: ['disbelief', 'meltdown'] },
      { id: 'thousand-yard', fp: ['stop_stare', 'slump'],  rig: ['stare', 'collapse'] },
      { id: 'lose-it',       fp: ['double_take', 'rage_shake'], rig: ['freeze', 'meltdown', 'collapse'] },
    ],
  },
  gaz: {
    small: [
      { id: 'nod',           fp: ['happy_bounce'],         rig: ['nod'] },
      { id: 'cheers',        fp: ['look_corner'],          rig: ['salute'] },
      { id: 'yes',           fp: ['fist_pump'],            rig: ['happy'] },
      { id: 'bop',           fp: ['happy_bounce'],         rig: ['happy'] },
      { id: 'ta',            fp: ['look_corner'],          rig: ['nod'] },
    ],
    medium: [
      { id: 'pump',          fp: ['fist_pump'],            rig: ['happy', 'salute'] },
      { id: 'lets-go',       fp: ['happy_bounce', 'fist_pump'], rig: ['celebrate'] },
      { id: 'grateful',      fp: ['look_corner', 'happy_bounce'], rig: ['salute', 'happy'] },
      { id: 'beam',          fp: ['fist_pump'],            rig: ['happy'] },
      { id: 'right-then',    fp: ['happy_bounce'],         rig: ['nod', 'happy'] },
    ],
    big: [
      { id: 'hero',          fp: ['fist_pump', 'happy_bounce'], rig: ['celebrate', 'salute'] },
      { id: 'woo',           fp: ['happy_bounce', 'fist_pump'], rig: ['celebrate'] },
      { id: 'legend',        fp: ['look_corner', 'fist_pump'],  rig: ['salute', 'celebrate'] },
      { id: 'ecstatic',      fp: ['fist_pump'],            rig: ['happy', 'celebrate'] },
      { id: 'tearful',       fp: ['look_corner', 'happy_bounce'], rig: ['disbelief', 'happy'] },
    ],
    huge: [
      { id: 'saviour',       fp: ['look_up', 'fist_pump'], rig: ['disbelief', 'celebrate'] },
      { id: 'party',         fp: ['happy_bounce', 'fist_pump'], rig: ['celebrate', 'happy'] },
      { id: 'salute-hero',   fp: ['look_corner', 'fist_pump'],  rig: ['salute', 'celebrate'] },
      { id: 'cant-believe',  fp: ['double_take', 'happy_bounce'], rig: ['freeze', 'celebrate'] },
      { id: 'champ',         fp: ['fist_pump', 'happy_bounce'], rig: ['celebrate', 'salute'] },
    ],
  },
};

// a shuffle bag: every item comes out once before any repeats, and never the same one twice in a row
class Bag {
  constructor(n) { this.n = n; this.items = []; this.last = -1; }
  draw() {
    if (!this.items.length) {
      this.items = [...Array(this.n).keys()];
      for (let i = this.items.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.items[i], this.items[j]] = [this.items[j], this.items[i]]; }
      if (this.items.length > 1 && this.items[this.items.length - 1] === this.last) this.items.unshift(this.items.pop());
    }
    return (this.last = this.items.pop());
  }
}

export class Reactions {
  constructor({ agent, getRig, log }) {
    this.agent = agent; this.getRig = getRig; this.log = log || (() => {});
    this.bags = {};
    this.queue = [];               // reactions waiting their turn
    this.current = null;           // { rank, until }
    this.heat = 0;                 // how wound up Gaz is (chaos coins, cooling off over time)
    this.mood = 'calm';
    this.rigRun = 0;               // bumps whenever a new rig sequence starts (cancels the old chain)
    this.recoverT = 0;
    this.restUntil = 0;
    this.t = 0;
  }

  draw(team, tier) {
    const list = SEQUENCES[team]?.[tier] || SEQUENCES.chaos.small;
    const key = `${team}.${tier}`;
    const bag = (this.bags[key] ||= new Bag(list.length));
    return list[bag.draw() % list.length];
  }

  // react to a gift effect. info: { team, tier, focus, lead, fp, coins }
  react(info) {
    const seq = this.draw(info.team, info.tier);
    let fp = info.fp ? [...info.fp] : [...seq.fp];
    if (info.lead && !info.fp) fp = [info.lead, ...fp];
    const r = { ...info, seq, fpKinds: fp, rank: TIERS.indexOf(info.tier) + 1 };
    // busy (lots of gifts at once): small/medium reactions shrink to a quick glance so he still gets some cleaning done
    const busy = this.queue.length >= 1 || (this.current && this.t < this.current.until);
    if (busy && r.rank <= 2 && !info.fp) r.fpKinds = ['glance'];
    // chaos heats Gaz up, help calms him down
    const w = Math.log10(1 + (info.coins || 1)) + 0.5;
    this.heat = Math.max(0, this.heat + (info.team === 'chaos' ? w : -w * 0.8));
    this.updateMood();
    // a bigger reaction interrupts a smaller one; otherwise it waits (briefly) for its turn
    const canPlay = !this.current || r.rank > this.current.rank || (r.rank >= 3 && r.rank >= this.current.rank);
    if (canPlay && this.t >= this.restUntil - (r.rank >= 3 ? 99 : 0)) this.play(r);
    else {
      this.queue.push(r);
      // too many waiting: the smallest one just gets its desk-cam reaction, no first-person pause
      if (this.queue.length > 4) {
        const i = this.queue.findIndex((q) => q.rank === Math.min(...this.queue.map((x) => x.rank)));
        const [drop] = this.queue.splice(i, 1);
        if (drop) this.runRig(drop.seq.rig.slice(0, 1), false);
      }
    }
    return seq.id;
  }

  play(r) {
    const dur = this.agent.react(r.fpKinds, r.focus, r.hold);
    this.current = { rank: r.rank, until: this.t + dur };
    this.restUntil = this.t + dur + 1.2;          // a moment of scrubbing before the next small reaction
    if (!r.noRig) this.runRig(r.seq.rig, r.rank >= 3);   // noRig: the end-of-round hype runs the Gaz cam itself
    this.log(`Gaz reacts: ${r.seq.id} (${r.team} ${r.tier})`);
    this.onPlay?.(r);
  }

  async runRig(states, settle) {
    const rig = this.getRig(); if (!rig) return;
    const my = ++this.rigRun;
    for (const s of states) {
      if (my !== this.rigRun) return;
      const ok = await rig.run(s);
      if (!ok) return;           // interrupted by something newer
    }
    if (settle && my === this.rigRun) rig.run('settle');
  }

  // reading chat: glance at the corner, slow right down for a moment
  // quiet: the first-person body only (the streamer brain runs the Gaz cam itself)
  readChat(seconds, { quiet = false } = {}) {
    if (this.current && this.t < this.current.until) return false;
    const dur = this.agent.react(['read_chat'], null, seconds);
    this.current = { rank: 0, until: this.t + dur };
    const rig = this.getRig();
    if (!quiet && rig && !rig.busy) { ++this.rigRun; rig.run('read_chat'); }
    return true;
  }

  updateMood() {
    const m = this.heat > 9 ? 'chaos' : this.heat > 4 ? 'stressed' : 'calm';
    // chaos mood makes his mopping sloppier
    this.agent.sloppy = Math.min(0.8, this.heat / 14);
    if (m !== this.mood) {
      this.mood = m;
      this.getRig()?.setMood(m);
      this.log(`Gaz mood: ${m}`);
    }
  }

  update(dt) {
    this.t += dt;
    this.heat = Math.max(0, this.heat - dt * (0.12 + this.heat * 0.012));   // cools off when things go quiet
    this.updateMood();
    if (this.current && this.t >= this.current.until) this.current = null;
    if (!this.current && this.queue.length && (this.t >= this.restUntil || this.queue.some((q) => q.rank >= 3))) {
      // biggest waiting reaction first
      this.queue.sort((a, b) => b.rank - a.rank);
      this.play(this.queue.shift());
    }
    // tidy the desk back up bit by bit while it's calm
    this.recoverT -= dt;
    if (this.recoverT <= 0) { this.recoverT = 5; const rig = this.getRig(); if (rig && this.mood !== 'chaos') rig.recoverStep?.(); }
  }
}
