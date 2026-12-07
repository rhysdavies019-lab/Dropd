// Gaz the Gull's Pool: game page (the 1080x1920 window TikTok LIVE Studio captures).
import * as THREE from 'three';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildWorld } from './world.js';
import { DirtMap, MESS_TYPES } from './dirt.js';
import { Props, OBJECT_KINDS } from './props.js';
import { Player } from './player.js';
import { Agent } from './agent.js';
import { LanesOverlay } from './lanes-overlay.js';
import { Bubbles, Confetti } from './fx.js';
import { Sfx } from './sfx.js';
import { Character } from '../character/index.js';
import { Streamer } from '../character/streamer.js';
import { Voice } from '../character/voice.js';
import { Post } from './post.js';
import { connect } from '../link.js';
import { EventQueue } from './events.js';
import { Reactions } from './reactions.js';
import { Effects } from './effects.js';
import { Music } from './music.js';
import { Hype } from './hype.js';

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
let link;
const early = [];          // log lines from before the panel link is up
function log(text) { if (!link) return void early.push(text); for (const t of early.splice(0)) link.send({ type: 'log', text: t }); link.send({ type: 'log', text }); }

// ---------------------------------------------------------------- stage: 1080x1920, scaled to the window
const stage = $('stage');
function fit() {
  const s = Math.min(innerWidth / 1080, innerHeight / 1920);
  stage.style.transform = `translate(${(innerWidth - 1080 * s) / 2}px, ${(innerHeight - 1920 * s) / 2}px) scale(${s})`;
}
addEventListener('resize', fit); fit();

let cfg = await (await fetch('/api/config')).json();
let gifts = await (await fetch('/api/gifts')).json();
// the real TikTok gift pictures, by gift name (server/gift-icons.js downloads them; assets/gift-icons/ overrides)
let giftIconMap = await fetch('/api/gift-icons').then((r) => r.json()).catch(() => ({}));
const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function giftIcon(name) {
  if (!name) return null;
  if (giftIconMap[name]) return giftIconMap[name];
  const n = normName(name), d = gifts.gifts?.[name];
  for (const [k, v] of Object.entries(giftIconMap)) if (normName(k) === n || (d?.aliases || []).some((a) => normName(a) === normName(k))) return v;
  return null;
}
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
const session = { round: 0, roundsWon: 0, start: performance.now(), roundStart: 0, binned: 0, state: 'playing', celebrateT: 0, objTotal: 0 };
const player = new Player(scene, null, cfg);
player.onStep = () => sfx.play('step');
const bubbles = new Bubbles(scene);
const sparkles = new Bubbles(scene, 120, 'star');
const confetti = new Confetti(scene);
let gaz = null, streamer = null, lastVoices = null;      // gaz: the Gaz cam character (sprites / 3D model / stand-in)
const agent = new Agent({
  player, dirt: null, props: null, world: null, cfg,
  hooks: {
    sfx: (n) => sfx.play(n),
    onStare: () => { gaz?.run(Math.random() < 0.5 ? 'side_eye' : 'stare'); log('Gaz stops to stare at a big mess'); },
    onBinned: (o) => log(`binned a ${o.kind}`),
    onSection: (sec, what) => log(what === 'done' ? `finished the ${sec.name}` : what === 'touch-up' ? `back to the ${sec.name} for a touch-up` : `starting the ${sec.name} (${agent.lanes.length} lanes)`),
    onFixup: (sec, n, kind) => log(kind ? `${sec.name}: still dirty all over, doing a ${kind} (${n} lanes)` : `looks back over the ${sec.name}: ${n} bit${n === 1 ? '' : 's'} missed, going back`),
    onScrub: () => log('stubborn stain: scrubbing it'),
    onDecide: (m, go) => log(go ? 'big mess: going to deal with it' : 'small mess: carries on, back for it later'),
    onBreather: (k) => log(`breather at the end of the lane (${k.join(', ')})`),
    onStuck: (why) => log(`Gaz got stuck (${why}): unstuck him and picked something new`),
  },
});

// ---------------------------------------------------------------- viewers: events → effects + Gaz reactions
const events = new EventQueue(() => gifts);
const effects = new Effects({
  scene, player, agent, sfx, fx: { bubbles, sparkles, confetti }, getGifts: () => gifts,
  hooks: {
    label: (ev, x, z) => nameTag(ev, x, z),
    mess: (ev, x, z, scale) => { agent.noteMess(x, z, scale, ev.tier); hype.onMess(ev); },
    spawnObject: (ev, kind, x, z) => { props.spawn(kind, x, z, { drop: true }); session.objTotal++; hype.onMess(ev); credit(ev, 'chaos', objUnits() * UNIT_SCALE); },
    creditObject: (ev) => credit(ev, 'gaz', objUnits() * UNIT_SCALE),
    flash: (v) => { flashT = Math.max(flashT, v); },
  },
});
const lanesOverlay = new LanesOverlay(scene);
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
  lanesOverlay.version = -1;
  window.dbg && Object.assign(window.dbg, { dirt, props, world });
  // start at the shallow end, looking down the pool
  agent.reset(rnd(-3, 3), world.pool.z0 + 2.5, 0);
  log(`map: ${world.name}`);
}

