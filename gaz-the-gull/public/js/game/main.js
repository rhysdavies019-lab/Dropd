// Gaz the Gull's Pool: game page (the 1080x1920 window TikTok LIVE Studio captures).
import * as THREE from 'three';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildWorld } from './world.js';
import { DirtMap, MESS_TYPES } from './dirt.js';
import { Props, OBJECT_KINDS } from './props.js';
import { Player } from './player.js';
import { Agent } from './agent.js';
import { Bubbles, Confetti } from './fx.js';
import { Sfx } from './sfx.js';
import { GazRig } from '../gaz-rig.js';
import { Post } from './post.js';
import { connect } from '../link.js';
import { EventQueue } from './events.js';
import { Reactions } from './reactions.js';
import { Effects } from './effects.js';

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------------------------------------------------------------- stage: 1080x1920, scaled to the window
const stage = $('stage');
function fit() {
  const s = Math.min(innerWidth / 1080, innerHeight / 1920);
  stage.style.transform = `translate(${(innerWidth - 1080 * s) / 2}px, ${(innerHeight - 1920 * s) / 2}px) scale(${s})`;
}
addEventListener('resize', fit); fit();

let cfg = await (await fetch('/api/config')).json();
let gifts = await (await fetch('/api/gifts')).json();
await Promise.all(['Bangers', 'Permanent Marker', 'Patrick Hand'].map((f) => document.fonts.load(`40px "${f}"`)));

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Number(params.get('pr')) || cfg.graphics.pixelRatio || 1);
renderer.setSize(1080, 1920, false);
const outline = new OutlineEffect(renderer, { defaultThickness: 0.0035, defaultColor: [0.08, 0.08, 0.1] });

const scene = new THREE.Scene();
renderer.shadowMap.enabled = cfg.graphics.shadows !== false;
renderer.shadowMap.type = THREE.PCFShadowMap;
const post = cfg.graphics.post === false ? null : new Post(renderer, scene, outline, cfg);

const sfx = new Sfx(params.get('mute') === '1' ? 0 : 0.5);
addEventListener('pointerdown', () => sfx.unlock());

// ---------------------------------------------------------------- world (one map per round, in rotation)
const MAPS = cfg.maps?.length ? cfg.maps : [{ name: 'Leisure Centre', type: 'indoor' }];
let world, dirt, props, mapIndex = -1;
const player = new Player(scene, null, cfg);
player.onStep = () => sfx.play('step');
const bubbles = new Bubbles(scene);
const sparkles = new Bubbles(scene, 120, 'star');
const confetti = new Confetti(scene);
let gaz = null;
const agent = new Agent({
  player, dirt: null, props: null, world: null, cfg,
  hooks: {
    sfx: (n) => sfx.play(n),
    onStare: () => { gaz?.run(Math.random() < 0.5 ? 'side_eye' : 'stare'); log('Gaz stops to stare at a big mess'); },
    onBinned: (o) => log(`binned a ${o.kind}`),
  },
});

// ---------------------------------------------------------------- viewers: events → effects + Gaz reactions
const events = new EventQueue(() => gifts);
const effects = new Effects({
  scene, player, agent, sfx, fx: { bubbles, sparkles, confetti }, getGifts: () => gifts,
  hooks: {
    label: (ev, x, z) => nameTag(ev, x, z),
    spawnObject: (ev, kind, x, z) => { props.spawn(kind, x, z, { drop: true }); session.objTotal++; credit(ev, 'chaos', objUnits() * UNIT_SCALE); },
    creditObject: (ev) => credit(ev, 'gaz', objUnits() * UNIT_SCALE),
    flash: (v) => { flashT = Math.max(flashT, v); },
  },
});
const reactions = new Reactions({ agent, getRig: () => gaz, log: (t) => log(t) });
// who added / removed how much dirt (team tug bar + per-gifter wreck counter)
const teams = { chaos: { units: 0, coins: 0 }, gaz: { units: 0, coins: 0 } };
const wreckers = new Map();        // user → { nickname, units, wrecks }
let creditPending = new Map();     // since the last measure: `${team}|${user}` → { ev, team, units }
let lastTop = '';
const tags = [];

