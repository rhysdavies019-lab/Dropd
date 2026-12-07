// Session log: every TikTok event written to a file as it happens, with the sender, the coins and the running total.
// One CSV per session in data/sessions/ (opens in Excel / Google Sheets). Unknown gifts (not in gifts.config.json)
// are also collected in data/unknown-gifts.json so you can add them.
import fs from 'fs';
import path from 'path';

const HEAD = ['time', 'type', 'user', 'nickname', 'gift', 'count', 'coins_each', 'coins', 'session_coins', 'mapped_to', 'detail', 'mode'];
const csv = (v) => { const s = v == null ? '' : String(v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export class SessionLog {
  constructor(dataDir) {
    this.dir = path.join(dataDir, 'sessions');
    this.unknownPath = path.join(dataDir, 'unknown-gifts.json');
    fs.mkdirSync(this.dir, { recursive: true });
    this.unknown = readJson(this.unknownPath, {});
    this.reset();
  }

  // a new file for a new session (each time the connection to a LIVE starts)
  reset(label = '') {
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    const stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
    this.file = path.join(this.dir, `${stamp}${label ? `_${label.replace(/[^\w.-]/g, '')}` : ''}.csv`);
    this.started = Date.now();
    this.totals = { coins: 0, gifts: 0, giftEvents: 0, follows: 0, likes: 0, chats: 0, shares: 0 };
    this.gifters = new Map();     // user → { nickname, coins }
    this.wrote = false;
  }

  write(ev, extra = {}) {
    const t = this.totals;
    let coins = 0;
    if (ev.type === 'gift') { coins = (ev.coins || 0) * (ev.count || 1); t.coins += coins; t.gifts += ev.count || 1; t.giftEvents++;
      const g = this.gifters.get(ev.user) || { nickname: ev.nickname, coins: 0 }; g.coins += coins; g.nickname = ev.nickname; this.gifters.set(ev.user, g); }
    if (ev.type === 'follow') t.follows++;
    if (ev.type === 'like') t.likes += ev.likes || 1;
    if (ev.type === 'chat') t.chats++;
    if (ev.type === 'share') t.shares++;
    const detail = ev.type === 'chat' ? ev.text : ev.type === 'like' ? `${ev.likes} likes` : ev.type === 'gift' && ev.streak > ev.count ? `streak ${ev.streak}` : '';
    const row = [new Date(ev.at || Date.now()).toISOString(), ev.type, ev.user, ev.nickname, ev.gift || '', ev.type === 'gift' ? ev.count : '', ev.type === 'gift' ? ev.coins : '', ev.type === 'gift' ? coins : '', t.coins, extra.mapped || '', detail, extra.mode || ''];
    try {
      if (!this.wrote) { fs.appendFileSync(this.file, HEAD.join(',') + '\n'); this.wrote = true; }
      fs.appendFileSync(this.file, row.map(csv).join(',') + '\n');
    } catch (e) { console.error(`[session log] ${e.message}`); }
    return { coins, total: t.coins };
  }

  // remember a gift that isn't in gifts.config.json. Returns true the first time it's seen this session.
  noteUnknown(ev) {
    const u = this.unknown[ev.gift] || { coins: ev.coins, giftId: ev.giftId, seen: 0, first: new Date().toISOString() };
    const isNew = !this.unknown[ev.gift];
    u.seen += ev.count || 1; u.coins = ev.coins; u.giftId = ev.giftId || u.giftId; u.last = new Date().toISOString();
    this.unknown[ev.gift] = u;
    try { fs.writeFileSync(this.unknownPath, JSON.stringify(this.unknown, null, 2)); } catch (e) { console.error(`[unknown gifts] ${e.message}`); }
    return isNew;
  }

  summary() {
    const top = [...this.gifters.entries()].sort((a, b) => b[1].coins - a[1].coins).slice(0, 5).map(([user, g]) => ({ user, nickname: g.nickname, coins: g.coins }));
    return { ...this.totals, top, file: this.wrote ? path.relative(path.dirname(this.dir), this.file) : null, started: this.started };
  }
}

function readJson(f, fb) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return fb; } }
