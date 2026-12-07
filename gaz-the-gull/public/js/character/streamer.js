// Gaz the streamer: what he does on the Gaz cam between (and around) gift reactions.
//  - reads real chat off his monitor (leans in, squints, the message lights up), then turns to camera and
//    answers using the viewer's name: laughs at funny ones, deadpan at silly ones, points when called out
//  - greets new viewers and followers in batches, never one by one
//  - moans when mess lands and when chat spams likes
//  - quiet for a minute: starts something himself
//  - the countdown: dances, counts the last three, loses it when someone ruins the floor
//  - never asks for gifts and never explains them
import { LINES, pick, nameList, isBegging } from './lines.js';

const DEFAULTS = {
  readGapSeconds: [7, 14],     // time between chat reads
  readSeconds: 2.2,            // leaning in at the monitor
  maxMessageAgeSeconds: 40,    // older messages are skipped
  greetEverySeconds: 25,       // batched welcomes
  quietSeconds: 60,            // nothing happening for this long: he starts a topic
  messLineChance: 0.7,         // how often a mess reaction comes with a line
  likesGrumbleEvery: 45,       // at most one moan about likes per this many seconds
  likesGrumbleAt: 40,          // likes in the last 10 s before he moans
  greetJoins: true,
};

const FUNNY = /(\blo+l\b|\blmf?ao+\b|\bha(ha)+\b|\bhe(he)+\b|😂|🤣|💀|😭|\bdead\b|\bcrying\b)/i;
const CALLOUT = /\b(you missed|missed a (bit|spot)|lazy|slow|useless|rubbish|terrible|bad at|stinks?|can'?t clean|hurry|faster|do better|bin it|you suck|noob)\b/i;
const QUESTION = /\?\s*$|^(what|why|how|when|where|who|which|do|does|did|are|is|can|could|will|would|should|have|has)\b/i;
const HELLO = /^(hi+|hey+|hello+|hiya|yo+|sup|evening|morning|alright)\b/i;

export class Streamer {
  constructor({ character, reactions, agent, cfg = {}, log = () => {} }) {
    this.ch = character; this.reactions = reactions; this.agent = agent; this.log = log;
    this.c = { ...DEFAULTS, ...cfg };
    this.inbox = [];             // chat waiting to be read
    this.arrivals = [];          // names that joined
    this.follows = [];           // names that followed
    this.likeTimes = [];
    this.t = 0;
    this.nextRead = this.gap();
    this.nextGreet = this.c.greetEverySeconds;
    this.lastActivity = 0;       // last time anything happened (chat, gift, follow, Gaz talking)
    this.lastLikesMoan = -999;
    this.countdown = null;       // 'on' while the countdown runs
    this.busyUntil = 0;
  }
  gap() { const [a, b] = this.c.readGapSeconds; return a + Math.random() * (b - a); }
  say(text, opts = {}) {
    if (!text || isBegging(text)) return;
    this.busyUntil = this.t + Math.max(1.6, text.split(/\s+/).length * 0.33 + 0.6);
    this.lastActivity = this.t;
    this.log(`Gaz: "${text}"`);
    return this.ch.say(text, opts);
  }
  // a gift reaction (or the countdown) owns the cam right now
  get blocked() { return this.t < this.busyUntil || (this.reactions.current && this.reactions.t < this.reactions.current.until) || this.countdown === 'on'; }

  // ---------------------------------------------------------------- inputs
  chat(ev) {
    const id = this.ch.addChat(ev.nickname || ev.user, ev.text, ev.id);
    this.lastActivity = this.t;
    if (!ev.text) return;
    this.inbox.push({ id, name: ev.nickname || ev.user || 'someone', text: String(ev.text), at: this.t });
    if (this.inbox.length > 30) this.inbox.shift();
  }
  join(ev) { if (this.c.greetJoins) this.arrivals.push(ev.nickname || ev.user); }
  follow(ev) { this.follows.push(ev.nickname || ev.user); this.lastActivity = this.t; }
  likes(n) {
    const now = this.t;
    for (let i = 0; i < Math.min(n, 50); i++) this.likeTimes.push(now);
    this.likeTimes = this.likeTimes.filter((x) => now - x < 10);
    if (this.likeTimes.length >= this.c.likesGrumbleAt && now - this.lastLikesMoan > this.c.likesGrumbleEvery && !this.blocked) {
      this.lastLikesMoan = now; this.likeTimes = [];
      this.say(pick(LINES.likes), { gesture: Math.random() < 0.5 ? 'side_eye' : 'facepalm' });
    }
  }
  // a gift reaction just started (Reactions.onPlay): sometimes a line to go with it
  reacted(r) {
    this.lastActivity = this.t;
    if (this.countdown === 'on' || this.t < this.busyUntil) return;   // already saying something
    if (Math.random() > this.c.messLineChance && r.rank < 3) return;
    const name = r.nickname || 'someone';
    const list = r.team === 'gaz' ? LINES.help : LINES[`mess_${r.tier}`] || LINES.mess_small;
    // the reaction's own animation keeps playing; the words go on top of it as a caption + beak
    setTimeout(() => {
      const text = pick(list, { name });
      if (isBegging(text)) return;
      this.log(`Gaz: "${text}"`);
      this.ch.room.caption(text, Math.max(1.6, text.split(/\s+/).length * 0.33 + 0.6));
      this.mouth(text);
    }, 500);
  }
  // beak only (when another animation already owns the body)
  mouth(text) {
    const end = performance.now() + Math.max(1400, text.split(/\s+/).length * 330);
    clearInterval(this.mouthT);
    this.mouthT = setInterval(() => { const on = performance.now() < end; this.ch.setTalk(on ? Math.random() * 0.9 : 0); if (!on) clearInterval(this.mouthT); }, 80);
  }

  // ---------------------------------------------------------------- the countdown (main.js drives it)
  countdownStart() {
    this.countdown = 'on';
    this.ch.say(pick(LINES.countdown_start), { gesture: 'celebrate' }).then(() => { if (this.countdown === 'on') this.ch.run('dance', { ms: 60000 }); });
  }
  countdownTick(n) {
    if (this.countdown !== 'on') return;
    const list = LINES.countdown_tick[n];
    if (!list) return;
    const text = pick(list);
    this.ch.room.caption(text, 1.2);
    this.mouth(text);
  }
  countdownBroken(ev, n) {
    this.countdown = null;
    const name = ev?.nickname || 'someone';
    const late = n <= 3;
    const text = pick(late ? LINES.countdown_broken.late : LINES.countdown_broken.early, { name, n });
    this.ch.cancel();
    this.say(text, { gesture: late ? 'rage' : 'shock', ms: late ? 3600 : 2600 })
      ?.then((ok) => { if (ok && late) this.ch.run('slump'); });
    this.busyUntil = this.t + (late ? 6 : 3.5);
  }
  countdownDone() {
    this.countdown = null;
    this.ch.cancel();
    this.say(pick(LINES.countdown_done), { gesture: 'celebrate', ms: 3200 });
  }

  // ---------------------------------------------------------------- the loop
  update(dt) {
    this.t += dt;
    if (this.blocked) return;
    // 1. welcomes (batched)
    if (this.t >= this.nextGreet && (this.follows.length || this.arrivals.length)) {
      this.nextGreet = this.t + this.c.greetEverySeconds;
      if (this.follows.length) {
        const names = nameList(this.follows); this.follows = [];
        this.say(pick(LINES.follow, { names }), { gesture: 'wave' });
      } else {
        const list = this.arrivals; this.arrivals = [];
        const names = nameList(list);
        this.say(pick(list.length > 1 ? LINES.greet_many : LINES.greet_one, { names }), { gesture: 'wave' });
      }
      return;
    }
    // 2. read a chat message off the monitor, then answer it
    if (this.t >= this.nextRead) {
      this.inbox = this.inbox.filter((m) => this.t - m.at < this.c.maxMessageAgeSeconds);
      const m = this.choose();
      this.nextRead = this.t + this.gap();
      if (m) { this.read(m); return; }
    }
    // 3. quiet for a minute: start something
    if (this.t - this.lastActivity >= this.c.quietSeconds) {
      this.say(pick(LINES.quiet), { gesture: Math.random() < 0.3 ? 'point' : 'talk' });
    }
  }
  // the newest message with the most to react to
  choose() {
    if (!this.inbox.length) return null;
    const score = (m) => (CALLOUT.test(m.text) || /\bgaz\b/i.test(m.text) ? 3 : 0) + (QUESTION.test(m.text) ? 2 : 0) + (FUNNY.test(m.text) ? 1.5 : 0) + m.at * 0.02;
    const best = [...this.inbox].sort((a, b) => score(b) - score(a))[0];
    this.inbox = this.inbox.filter((m) => m !== best);
    return best;
  }
  async read(m) {
    const secs = this.c.readSeconds;
    this.busyUntil = this.t + secs + 4;
    this.lastActivity = this.t;
    this.reactions.readChat?.(secs + 1.2, { quiet: true });   // the first-person body slows down while he reads
    this.ch.highlightChat(m.id);
    this.log(`Gaz reads chat: ${m.name}: ${m.text}`);
    const ok = await this.ch.run('read_chat', { ms: secs * 1000 });
    if (!ok) return;
    const { list, gesture } = this.classify(m.text);
    await this.say(pick(list, { name: m.name }), { gesture });
    this.ch.highlightChat(null);
  }
  classify(text) {
    const t = text.trim();
    if (/\b(are you|is (gaz|this|he)) (an? )?(ai|real|bot|robot|human|person)\b/i.test(t)) return { list: LINES.are_you_ai, gesture: 'talk' };
    if (CALLOUT.test(t)) return { list: LINES.callout, gesture: 'point' };
    if (FUNNY.test(t)) return { list: LINES.funny, gesture: 'laugh' };
    if (t.length <= 3 || /^(.)\1{3,}$/u.test(t) || /^[^a-z0-9]+$/i.test(t) || /^first\b/i.test(t) || /(.)\1{5,}/.test(t)) return { list: LINES.silly, gesture: 'deadpan' };
    if (/how long/i.test(t)) return { list: LINES.how_long, gesture: 'talk' };
    if (/favou?rite/i.test(t)) return { list: LINES.favourite, gesture: 'talk' };
    if (QUESTION.test(t)) return { list: LINES.question, gesture: 'talk' };
    if (HELLO.test(t)) return { list: LINES.greeting_reply, gesture: 'wave' };
    return { list: LINES.generic, gesture: Math.random() < 0.3 ? 'nod' : 'talk' };
  }
}