function loadMap(i) {
  mapIndex = ((i % MAPS.length) + MAPS.length) % MAPS.length;
  if (world) { scene.remove(dirt.mesh, dirt.wetMesh); dirt.tex.dispose(); dirt.wetTex.dispose(); props.dispose(); world.dispose(); }
  world = buildWorld(scene, cfg, MAPS[mapIndex]);
  mergeStatic(world.group);
  dirt = new DirtMap(world, cfg, world.floorGeo);
  dirt.mesh.receiveShadow = true;
  scene.add(dirt.mesh, dirt.wetMesh);
  props = new Props(scene, world, (n) => sfx.play(n));
  dirt.blockers = props.bins.map((b) => ({ x: b.x, z: b.z, r: 0.5 }));
  player.world = world; agent.world = world; agent.dirt = dirt; agent.props = props;
  effects.setWorld(world, dirt, props);
  window.dbg && Object.assign(window.dbg, { dirt, props, world });
  // start at the shallow end, looking down the pool
  agent.reset(rnd(-3, 3), world.pool.z0 + 2.5, 0);
  log(`map: ${world.name}`);
}

// ---------------------------------------------------------------- facecam: Gaz at his desk
async function mountFacecam() {
  const fc = cfg.facecam || {}, el = $('facecam');
  el.style.display = fc.show === false ? 'none' : '';
  const w = Math.round(1080 * (fc.widthPct || 30) / 100), h = Math.round(w * 1150 / 1000), m = fc.margin ?? 24;
  const corner = fc.corner || 'bottom-right';
  Object.assign(el.style, { width: `${w}px`, height: `${h}px`, left: '', right: '', top: '', bottom: '' });
  el.style[corner.includes('right') ? 'right' : 'left'] = `${m}px`;
  el.style[corner.includes('bottom') ? 'bottom' : 'top'] = `${corner.includes('top') ? m + 140 : m}px`;
  $('ai-tag').style.display = fc.aiTag ? '' : 'none';
  // the AI tag (if on) sits in the opposite bottom corner
  $('ai-tag').style.left = corner === 'bottom-left' ? '' : '18px';
  $('ai-tag').style.right = corner === 'bottom-left' ? '18px' : '';
  if (!gaz && fc.show !== false) {
    $('facecam-inner').innerHTML = await (await fetch('/assets/character/gaz.svg')).text();
    // his eyes glance towards the middle of the screen (where the game is)
    gaz = window.gaz = new GazRig($('facecam-inner').querySelector('svg'), {
      gameDir: { x: corner.includes('right') ? -0.7 : 0.7, y: corner.includes('bottom') ? -0.7 : 0.7 },
    });
    updateWanted();
  }
  // when Gaz glances at "the corner" in first person, he looks towards where his desk cam sits
  agent.corner = { yaw: corner.includes('right') ? -0.55 : 0.55, pitch: corner.includes('bottom') ? -0.2 : 0.35 };
}
await mountFacecam();

// ---------------------------------------------------------------- rounds + session
let prevGrid = null;
const session = { round: 0, roundsWon: 0, start: performance.now(), roundStart: 0, binned: 0, state: 'playing', celebrateT: 0, objTotal: 0 };
const objUnits = () => 0.5 * (dirt.ppm / 3) ** 2;           // each loose object counts like half a square metre of dirt

function startRound(n = session.round + 1, { nextMap = true } = {}) {
  session.round = n; session.state = 'playing'; session.roundStart = performance.now(); gameTime.round = 0;
  if (nextMap || !world) loadMap(mapIndex + 1);           // finished one map? on to the next
  dirt.reset(); props.clear();
  dirt.grime(MAPS[mapIndex].grime);                          // the whole floor starts filthy
  const D = cfg.dirt;
  for (const type of MESS_TYPES) {
    const [base, inc] = D[type] || [3, 0.5];
    const count = Math.round(Math.min(base * (D.maxScale || 2), base + inc * (n - 1)) * rnd(0.85, 1.15));
    for (let i = 0; i < count; i++) dirt.paint(type, null, null, rnd(0.8, 1.4));
  }
  const [ob, oi] = D.objects || [6, 1];
  const nObj = Math.round(Math.min(ob * (D.maxScale || 2), ob + oi * (n - 1)));
  for (let i = 0; i < nObj; i++) props.spawn(OBJECT_KINDS[i % OBJECT_KINDS.length]);
  session.objTotal = nObj;
  dirt.measure(); dirt.peak = dirt.remaining; prevGrid = null;
  if (gifts.teams?.resetEachRound !== false) resetTeams();
  if (gifts.wreckers?.resetEachRound) { wreckers.clear(); renderWreckers(); updateWanted(); }
  unitsLeft = shownUnits = Math.round((dirt.remaining + nObj * objUnits()) * UNIT_SCALE); shownLeft = 100;
  banner(`ROUND ${n}\n${world.name.toUpperCase()}`, 2600);
  sfx.play('squelch');
  log(`round ${n} started on ${world.name}`);
}

