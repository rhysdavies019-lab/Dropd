// Gaz the Gull's Pool: local server.
// Serves the game (the TikTok LIVE Studio / OBS browser source), the test panel,
// and relays commands between them over a WebSocket.
import 'dotenv/config';
import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import { TikTokLink } from './server/tiktok.js';
import { SessionLog } from './server/session-log.js';
import { GiftIcons } from './server/gift-icons.js';
import { Tts } from './server/tts.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(here, 'config', 'game.config.json');
const GIFTS_PATH = path.join(here, 'config', 'gifts.config.json');
const TIKTOK_PATH = path.join(here, 'config', 'tiktok.config.json');

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    console.error(`[config] could not read ${file}: ${e.message}`);
    return fallback || {};
  }
}
const loadConfig = () => readJson(CONFIG_PATH, config);
const loadGifts = () => readJson(GIFTS_PATH, gifts);
const loadTikTok = () => readJson(TIKTOK_PATH, ttConfig);
let config, gifts, ttConfig;
config = loadConfig();
gifts = loadGifts();
ttConfig = loadTikTok();
const PORT = Number(process.env.PORT || config.server?.port || 3737);

const app = express();
app.use(express.json());
app.use('/assets', express.static(path.join(here, 'assets')));
app.use('/vendor/three', express.static(path.join(here, 'node_modules/three')));
app.use(express.static(path.join(here, 'public'), { extensions: ['html'] }));
app.get('/', (req, res) => res.redirect('/panel'));
app.get('/api/config', (req, res) => res.json(config));
app.get('/api/gifts', (req, res) => res.json(gifts));
app.use('/gift-icons', express.static(path.join(here, 'data', 'gift-icons'), { maxAge: '7d' }));
app.get('/api/gift-icons', (req, res) => res.json(giftIcons.map()));
// the Gaz cam's pose images (assets/character/poses/), so the game knows which states have a picture
app.get('/api/poses', (req, res) => {
  let files = [];
  try { files = fs.readdirSync(path.join(here, 'assets/character/poses')).filter((f) => /\.(png|webp|jpe?g)$/i.test(f)); } catch {}
  res.json({ files });
});

// the real TikTok gift pictures (server/gift-icons.js): downloaded once, then shown on the game's gift cards
let iconsTimer = null;
const giftIcons = new GiftIcons({
  dataDir: path.join(here, 'data', 'gift-icons'), assetsDir: path.join(here, 'assets', 'gift-icons'),
  log: (t) => console.log(`[icons] ${t}`),
  onChange: () => { clearTimeout(iconsTimer); iconsTimer = setTimeout(() => broadcast({ type: 'giftIcons', icons: giftIcons.map() }), 300); },
});
// Gaz's voice (server/tts.js): the game asks for each line, gets an mp3 back (or 204: use the browser voice)
const tts = new Tts({ dir: path.join(here, 'data', 'tts-cache'), getCfg: () => config.voice || {}, log: (t) => console.log(`[voice] ${t}`) });
app.get('/api/voice', (req, res) => res.json(tts.status()));
app.post('/api/tts', async (req, res) => {
  const out = await tts.speak(req.body?.text);
  if (!out) return res.status(204).end();
  res.type('audio/mpeg').sendFile(out.file);
});
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

// last status reported by a game page, so a freshly opened panel sees it straight away
let lastStatus = null;
let lastVoices = null;      // the game window's voice list, for the panel's voice picker
// viewer events that arrive while no game window is connected (it's loading or reloading) wait here,
// so nothing is lost; they're handed over as soon as a game window says hello
const pending = [];
const PENDING_MAX = 500, PENDING_AGE = 120000;
function relayToGames(msg) {
  if (countRole('game') > 0) return broadcast(msg, 'game');
  if (msg.cmd !== 'event' && msg.cmd !== 'events') return;   // only viewer events are worth holding on to
  pending.push({ msg, t: Date.now() });
  if (pending.length > PENDING_MAX) pending.shift();
}

function broadcast(msg, role) {
  const data = JSON.stringify(msg);
  for (const c of wss.clients) {
    if (c.readyState === 1 && (!role || c.role === role)) c.send(data);
  }
}