// ---------------------------------------------------------------- facecam: Gaz at his desk
async function mountFacecam() {
  const fc = cfg.facecam || {}, el = $('facecam');
  el.style.display = fc.show === false ? 'none' : '';
  const w = Math.round(1080 * (fc.widthPct || 40) / 100), h = Math.round(w * (fc.heightRatio || 1.1)), m = fc.margin ?? 24;
  const corner = fc.corner || 'bottom-right';
  Object.assign(el.style, { width: `${w}px`, height: `${h}px`, left: '', right: '', top: '', bottom: '' });
  el.style[corner.includes('right') ? 'right' : 'left'] = `${m}px`;
  el.style[corner.includes('bottom') ? 'bottom' : 'top'] = `${corner.includes('top') ? m + 140 : m}px`;
  $('ai-tag').style.display = fc.aiTag ? '' : 'none';
  // the AI tag (if on) sits in the opposite bottom corner
  $('ai-tag').style.left = corner === 'bottom-left' ? '' : '18px';
  $('ai-tag').style.right = corner === 'bottom-left' ? '18px' : '';
  if (!gaz && fc.show !== false) {
    gaz = window.gaz = await Character.create($('facecam-inner'), cfg.character || {}, { log });
    gaz.voice = new Voice(sfx, () => cfg.voice, {
      log, music: () => { try { return music; } catch { return null; } },
      report: (v) => { lastVoices = v; link?.send({ type: 'voices', ...v }); },
    });
    streamer = window.streamer = new Streamer({ character: gaz, reactions, agent, cfg: cfg.character?.streamer || {}, log });
    reactions.onPlay = (r) => streamer.reacted(r);
    updateWanted();
  }
  // when Gaz glances at "the corner" in first person, he looks towards where his desk cam sits
  agent.corner = { yaw: corner.includes('right') ? -0.55 : 0.55, pitch: corner.includes('bottom') ? -0.2 : 0.35 };
}
await mountFacecam();

// ---------------------------------------------------------------- the end-of-round hype (hype.js) and its music
const music = new Music(sfx, cfg.hype?.musicVolume ?? 0.7);
music.setAudio(cfg.audio);
addEventListener('pointerdown', () => music.preload());
const hype = new Hype({
  cfg: () => cfg.hype, character: () => gaz, streamer: () => streamer, agent, reactions, music, sfx, log,
  banner: (t, ms, cls) => banner(t, ms, cls),
  chip: (text, stage) => { const el = $('hype-chip'); if (!el) return; if ($('savewin').classList.contains('on')) text = null; el.textContent = text || ''; el.className = text ? `on s${stage || 0}` : ''; },
  setWanted: (name) => { session.wantedOverride = name || null; updateWanted(); },
  cancelCountdown: () => cancelCountdown(),
  countdownRunning: () => session.state === 'countdown',
  helpers: () => helpersList(),
});

// ---------------------------------------------------------------- rounds + session
let prevGrid = null;
const objUnits = () => 0.5 * (dirt.ppm / 3) ** 2;           // each loose object counts like half a square metre of dirt

// fill the pool with a fresh round's worth of filth (a new round, or a reset)
function fillPool(n) {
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
  return nObj;
}
function startRound(n = session.round + 1, { nextMap = true } = {}) {
  session.round = n; session.state = 'playing'; session.roundStart = performance.now(); gameTime.round = 0;
  if (nextMap || !world) loadMap(mapIndex + 1);           // finished one map? on to the next
  const nObj = fillPool(n);
  Object.assign(session, { helpers: new Map(), resets: 0, saves: 0, wantedOverride: null });
  countdown.broken = 0;
  closeSaveWindow();
  hideSummary();
  hype?.newRound();
  if (gifts.teams?.resetEachRound !== false) resetTeams();
  if (gifts.wreckers?.resetEachRound) { wreckers.clear(); renderWreckers(); }
  updateWanted();
  unitsLeft = shownUnits = Math.round((dirt.remaining + nObj * objUnits()) * UNIT_SCALE); shownLeft = 100;
  banner(`ROUND ${n}\n${world.name.toUpperCase()}`, 2600);
  sfx.play('squelch');
  log(`round ${n} started on ${world.name}`);
}
// after a reset (or a test jump) the cleaner starts his plan again from scratch
function resetAgentPlan() {
  agent.clearPlan();
  for (const s of agent.sections || []) { s.done = false; s.fixRounds = 0; s.secondPass = false; }
  agent.sec = null; agent.noDirt = false; agent.tried?.clear();
  if (session.state !== 'celebrate') agent.set('think', 0.6);
}

function cleanPct() {
  const loose = props.loose().length, ou = objUnits();
  const total = dirt.peak + session.objTotal * ou;
  const left = dirt.remaining + loose * ou;
  return Math.max(0, Math.min(100, (1 - left / Math.max(1, total)) * 100));
}