function cleanPct() {
  const loose = props.loose().length, ou = objUnits();
  const total = dirt.peak + session.objTotal * ou;
  const left = dirt.remaining + loose * ou;
  return Math.max(0, Math.min(100, (1 - left / Math.max(1, total)) * 100));
}

function winRound() {
  if (session.state !== 'playing') return;
  session.state = 'celebrate'; session.celebrateT = cfg.rounds.celebrateSeconds || 6;
  session.roundsWon++;
  // wipe whatever crumbs are left so the pool really is spotless
  dirt.g.clearRect(0, 0, dirt.cw, dirt.ch); dirt.dirty = true;
  for (const o of props.loose()) { o.state = 'binning'; o.t = 0; o.bin = props.nearestBin(o.x, o.z); o.sx = o.x; o.sz = o.z; }
  dirt.measure();
  effects.clear();
  agent.celebrate(session.celebrateT);
  confetti.burst(player.x, world.floorY(player.x, player.z) + 3, player.z + 2, 420, 3.5);
  banner('POOL\nCLEAN!', (session.celebrateT - 0.5) * 1000);
  sfx.play('win');
  gaz?.run('celebrate');
  flashT = 1;
  log(`round ${session.round} won`);
}

// ---------------------------------------------------------------- HUD
let bannerTimer, flashT = 0;
function banner(text, ms = 2000) {
  const b = $('banner');
  b.textContent = text; b.className = ''; void b.offsetWidth; b.className = 'show';
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { b.className = 'show hide'; }, ms);
}
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let shownLeft = 100, unitsLeft = 0, shownUnits = 0;
const UNIT_SCALE = 8;   // turns the measured dirt into a big, satisfying number
function counterPop(text, sub, color) {
  const el = $('hud-pop');
  el.innerHTML = `<b>${text}</b><span>${esc(sub)}</span>`;
  el.style.color = color || '';
  el.className = ''; void el.offsetWidth; el.className = 'show';
}
function hud(pct, dt) {
  const left = 100 - pct;
  // the counter rolls down smoothly rather than jumping
  shownLeft += (left - shownLeft) * Math.min(1, dt * 4);
  if (Math.abs(left - shownLeft) < 0.05) shownLeft = left;
  $('hud-round').textContent = `ROUND ${session.round}`;
  $('hud-clean-fill').style.width = `${shownLeft}%`;
  $('hud-clean-text').textContent = `DIRT LEFT ${Math.ceil(shownLeft)}%`;
  shownUnits += (unitsLeft - shownUnits) * Math.min(1, dt * 5);
  if (Math.abs(unitsLeft - shownUnits) < 1) shownUnits = unitsLeft;
  $('hud-big').textContent = Math.round(shownUnits).toLocaleString('en-GB');
  $('hud-pct').textContent = `${Math.ceil(shownLeft)}% LEFT`;
  $('hud-big').classList.toggle('low', shownLeft < 10);
  const rs = cfg.rounds.roundSeconds;
  $('hud-timer').textContent = rs ? fmt(Math.max(0, rs - gameTime.round)) : fmt(gameTime.round);
  $('hud-session').textContent = `${world.name.toUpperCase()}  ·  ROUNDS WON ${session.roundsWon}  ·  ${Math.round(agent.areaMopped)} m² MOPPED  ·  ${session.binned + props.binnedThisRound} BINNED`;
}

// ---------------------------------------------------------------- debug overview camera
let overview = params.get('view') === 'overview';
const overCam = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.1, 300);

