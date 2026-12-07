// Gaz the Gull: rig + animation engine.
// Drives the layered SVG in assets/character/gaz.svg. Every part moves on its own:
// smoothed parameters (targets the states set) plus procedural layers (breathing,
// blinking, feather sway, flapping, talking) are turned into one matrix per part
// each frame.

// ---------- tiny 2D matrix helpers ([a b c d e f], same as SVG matrix()) ----------
const M = {
  id: () => [1, 0, 0, 1, 0, 0],
  mul: (m, n) => [
    m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
  ],
  t: (x, y) => [1, 0, 0, 1, x, y],
  r: (deg) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, 0, 0]; },
  s: (x, y) => [x, 0, 0, y, 0, 0],
  apply: (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]],
  str: (m) => `matrix(${m.map((v) => +v.toFixed(4)).join(' ')})`,
};
// local transform around a pivot: translate(x,y) · [pivot] rotate · scale [/pivot]
function local(px, py, { x = 0, y = 0, r = 0, sx = 1, sy = 1 } = {}) {
  let m = M.t(x + px, y + py);
  if (r) m = M.mul(m, M.r(r));
  if (sx !== 1 || sy !== 1) m = M.mul(m, M.s(sx, sy));
  return M.mul(m, M.t(-px, -py));
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const ease = {
  linear: (t) => t,
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) * (1 - t),
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  back: (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};

export class Cancelled extends Error {}

// Every animatable parameter and its resting ("tired Gaz") value.
const REST = {
  gazX: 0, gazY: 0, gazRot: 0, gazScale: 1,
  bodyRot: 0, bodyY: 0,
  headX: 0, headY: 0, headRot: 0, turn: 0,
  featherStand: 0,
  jaw: 0, beakDroop: 0,
  lidTop: 0.5, lidBot: 0.1, lidDroop: 6, eyeScale: 1,
  pupilX: -0.15, pupilY: 0.25, pupilScale: 1,
  browY: 14, browDroop: 4, browRaiseL: 0, browRaiseR: 0,
  wlS: 18, wlF: -16, wrS: -18, wrF: 43, wlX: 0, wlY: 0, wrX: 0, wrY: 0,
  headsetRot: 0, headsetX: 0, headsetY: 0,
  chairX: 0, chairRot: 0,
  canTip: 0, spill: 0,
  duckY: 0, duckSquash: 0, duckRot: 0,
  grin: 0, sweat: 0, ruffle: 0,
  deskY: 0, boardRot: 0,
};

// Named wing poses: [shoulder°, forearm°] (forearm is relative to the upper wing)
export const WING_POSES = {
  rest:      { l: [18, -16],  r: [-18, 43] },
  headGrab:  { l: [150, 68],  r: [-150, -70] },
  flapOut:   { l: [75, -25],  r: [-75, 25] },
  raised:    { l: [125, -35], r: [-125, 35] },
  slam:      { l: [28, -26],  r: [-28, 30] },
  pumpUp:    { l: [165, 8],   r: [-165, -8] },
  pumpDown:  { l: [70, -100], r: [-70, 100] },
  grip:      { l: [178, -12], r: [-178, 12] },
  point:     { l: [18, -16],  r: [-96, -8] },
  wave:      { l: [18, -16],  r: [-150, -30] },
  wave2:     { l: [18, -16],  r: [-140, -62] },
  palm:      { l: [18, -16],  r: [-150, -70] },
  droop:     { l: [6, -4],    r: [-6, 8] },
  gesture:   { l: [18, -16],  r: [-60, -40] },
};

export class GazRig {
  constructor(svg, { onEvent = () => {}, gameDir = { x: -0.6, y: -0.8 }, streamer = false } = {}) {
    this.svg = svg;
    this.streamer = streamer;        // streamer desk: no corkboard, no desk/chips/can/duck (the Gaz cam draws its own room)
    this.onEvent = onEvent;
    this.gameDir = gameDir; // direction from Gaz toward the game, for glances
    this.el = {};
    for (const node of svg.querySelectorAll('[id]')) this.el[node.id] = node;
    this.s = { ...REST };            // current values
    this.t = { ...REST };            // targets
    this.k = {};                     // per-param smoothing speed
    this.tweens = [];
    this.flags = {};                 // procedural switches (flap, dance, jitter, talk...)
    this.frozen = false;
    this.time = 0;
    this.talkAmp = 0;                // 0..1 from voice amplitude or typing
    this.blink = 0;
    this.featherSpring = { a: 0, v: 0 };
    this.state = null;               // name of the running state
    this.token = null;
    this.mood = 'calm';
    this.props = { chips: Array(12).fill(true), canDown: false, headsetWonky: 0, tuftsMissing: false, ruffle: 0 };
    this.particles = [];
    this.timers = { blink: 2, eat: rand(14, 26), glance: rand(5, 9), twitch: rand(4, 9) };
    this.glance = 0;
    this.chipBase = {};
    for (let i = 0; i < 12; i++) {
      const c = this.el[`chip-${i}`];
      const [px, py] = c.dataset.pivot.split(' ').map(Number);
      this.chipBase[i] = { px, py };
    }
    if (streamer) {
      for (const id of ['corkboard', 'desk']) if (this.el[id]) this.el[id].style.display = 'none';
      this.props.chips = Array(12).fill(false);
      this.props.canDown = true;
    }
    this.last = performance.now();
    this.ready = true;
    const loop = (now) => { this.tick(Math.min(0.05, (now - this.last) / 1000)); this.last = now; this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  }

  // ---------------------------------------------------------------- targets
  pose(values, k = 8) {
    for (const [key, v] of Object.entries(values)) {
      if (!(key in REST)) continue;
      this.t[key] = v;
      this.k[key] = k;
    }
  }
  wings(name, k = 10, side = 'both') {
    const p = WING_POSES[name];
    if (side !== 'r') this.pose({ wlS: p.l[0], wlF: p.l[1] }, k);
    if (side !== 'l') this.pose({ wrS: p.r[0], wrF: p.r[1] }, k);
  }
  // resting targets, shaped by mood and persistent props
  restValues() {
    const v = { ...REST };
    if (this.mood === 'stressed') Object.assign(v, { lidTop: 0.42, browDroop: -3, browY: 10, sweat: 1, pupilScale: 0.92 });
    if (this.mood === 'chaos') Object.assign(v, { lidTop: 0.3, lidBot: 0.05, browDroop: -8, browY: 6, sweat: 1, pupilScale: 0.85, featherStand: 0.35 });
    const w = this.props.headsetWonky;
    Object.assign(v, { headsetRot: -13 * w, headsetX: -8 * w, headsetY: 14 * w, ruffle: this.props.ruffle, canTip: this.props.canDown && !this.streamer ? 1 : 0, spill: this.props.canDown && !this.streamer ? 1 : 0 });
    return v;
  }
  rest(k = 6, except = []) {
    const v = this.restValues();
    for (const e of except) delete v[e];
    this.pose(v, k);
  }
  // direct animation (bypasses smoothing) for things that need exact timing
  tween(values, ms, easing = 'inOut') {
    return new Promise((resolve) => {
      const from = {};
      for (const key of Object.keys(values)) from[key] = this.s[key];
      this.tweens.push({ from, to: values, dur: ms / 1000, t: 0, ease: ease[easing] || ease.inOut, resolve });
    });
  }

  // ---------------------------------------------------------------- states
  // Runs a named state; cancels whatever was running. Resolves when it finishes.
  async run(name, opts = {}) {
    const fn = STATES[name];
    if (!fn) throw new Error(`unknown state ${name}`);
    this.cancel();
    const token = { cancelled: false };
    this.token = token;
    this.state = name;
    const ctx = {
      opts,
      wait: (ms) => new Promise((res, rej) => {
        const start = performance.now();
        const check = () => {
          if (token.cancelled) return rej(new Cancelled());
          if (performance.now() - start >= ms) return res();
          setTimeout(check, Math.min(30, ms));
        };
        check();
      }),
      check: () => { if (token.cancelled) throw new Cancelled(); },
    };
    try {
      await fn(this, ctx);
    } catch (e) {
      if (!(e instanceof Cancelled)) console.error(e);
      return false;
    } finally {
      if (this.token === token) { this.state = null; this.token = null; }
    }
    return true;
  }
  cancel() {
    if (this.token) this.token.cancelled = true;
    this.token = null;
    this.state = null;
    this.frozen = false;
    this.flags = { talk: this.flags.talk };
    this.tweens.forEach((tw) => tw.resolve());
    this.tweens = [];
    this.setFrontClip(false);
  }
  get busy() { return !!this.state; }

  setTalk(amp) { this.talkAmp = clamp(amp, 0, 1); }
  setFrontClip(on) {
    const c = this.el['gaz-front-clip'];
    if (on) c.setAttribute('clip-path', 'url(#clip-above-desk)'); else c.removeAttribute('clip-path');
  }

  // ---------------------------------------------------------------- mood & props
  setMood(level) {
    if (level === this.mood) return;
    const prev = this.mood;
    this.mood = level;
    if (level === 'chaos') {
      this.props.headsetWonky = 1;
      this.props.ruffle = 1;
      if (!this.props.tuftsMissing) { this.props.tuftsMissing = true; this.featherBurst(10, 'head'); }
      if (this.props.chips.some(Boolean)) this.flingChips();
      if (!this.props.canDown && !this.streamer) { this.props.canDown = true; this.onEvent('clang'); }
    }
    this.onEvent('mood', { level, prev });
    if (!this.busy) this.rest(4);
  }
  // one small step back towards normal; call every few seconds while things are quiet
  recoverStep() {
    if (this.mood === 'chaos' || this.busy) return false;
    const p = this.props;
    const missing = p.chips.findIndex((c) => !c);
    if (missing >= 0) { this.restoreChip(missing); return true; }
    if (p.tuftsMissing && this.mood !== 'chaos') { p.tuftsMissing = false; this.onEvent('pop'); return true; }
    if (this.mood === 'calm') {
      if (p.canDown && !this.streamer) { p.canDown = false; this.onEvent('clink'); this.rest(5); return true; }
      if (p.headsetWonky > 0) { p.headsetWonky = 0; this.rest(4); return true; }
      if (p.ruffle > 0) { p.ruffle = 0; this.rest(2); return true; }
    }
    return false;
  }
  chipsLeft() { return this.props.chips.filter(Boolean).length; }
  restoreChip(i) {
    this.props.chips[i] = true;
    const c = this.el[`chip-${i}`];
    c.removeAttribute('transform');
    c.style.opacity = 1;
    c.animate([{ transform: 'translateY(-30px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 300, easing: 'ease-out' });
  }

  // ---------------------------------------------------------------- particles
  spawn(kind, x, y, vx, vy, opts = {}) {
    const ns = 'http://www.w3.org/2000/svg';
    const g = document.createElementNS(ns, 'g');
    if (kind === 'feather') {
      g.innerHTML = '<path d="M0 -26 C14 -14 14 10 0 26 C-14 10 -14 -14 0 -26 Z" fill="#f6f5f0" stroke="#1b1b1f" stroke-width="3"/><path d="M0 -20 L0 30" stroke="#9ba0a7" stroke-width="2.5" stroke-linecap="round"/>';
    } else if (kind === 'chip') {
      g.innerHTML = opts.html;
    } else if (kind === 'drop') {
      g.innerHTML = '<circle r="7" fill="#a6e22e" stroke="#1b1b1f" stroke-width="2"/>';
    }
    this.el.fx.appendChild(g);
    const p = { g, kind, x, y, vx, vy, r: rand(0, 360), vr: rand(-260, 260), life: opts.life || 3, age: 0, s: opts.scale || rand(0.6, 1.1), cx: opts.cx || 0, cy: opts.cy || 0 };
    this.particles.push(p);
    return p;
  }
  featherBurst(n, where = 'body') {
    const W = this.worldMatrices();
    const c = where === 'head' ? M.apply(W.head, [600, 360]) : M.apply(W.torso, [600, 760]);
    for (let i = 0; i < n; i++) this.spawn('feather', c[0] + rand(-90, 90), c[1] + rand(-60, 60), rand(-420, 420), rand(-620, -150), { life: rand(2.2, 3.6) });
  }
  flingChips() {
    for (let i = 0; i < 12; i++) {
      if (!this.props.chips[i]) continue;
      this.props.chips[i] = false;
      const c = this.el[`chip-${i}`];
      const { px, py } = this.chipBase[i];
      const html = c.innerHTML;
      c.style.opacity = 0;
      this.spawn('chip', px, py, rand(-700, 700), rand(-1100, -500), { html, cx: px, cy: py, life: 2.2, scale: 1 });
    }
  }

  // ---------------------------------------------------------------- world positions
  worldMatrices() {
    const s = this.s;
    const breathe = this.frozen ? this._breathe || 0 : (this._breathe = Math.sin(this.time * (Math.PI * 2) / 4.2));
    const gaz = local(600, 1000, { x: s.gazX, y: s.gazY, r: s.gazRot, sx: s.gazScale, sy: s.gazScale });
    const torsoL = local(600, 990, { y: s.bodyY, r: s.bodyRot, sy: 1 + 0.012 * breathe * (this.flags.noBreath ? 0 : 1) });
    const torso = M.mul(gaz, torsoL);
    const headL = local(600, 680, { x: s.headX + (this.flags.jitter ? rand(-4, 4) : 0), y: s.headY - 3 * breathe + (this.flags.jitter ? rand(-3, 3) : 0), r: s.headRot });
    const head = M.mul(torso, headL);
    const faceL = M.t(s.turn * 30, 0);
    const face = M.mul(head, faceL);
    const beakL = local(634, 540, { r: -s.turn * 9 - s.beakDroop });
    const beak = M.mul(face, beakL);
    return { gaz, torsoL, torso, headL, head, faceL, face, beakL, beak, breathe };
  }

  // ---------------------------------------------------------------- frame
  tick(dt) {
    if (this.frozen) return; // total stillness: nothing moves, not even breathing
    this.time += dt;
    const s = this.s, t = this.t;

    // tweens write straight into current + target
    for (const tw of [...this.tweens]) {
      tw.t += dt;
      const p = clamp(tw.t / tw.dur, 0, 1), e = tw.ease(p);
      for (const key of Object.keys(tw.to)) { s[key] = lerp(tw.from[key], tw.to[key], e); t[key] = s[key]; }
      if (p >= 1) { this.tweens.splice(this.tweens.indexOf(tw), 1); tw.resolve(); }
    }
    // exponential smoothing toward targets
    for (const key in t) {
      const k = this.k[key] ?? 8;
      s[key] += (t[key] - s[key]) * (1 - Math.exp(-k * dt));
    }

    this.idleBehaviours(dt);
    this.updateParticles(dt);
    this.apply(dt);
  }

  idleBehaviours(dt) {
    const T = this.timers;
    // lazy blinks: lids are already half-closed, so a blink is slow and heavy
    T.blink -= dt;
    if (T.blink <= 0 && !this.flags.noBlink) {
      this._blinkStart = this.time;
      T.blink = rand(2.8, 6.5);
    }
    if (this._blinkStart != null) {
      const p = (this.time - this._blinkStart) / 0.42;
      this.blink = p >= 1 ? 0 : Math.sin(p * Math.PI);
      if (p >= 1) this._blinkStart = null;
    }
    if (this.busy) return;
    // glance toward the game now and then
    T.glance -= dt;
    if (T.glance <= 0) {
      this.glance = this.glance ? 0 : 1;
      T.glance = this.glance ? rand(1.4, 3) : rand(5, 11);
    }
    // stressed eye twitch
    if (this.mood !== 'calm') {
      T.twitch -= dt;
      if (T.twitch <= 0) { this._twitch = this.time; T.twitch = rand(3, 7); }
    }
    // the occasional chip
    T.eat -= dt;
    if (T.eat <= 0) {
      T.eat = rand(16, 34);
      if (this.chipsLeft() > 0) this.run('eat_chip');
      else if (this.streamer) this.run('read_chat', { ms: rand(1200, 2000) });
    }
  }

  updateParticles(dt) {
    for (const p of [...this.particles]) {
      p.age += dt;
      if (p.kind === 'feather') {
        p.vy += 380 * dt; p.vx *= 1 - 1.6 * dt; p.vy *= 1 - 2.2 * dt;
        p.x += (p.vx + Math.sin(p.age * 5 + p.r) * 60) * dt;
      } else {
        p.vy += 2200 * dt; p.x += p.vx * dt;
      }
      p.y += p.vy * dt; p.r += p.vr * dt;
      const fade = clamp((p.life - p.age) / 0.5, 0, 1);
      const tr = p.kind === 'chip'
        ? `translate(${p.x - p.cx} ${p.y - p.cy}) rotate(${p.r} ${p.cx} ${p.cy})`
        : `translate(${p.x} ${p.y}) rotate(${p.r}) scale(${p.s})`;
      p.g.setAttribute('transform', tr);
      p.g.setAttribute('opacity', fade);
      if (p.age >= p.life) { p.g.remove(); this.particles.splice(this.particles.indexOf(p), 1); }
    }
  }

  apply(dt) {
    const s = this.s, E = this.el, set = (id, m) => E[id] && E[id].setAttribute('transform', typeof m === 'string' ? m : M.str(m));
    const W = this.worldMatrices();
    const time = this.time;

    // procedural layers ---------------------------------------------------
    let wlS = s.wlS, wlF = s.wlF, wrS = s.wrS, wrF = s.wrF, gazRot = s.gazRot, gazX = s.gazX;
    if (this.flags.flap) {
      const f = Math.sin(time * 30);
      wlS += f * 42; wrS -= f * 42; wlF += f * 18; wrF -= f * 18;
    }
    if (this.flags.dance) {
      gazRot += Math.sin(time * Math.PI * 4) * 4;
      gazX += Math.sin(time * Math.PI * 2) * 12;
    }
    const gaz = local(600, 1000, { x: gazX, y: s.gazY, r: gazRot, sx: s.gazScale, sy: s.gazScale });
    const torso = M.mul(gaz, W.torsoL);

    // eyes / lids -----------------------------------------------------------
    let lidTop = s.lidTop, lidBot = s.lidBot;
    if (!this.flags.noBlink) lidTop = lerp(lidTop, 1, this.blink);
    if (this._twitch != null) {
      const p = (time - this._twitch) / 0.18;
      if (p < 1) lidTop = Math.max(lidTop, lerp(lidTop, 0.85, Math.sin(p * Math.PI)));
      else this._twitch = null;
    }
    lidTop = clamp(lidTop, 0, 1);
    lidBot = clamp(lidBot, 0, 1);
    // glances: pupils drift toward the game (and the lids lift a touch)
    const g = this.busy ? 0 : this.glance;
    this._g = lerp(this._g || 0, g, 1 - Math.exp(-4 * dt));
    const pX = s.pupilX + this._g * this.gameDir.x * 0.7;
    const pY = s.pupilY + this._g * this.gameDir.y * 0.4;
    lidTop = clamp(lidTop - this._g * 0.08, 0, 1);

    set('gaz', gaz);
    set('gaz-front', gaz);
    set('torso', W.torsoL);
    set('head', W.headL);
    set('face', W.faceL);
    set('beak', W.beakL);

    for (const [side, cx, cy, ry] of [['l', 505, 472, 41], ['r', 642, 464, 45]]) {
      const droop = side === 'l' ? -s.lidDroop : s.lidDroop;
      set(`eye-${side}`, local(cx, cy, { sx: s.eyeScale, sy: s.eyeScale }));
      set(`pupil-${side}`, local(cx, cy, { x: pX * 14, y: pY * 10, sx: s.pupilScale, sy: s.pupilScale }));
      set(`lid-${side}-top`, local(cx, cy - ry, { y: lidTop * ry * 2, r: droop }));
      set(`lid-${side}-bottom`, local(cx, cy + ry, { y: -lidBot * ry * 2, r: -droop * 0.5 }));
    }
    const bd = s.browDroop;
    set('brow-l', local(505, 420, { y: s.browY + s.browRaiseL, r: -bd }));
    set('brow-r', local(642, 406, { y: s.browY + s.browRaiseR, r: bd }));

    // beak & mouth ------------------------------------------------------------
    let jaw = s.jaw;
    if (this.flags.talk) jaw = clamp(jaw + this.talkAmp * (1 - jaw * 0.6) * 0.95, 0, 1);
    const jawDeg = -jaw * 30;
    set('beak-bottom', local(640, 572, { r: jawDeg }));
    this.mouthWedge(jawDeg);

    // head feather: springy sway; stands bolt upright in a meltdown --------------
    const sp = this.featherSpring;
    const target = Math.sin(time * 1.3) * 4 + Math.sin(time * 0.7) * 2 - (s.headRot + s.gazRot) * 0.8 - this.talkAmp * 3;
    sp.v += (-(sp.a - target) * 60 - sp.v * 7) * dt;
    sp.a += sp.v * dt;
    const stand = s.featherStand;
    const jig = this.flags.jitter ? rand(-6, 6) : 0;
    set('head-feather', local(610, 318, { r: lerp(sp.a, -16 + jig, stand), sy: 1 + stand * 0.25 }));
    const missing = this.props.tuftsMissing;
    for (const id of ['crest-2', 'crest-3', 'tuft-1', 'tuft-3']) E[id].style.opacity = missing ? 0 : 1;

    // headset (front + back cup move together) ---------------------------------------
    const hs = local(600, 330, { x: s.headsetX, y: s.headsetY, r: s.headsetRot });
    set('headset', hs); set('headset-back', hs);

    // wings attach to the shoulders of the (breathing, leaning) torso -----------------
    for (const [side, sx0, sy0, S, F, ox, oy] of [['l', 400, 740, wlS, wlF, s.wlX, s.wlY], ['r', 820, 740, wrS, wrF, s.wrX, s.wrY]]) {
      const [x, y] = M.apply(W.torsoL, [sx0, sy0]);
      set(`wing-${side}-root`, M.t(x + ox, y + oy));
      set(`wing-${side}`, M.r(S + s.bodyRot));
      set(`wing-${side}-fore`, local(0, 140, { r: F }));
    }

    // props -------------------------------------------------------------------------
    set('chair', local(600, 980, { x: s.chairX, r: s.chairRot }));
    set('can', local(190, 1044, { r: s.canTip * 90 }));
    E.spill.setAttribute('opacity', clamp(s.spill, 0, 1));
    set('duck', local(905, 1046, { y: s.duckY, r: s.duckRot, sx: 1 + s.duckSquash, sy: 1 - s.duckSquash }));
    set('desk', M.t(0, s.deskY));
    set('chip-tray', M.t(0, s.deskY));
    set('corkboard', local(310, 40, { r: s.boardRot }));
    E.grin.setAttribute('opacity', clamp(s.grin, 0, 1));
    E.sweat.setAttribute('opacity', clamp(s.sweat, 0, 1) * (0.75 + 0.25 * Math.sin(time * 3)));
    E['ruffle-body'].setAttribute('opacity', clamp(s.ruffle, 0, 1));
    E['ruffle-head'].setAttribute('opacity', clamp(s.ruffle, 0, 1));
  }

  // Open-mouth wedge: between the top mandible's edge and the rotated jaw edge.
  mouthWedge(jawDeg) {
    const P = [640, 562], c1 = [580, 600], c2 = [500, 650], A = [452, 694];
    const rot = (pt, d) => { const m = local(640, 572, { r: d }); return M.apply(m, pt).map((v) => v.toFixed(1)); };
    const mouth = this.el['mouth-inside'], tongue = this.el.tongue;
    if (jawDeg > -1) { mouth.setAttribute('d', 'M640 572 Z'); tongue.setAttribute('d', 'M640 572 Z'); return; }
    const r1 = rot(c1, jawDeg), r2 = rot(c2, jawDeg), rA = rot(A, jawDeg);
    mouth.setAttribute('d', `M${P} C${c1} ${c2} ${A} L${rA} C${r2} ${r1} ${rot(P, jawDeg)} Z`);
    const t1 = rot([560, 610], jawDeg * 0.75), t2 = rot([500, 650], jawDeg * 0.82), t3 = rot([520, 640], jawDeg * 0.4), t4 = rot([600, 590], jawDeg * 0.5);
    tongue.setAttribute('d', `M${rot([630, 580], jawDeg * 0.7)} L${t1} Q${t2} ${t3} L${t4} Z`);
  }

  // world position of the left wing's fingertips, for carrying chips
  handTip(side = 'l') {
    const s = this.s;
    const W = this.worldMatrices();
    const [x, y] = M.apply(W.torsoL, side === 'l' ? [400, 740] : [820, 740]);
    const S = side === 'l' ? s.wlS : s.wrS, F = side === 'l' ? s.wlF : s.wrF;
    const ox = side === 'l' ? s.wlX : s.wrX, oy = side === 'l' ? s.wlY : s.wrY;
    let m = M.mul(W.gaz, M.t(x + ox, y + oy));
    m = M.mul(m, M.r(S + s.bodyRot));
    m = M.mul(m, local(0, 140, { r: F }));
    return M.apply(m, [0, 290]);
  }
  beakTip() {
    const W = this.worldMatrices();
    return M.apply(W.beak, [430, 712]);
  }
}

// =====================================================================================
// STATES. Each is async (rig, ctx). ctx.wait() throws when the state is interrupted.
// =====================================================================================
export const STATES = {
  // nothing special: settle into the tired resting pose
  async idle(rig) { rig.rest(5); },

  // slow return to half-lidded after any big reaction; going back to tired is the joke
  async settle(rig, ctx) {
    rig.rest(5, ['lidTop', 'lidBot', 'eyeScale', 'pupilScale', 'featherStand', 'browY', 'browDroop']);
    rig.pose({ eyeScale: 1, pupilScale: rig.restValues().pupilScale, featherStand: rig.restValues().featherStand }, 1.6);
    rig.pose({ browY: rig.restValues().browY, browDroop: rig.restValues().browDroop }, 1.4);
    rig.pose({ lidTop: rig.restValues().lidTop, lidBot: rig.restValues().lidBot }, 0.9);
    await ctx.wait(ctx.opts.ms || 2600);
  },

  async talking(rig, ctx) {
    rig.rest(5);
    rig.pose({ pupilX: 0.3, pupilY: 0.15, turn: 0.35 }, 4);
    await ctx.wait(ctx.opts.ms || 2500);
  },

  // follow / like: lazy nod
  async nod(rig, ctx) {
    rig.rest(5);
    rig.pose({ turn: 0.4, pupilX: 0.35, lidTop: 0.55 }, 4);
    await ctx.wait(300);
    await rig.tween({ headRot: 3, headY: 14 }, 380, 'inOut');
    await rig.tween({ headRot: 0, headY: 0 }, 520, 'inOut');
    await ctx.wait(ctx.opts.ms || 1400);
  },

  async side_eye(rig, ctx) {
    rig.rest(5);
    rig.pose({ turn: 1, headRot: -3 }, 1.6);             // slow head turn to camera
    rig.pose({ pupilX: 0.75, pupilY: 0.2 }, 2.2);        // pupils slide
    rig.pose({ lidTop: 0.64, lidBot: 0.28, browY: 20, browDroop: -2, lidDroop: 2 }, 2.4);  // narrow further
    rig.pose({ wrS: -12, wrF: 48 }, 2);
    rig.onEvent('side_eye');
    await ctx.wait(ctx.opts.ms || 2600);
  },

  // total stillness; the pause is the joke
  async freeze(rig, ctx) {
    rig.onEvent('freeze');
    await ctx.wait(60);
    rig.frozen = true;
    await ctx.wait(ctx.opts.ms || 1500);
    rig.frozen = false;
  },

  async disbelief(rig, ctx) {
    rig.flags.noBlink = true;
    // eyes snap WIDE open: the first time all stream
    rig.pose({ lidTop: 0, lidBot: 0, eyeScale: 1.16, pupilScale: 0.62, pupilX: 0.2, pupilY: 0, browY: -16, browDroop: 6, browRaiseL: -4, browRaiseR: -6, turn: 0.6, featherStand: 0.55, headRot: -2, headY: -10 }, 32);
    rig.onEvent('disbelief');
    await ctx.wait(140);
    rig.wings('headGrab', 13);
    await ctx.wait(220);
    rig.pose({ jaw: 0.85 }, 6);                           // beak hangs open
    await ctx.wait(ctx.opts.ms || 2600);
  },

  async meltdown(rig, ctx) {
    rig.flags.noBlink = true;
    rig.pose({ lidTop: 0, lidBot: 0, eyeScale: 1.18, pupilScale: 0.55, pupilX: 0.1, pupilY: 0, browY: -4, browDroop: -14, featherStand: 1, jaw: 0.75, turn: 0.5, ruffle: 1 }, 30);
    rig.flags.flap = true; rig.flags.jitter = true;
    rig.onEvent('meltdown');
    rig.onEvent('shake', { strength: 10, ms: 700 });
    rig.featherBurst(10);
    const puffs = setInterval(() => !rig.frozen && rig.featherBurst(1), 140);
    try {
      await ctx.wait(1300);
      rig.flags.flap = false;
      rig.wings('raised', 22);
      await ctx.wait(280);
      rig.wings('slam', 60);                              // SLAM
      await ctx.wait(90);
      rig.onEvent('slam');
      rig.onEvent('shake', { strength: 26, ms: 600 });
      rig.tween({ deskY: 10 }, 60, 'out').then(() => rig.tween({ deskY: 0 }, 260, 'out'));
      rig.tween({ boardRot: 2.5 }, 80).then(() => rig.tween({ boardRot: 0 }, 900, 'out'));
      rig.flingChips();
      rig.featherBurst(8);
      if (!rig.props.canDown) {
        rig.props.canDown = true;
        rig.tween({ canTip: 1 }, 380, 'in').then(() => { rig.onEvent('clang'); rig.pose({ spill: 1 }, 3); });
      }
      bounceDuck(rig, 120, 0.25);
      await ctx.wait(450);
      rig.flags.flap = true;
      rig.onEvent('shake', { strength: 8, ms: 1200 });
      await ctx.wait(ctx.opts.ms || 1900);
      rig.flags.flap = false; rig.flags.jitter = false;
      rig.wings('rest', 6);
    } finally {
      clearInterval(puffs);
    }
  },

  // the 3-second silent wide-eyed stare before a collapse
  async stare(rig, ctx) {
    rig.flags.noBlink = true; rig.flags.noBreath = true;
    rig.pose({ lidTop: 0, lidBot: 0, eyeScale: 1.12, pupilScale: 0.5, pupilX: 0.25, pupilY: 0.05, browY: -10, browDroop: 4, turn: 1, jaw: 0.12, headRot: 0 }, 14);
    rig.wings('rest', 6);
    await ctx.wait(ctx.opts.ms || 3000);
  },

  async collapse(rig, ctx) {
    rig.flags.noBlink = true;
    // keel over backwards
    rig.pose({ jaw: 0.4, lidTop: 0.15 }, 10);
    await rig.tween({ gazRot: -7, gazY: -12 }, 260, 'out');
    rig.onEvent('fall');
    rig.setFrontClip(true);
    rig.tween({ chairX: 150, chairRot: 16 }, 700, 'out');
    await rig.tween({ gazRot: 28, gazY: 720, gazX: 60 }, 620, 'in');
    rig.onEvent('thud');
    rig.onEvent('shake', { strength: 18, ms: 450 });
    rig.props.headsetWonky = 1; rig.props.ruffle = 1;
    rig.pose({ headsetRot: -14, headsetX: -8, headsetY: 14, ruffle: 1 }, 50);
    // beat. empty chair. a single feather drifts down.
    rig.spawn('feather', 640, 640, 30, -80, { life: 2.6 });
    rig.tween({ chairX: 40, chairRot: -4 }, 1200, 'inOut');
    await ctx.wait(ctx.opts.beat || 1300);
    // wings grip the desk edge
    rig.pose({ gazRot: 0, gazX: 0 }, 50);
    rig.s.gazRot = 0; rig.s.gazX = 0;
    rig.wings('grip', 60);
    rig.s.wlS = WING_POSES.grip.l[0]; rig.s.wlF = WING_POSES.grip.l[1]; rig.s.wrS = WING_POSES.grip.r[0]; rig.s.wrF = WING_POSES.grip.r[1];
    rig.s.gazY = rig.t.gazY = 560;
    await rig.tween({ gazY: 470 }, 450, 'out');
    rig.onEvent('scrabble');
    await ctx.wait(350);
    // peek over the desk, look around
    rig.pose({ lidTop: 0.5, lidBot: 0.15, eyeScale: 1, pupilScale: 1, jaw: 0, browY: 18, featherStand: 0.2 }, 8);
    await rig.tween({ gazY: 400 }, 600, 'out');
    rig.pose({ pupilX: -0.8 }, 10); await ctx.wait(420);
    rig.pose({ pupilX: 0.8 }, 10); await ctx.wait(420);
    rig.pose({ pupilX: 0.2 }, 10);
    // haul himself back up
    rig.onEvent('scrabble');
    rig.tween({ chairX: 0, chairRot: 0 }, 700, 'inOut');
    await rig.tween({ gazY: 140 }, 650, 'out');
    rig.wings('rest', 8);
    await rig.tween({ gazY: 0 }, 400, 'inOut');
    rig.setFrontClip(false);
    rig.flags.noBlink = false;
    rig.rest(5);
    await ctx.wait(350);
  },

  // salute the gifter (after climbing back)
  async salute(rig, ctx) {
    rig.rest(6);
    rig.pose({ wrS: -150, wrF: -68, wrX: -36, wrY: -70, turn: 0.9, pupilX: 0.5, pupilY: 0.1, lidTop: 0.42, browY: 8, browDroop: 0, headRot: -2 }, 9);
    rig.onEvent('salute');
    await ctx.wait(ctx.opts.ms || 2400);
    rig.pose({ wrX: 0, wrY: 0 }, 6);
    rig.wings('rest', 6, 'r');
  },

  async celebrate(rig, ctx) {
    rig.pose({ lidTop: 0.22, lidBot: 0.32, eyeScale: 1.04, browY: 2, browDroop: 6, jaw: 0.35, turn: 0.6, pupilX: 0.4, featherStand: 0.45 }, 10);
    rig.flags.dance = true;
    rig.onEvent('celebrate');
    const end = performance.now() + (ctx.opts.ms || 3200);
    let up = true, n = 0;
    while (performance.now() < end) {
      // alternating wing pumps
      rig.wings(up ? 'pumpUp' : 'pumpDown', 18, 'l');
      rig.wings(up ? 'pumpDown' : 'pumpUp', 18, 'r');
      if (n++ % 2 === 0) bounceDuck(rig, 60, 0.18);
      up = !up;
      await ctx.wait(330);
    }
    rig.flags.dance = false;
    rig.wings('rest', 7);
  },

  // the countdown dance: side-to-side head bop on the beat, wings out, smug grin, little hops.
  // Loops until ms runs out (the countdown cancels it when someone ruins the floor).
  async dance(rig, ctx) {
    rig.pose({ grin: 1, lidTop: 0.4, lidBot: 0.3, eyeScale: 1.02, browY: 4, browDroop: 4, jaw: 0.2, turn: 0.4, featherStand: 0.3 }, 8);
    rig.flags.dance = true;
    rig.onEvent('celebrate');
    const end = performance.now() + (ctx.opts.ms || 6000);
    const beat = ctx.opts.beat || 420;
    let side = 1, n = 0;
    while (performance.now() < end) {
      rig.pose({ headRot: 9 * side, gazX: 10 * side, turn: 0.4 + side * 0.45, pupilX: side * 0.5, jaw: n % 4 === 0 ? 0.45 : 0.15 }, 12);
      if (n % 2 === 0) { rig.wings(side > 0 ? 'pumpUp' : 'pumpDown', 16, 'l'); rig.wings(side > 0 ? 'pumpDown' : 'pumpUp', 16, 'r'); }
      else rig.wings('wave', 14, side > 0 ? 'r' : 'l');
      if (n % 4 === 1) bounceDuck(rig, 50, 0.15);
      side = -side; n++;
      await ctx.wait(beat);
    }
    rig.flags.dance = false;
    rig.pose({ grin: 0, headRot: 0, gazX: 0, turn: 0, jaw: 0 }, 5);
    rig.wings('rest', 7);
  },

  // steals a chip, smug half-lidded grin
  async happy(rig, ctx) {
    if (rig.chipsLeft() > 0) await eatChip(rig, ctx, true);
    rig.pose({ grin: 1, lidTop: 0.56, lidBot: 0.32, lidDroop: 2, browRaiseR: -14, browRaiseL: 4, browDroop: 0, headRot: 4, turn: 0.8, pupilX: 0.6, pupilY: 0.15, jaw: 0.06 }, 7);
    rig.onEvent('smug');
    await ctx.wait(ctx.opts.ms || 2400);
    rig.pose({ grin: 0, browRaiseR: 0, browRaiseL: 0, headRot: 0 }, 3);
  },

  async reading_chat(rig, ctx) {
    rig.rest(5);
    rig.pose({ gazScale: 1.07, gazY: 16, headRot: -5, headY: 10, turn: 0.9, lidTop: 0.62, lidBot: 0.34, browY: 22, browDroop: -3, pupilX: 0.5, pupilY: 0.35 }, 4);
    rig.wings('rest', 5);
    rig.pose({ wlF: -36, wrF: 60 }, 4);
    rig.onEvent('lean');
    await ctx.wait(ctx.opts.ms || 2600);
    rig.pose({ gazScale: 1, gazY: 0, headRot: 0, headY: 0 }, 4);
  },

  // ---------------------------------------------------------------- streamer states (the Gaz cam)
  // talking to camera: faces the viewers, beak driven by setTalk(), the odd wing gesture
  async talk(rig, ctx) {
    rig.rest(5);
    rig.pose({ turn: 0.95, pupilX: 0.55, pupilY: 0.1, lidTop: 0.38, lidBot: 0.12, browY: 8, browDroop: 1, headRot: -1 }, 5);
    const end = performance.now() + (ctx.opts.ms || 2500);
    let n = 0;
    while (performance.now() < end) {
      if (n++ % 3 === 1) rig.wings('gesture', 7, 'r'); else rig.wings('rest', 5, 'r');
      rig.pose({ headRot: rand(-3, 3), browRaiseL: rand(-6, 2), browRaiseR: rand(-6, 2), headY: rand(-4, 4) }, 5);
      await ctx.wait(rand(450, 800));
    }
    rig.wings('rest', 6, 'r');
    rig.pose({ browRaiseL: 0, browRaiseR: 0, headRot: 0, headY: 0 }, 4);
  },

  // reading chat: leans in towards the monitor beside him and squints at it
  async read_chat(rig, ctx) {
    rig.rest(5);
    rig.pose({ gazScale: 1.05, gazY: 12, gazX: 18, headRot: 6, headY: 8, turn: 0.15, lidTop: 0.66, lidBot: 0.38, browY: 24, browDroop: -5, pupilX: -0.75, pupilY: 0.2 }, 4);
    rig.onEvent('lean');
    const end = performance.now() + (ctx.opts.ms || 2600);
    while (performance.now() < end) {          // eyes track along the line he's reading
      rig.pose({ pupilX: -0.9 }, 2.5); await ctx.wait(500);
      rig.pose({ pupilX: -0.6 }, 2.5); await ctx.wait(500);
    }
    rig.pose({ gazScale: 1, gazY: 0, gazX: 0, headRot: 0, headY: 0 }, 4);
  },

  async laugh(rig, ctx) {
    rig.pose({ grin: 1, turn: 0.9, pupilX: 0.5, lidTop: 0.55, lidBot: 0.45, lidDroop: 0, browY: 4, browDroop: 6, headRot: -6, headY: -8, featherStand: 0.3 }, 9);
    rig.onEvent('laugh');
    const end = performance.now() + (ctx.opts.ms || 2200);
    let up = false;
    while (performance.now() < end) {
      up = !up;
      rig.pose({ jaw: up ? 0.8 : 0.25, headY: up ? -12 : -2, gazY: up ? -4 : 2 }, 22);
      await ctx.wait(140);
    }
    rig.pose({ grin: 0, jaw: 0, headRot: 0, headY: 0, gazY: 0 }, 5);
  },

  // calling someone out: points straight down the camera, narrowed eyes
  async point(rig, ctx) {
    rig.rest(6);
    rig.pose({ turn: 1, pupilX: 0.55, pupilY: 0.05, lidTop: 0.5, lidBot: 0.26, browY: 18, browDroop: -8, headRot: -4, gazScale: 1.04, wrX: -40, wrY: -10 }, 9);
    rig.wings('point', 14, 'r');
    rig.onEvent('point');
    await ctx.wait(260);
    await rig.tween({ headY: 6 }, 120, 'out'); await rig.tween({ headY: 0 }, 200, 'inOut');    // little jab
    await ctx.wait(ctx.opts.ms || 1800);
    rig.pose({ wrX: 0, wrY: 0, gazScale: 1 }, 6);
    rig.wings('rest', 6, 'r');
  },

  // deadpan: dead still, straight down the lens, says nothing
  async deadpan(rig, ctx) {
    rig.flags.noBlink = true;
    rig.rest(5);
    rig.pose({ turn: 1, pupilX: 0.55, pupilY: 0.08, lidTop: 0.6, lidBot: 0.22, lidDroop: 0, browY: 20, browDroop: 0, jaw: 0, headRot: 0, headY: 0 }, 6);
    rig.wings('rest', 6);
    await ctx.wait(ctx.opts.ms || 2400);
    rig.flags.noBlink = false;
  },

  async shock(rig, ctx) { await STATES.disbelief(rig, ctx); },
  async rage(rig, ctx) { await STATES.meltdown(rig, ctx); },

  async wave(rig, ctx) {
    rig.rest(6);
    rig.pose({ turn: 0.95, pupilX: 0.5, grin: 0.7, lidTop: 0.42, browY: 6, wrX: -20, wrY: -40 }, 8);
    const end = performance.now() + (ctx.opts.ms || 1800);
    let a = false;
    while (performance.now() < end) { a = !a; rig.wings(a ? 'wave' : 'wave2', 12, 'r'); await ctx.wait(240); }
    rig.pose({ grin: 0, wrX: 0, wrY: 0 }, 6);
    rig.wings('rest', 6, 'r');
  },

  async facepalm(rig, ctx) {
    rig.rest(6);
    rig.pose({ headRot: 8, headY: 18, turn: 0.6, lidTop: 0.85, lidBot: 0.3, browDroop: 8, wrX: -30, wrY: -60 }, 7);
    rig.wings('palm', 10, 'r');
    rig.onEvent('facepalm');
    await ctx.wait(ctx.opts.ms || 2000);
    rig.pose({ headRot: 0, headY: 0, wrX: 0, wrY: 0 }, 5);
    rig.wings('rest', 6, 'r');
  },

  // slumps down in the chair (the streamer version of collapsing)
  async slump(rig, ctx) {
    rig.rest(5);
    rig.pose({ gazY: 70, gazRot: 3, headRot: 10, headY: 20, lidTop: 0.75, lidBot: 0.15, browDroop: 10, browY: 16, turn: 0.7, pupilX: 0.4, pupilY: 0.5, jaw: 0.15, featherStand: 0 }, 4);
    rig.wings('droop', 5);
    rig.onEvent('slump');
    await ctx.wait(ctx.opts.ms || 2600);
    rig.pose({ gazY: 0, gazRot: 0, headRot: 0, headY: 0 }, 3);
    rig.wings('rest', 4);
  },

  async eat_chip(rig, ctx) { await eatChip(rig, ctx, false); rig.rest(5); },
};

function bounceDuck(rig, height, squash) {
  if (rig.streamer) return;
  rig.onEvent('squeak');
  rig.tween({ duckSquash: squash }, 70, 'out')
    .then(() => rig.tween({ duckSquash: -squash * 0.6, duckY: -height, duckRot: rand(-14, 14) }, 220, 'out'))
    .then(() => rig.tween({ duckY: 0, duckSquash: 0 }, 240, 'in'))
    .then(() => rig.tween({ duckSquash: squash * 0.7 }, 60, 'out'))
    .then(() => rig.tween({ duckSquash: 0, duckRot: 0 }, 260, 'back'));
}

async function eatChip(rig, ctx, quick) {
  const idx = rig.props.chips.map((c, i) => (c ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return;
  const i = idx[idx.length - 1];                   // top of the pile first
  const chip = rig.el[`chip-${i}`];
  const { px, py } = rig.chipBase[i];
  rig.pose({ pupilX: -0.3, pupilY: 0.7, lidTop: 0.55 }, 6);
  rig.pose({ wlS: 12, wlF: -50 }, quick ? 14 : 7);  // reach for the tray
  await ctx.wait(quick ? 260 : 520);
  rig.props.chips[i] = false;
  rig.onEvent('grab');
  // carry: chip follows the fingertips, then to the beak
  let carrying = true;
  rig.el.fx.appendChild(chip);                    // carry it on top of everything
  const follow = () => {
    if (!carrying) return;
    const [hx, hy] = rig.handTip('l');
    chip.setAttribute('transform', `translate(${hx - px} ${hy - py - 10}) rotate(-30 ${px} ${py})`);
    requestAnimationFrame(follow);
  };
  follow();
  rig.pose({ wlS: 32, wlF: -172 }, quick ? 12 : 6); // bring it up to the beak
  rig.pose({ pupilX: -0.4, pupilY: 0.5, jaw: 0.0 }, 6);
  await ctx.wait(quick ? 300 : 560);
  rig.pose({ jaw: 0.7 }, 18);
  await ctx.wait(140);
  carrying = false;
  chip.style.opacity = 0;
  rig.pose({ jaw: 0 }, 24);
  rig.wings('rest', 6, 'l');
  // crunch crunch crunch
  for (let n = 0; n < 3; n++) {
    rig.onEvent('crunch');
    rig.pose({ jaw: 0.25 }, 30); await ctx.wait(110);
    rig.pose({ jaw: 0 }, 30); await ctx.wait(130);
  }
  chip.removeAttribute('transform');
  rig.el.chips.appendChild(chip);
}

export const STATE_NAMES = Object.keys(STATES);
