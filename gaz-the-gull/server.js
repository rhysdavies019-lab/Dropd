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

const here = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(here, 'config', 'game.config.json');
const GIFTS_PATH = path.join(here, 'config', 'gifts.config.json');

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
let config, gifts;
config = loadConfig();
gifts = loadGifts();
const PORT = Number(process.env.PORT || config.server?.port || 3737);

const app = express();
app.use(express.json());
app.use('/assets', express.static(path.join(here, 'assets')));
app.use('/vendor/three', express.static(path.join(here, 'node_modules/three')));
app.use(express.static(path.join(here, 'public'), { extensions: ['html'] }));
app.get('/', (req, res) => res.redirect('/panel'));
app.get('/api/config', (req, res) => res.json(config));
app.get('/api/gifts', (req, res) => res.json(gifts));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

// last status reported by a game page, so a freshly opened panel sees it straight away
let lastStatus = null;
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
      if (ws.role === 'panel' && lastStatus) ws.send(JSON.stringify(lastStatus));
      if (ws.role === 'game') for (const p of pending.splice(0)) if (Date.now() - p.t < PENDING_AGE) ws.send(JSON.stringify(p.msg));
      broadcast({ type: 'clients', games: countRole('game'), panels: countRole('panel') }, 'panel');
      return;
    }
    if (ws.role === 'panel' && msg.type === 'cmd') {
      relayToGames(msg);                 // panel → every game page
      return;
    }
    if (ws.role === 'game' && (msg.type === 'status' || msg.type === 'log')) {
      if (msg.type === 'status') lastStatus = msg;
      broadcast(msg, 'panel');           // game → panels
    }
  });
  ws.on('close', () => broadcast({ type: 'clients', games: countRole('game'), panels: countRole('panel') }, 'panel'));
});
const countRole = (r) => [...wss.clients].filter((c) => c.role === r).length;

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

server.listen(PORT, () => {
  console.log(`\n  Gaz the Gull's Pool is running`);
  console.log(`  Game (browser source):  http://localhost:${PORT}/game`);
  console.log(`  Test panel:             http://localhost:${PORT}/panel`);
  console.log(`  Character viewer:       http://localhost:${PORT}/viewer\n`);
});