// ---------------------------------------------------------------- link to the server / test panel
let link;
const logs = [];
function log(text) { link?.send({ type: 'log', text }); }
link = connect('game', (msg) => {
  if (msg.type === 'config' && msg.config) { cfg = Object.assign(cfg, msg.config); agent.cfg = cfg; player.cfg = cfg; post?.apply(cfg); mountFacecam(); }
  if (msg.type === 'cmd') command(msg);
  if (msg.type === 'gifts' && msg.gifts) { gifts = msg.gifts; renderGiftList(); applyHudToggles(); }
});
window.command = command;
window.dbg = { agent, player, dirt, props, session, effects, reactions, events, teams, wreckers };   // handy from the dev console too

function command(c) {
  if (c.target === 'gaz') { if (!gaz) return; if (c.mood) gaz.setMood(c.mood); else gaz.run(c.state); return; }
  const near = () => { const a = rnd(-0.8, 0.8); return [player.x + Math.sin(player.yaw + a) * rnd(2, 4.5), player.z + Math.cos(player.yaw + a) * rnd(2, 4.5)]; };
  switch (c.cmd) {
    case 'mess': {
      const who = { user: c.sender || 'test panel', nickname: c.sender || c.kind.toUpperCase(), team: 'chaos' };
      const [x, z] = c.where === 'near' ? near() : dirt.randomPoint(1.2);
      if (OBJECT_KINDS.includes(c.kind)) effects.hooks.spawnObject(who, c.kind, x, z);
      else effects.paint(who, c.kind, x, z, c.scale || rnd(0.9, 1.4));
      sfx.play(OBJECT_KINDS.includes(c.kind) ? 'pop' : 'squelch');
      log(`+ ${c.kind}${c.where === 'near' ? ' (near Gaz)' : ''}`);
      break;
    }
    case 'event': events.push(c.event || {}); break;
    case 'events': for (const e of c.events || []) events.push(e); break;
    case 'teams': if (c.action === 'reset') { resetTeams(); wreckers.clear(); renderWreckers(); updateWanted(); } break;
    case 'round':
      if (c.action === 'win') winRound();
      if (c.action === 'new') { session.binned += props.binnedThisRound; startRound(); }
      if (c.action === 'redo') { startRound(session.round, { nextMap: false }); }
      if (c.action === 'map') { session.binned += props.binnedThisRound; loadMap(Number(c.index)); startRound(session.round + 1, { nextMap: false }); }
      if (c.action === 'restart') { mapIndex = -1; session.roundsWon = 0; session.binned = 0; agent.areaMopped = 0; gameTime.session = 0; startRound(1); }
      if (c.action === 'clear') { dirt.g.clearRect(0, 0, dirt.cw, dirt.ch); dirt.dirty = true; }
      if (c.action === 'dirty') { dirt.grime(MAPS[mapIndex].grime); for (const t of MESS_TYPES) for (let i = 0; i < 2; i++) dirt.paint(t); }
      break;
    case 'mode': agent.setMode(c.mode); log(`gaz mode: ${c.mode}`); break;
    case 'skill': cfg.player.skill = Number(c.value); break;
    case 'speed': timeScale = Number(c.value) || 1; break;
    case 'look': agent.nextLook = 0; break;
    case 'view': overview = c.view === 'overview'; break;
  }
}

// ---------------------------------------------------------------- main loop
let timeScale = Number(params.get('speed')) || 1;
const gameTime = { round: 0, session: 0 };
let last = performance.now(), measureT = 0, statusT = 0, frames = 0, fpsT = 0, fps = 60, pct = 0;
startRound(1);