wss.on('connection', (ws) => {
  ws.role = 'unknown';
  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (msg.type === 'hello') {
      ws.role = msg.role === 'panel' ? 'panel' : 'game';
      ws.send(JSON.stringify({ type: 'config', config }));
      ws.send(JSON.stringify({ type: 'gifts', gifts }));
      ws.send(JSON.stringify({ type: 'giftIcons', icons: giftIcons.map() }));
      if (ws.role === 'panel' && lastStatus) ws.send(JSON.stringify(lastStatus));
      if (ws.role === 'panel' && lastVoices) ws.send(JSON.stringify(lastVoices));
      if (ws.role === 'panel') { ws.send(JSON.stringify(tiktokStatus())); for (const f of feed) ws.send(JSON.stringify(f)); }
      if (ws.role === 'game') for (const p of pending.splice(0)) if (Date.now() - p.t < PENDING_AGE) ws.send(JSON.stringify(p.msg));
      broadcast({ type: 'clients', games: countRole('game'), panels: countRole('panel') }, 'panel');
      return;
    }
    if (ws.role === 'panel' && msg.type === 'tiktok') {
      tiktokCommand(msg);                // connect / disconnect / mode, from the panel only
      return;
    }
    if (ws.role === 'panel' && msg.type === 'cmd') {
      relayToGames(msg);                 // panel → every game page
      return;
    }
    if (ws.role === 'panel' && msg.type === 'saveVoice') {
      saveVoiceSettings(msg.browser || {});    // the panel's voice picker: voice name, pitch, rate → game.config.json
      return;
    }
    if (ws.role === 'game' && msg.type === 'voices') { lastVoices = msg; broadcast(msg, 'panel'); return; }
    if (ws.role === 'game' && (msg.type === 'status' || msg.type === 'log')) {
      if (msg.type === 'status') lastStatus = msg;
      broadcast(msg, 'panel');           // game → panels
    }
  });
  ws.on('close', () => broadcast({ type: 'clients', games: countRole('game'), panels: countRole('panel') }, 'panel'));
});
const countRole = (r) => [...wss.clients].filter((c) => c.role === r).length;

// the panel's voice picker saves into game.config.json → voice.browser. Only that one line is rewritten,
// so the rest of the file keeps its layout and comments; the file watcher below sends it to the game.
function saveVoiceSettings(b) {
  const clamp = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n * 100) / 100)) : d; };
  const cur = config.voice?.browser || {};
  const next = { voice: String(b.voice ?? cur.voice ?? '').slice(0, 80), pitch: clamp(b.pitch, 0.1, 2, cur.pitch ?? 1), rate: clamp(b.rate, 0.3, 3, cur.rate ?? 1) };
  try {
    const text = fs.readFileSync(CONFIG_PATH, 'utf8');
    const at = text.indexOf('"voice": {');
    const re = /"browser":\s*\{[^{}]*\}/;
    const m = at >= 0 && re.exec(text.slice(at));
    const line = `"browser": { "voice": ${JSON.stringify(next.voice)}, "pitch": ${next.pitch}, "rate": ${next.rate} }`;
    let out;
    if (m) out = text.slice(0, at) + text.slice(at).replace(re, line);
    else if (at >= 0) out = text.slice(0, at + 10) + `\n    ${line},` + text.slice(at + 10);
    else throw new Error('no "voice" block in game.config.json');
    JSON.parse(out);                       // never write a broken file
    fs.writeFileSync(CONFIG_PATH, out);
    broadcast({ type: 'log', text: `voice saved: ${next.voice || '(auto)'} · pitch ${next.pitch} · rate ${next.rate}` }, 'panel');
  } catch (e) {
    broadcast({ type: 'log', text: `couldn't save the voice settings: ${e.message}` }, 'panel');
  }
}

// live-reload tuning: edit config/game.config.json and the game picks it up
fs.watchFile(CONFIG_PATH, { interval: 800 }, () => {
  config = loadConfig();
  console.log('[config] reloaded');
  broadcast({ type: 'config', config });
});
fs.watchFile(GIFTS_PATH, { interval: 800 }, () => {
  gifts = loadGifts();
  console.log('[gifts] reloaded');
  broadcast({ type: 'gifts', gifts });
});

fs.watchFile(TIKTOK_PATH, { interval: 800 }, () => {
  ttConfig = loadTikTok();
  console.log('[tiktok] settings reloaded');
  broadcast(tiktokStatus(), 'panel');
});

