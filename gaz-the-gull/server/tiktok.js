// TikTok LIVE connection (read-only).
// Connects to your LIVE by username, turns TikTok's messages into simple viewer events
// ({ type: 'gift' | 'follow' | 'like' | 'chat' | 'share' | 'join', user, nickname, ... }) and reconnects on its own if the
// connection drops. It never sends anything to TikTok: no chat messages, no likes, nothing.
// It opens its own connection, so it runs alongside TikFinity without touching it.
import { EventEmitter } from 'events';
import { giftImageUrl } from './gift-icons.js';

// connection states, shown as the TikTok dot in the test panel (never on stream)
//   off          not connecting (no username, or you pressed Disconnect)
//   connecting   trying to connect
//   connected    receiving events
//   offline      you're not live yet: checking again every few seconds
//   reconnecting the connection dropped or failed: trying again after a short wait
export class TikTokLink extends EventEmitter {
  constructor({ username, signApiKey, getOptions, simulate }) {
    super();
    this.username = clean(username);
    this.signApiKey = signApiKey || undefined;
    this.getOptions = getOptions || (() => ({}));
    this.simulate = !!simulate;
    this.state = 'off';
    this.detail = '';
    this.conn = null;
    this.wanted = false;        // should we be connected?
    this.timer = null;
    this.failures = 0;
    this.streaks = new Map();   // gift streak progress, so each step of a streak only counts the new gifts
    this.seen = new Set();      // message ids already handled (TikTok can repeat a message)
    this.seenOrder = [];
    this.connectedAt = 0;
    this.roomId = null;
  }

  setStatus(state, detail = '') {
    this.state = state; this.detail = detail;
    this.emit('status', this.status());
  }
  status() {
    return { state: this.state, connected: this.state === 'connected', detail: this.detail, username: this.username, roomId: this.roomId, since: this.connectedAt || null, simulate: this.simulate };
  }

  setUsername(u) {
    const n = clean(u);
    if (n === this.username) return;
    this.username = n;
    if (this.wanted) { this.stop(); this.start(); }
    else this.emit('status', this.status());
  }

  start() {
    if (!this.username) { this.setStatus('off', 'no username: set TIKTOK_USERNAME in .env (or type it in the panel)'); return; }
    this.wanted = true;
    this.failures = 0;
    this.attempt();
  }

  async stop() {
    this.wanted = false;
    clearTimeout(this.timer); this.timer = null;
    const c = this.conn; this.conn = null;
    if (c) { c.removeAllListeners(); try { await c.disconnect(); } catch {} }
    this.setStatus('off', 'disconnected');
  }

  later(seconds, state, detail) {
    clearTimeout(this.timer);
    if (!this.wanted) return;
    this.setStatus(state, `${detail} · trying again in ${Math.round(seconds)}s`);
    this.timer = setTimeout(() => this.attempt(), seconds * 1000);
  }

  backoff() {
    const R = this.getOptions().reconnect || {};
    const min = R.minSeconds ?? 5, max = R.maxSeconds ?? 120;
    return Math.min(max, min * 2 ** Math.min(6, this.failures - 1));
  }

  async attempt() {
    clearTimeout(this.timer); this.timer = null;
    if (!this.wanted) return;
    const old = this.conn; this.conn = null;
    if (old) { old.removeAllListeners(); try { await old.disconnect(); } catch {} }
    this.setStatus('connecting', `@${this.username}`);
    let conn;
    try {
      conn = await this.makeConnection();
    } catch (e) {
      this.failures++;
      return this.later(this.backoff(), 'reconnecting', `couldn't load the TikTok connector: ${e.message}`);
    }
    if (!this.wanted) return;
    this.conn = conn;
    this.wire(conn);
    try {
      const state = await conn.connect();
      if (conn !== this.conn) return;
      this.failures = 0;
      this.roomId = state?.roomId || conn.roomId || null;
      this.connectedAt = Date.now();
      this.setStatus('connected', `@${this.username}${this.roomId ? ` · room ${this.roomId}` : ''}`);
      try { const list = conn.availableGifts; if (list) this.emit('giftList', Array.isArray(list) ? list : list.gifts || []); } catch { /* no gift list */ }
    } catch (e) {
      if (conn !== this.conn) return;
      conn.removeAllListeners(); this.conn = null;
      const name = e?.constructor?.name || '';
      const msg = String(e?.message || e);
      if (name === 'UserOfflineError' || /offline|isn't online|not online|LIVE has ended/i.test(msg)) {
        // not live yet: keep checking quietly at a steady pace
        this.failures = 0;
        return this.later(this.getOptions().reconnect?.offlineCheckSeconds ?? 30, 'offline', `@${this.username} isn't live right now`);
      }
      this.failures++;
      let wait = this.backoff();
      let why = `couldn't connect: ${shorten(msg)}`;
      if (/room ?id/i.test(msg)) {
        // TikTok gives no room when you're not live (or the username is wrong): check again at the offline pace
        wait = Math.min(wait, this.getOptions().reconnect?.offlineCheckSeconds ?? 30);
        why = `no LIVE found for @${this.username} (not live yet, or check the username)`;
      }
      if (name === 'SignatureRateLimitError' || /rate.?limit|429/i.test(msg)) {
        wait = Math.max(wait, Number(e.retryAfter) || 60);
        why = 'the sign server is rate-limiting us (a TIKTOK_SIGN_API_KEY in .env raises the limit)';
      }
      this.later(wait, 'reconnecting', why);
      this.emit('note', `connect failed: ${shorten(msg)}`);
    }
  }