function frame(now) {
  requestAnimationFrame(frame);
  const real = Math.min(0.05, (now - last) / 1000); last = now;
  frames++; fpsT += real; if (fpsT >= 1) { fps = frames / fpsT; frames = 0; fpsT = 0; }
  // with speed > 1 we take several fixed steps so the simulation stays the same, just faster
  const steps = Math.max(1, Math.round(timeScale));
  const dt = real * timeScale / steps;
  for (let i = 0; i < steps; i++) step(dt);
  if (session.state === 'playing') gameTime.round += real * timeScale;

  dirt.update(real);
  world.tick?.(real, player.camera);
  bubbles.update(real); sparkles.update(real); confetti.update(real);
  if (post) { flashT = Math.max(0, flashT - real * 2.5); post.grade.uniforms.flash.value = flashT * 0.5; }
  measureT -= real;
  if (measureT <= 0) {
    measureT = 0.4;
    const before = prevGrid || dirt.grid.slice();
    dirt.measure();
    prevGrid = dirt.grid.slice();
    let n = 0;
    for (let i = 0; i < before.length && n < 10; i++) {
      if (before[i] > 0.06 && dirt.grid[i] < 0.006) {
        const [x, z] = dirt.cellCentre(i % dirt.gw, Math.floor(i / dirt.gw));
        sparkles.emit(x, world.floorY(x, z) + 0.15, z, 2, 0.2); n++;
        if (n === 1) sfx.play('ting');
      }
    }
    creditFromGrid(before, dirt.grid);
    pct = cleanPct();
    unitsLeft = Math.round((dirt.remaining + props.loose().length * objUnits()) * UNIT_SCALE);
    showCreditPop();
    // done when it's clean enough, or when only invisible specks are left that the AI can't find
    if (session.state === 'playing' && props.loose().length === 0 && (pct >= cfg.rounds.winAtPct || (agent.noDirt && pct > 95))) winRound();
  }
  hud(pct, real);
  updateTags(real, overview ? overCam : player.camera);
  updateGiftList(real);
  statusT -= real;
  if (statusT <= 0) {
    statusT = 0.5;
    link.send({ type: 'status', teams: { chaos: Math.round(teams.chaos[scoreKey()]), gaz: Math.round(teams.gaz[scoreKey()]), by: scoreKey() }, wanted: topWreckers(3).map((w) => `${w.nickname} ${Math.round(w.units)}`), queue: events.queue.length, effects: effects.active.map((e) => e.ev?.effect), mood: reactions.mood, likes: Math.round(effects.likes), pct: Math.round(pct * 10) / 10, round: session.round, roundsWon: session.roundsWon, area: Math.round(agent.areaMopped), loose: props.loose().length, binned: session.binned + props.binnedThisRound, state: agent.state, mode: agent.mode, fps: Math.round(fps), skill: cfg.player.skill, speed: timeScale, roundTime: Math.round(gameTime.round) });
  }

  if (overview) {
    // from high up in the shallow-end corner, looking down the pool
    const t = now / 1000 * 0.15;
    overCam.position.set(Math.sin(t) * 5, 9.2, world.pool.z0 - 4);
    overCam.lookAt(0, -2.5, 3);
    render(overCam);
  } else render(player.camera);
}

function step(dt) {
  if (session.state === 'celebrate') {
    session.celebrateT -= dt;
    if (session.celebrateT <= 0) { session.binned += props.binnedThisRound; startRound(); }
  }
  // viewer events wait (not lost) while the round-win celebration plays
  const ev = session.state === 'playing' ? events.next(dt) : null;
  if (ev) handleEvent(ev);
  effects.update(dt);
  reactions.update(dt);
  agent.update(dt);
  player.update(dt, agent.k);
  const r = agent.applyMop(dt);
  if (r && r.moved > 0.004 && dirt.dirtAt(player.head.x, player.head.z, 0.4) > 0.01) {
    if (Math.random() < 0.6) bubbles.emit(player.head.x, player.head.y + 0.05, player.head.z, 1, 0.3);
  }
  props.update(dt);
}