// ---------------------------------------------------------------- TikTok LIVE (read-only)
// Events go: TikTok → here → session log + the panel's feed → (live mode only) the game.
// The connection status only ever goes to the panel, never to the game window, so it's never on stream.
const sessionLog = new SessionLog(path.join(here, 'data'));
const feed = [];                         // recent feed lines, so a panel opened later still sees them
let sessionRoom = null;
const tiktok = new TikTokLink({
  username: process.env.TIKTOK_USERNAME || ttConfig.username,   // .env wins, else config/tiktok.config.json
  signApiKey: process.env.TIKTOK_SIGN_API_KEY,
  simulate: /^(1|true|yes)$/i.test(process.env.TIKTOK_SIMULATE || ''),
  getOptions: () => ttConfig,
});
const ttMode = () => (ttConfig.mode === 'live' ? 'live' : 'test');
function tiktokStatus() {
  return { type: 'tiktok', ...tiktok.status(), mode: ttMode(), session: sessionLog.summary() };
}
tiktok.on('status', (st) => {
  if (st.state === 'connected' && st.roomId !== sessionRoom) {   // a new LIVE (not just a reconnect): new session file
    sessionLog.reset(tiktok.username);
    sessionRoom = st.roomId;
  }
  console.log(`[tiktok] ${st.state}${st.detail ? `: ${st.detail}` : ''}`);
  broadcast(tiktokStatus(), 'panel');
});
tiktok.on('giftList', (list) => giftIcons.noteList(list, Object.keys(gifts.gifts || {})));
tiktok.on('note', (text) => { console.log(`[tiktok] ${text}`); toFeed({ type: 'tt-note', text, at: Date.now() }); });

// match a TikTok gift name to gifts.config.json: exact, then ignoring case/spaces/punctuation, then by gift id
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function matchGift(name, giftId) {
  const G = gifts.gifts || {};
  if (G[name]) return name;
  const n = norm(name);
  for (const [k, d] of Object.entries(G)) {
    if (norm(k) === n) return k;
    if ((d.aliases || []).some((a) => norm(a) === n)) return k;
    if (giftId && d.id != null && String(d.id) === String(giftId)) return k;
  }
  return null;
}
function tierFor(total) {
  const t = gifts.tiers || { small: 1, medium: 10, big: 100, huge: 1000 };
  return total >= t.huge ? 'huge' : total >= t.big ? 'big' : total >= t.medium ? 'medium' : 'small';
}

tiktok.on('event', (ev) => {
  const mode = ttMode();
  let mapped = '', unknown = false;
  if (ev.type === 'gift') {
    giftIcons.note(ev.gift, ev.iconUrl);          // icons are saved under TikTok's own gift name
    const icons = giftIcons.map();
    ev.giftIcon = icons[ev.gift] || null;
    const key = matchGift(ev.gift, ev.giftId);
    if (key) {
      const d = gifts.gifts[key];
      ev.tiktokName = ev.gift; ev.gift = key;
      ev.giftIcon = icons[key] || ev.giftIcon;
      mapped = `${d.team} · ${d.effect}`;
    } else {
      // not in gifts.config.json: the game uses the 'unmapped' team and picks an effect by the coin value's tier
      unknown = true;
      const tier = tierFor((ev.coins || 0) * (ev.count || 1));
      mapped = `UNKNOWN · ${gifts.unmapped?.team || 'chaos'} ${tier} (by coins)`;
      if (sessionLog.noteUnknown(ev)) {
        const text = `New gift not in gifts.config.json: "${ev.gift}" (${ev.coins} coins, id ${ev.giftId || '?'}). Saved to data/unknown-gifts.json`;
        console.log(`[tiktok] ${text}`);
        toFeed({ type: 'tt-note', text, at: Date.now(), warn: true });
      }
    }
  }
  const { coins, total } = sessionLog.write(ev, { mapped, mode });
  const toGame = mode === 'live' && ttConfig.sendToGame?.[ev.type] !== false && ['gift', 'follow', 'like', 'chat', 'share', 'join'].includes(ev.type);
  const feedIt = ev.type === 'like' ? ttConfig.panelFeed?.likes !== false : ev.type === 'join' ? ttConfig.panelFeed?.joins === true : true;
  if (feedIt) toFeed({ type: 'tt-event', event: ev, mapped, unknown, coins, total, toGame });
  if (toGame) sendToGame(ev);
  statusSoon();
});
// A gift streak arrives as many small steps. The first step goes to the game straight away (so Gaz reacts at once);
// the rest are gathered up and sent at most every STREAK_BATCH seconds, so a x60 Rose is a handful of bigger
// events (which build a combo in the game) rather than 60 separate ones.
const STREAK_BATCH = 1.2;
const streakBuf = new Map();     // streakId → { ev, count, timer, last }
function gameEvent(ev) {
  const { userId, source, at, tiktokName, giftId, streak, streakEnded, streakId, totalLikes, iconUrl, ...gameEv } = ev;
  return gameEv;
}
function sendToGame(ev) {
  if (ev.type !== 'gift' || !ev.streakId) return relayToGames({ type: 'cmd', cmd: 'event', event: gameEvent(ev) });
  const now = Date.now();
  let b = streakBuf.get(ev.streakId);
  if (!b) { b = { count: 0, timer: null, last: 0 }; streakBuf.set(ev.streakId, b); }
  b.ev = ev; b.count += ev.count;
  const flush = () => {
    clearTimeout(b.timer); b.timer = null;
    if (b.count > 0) relayToGames({ type: 'cmd', cmd: 'event', event: { ...gameEvent(b.ev), count: b.count } });
    b.count = 0; b.last = Date.now();
    if (b.ev.streakEnded) streakBuf.delete(ev.streakId);
  };
  if (now - b.last >= STREAK_BATCH * 1000 && !b.timer) flush();
  else if (ev.streakEnded) flush();
  else if (!b.timer) b.timer = setTimeout(flush, Math.max(50, STREAK_BATCH * 1000 - (now - b.last)));
}
// the streak's last message (repeatEnd) carries no new gifts, so it never reaches sendToGame: send what's waiting
tiktok.on('streakEnd', (id) => {
  broadcast({ type: 'tt-streak-end', streakId: id }, 'panel');
  const b = streakBuf.get(id);
  if (!b) return;
  if (b.count > 0) { clearTimeout(b.timer); relayToGames({ type: 'cmd', cmd: 'event', event: { ...gameEvent(b.ev), count: b.count } }); }
  else clearTimeout(b.timer);
  streakBuf.delete(id);
});
setInterval(() => { const old = Date.now() - 60000; for (const [k, b] of streakBuf) if (!b.timer && b.last < old) streakBuf.delete(k); }, 30000);