// ---------------------------------------------------------------- the final countdown
// The floor's clean: a countdown from 10 starts (the last three slow right down). It has to reach zero for the
// round to count. Any new mess while it runs breaks it (hype.js decides how badly Gaz takes it).
const countdown = { n: 0, t: 0, broken: 0 };
const CD = () => ({ from: 10, slowFrom: 3, tickSeconds: 1, slowTicks: [1.7, 2.3, 3], ...(cfg.rounds.countdown || {}) });
function tickLen(n) { const c = CD(); return n > c.slowFrom ? c.tickSeconds : (c.slowTicks[c.slowFrom - n] ?? c.slowTicks.at(-1)); }
function startCountdown() {
  if (session.state !== 'playing' || saveWin.open || hype.busy) return;
  if (CD().enabled === false) return winRound();
  session.state = 'countdown';
  countdown.n = CD().from; countdown.t = tickLen(countdown.n);
  agent.celebrate(999);                     // he stops scrubbing and celebrates in first person
  showCount(countdown.n);
  hype.countdownStart();
  sfx.play('ting');
  log('floor clean: countdown started');
}
function showCount(n) {
  const el = $('countdown'); if (!el) return;
  el.textContent = n > 0 ? String(n) : '';
  el.className = n > 0 ? `on${n <= CD().slowFrom ? ' slow' : ''}` : '';
  void el.offsetWidth; el.classList.add('pop');
  el.style.animationDuration = `${Math.min(0.9, tickLen(n) * 0.8)}s`;
}
function countdownStep(dt) {
  countdown.t -= dt;
  if (countdown.t > 0) return;
  countdown.n--;
  if (countdown.n <= 0) { showCount(0); session.state = 'playing'; winRound({ fromCountdown: true }); return; }
  countdown.t = tickLen(countdown.n);
  showCount(countdown.n);
  hype.countdownTick(countdown.n);
  if (countdown.n <= CD().slowFrom) { sfx.play('squelch'); flashT = 0.4; } else sfx.play('ting');
}
function cancelCountdown() {
  if (session.state !== 'countdown') return;
  session.state = 'playing'; countdown.broken++;
  showCount(0);
  agent.set('think', 0.4);
}

// ---------------------------------------------------------------- exact amounts of dirt (follows, dirt / clean gifts)
// paint roughly `units` of mess (the same units as the big DIRT LEFT number), credited to whoever caused it
function addMessUnits(ev, units, type = 'mud') {
  const before = dirt.measure();
  let added = 0;
  const spread = units > 3000;                 // big amounts land as several splats round the pool
  let [x0, z0] = effects.spot({ min: 1.5, max: 6 });
  // splat size is learned from the last splat (mess area grows with size squared), so it lands close to `units`
  let s = addMessUnits.k ? Math.sqrt(units / addMessUnits.k) : 0.3;
  for (let i = 0; i < (spread ? 40 : 12) && added < units * 0.9; i++) {
    s = Math.max(0.12, Math.min(2.4, s));
    if (spread && i) [x0, z0] = effects.spot({ min: 1.5, max: 10 });
    const ang = Math.random() * Math.PI * 2, r = i && !spread ? rnd(0.4, 1.4) : 0;
    effects.paint(ev, spread && i ? MESS_TYPES[i % MESS_TYPES.length] : type, x0 + Math.cos(ang) * r, z0 + Math.sin(ang) * r, s);
    dirt.grew = true;
    const was = added;
    added = (dirt.measure() - before) * UNIT_SCALE;
    if (added - was > 1) addMessUnits.k = (added - was) / (s * s);
    s = addMessUnits.k ? Math.sqrt(Math.max(1, units - added) / addMessUnits.k) : s * 1.5;
  }
  credit(ev, 'chaos', added);
  if (ev.type !== 'gift') wrecker(ev).wrecks++;
  prevGrid = dirt.grid.slice();
  sfx.play(spread ? 'splat' : 'squelch');
  return added;
}
// clean roughly `units` of dirt off one patch of floor (nearest the dirtiest spot near Gaz), credited to the sender
function removeUnits(ev, units) {
  const before = dirt.measure(), g = dirt.grid, gw = dirt.gw;
  const cellUnits = (dirt.cell * dirt.ppm / 3) ** 2 * UNIT_SCALE;
  let best = -1, bs = -1;
  for (let i = 0; i < g.length; i++) {
    if (g[i] < 0.05) continue;
    const [x, z] = dirt.cellCentre(i % gw, Math.floor(i / gw));
    const sc = g[i] / (1 + Math.hypot(x - player.x, z - player.z) * 0.15) * rnd(0.8, 1.2);
    if (sc > bs) { bs = sc; best = i; }
  }
  if (best < 0) return 0;
  const [cx, cz] = dirt.cellCentre(best % gw, Math.floor(best / gw));
  const order = [];
  for (let i = 0; i < g.length; i++) if (g[i] > 0.01) { const [x, z] = dirt.cellCentre(i % gw, Math.floor(i / gw)); order.push([Math.hypot(x - cx, z - cz), i, x, z]); }
  order.sort((a, b) => a[0] - b[0]);
  let est = 0, n = 0;
  for (const [, i, x, z] of order) {
    if (est >= units) break;
    dirt.wipe(x, z, dirt.cell * 0.75);
    est += g[i] * cellUnits;
    if (n++ % 3 === 0) sparkles.emit(x, world.floorY(x, z) + 0.15, z, 2, 0.3);
  }
  const removed = Math.max(0, (before - dirt.measure()) * UNIT_SCALE);
  credit(ev, 'gaz', removed);
  prevGrid = dirt.grid.slice();
  sfx.play('spray'); sfx.play('ting');
  return removed;
}