// ---------------------------------------------------------------- viewer events
function handleEvent(ev) {
  const G = gifts;
  if (ev.type === 'gift') {
    const e = effects.start(ev);
    // every gift effect gets a Gaz reaction: the first-person body stops scrubbing and the desk cam reacts too
    const id = reactions.react({ team: ev.team, tier: ev.tier, focus: e.focus, lead: e.lead, fp: e.fp, hold: e.hold, coins: ev.coins * ev.count });
    teams[ev.team].coins += ev.coins * ev.count;
    if (ev.team === 'chaos') wrecker(ev).wrecks++;
    card(ev.team, ev.nickname, `${ev.gift || 'gift'}${ev.count > 1 ? ` x${ev.count}` : ''}`, LABELS[ev.effect] || ev.effect, ev.combo > 1 ? `COMBO x${ev.combo}` : '');
    if (ev.comboUp) banner(`COMBO x${ev.combo}!`, 1400);
    log(`gift: ${ev.nickname} · ${ev.gift || '?'} x${ev.count} → ${ev.team} ${ev.effect} (${ev.tier})${ev.combo > 1 ? ` combo ${ev.combo}` : ''} · reaction ${id}`);
    renderTeams();
  } else if (ev.type === 'like') {
    if (effects.addLikes(ev.likes || 1)) {
      const L = G.likes || {};
      const boost = { type: 'gift', user: 'likes', nickname: 'LIKES', team: 'gaz', effect: 'speed_boost', tier: 'small', count: 1, coins: 1, power: 1, params: { seconds: L.boostSeconds || 8, speed: L.boostSpeed || 1.3 } };
      const e = effects.start(boost);
      reactions.react({ team: 'gaz', tier: 'small', focus: e.focus, coins: 1 });
      $('likes').className = ''; void $('likes').offsetWidth; $('likes').className = 'full';
      card('viewer', 'LIKES METER FULL!', 'thanks for all the taps', 'SPEED BOOST');
      log('likes meter full: speed boost');
    }
  } else if (ev.type === 'follow') {
    effects.addDuckling(ev);
    card('viewer', ev.nickname, 'followed', 'NEW DUCKLING');
    if (gaz && !gaz.busy) gaz.run('nod');
    log(`follow: ${ev.nickname} (duckling added)`);
  } else if (ev.type === 'chat') {
    const C = G.chat || {};
    const now = performance.now() / 1000;
    if (now - lastChat >= (C.minGapSeconds ?? 6) && reactions.readChat(C.readSeconds || 3.5)) { lastChat = now; log(`chat: ${ev.nickname}: ${ev.text} (Gaz reads it)`); }
    else log(`chat: ${ev.nickname}: ${ev.text}`);
  } else if (ev.type === 'share') {
    card('viewer', ev.nickname, 'shared the stream', '');
    log(`share: ${ev.nickname}`);
  }
}
const LABELS = {
  footprints: 'MUDDY FOOTPRINTS', crumbs_cans: 'CRUMBS & CANS', seagulls: 'SEAGULL GANG', slime_bucket: 'SLIME BUCKET',
  soggy_mop: 'SOGGY SCRUBBER', sewage: 'SEWAGE LEAK', mud_cannon: 'MUD CANNON', slip: 'SLIPPERY FLOOR', flicker: 'LIGHTS OUT',
  storm: 'STORM', green_refill: 'GREEN WATER', giant_duck: 'GIANT DUCK',
  speed_boost: 'SPEED BOOST', super_mop: 'SUPER SCRUBBER', auto_bin: 'AUTO-BIN', ride_on: 'RIDE-ON SCRUBBER', power_wash: 'POWER WASH',
};
function esc(t) { return String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }
let lastChat = -1e9;

