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
  }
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
let shownLeft = 100, pendingPop = null, popBase = null, unitsLeft = 0, shownUnits = 0;
const UNIT_SCALE = 8;   // turns the measured dirt into a big, satisfying number
function counterPop(text, sub) {
  const el = $('hud-pop');
  el.innerHTML = `<b>${text}</b><span>${sub}</span>`;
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
});
window.command = command;
window.dbg = { agent, player, dirt, props, session };   // handy from the dev console too

function command(c) {
  if (c.target === 'gaz') { if (!gaz) return; if (c.mood) gaz.setMood(c.mood); else gaz.run(c.state); return; }
  const near = () => { const a = rnd(-0.8, 0.8); return [player.x + Math.sin(player.yaw + a) * rnd(2, 4.5), player.z + Math.cos(player.yaw + a) * rnd(2, 4.5)]; };
  switch (c.cmd) {
    case 'mess': {
      const [x, z] = c.where === 'near' ? near() : [null, null];
      if (OBJECT_KINDS.includes(c.kind)) {
        const [ox, oz] = c.where === 'near' ? near() : [undefined, undefined];
        props.spawn(c.kind, ox, oz, { drop: true }); session.objTotal++;
      } else dirt.paint(c.kind, x, z, c.scale || rnd(0.9, 1.4));
      sfx.play(OBJECT_KINDS.includes(c.kind) ? 'pop' : 'squelch');
      pendingPop = c.sender || c.kind.toUpperCase();
      log(`+ ${c.kind}${c.where === 'near' ? ' (near Gaz)' : ''}`);
      break;
    }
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
    if (pendingPop) { popBase = 100 - pct; }
    const unitsBefore = unitsLeft;
    pct = cleanPct();
    unitsLeft = Math.round((dirt.remaining + props.loose().length * objUnits()) * UNIT_SCALE);
    if (pendingPop && popBase != null) {
      const added = unitsLeft - unitsBefore;
      if (added > 50) counterPop(`+${added.toLocaleString('en-GB')}`, pendingPop);
      pendingPop = null; popBase = null;
    }
    // done when it's clean enough, or when only invisible specks are left that the AI can't find
    if (session.state === 'playing' && props.loose().length === 0 && (pct >= cfg.rounds.winAtPct || (agent.noDirt && pct > 95))) winRound();
  }
  hud(pct, real);
  statusT -= real;
  if (statusT <= 0) {
    statusT = 0.5;
    link.send({ type: 'status', pct: Math.round(pct * 10) / 10, round: session.round, roundsWon: session.roundsWon, area: Math.round(agent.areaMopped), loose: props.loose().length, binned: session.binned + props.binnedThisRound, state: agent.state, mode: agent.mode, fps: Math.round(fps), skill: cfg.player.skill, speed: timeScale, roundTime: Math.round(gameTime.round) });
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
  agent.update(dt);
  player.update(dt, agent.k);
  const r = agent.applyMop(dt);
  if (r && r.moved > 0.004 && dirt.dirtAt(player.head.x, player.head.z, 0.4) > 0.01) {
    if (Math.random() < 0.6) bubbles.emit(player.head.x, player.head.y + 0.05, player.head.z, 1, 0.3);
  }
  props.update(dt);
}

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
