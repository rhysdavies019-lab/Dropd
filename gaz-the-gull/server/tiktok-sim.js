// A pretend TikTok LIVE, for testing without going live (TIKTOK_SIMULATE=1 in .env).
// It sends messages shaped like the real connector's (gift streaks, follows, likes, chat, shares, an unknown gift)
// and, with TIKTOK_SIMULATE_DROP=<seconds>, drops the connection every so often to test auto-reconnect.
import { EventEmitter } from 'events';

const VIEWERS = ['mudlord_99', 'sir_splash', 'gullwatcher', 'binbag_barry', 'tilequeen', 'duckfan22', 'soapy_steve'];
const GIFTS = [
  { id: 5655, name: 'Rose', diamondCount: 1, type: 1 },
  { id: 5269, name: 'TikTok', diamondCount: 1, type: 1 },
  { id: 5487, name: 'Finger Heart', diamondCount: 5, type: 1 },
  { id: 5879, name: 'Doughnut', diamondCount: 30, type: 1 },
  { id: 6064, name: 'GG', diamondCount: 1, type: 1 },
  { id: 7934, name: 'Heart Me', diamondCount: 1, type: 1 },           // not in gifts.config.json: shows up as unknown
  { id: 5760, name: 'Corgi', diamondCount: 299, type: 2 },
  { id: 7168, name: 'Money Gun', diamondCount: 500, type: 2 },
];
const CHAT = ['nice one gaz', 'you missed a bit!!', 'GAZ', 'how long have you been cleaning?', 'the duck is back lol'];
let msgId = 1e6;

export class SimulatedConnection extends EventEmitter {
  constructor(username) { super(); this.username = username; this.timers = []; this.roomId = 'SIM-' + username; }   // like TikTok: the same room until the LIVE ends, even across reconnects

  async connect() {
    await wait(400);
    const drop = Number(process.env.TIKTOK_SIMULATE_DROP || 0);
    this.every(1.8, () => this.random());
    if (drop > 0) this.timers.push(setTimeout(() => this.drop(), drop * 1000));
    return { roomId: this.roomId, isConnected: true };
  }

  async disconnect() { this.stopAll(); }

  drop() { this.stopAll(); this.emit('disconnected', { code: 1006, reason: 'simulated drop' }); }
  stopAll() { for (const t of this.timers) { clearTimeout(t); clearInterval(t); } this.timers = []; }
  every(s, fn) { this.timers.push(setInterval(fn, s * 1000)); }

  user() { const n = pick(VIEWERS); return { userId: String(1000 + VIEWERS.indexOf(n)), uniqueId: n, nickname: n.replace(/_/g, ' ') }; }
  common() { return { msgId: String(++msgId) }; }

  random() {
    const r = Math.random();
    if (r < 0.35) return this.gift();
    if (r < 0.55) return this.emit('chat', { common: this.common(), user: this.user(), comment: pick(CHAT) });
    if (r < 0.8) return this.emit('like', { common: this.common(), user: this.user(), likeCount: 1 + Math.floor(Math.random() * 15), totalLikeCount: 0 });
    if (r < 0.88) return this.emit('member', { common: this.common(), user: this.user() });
    if (r < 0.92) return this.emit('follow', { common: this.common(), user: this.user() });
    return this.emit('share', { common: this.common(), user: this.user() });
  }

  // a streakable gift arrives as several messages with a rising repeatCount, then a final repeatEnd message
  gift() {
    const g = pick(GIFTS), user = this.user(), groupId = String(Date.now());
    const gift = { name: g.name, diamondCount: g.diamondCount, type: g.type };
    const send = (repeatCount, repeatEnd) => this.emit('gift', { common: this.common(), giftId: g.id, groupId, repeatCount, repeatEnd, user, gift });
    if (g.type !== 1) return send(1, 0);
    const total = Math.random() < 0.3 ? 5 + Math.floor(Math.random() * 20) : 1 + Math.floor(Math.random() * 3);
    let n = 0;
    const step = () => {
      n = Math.min(total, n + 1 + Math.floor(Math.random() * 3));
      send(n, 0);
      if (n < total) this.timers.push(setTimeout(step, 250));
      else this.timers.push(setTimeout(() => send(n, 1), 600));
    };
    step();
  }
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