// ---------------------------------------------------------------- credit
function scoreKey() { return gifts.teams?.scoreBy === 'coins' ? 'coins' : 'units'; }
function resetTeams() { teams.chaos = { units: 0, coins: 0 }; teams.gaz = { units: 0, coins: 0 }; renderTeams(); }
function wrecker(ev) {
  let w = wreckers.get(ev.user);
  if (!w) wreckers.set(ev.user, (w = { user: ev.user, nickname: ev.nickname, units: 0, wrecks: 0 }));
  w.nickname = ev.nickname;
  return w;
}
function credit(ev, team, units) {
  if (!ev || !(units > 0)) return;
  teams[team].units += units;
  if (team === 'chaos' && ev.user !== 'test panel') wrecker(ev).units += units;
  const k = `${team}|${ev.user}`, c = creditPending.get(k) || { ev, team, units: 0 };
  c.units += units; creditPending.set(k, c);
}
// compare the dirt grid before/after: increases go to whoever painted the mess;
// decreases are shared out to the Team Gaz boosts that were running (their part of the cleaning)
function creditFromGrid(before, after) {
  let inc = 0, dec = 0;
  for (let i = 0; i < after.length; i++) { const d = after[i] - before[i]; if (d > 0) inc += d; else dec -= d; }
  const cellUnits = (dirt.cell * dirt.ppm / 3) ** 2 * UNIT_SCALE;
  inc *= cellUnits; dec *= cellUnits;
  const { weights, owners } = effects.takeWeights();
  let wsum = 0; for (const w of weights.values()) wsum += w;
  if (inc > 1 && wsum > 0) for (const [user, w] of weights) credit(owners.get(user), 'chaos', inc * w / wsum);
  const shares = effects.cleanShares();
  if (dec > 1 && shares.size) {
    let ssum = 0; for (const s of shares.values()) ssum += s.share;
    const total = Math.min(0.95, ssum);
    if (ssum > 0) for (const s of shares.values()) credit(s.ev, 'gaz', dec * total * s.share / ssum);
  }
}
function showCreditPop() {
  if (!creditPending.size) return;
  let best = null; for (const c of creditPending.values()) if (!best || c.units > best.units) best = c;
  creditPending = new Map();
  renderTeams(); renderWreckers(); updateWanted();
  if (best.units < 40) return;
  const n = Math.round(best.units).toLocaleString('en-GB');
  if (best.team === 'chaos') counterPop(`+${n}`, best.ev.nickname, '#ff5a4a');
  else counterPop(`-${n}`, best.ev.nickname, '#8df07a');
}
function renderTeams() {
  const k = scoreKey(), c = teams.chaos[k], g = teams.gaz[k];
  $('team-chaos').textContent = Math.round(c).toLocaleString('en-GB');
  $('team-gaz').textContent = Math.round(g).toLocaleString('en-GB');
  const share = c + g > 0 ? c / (c + g) : 0.5, pc = 8 + share * 84;
  $('tug-chaos').style.width = `${pc}%`;
  $('tug-knot').style.left = `${pc}%`;
}
function topWreckers(n) { return [...wreckers.values()].filter((w) => w.units > 0).sort((a, b) => b.units - a.units).slice(0, n); }
function renderWreckers() {
  const list = topWreckers(gifts.wreckers?.top || 3);
  const html = list.map((w) => `<li><span>${esc(w.nickname)}</span><b>${Math.round(w.units).toLocaleString('en-GB')}</b></li>`).join('');
  const el = $('wreck-list');
  if (el.innerHTML === html) return;
  el.innerHTML = html;
  if (list[0] && list[0].user !== lastTop) { el.firstChild?.classList.add('flash'); lastTop = list[0].user; }
}
// the top wrecker's name goes on the WANTED poster on Gaz's corkboard
function updateWanted() {
  const t = gaz && document.querySelector('#facecam #wanted-name');
  if (!t) return;
  const top = gifts.wreckers?.wantedPoster === false ? null : topWreckers(1)[0];
  const name = (top ? top.nickname : 'GAZ THE GULL').toUpperCase().slice(0, 18);
  if (t.textContent === name) return;
  t.textContent = name;
  t.setAttribute('font-size', String(Math.min(30, Math.floor(300 / Math.max(10, name.length)))));
}