// ---------------------------------------------------------------- the reset gift and its hero save window
// A reset gift doesn't wipe the pool straight away: a save window opens (screen dims, alarm, hero music,
// "SAVE THE POOL! 10… 9…"). A save gift in time cancels it; otherwise the pool goes back to 100% dirty.
const saveWin = { open: false, t: 0, resetters: [], during: false, alarmT: 0, test: null };
const R = () => ({ saveSeconds: 10, extendSeconds: 5, dim: 0.55, ...(gifts.effects?.reset || {}) });
const saveGiftKey = () => Object.entries(gifts.gifts || {}).find(([, d]) => d.effect === 'save')?.[0];
// the save gift's name on screen: its TikTok name once SAVE_GIFT is renamed (label overrides, if it's been changed)
const saveGiftName = () => {
  const e = Object.entries(gifts.gifts || {}).find(([, d]) => d.effect === 'save');
  if (!e) return 'the save gift';
  const [key, d] = e;
  return key === 'SAVE_GIFT' ? (d.label || 'the save gift') : (d.label && d.label !== 'the save gift' ? d.label : key);
};
function openSaveWindow(ev) {
  const name = ev.nickname || 'someone';
  if (saveWin.open) {
    // another reset gift: more time on the clock, more drama, and a save still cancels the lot
    saveWin.t += R().extendSeconds; saveWin.resetters.push(ev);
    music.heroExtend(saveWin.t);
    banner(`${name.toUpperCase()} TOO!\n+${R().extendSeconds}s`, 1800, 'rage');
    sfx.play('alarm');
    hype.panic(ev, { more: true });
    log(`reset: ${name} adds another (+${R().extendSeconds}s, ${Math.ceil(saveWin.t)}s left)`);
    return;
  }
  Object.assign(saveWin, { open: true, t: R().saveSeconds, resetters: [ev], during: hype.active, alarmT: 0 });
  if (session.state === 'countdown') cancelCountdown();
  $('dim').style.opacity = String(R().dim);
  $('savewin').classList.add('on');
  $('hype-chip').className = '';
  banner(`${name.toUpperCase()}\nIS RESETTING\nTHE POOL!`, 2800, 'rage');
  const line = gifts.giftList?.saveLine ?? 'Send {gift} to save the pool';
  if (line) {
    const gl = $('giftlist'), icon = giftIcon(saveGiftKey());
    gl.dataset.save = '1'; gl.classList.add('on');
    gl.innerHTML = `<div class="gl-box gl-save">${icon ? `<img src="${esc(icon)}" alt="">` : ''}<span>${esc(line.replace('{gift}', saveGiftName()))}</span></div>`;
  }
  music.heroStart(cfg.audio || {}, saveWin.t);
  hype.panic(ev);
  agent.setMode?.('slow');
  log(`reset: ${name} — save window open (${saveWin.t}s)`);
}
function saveWindowStep(dt) {
  if (!saveWin.open) return;
  saveWin.t -= dt;
  saveWin.alarmT -= dt;
  if (saveWin.alarmT <= 0) { saveWin.alarmT = 1.6; sfx.play('alarm'); }
  const n = Math.max(0, Math.ceil(saveWin.t));
  const el = $('savewin-n');
  if (el.textContent !== String(n)) { el.textContent = String(n); el.className = ''; void el.offsetWidth; el.className = n <= 3 ? 'pop red' : 'pop'; }
  if (saveWin.test === 'save3' && saveWin.t <= 3) { saveWin.test = null; handleEvent({ type: 'gift', id: `t${Math.random()}`, user: 'herotest', nickname: 'HeroTest', gift: `${saveGiftName()} (test)`, team: 'gaz', effect: 'save', tier: 'small', coins: 1, count: 1 }); }
  if (saveWin.t <= 0) resetPool();
}
function closeSaveWindow() {
  if (!saveWin.open && !$('savewin').classList.contains('on')) return;
  saveWin.open = false; saveWin.test = null;
  $('dim').style.opacity = '0';
  $('savewin').classList.remove('on');
  const gl = $('giftlist'); if (gl.dataset.save) { delete gl.dataset.save; gl.innerHTML = ''; renderGiftList(); applyHudToggles(); }
  music.heroStop(0.3);
  agent.setMode?.('play');
}
function savePool(ev) {
  if (!saveWin.open) return false;
  if (saveWin.test === 'nosave') { log(`save from ${ev.nickname} ignored (test: no save)`); return true; }
  const hero = ev.nickname || 'someone';
  closeSaveWindow();
  session.saves++; session.hero = hero;
  banner(`SAVED BY\n${hero.toUpperCase()}!`, 3200, 'hero');
  confetti.burst(player.x, world.floorY(player.x, player.z) + 3, player.z + 2, 260, 3);
  sfx.play('win'); flashT = 0.6;
  hype.saved(hero);
  music.clip('saved');
  log(`reset cancelled: SAVED by ${hero}`);
  return true;
}
function resetPool() {
  const list = saveWin.resetters, during = saveWin.during;
  const names = [...new Set(list.map((e) => e.nickname || 'someone'))];
  const who = names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(' & ');
  closeSaveWindow();
  session.resets++;
  if (session.state === 'countdown') cancelCountdown();
  hype.reset({ ...list[0], nickname: who }, { during });
  // lights out, the pool fills back up in the dark, then the counter rolls all the way back up
  $('dim').style.transition = 'opacity .15s'; $('dim').style.opacity = '0.94';
  sfx.play('boom');
  setTimeout(() => {
    const before = unitsLeft;
    const nObj = fillPool(session.round);
    effects.clear();
    resetAgentPlan();
    unitsLeft = Math.round((dirt.remaining + nObj * objUnits()) * UNIT_SCALE);
    rollUntil = performance.now() + 4000;
    const add = Math.max(0, unitsLeft - before);
    for (const e of list) { credit(e, 'chaos', add / list.length); wrecker(e).wrecks++; }
    pct = cleanPct();
  }, 900);
  setTimeout(() => {
    $('dim').style.transition = 'opacity 1.6s'; $('dim').style.opacity = '0';
    banner(`RESET BY\n${who.toUpperCase()}`, 3800, 'rage');
    sfx.play('lose');
  }, (during ? 5000 : 3400));
  setTimeout(() => { $('dim').style.transition = ''; }, 9000);
  log(`POOL RESET by ${who}${during ? ' (on the countdown)' : ''}`);
}