function toFeed(item) {
  feed.push(item);
  while (feed.length > (ttConfig.panelFeed?.max || 300)) feed.shift();
  broadcast(item, 'panel');
}
let statusTimer = null;
function statusSoon() {   // totals in the panel header, at most a couple of times a second
  if (statusTimer) return;
  statusTimer = setTimeout(() => { statusTimer = null; broadcast(tiktokStatus(), 'panel'); }, 500);
}
function tiktokCommand(msg) {
  if (msg.action === 'connect') {
    if (msg.username) tiktok.setUsername(msg.username);
    tiktok.start();
  } else if (msg.action === 'disconnect') {
    tiktok.stop();
  } else if (msg.action === 'mode' && (msg.mode === 'test' || msg.mode === 'live')) {
    ttConfig = { ...ttConfig, mode: msg.mode };
    try { fs.writeFileSync(TIKTOK_PATH, JSON.stringify(ttConfig, null, 2) + '\n'); } catch (e) { console.error(`[tiktok] couldn't save mode: ${e.message}`); }
    toFeed({ type: 'tt-note', text: msg.mode === 'live' ? 'LIVE mode: TikTok events now go to the game' : 'TEST mode: TikTok events are only logged here, the game is left alone', at: Date.now() });
    broadcast(tiktokStatus(), 'panel');
  } else if (msg.action === 'new-session') {
    sessionLog.reset(tiktok.username);
    toFeed({ type: 'tt-note', text: 'Started a new session log', at: Date.now() });
    broadcast(tiktokStatus(), 'panel');
  }
}
if (ttConfig.autoConnect !== false) tiktok.start();
else tiktok.setStatus('off', 'autoConnect is off: press Connect in the panel');

process.on('SIGINT', async () => { await tiktok.stop().catch(() => {}); process.exit(0); });

server.listen(PORT, () => {
  console.log(`\n  Gaz the Gull's Pool is running`);
  console.log(`  Game (browser source):  http://localhost:${PORT}/game`);
  console.log(`  Test panel:             http://localhost:${PORT}/panel`);
  console.log(`  Character viewer:       http://localhost:${PORT}/viewer`);
  console.log(`  Voice:                  ${tts.enabled ? 'ElevenLabs (paid: both keys are set)' : 'free browser voice (pick it in the test panel)'}`);
  console.log(`  TikTok:                 ${tiktok.username ? `@${tiktok.username}` : 'no username set (config/tiktok.config.json or TIKTOK_USERNAME in .env)'} · ${ttMode()} mode${tiktok.simulate ? ' · SIMULATED' : ''}\n`);
});