// ---------------------------------------------------------------- pop-up cards, name tags, likes, gift list
function card(team, who, what, fx, combo = '') {
  if (gifts.labels?.cards === false) return;
  const box = $('cards'), el = document.createElement('div');
  el.className = `gcard ${team}`;
  el.innerHTML = `<div class="who">${combo ? `<span class="combo">${esc(combo)}</span>` : ''}${esc(who)}</div><div class="what">${esc(what)}</div>${fx ? `<div class="fx">${esc(fx)}</div>` : ''}`;
  box.prepend(el);
  while (box.children.length > 3) box.lastChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, 4200);
}
// the sender's name floats over the spot where their mess lands
function nameTag(ev, x, z) {
  if (gifts.labels?.names === false) return;
  const el = document.createElement('div');
  el.className = `ntag ${ev.team || 'viewer'}`;
  el.textContent = ev.nickname;
  $('tags').appendChild(el);
  tags.push({ el, x, z, y: world.floorY(x, z), t: 0, life: gifts.labels?.nameSeconds || 4.5 });
  while (tags.length > 8) tags.shift().el.remove();
}
const tagV = new THREE.Vector3();
function updateTags(dt, cam) {
  for (let i = tags.length - 1; i >= 0; i--) {
    const g = tags[i]; g.t += dt;
    if (g.t > g.life) { g.el.remove(); tags.splice(i, 1); continue; }
    tagV.set(g.x, g.y + 0.7 + g.t * 0.12, g.z).project(cam);
    const behind = tagV.z > 1 || Math.abs(tagV.x) > 1.1 || Math.abs(tagV.y) > 1.1;   // off screen: hide it
    const sx = (tagV.x * 0.5 + 0.5) * 1080, sy = (-tagV.y * 0.5 + 0.5) * 1920;
    const pop = Math.min(1, g.t / 0.25), fade = Math.min(1, (g.life - g.t) / 0.6);
    g.el.style.opacity = behind ? 0 : fade;
    g.el.style.transform = `translate(${Math.round(Math.max(20, Math.min(1060, sx)))}px, ${Math.round(Math.max(60, Math.min(1880, sy)))}px) translate(-50%, -100%) scale(${0.5 + pop * 0.5})`;
  }
  const L = gifts.likes || {};
  $('likes-fill').style.height = `${Math.min(100, effects.likes / (L.perMeter || 300) * 100)}%`;
}
function applyHudToggles() {
  $('teams').style.display = gifts.teams?.show === false ? 'none' : '';
  $('wreckers').style.display = gifts.wreckers?.show === false ? 'none' : '';
  $('likes').style.display = gifts.likes?.show === false ? 'none' : '';
  $('team-chaos-name').textContent = gifts.teams?.chaosName || 'TEAM CHAOS';
  $('team-gaz-name').textContent = gifts.teams?.gazName || 'TEAM GAZ';
  renderTeams(); renderWreckers(); updateWanted();
}
// The gift list is OFF by default: constant on-screen gift instructions can get gifts restricted on a stream.
// If it's switched on, 'rotate' shows one line at a time and 'scroll' runs a slow ticker, so it's never a static wall.
let glItems = [], glIdx = 0, glT = 0;
function renderGiftList() {
  const GL = gifts.giftList || {}, el = $('giftlist');
  el.className = GL.show ? `on ${GL.mode || 'rotate'}` : '';
  if (!GL.show) { el.innerHTML = ''; glItems = []; return; }
  const names = GL.items?.length ? GL.items : Object.keys(gifts.gifts || {});
  glItems = names.filter((n) => gifts.gifts?.[n]).map((n) => {
    const d = gifts.gifts[n];
    return `<div class="gl-item">${esc(n.toUpperCase())} <i class="${d.team === 'gaz' ? 'g' : 'c'}">${esc(LABELS[d.effect] || d.effect)}</i></div>`;
  });
  if (GL.mode === 'static') el.innerHTML = `<div class="gl-box">${glItems.join('')}</div>`;
  else if (GL.mode === 'scroll') el.innerHTML = `<div class="gl-box"><div class="gl-track" style="--dur:${Math.max(10, glItems.length * (GL.intervalSeconds || 7) / 2)}s">${glItems.join('')}${glItems.join('')}</div></div>`;
  else { glIdx = 0; glT = 0; el.innerHTML = `<div class="gl-box">${glItems[0] || ''}</div>`; }
}
function updateGiftList(dt) {
  const GL = gifts.giftList || {};
  if (!GL.show || (GL.mode && GL.mode !== 'rotate') || glItems.length < 2) return;
  glT += dt;
  if (glT >= (GL.intervalSeconds || 7)) { glT = 0; glIdx = (glIdx + 1) % glItems.length; $('giftlist').innerHTML = `<div class="gl-box">${glItems[glIdx]}</div>`; }
}
renderGiftList(); applyHudToggles();

function render(cam) {
  if (post) return post.render(cam);
  if (cfg.graphics.outlines !== false) outline.render(scene, cam);
  else renderer.render(scene, cam);
}
requestAnimationFrame(frame);

// ---------------------------------------------------------------- merge static meshes by material (far fewer draw calls)
function mergeStatic(group) {
  group.updateMatrixWorld(true);
  const byMat = new Map();
  group.traverse((o) => {
    if (!o.isMesh || o.userData.dynamic) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (!g.index) return;
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push({ g, o });
  });
  for (const [mat, list] of byMat) {
    const merged = mergeGeometries(list.map((l) => l.g));
    if (!merged) continue;
    for (const { o } of list) o.parent.remove(o);
    const m = new THREE.Mesh(merged, mat);
    if (!mat.isMeshBasicMaterial) { m.castShadow = true; m.receiveShadow = true; }
    group.add(m);
  }
  // drop now-empty groups
  const empty = [];
  group.traverse((o) => { if (o.isGroup && o !== group && !o.children.length) empty.push(o); });
  for (const o of empty) o.parent?.remove(o);
}