// ---------------------------------------------------------------- testing: jump straight to a stage
function setLeft(target) {
  closeSaveWindow(); cancelCountdown();
  if (session.state === 'celebrate') return;
  for (const o of props.loose()) { o.state = 'binning'; o.t = 0; o.bin = props.nearestBin(o.x, o.z); o.sx = o.x; o.sz = o.z; }
  const peak = dirt.peak, total = peak + session.objTotal * objUnits(), want = (target / 100) * total;
  dirt.g.clearRect(0, 0, dirt.cw, dirt.ch); dirt.dirty = true;
  let rem = dirt.measure();
  for (let i = 0; i < 300 && rem < want; i++) {
    for (let k = 0; k < 3; k++) dirt.paint(MESS_TYPES[(i + k) % MESS_TYPES.length], null, null, rnd(0.25, 0.5));
    rem = dirt.measure();
  }
  dirt.peak = peak; dirt.lastRemaining = rem; dirt.grew = false;
  prevGrid = dirt.grid.slice();
  resetAgentPlan();
  pct = cleanPct();
  unitsLeft = Math.round(rem * UNIT_SCALE);
  log(`test: dirt set to ${(100 - pct).toFixed(1)}% left`);
}

// ---------------------------------------------------------------- win
function winRound({ fromCountdown = false } = {}) {
  if (session.state !== 'playing') return;
  const H = cfg.hype || {};
  session.state = 'celebrate'; session.celebrateT = H.winSeconds ?? 14; session.summaryAt = H.summaryAfter ?? 7;
  session.roundsWon++;
  closeSaveWindow();
  // wipe whatever crumbs are left so the pool really is spotless
  dirt.g.clearRect(0, 0, dirt.cw, dirt.ch); dirt.dirty = true;
  for (const o of props.loose()) { o.state = 'binning'; o.t = 0; o.bin = props.nearestBin(o.x, o.z); o.sx = o.x; o.sz = o.z; }
  session.peakUnits = Math.round(dirt.peak * UNIT_SCALE);
  dirt.measure();
  effects.clear();
  agent.celebrate(session.celebrateT);
  confetti.burst(player.x, world.floorY(player.x, player.z) + 3, player.z + 2, 520, 4);
  banner('POOL\nCLEAN!', 5000, 'win');
  hype.win();
  flashT = 1;
  log(`round ${session.round} won${fromCountdown ? '' : ' (skipped the countdown)'}`);
}
function helpersList() {
  return [...(session.helpers || new Map()).entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n);
}
function showSummary() {
  const top = topWreckers(1)[0];
  const t = Math.round(gameTime.round), mm = Math.floor(t / 60), ss = String(t % 60).padStart(2, '0');
  const n = (v) => Math.round(v || 0).toLocaleString('en-GB');
  const rows = [
    ['TIME', `${mm}:${ss}`], ['DIRT SCRUBBED', n(session.peakUnits)], ['MESS FROM CHAT', n(teams.chaos.units)],
    ['COUNTDOWNS RUINED', String(hype.ruined)], ['RESETS', String(session.resets || 0)], ['SAVES', String(session.saves || 0)],
  ];
  const helpers = helpersList().slice(0, 3);
  $('summary').innerHTML = `<div class="sum-title">POOL CLEAN!</div><div class="sum-map">${esc(world.name.toUpperCase())} · ROUND ${session.round}</div>
    <table>${rows.map(([k, v]) => `<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join('')}</table>
    <div class="sum-lbl g">TEAM GAZ MVP</div><div class="sum-names">${helpers.length ? helpers.map(esc).join(' · ') : 'GAZ (ON HIS OWN)'}</div>
    <div class="sum-lbl c">MOST WANTED</div><div class="sum-names">${top ? esc(top.nickname) : 'NOBODY'}</div>
    <div class="sum-next">NEXT POOL COMING UP…</div>`;
  $('summary').className = 'on';
}
function hideSummary() { $('summary').className = ''; }

// ---------------------------------------------------------------- HUD
let bannerTimer, flashT = 0;
function banner(text, ms = 2000, cls = '') {
  const b = $('banner');
  b.textContent = text; b.className = ''; void b.offsetWidth; b.className = `show ${cls}`;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { b.className = `show hide ${cls}`; }, ms);
}
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let shownLeft = 100, unitsLeft = 0, shownUnits = 0, rollUntil = 0;   // rollUntil: the counter rolls slowly (after a reset)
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
  shownLeft += (left - shownLeft) * Math.min(1, dt * (performance.now() < rollUntil ? 0.9 : 4));
  if (Math.abs(left - shownLeft) < 0.05) shownLeft = left;
  $('hud-round').textContent = `ROUND ${session.round}`;
  $('hud-clean-fill').style.width = `${shownLeft}%`;
  $('hud-clean-text').textContent = `DIRT LEFT ${Math.ceil(shownLeft)}%`;
  shownUnits += (unitsLeft - shownUnits) * Math.min(1, dt * (performance.now() < rollUntil ? 0.9 : 5));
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
const logs = [];
link = connect('game', (msg) => {
  if (msg.type === 'config' && msg.config) { cfg = Object.assign(cfg, msg.config); agent.cfg = cfg; player.cfg = cfg; post?.apply(cfg); mountFacecam(); music.setAudio(cfg.audio); }
  if (msg.type === 'cmd') command(msg);
  if (msg.type === 'gifts' && msg.gifts) { gifts = msg.gifts; renderGiftList(); applyHudToggles(); }
  if (msg.type === 'giftIcons' && msg.icons) { giftIconMap = msg.icons; if (!$('giftlist').dataset.save) renderGiftList(); }
});
window.command = command;
window.dbg = { agent, player, dirt, props, session, effects, reactions, events, teams, wreckers, lanesOverlay, hype, music, saveWin };
if (params.get('lanes') === '1') lanesOverlay.set(true);   // handy from the dev console too

const PREVIEW = {
  chill: ["Alright chat. Another day, another disgusting pool.", "Right, where was I? Oh yeah. Scrubbing. Forever."],
  muttering: ["Brilliant. Absolutely brilliant. Who left a kebab in the deep end?", "I literally just cleaned there. Literally."],
  outraged: ["WHO DID THAT? I JUST CLEANED THAT BIT!", "You are JOKING me. Twenty minutes. GONE!"],
  hype: ["WE DID IT! LOOK AT THAT FLOOR! GET IN!", "Oh this is the best day of my LIFE!"],
  smug: ["Spotless. Obviously. I'm a professional.", "Told you I'd do it. Never doubted me. Well, you did."],
  deadpan: ["…Dave. Really.", "Great. Love that. Thanks."],
};
function command(c) {
  if (c.target === 'gaz') { if (!gaz) return; if (c.mood) gaz.setMood(c.mood); else gaz.run(c.state); return; }
  const near = () => { const a = rnd(-0.8, 0.8); return [player.x + Math.sin(player.yaw + a) * rnd(2, 4.5), player.z + Math.cos(player.yaw + a) * rnd(2, 4.5)]; };
  switch (c.cmd) {
    case 'mess': {
      const who = { id: `m${Math.random()}`, user: c.sender || 'test panel', nickname: c.sender || c.kind.toUpperCase(), team: 'chaos', ...(c.tier ? { type: 'gift', tier: c.tier } : {}) };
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
      if (c.action === 'countdown') { setLeft(Math.max(0, 100 - cfg.rounds.winAtPct - 0.05)); startCountdown(); }
      if (c.action === 'new') { session.binned += props.binnedThisRound; startRound(); }
      if (c.action === 'redo') { startRound(session.round, { nextMap: false }); }
      if (c.action === 'map') { session.binned += props.binnedThisRound; loadMap(Number(c.index)); startRound(session.round + 1, { nextMap: false }); }
      if (c.action === 'restart') { mapIndex = -1; session.roundsWon = 0; session.binned = 0; agent.areaMopped = 0; gameTime.session = 0; startRound(1); }
      if (c.action === 'clear') { dirt.g.clearRect(0, 0, dirt.cw, dirt.ch); dirt.dirty = true; }
      if (c.action === 'dirty') { dirt.grime(MAPS[mapIndex].grime); for (const t of MESS_TYPES) for (let i = 0; i < 2; i++) dirt.paint(t); }
      break;
    case 'hype': {
      // test panel: jump to an end-of-round stage, or run the reset gift / save window
      const stageAt = { 1: 9, 2: 4.2, 3: 1.4, 4: 0.6 };
      if (c.action === 'stage') { setLeft(stageAt[c.stage] ?? 9); log(`test: jumped to hype stage ${c.stage}`); }
      const gift = (effect, who) => ({ type: 'gift', id: `t${Math.random()}`, user: who.toLowerCase(), nickname: who, gift: effect === 'reset' ? 'Galaxy (test)' : `${saveGiftName()} (test)`, team: effect === 'reset' ? 'chaos' : 'gaz', effect, tier: effect === 'reset' ? 'huge' : 'small', coins: 1, count: 1 });
      if (c.action === 'galaxy' || c.action === 'galaxy-save3' || c.action === 'galaxy-nosave') {
        handleEvent(gift('reset', c.sender || 'Dave'));
        saveWin.test = c.action === 'galaxy-save3' ? 'save3' : c.action === 'galaxy-nosave' ? 'nosave' : null;
      }
      if (c.action === 'galaxy-countdown') { setLeft(Math.max(0, 100 - cfg.rounds.winAtPct - 0.05)); startCountdown(); setTimeout(() => handleEvent(gift('reset', c.sender || 'Dave')), 3500); }
      if (c.action === 'save') handleEvent(gift('save', c.sender || 'HeroTest'));
      if (c.action === 'clip') music.clip(c.clip, cfg.audio || {});
      break;
    }
    case 'voice': {
      // test panel: list this window's voices, or preview a voice / pitch / rate / emotion with a Gaz line
      if (!gaz?.voice) break;
      if (c.action === 'list') gaz.voice.announce();
      if (c.action === 'preview') {
        const line = c.text || PREVIEW[c.emotion] || PREVIEW.chill;
        gaz.say(line[Math.floor(Math.random() * line.length)] || line, { gesture: { outraged: 'rage', hype: 'celebrate', deadpan: 'deadpan', muttering: 'facepalm', smug: 'point' }[c.emotion] || 'talk', emotion: c.emotion || 'chill', voice: { voice: c.voice, pitch: Number(c.pitch), rate: Number(c.rate) } });
      }
      break;
    }
    case 'mode': agent.setMode(c.mode); log(`gaz mode: ${c.mode}`); break;
    case 'skill': cfg.player.skill = Number(c.value); break;
    case 'speed': timeScale = Number(c.value) || 1; break;
    case 'look': agent.nextLook = 0; break;
    case 'view': overview = c.view === 'overview'; break;
    case 'lanes': lanesOverlay.set(!!c.on); log(`lane plan overlay ${c.on ? 'on' : 'off'}`); break;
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
  measureT -= real * timeScale;   // measured every 0.4 s of game time (so a sped-up test behaves the same)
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
    if (session.state === 'playing' || session.state === 'countdown') { hype.update(0.4, 100 - pct); hype.tickMusic(100 - pct); }
    if (session.state === 'playing' && props.loose().length === 0 && (pct >= cfg.rounds.winAtPct || (agent.noDirt && pct > 95))) startCountdown();
  }
  hud(pct, real);
  lanesOverlay.update(agent, world);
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
  if (session.state === 'countdown') countdownStep(dt);
  saveWindowStep(dt);
  if (session.state === 'celebrate') {
    session.celebrateT -= dt;
    if (session.summaryAt != null && session.celebrateT <= (cfg.hype?.winSeconds ?? 14) - session.summaryAt) { session.summaryAt = null; showSummary(); }
    if (session.celebrateT <= 0) { session.binned += props.binnedThisRound; startRound(); }
  }
  // viewer events wait (not lost) while the round-win celebration plays
  const ev = session.state === 'playing' || session.state === 'countdown' ? events.next(dt) : null;
  if (ev) handleEvent(ev);
  effects.update(dt);
  reactions.update(dt);
  streamer?.update(dt);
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
    // big gifts: Gaz throws a dance party on his cam (the first-person body still reacts as normal)
    const PT = cfg.hype?.partyTiers || { gaz: ['big', 'huge'], chaos: ['huge'] };
    const partyOn = !['reset', 'save'].includes(ev.effect) && !saveWin.open && (PT[ev.team] || []).includes(ev.tier) && hype.party(ev);
    const react = (o) => reactions.react(partyOn ? { ...o, noRig: true } : o);
    let id = '-', fxLabel = LABELS[ev.effect] || ev.effect;
    const n = (v) => Math.round(v).toLocaleString('en-GB');
    if (ev.effect === 'reset') {
      openSaveWindow(ev);
      fxLabel = 'RESETTING THE POOL!';
    } else if (ev.effect === 'save') {
      if (savePool(ev)) fxLabel = 'SAVED THE POOL!';
      else {
        // outside a save window the save gift does whatever gifts.config says (a speed boost by default), or nothing
        const alt = gifts.effects?.save?.outsideWindow;
        if (alt && alt !== 'none') { const e = effects.start({ ...ev, effect: alt, params: gifts.effects?.[alt] || {} }); id = react({ nickname: ev.nickname, team: 'gaz', tier: ev.tier, focus: e.focus, lead: e.lead, fp: e.fp, coins: ev.coins }); fxLabel = LABELS[alt] || alt; }
        else fxLabel = '';
      }
    } else if (ev.effect === 'dirt') {
      const added = addMessUnits(ev, ev.units || 0, 'mud');
      fxLabel = `+${n(added)} DIRT`;
      if (!hype.onMess(ev)) id = react({ nickname: ev.nickname, team: 'chaos', tier: ev.tier, focus: null, coins: ev.coins * ev.count });
    } else if (ev.effect === 'clean') {
      const removed = removeUnits(ev, ev.units || 0);
      fxLabel = `-${n(removed)} DIRT`;
      if (removed >= (cfg.audio?.bigCleanFrom ?? 20000) && !music.mode && !saveWin.open) music.clip('bigClean');
      id = react({ nickname: ev.nickname, team: 'gaz', tier: ev.tier, focus: null, coins: ev.coins * ev.count });
    } else {
      const e = effects.start(ev);
      // every gift effect gets a Gaz reaction: the first-person body stops scrubbing and the desk cam reacts too.
      // At the end of a round, chaos is handled by the hype instead (record scratch, rage, the lot)
      if (!(ev.team === 'chaos' && hype.onMess(ev))) id = react({ nickname: ev.nickname, team: ev.team, tier: ev.tier, focus: e.focus, lead: e.lead, fp: e.fp, hold: e.hold, coins: ev.coins * ev.count });
    }
    teams[ev.team].coins += ev.coins * ev.count;
    if (ev.team === 'chaos') wrecker(ev).wrecks++;
    card(ev.team, ev.nickname, `${ev.gift || 'gift'}${ev.count > 1 ? ` x${ev.count}` : ''}`, fxLabel, ev.combo > 1 ? `COMBO x${ev.combo}` : '', ev.giftIcon || giftIcon(ev.gift));
    if (ev.comboUp) banner(`COMBO x${ev.combo}!`, 1400);
    log(`gift: ${ev.nickname} · ${ev.gift || '?'} x${ev.count} → ${ev.team} ${ev.effect} (${ev.tier})${ev.combo > 1 ? ` combo ${ev.combo}` : ''} · reaction ${id}`);
    renderTeams();
  } else if (ev.type === 'like') {
    streamer?.likes(ev.likes || 1);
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
    const F = G.follows || {};
    if (F.ducklings !== false) effects.addDuckling(ev);
    const units = F.messUnits ?? 100;
    const added = units > 0 ? addMessUnits(ev, units, F.messType || 'mud') : 0;
    streamer?.follow(ev);
    card('viewer', ev.nickname, 'followed', units > 0 ? `+${Math.round(added)} MUD` : 'NEW DUCKLING');
    log(`follow: ${ev.nickname}${units > 0 ? ` (+${Math.round(added)} units of mud)` : ''}`);
  } else if (ev.type === 'join') {
    streamer?.join(ev);
  } else if (ev.type === 'chat') {
    // Gaz cam: the message goes up on his monitor; the streamer brain decides when he reads it and answers
    if (streamer) streamer.chat(ev);
    else {
      const C = G.chat || {};
      const now = performance.now() / 1000;
      if (now - lastChat >= (C.minGapSeconds ?? 6) && reactions.readChat(C.readSeconds || 3.5)) lastChat = now;
    }
    log(`chat: ${ev.nickname}: ${ev.text}`);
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
  if (team === 'gaz' && ev.nickname && ev.user !== 'likes' && ev.user !== 'test panel') session.helpers?.set(ev.nickname, (session.helpers.get(ev.nickname) || 0) + units);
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
// the top wrecker's name goes on the WANTED poster on the wall behind Gaz
function updateWanted() {
  if (!gaz) return;
  if (gifts.wreckers?.wantedPoster === false) return gaz.setWanted(null);
  // whoever just wrecked the countdown takes the poster for the rest of the round; otherwise the top wrecker
  const name = (cfg.hype?.offenderOnPoster !== false && session.wantedOverride) || topWreckers(1)[0]?.nickname;
  gaz.setWanted(name ? name.slice(0, 18) : null);
}

// ---------------------------------------------------------------- pop-up cards, name tags, likes, gift list
function card(team, who, what, fx, combo = '', icon = '') {
  if (gifts.labels?.cards === false) return;
  const box = $('cards'), el = document.createElement('div');
  el.className = `gcard ${team}${icon ? ' has-icon' : ''}`;
  el.innerHTML = `${icon ? `<img class="gicon" src="${esc(icon)}" alt="">` : ''}<div class="who">${combo ? `<span class="combo">${esc(combo)}</span>` : ''}${esc(who)}</div><div class="what">${esc(what)}</div>${fx ? `<div class="fx">${esc(fx)}</div>` : ''}`;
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
    const ic = giftIcon(n);
    return `<div class="gl-item">${ic ? `<img class="gi" src="${esc(ic)}" alt="">` : ''}${esc(n.toUpperCase())} <i class="${d.team === 'gaz' ? 'g' : 'c'}">${esc(LABELS[d.effect] || d.effect)}</i></div>`;
  });
  if (GL.mode === 'static') el.innerHTML = `<div class="gl-box">${glItems.join('')}</div>`;
  else if (GL.mode === 'scroll') el.innerHTML = `<div class="gl-box"><div class="gl-track" style="--dur:${Math.max(10, glItems.length * (GL.intervalSeconds || 7) / 2)}s">${glItems.join('')}${glItems.join('')}</div></div>`;
  else { glIdx = 0; glT = 0; el.innerHTML = `<div class="gl-box">${glItems[0] || ''}</div>`; }
}
function updateGiftList(dt) {
  const GL = gifts.giftList || {};
  if (!GL.show || (GL.mode && GL.mode !== 'rotate') || glItems.length < 2 || $('giftlist').dataset.save) return;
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