  async makeConnection() {
    if (this.simulate) {
      const { SimulatedConnection } = await import('./tiktok-sim.js');
      return new SimulatedConnection(this.username);
    }
    const { TikTokLiveConnection } = await import('tiktok-live-connector');
    // a fresh connection every time, so a new stream (new room) is picked up after a restart
    return new TikTokLiveConnection(this.username, {
      signApiKey: this.signApiKey,
      processInitialData: false,          // don't replay old messages from before we connected (or reconnected)
      enableExtendedGiftInfo: true,        // gift names and coin values for every gift
      fetchRoomInfoOnConnect: true,        // tells us straight away if you're not live
    });
  }

  wire(conn) {
    const mine = (fn) => (...a) => { if (conn === this.conn) fn(...a); };
    conn.on('disconnected', mine((info) => {
      conn.removeAllListeners(); this.conn = null;
      this.connectedAt = 0;
      if (!this.wanted) return;
      this.failures++;
      this.later(Math.min(this.backoff(), 10), 'reconnecting', `connection dropped${info?.code ? ` (${info.code})` : ''}`);
    }));
    conn.on('streamEnd', mine(() => { this.emit('note', 'TikTok says the LIVE has ended'); }));
    conn.on('error', mine((err) => {
      if (this.state !== 'connected') return;   // errors while connecting are reported once, by attempt()
      const m = shorten(String(err?.exception?.message || err?.info || err));
      if (!/decod/i.test(m)) this.emit('note', `TikTok connector: ${err?.info ? `${err.info}: ` : ''}${m}`);
    }));
    conn.on('gift', mine((d) => this.onGift(d)));
    conn.on('chat', mine((d) => this.out('chat', d, { text: String(d.comment ?? d.content ?? '').slice(0, 300) })));
    conn.on('like', mine((d) => this.out('like', d, { likes: num(d.likeCount ?? d.count, 1), totalLikes: num(d.totalLikeCount ?? d.total, 0) })));
    conn.on('follow', mine((d) => this.out('follow', d, {})));
    conn.on('share', mine((d) => this.out('share', d, {})));
    conn.on('member', mine((d) => this.out('join', d, {})));   // someone joined the LIVE (Gaz greets them in batches)
  }

  // gifts: TikTok sends a streak as a run of messages with a rising repeatCount, then one more with repeatEnd.
  // We pass on each new step straight away (so Gaz reacts while the streak is still going) with count = the new
  // gifts only, so the totals come out exact.
  onGift(d) {
    const info = d.giftDetails || d.gift || d.extendedGiftInfo || {};
    const ext = d.extendedGiftInfo || {};
    const name = String(info.giftName || info.name || ext.name || `gift #${d.giftId}`).trim();
    const coinsEach = num(info.diamondCount ?? info.diamond_count ?? ext.diamond_count ?? ext.diamondCount, 0);
    const giftType = num(info.giftType ?? info.type ?? ext.type, 0);
    const streakable = giftType === 1 || info.combo === true;
    const repeat = Math.max(1, num(d.repeatCount, 1));
    const ended = !!Number(d.repeatEnd) || d.repeatEnd === true;
    const u = who(d);
    const key = `${u.userId || u.user}|${d.giftId}|${d.groupId || ''}`;
    let count;
    if (streakable) {
      const s = this.streaks.get(key) || { done: 0, t: 0 };
      count = repeat - s.done;
      s.done = Math.max(s.done, repeat); s.t = Date.now();
      if (ended) this.streaks.delete(key); else this.streaks.set(key, s);
      this.tidyStreaks();
      if (count <= 0) { if (ended) this.emit('streakEnd', key); return; }   // the "streak finished" message: nothing new
    } else {
      if (this.dupe('gift', d)) return;
      count = repeat;
    }
    this.out('gift', d, { gift: name, iconUrl: giftImageUrl(d, info, ext), giftId: String(d.giftId ?? ''), coins: coinsEach, count, streak: streakable ? repeat : count, streakEnded: !streakable || ended, streakId: streakable ? key : null });
  }

  tidyStreaks() {
    if (this.streaks.size < 200) return;
    const old = Date.now() - 120000;
    for (const [k, s] of this.streaks) if (s.t < old) this.streaks.delete(k);
  }

  // has this exact message been handled already? (TikTok can repeat one, e.g. around a reconnect)
  dupe(type, d) {
    const id = d?.common?.msgId || d?.event?.msgId || d?.msgId;
    if (!id) return false;
    const k = `${type}:${id}`;
    if (this.seen.has(k)) return true;
    this.seen.add(k); this.seenOrder.push(k);
    if (this.seenOrder.length > 3000) this.seen.delete(this.seenOrder.shift());
    return false;
  }

  out(type, d, extra) {
    if (type !== 'gift' && this.dupe(type, d)) return;   // (gifts are checked in onGift: streak steps are counted there)
    const u = who(d);
    this.emit('event', { type, user: u.user, nickname: u.nickname, userId: u.userId, source: 'tiktok', at: Date.now(), ...extra });
  }
}

function who(d) {
  const u = d?.user || {};
  const user = String(u.uniqueId || u.displayId || u.username || u.nickname || 'viewer');
  return { user, nickname: String(u.nickname || user).slice(0, 40), userId: String(u.userId || u.id || '') };
}
const num = (v, fb) => { const n = Number(v); return Number.isFinite(n) ? n : fb; };
const clean = (u) => String(u || '').trim().replace(/^https?:\/\/(www\.)?tiktok\.com\//, '').replace(/\/live.*$/, '').replace(/^@/, '').trim();
const shorten = (s) => (s.length > 160 ? `${s.slice(0, 157)}...` : s);
