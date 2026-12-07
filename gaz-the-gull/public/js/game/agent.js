// The "player" AI: makes Gaz clean like a real person working through a floor.
// He splits the pool into sections (shallow end, slope, deep end, and a strip along each side wall) and cleans
// one section at a time in straight parallel lanes, like mowing a lawn: push the scrubber in a straight line to
// the wall, one smooth 180° turn, a step sideways (overlapping the last lane a little), and back down the next.
// On top of that he's human: his line wobbles, he sometimes leaves a thin strip and goes back for it at the end
// of the section, he stops to scrub stubborn stains, he shoves rubbish into the bins at the end of a lane, he
// takes the odd breather, and when a gift drops a big mess he goes and deals with it (small ones can wait).
// All the tuning is in game.config.json → "cleaning".
const rnd = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const smooth = (t) => t * t * (3 - 2 * t);
const env = (p, a = 0.15, b = 0.25) => { const k = Math.max(0, Math.min(1, p / a, (1 - p) / b)); return k * k * (3 - 2 * k); };
const bump = (p, a, b) => (p > a && p < b ? Math.sin((p - a) / (b - a) * Math.PI) : 0);
// how long each first-person reaction move lasts (s)
export const REACT_KINDS = {
  glance: 1.1, stop_stare: 2.0, double_take: 1.9, head_shake: 1.6, sigh: 1.8, slump: 2.8, drop: 3.6, rage_shake: 2.2,
  tumble: 4.2, look_up: 1.7, happy_bounce: 1.7, fist_pump: 1.9, look_corner: 2.0, facepalm: 2.4, read_chat: 3.5, aim: 4,
  stretch: 2.6,
};
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const REACH = 2.2;            // how far in front of Gaz the scrubber runs (m)
const STUBBORN = ['mud', 'slime', 'sewage', 'splat', 'drink'];

// defaults for game.config.json → cleaning (pairs are [at skill 0, at skill 1])
const CLEAN_DEFAULTS = {
  laneOverlap: 0.2, cleanWidth: 0.8, laneSway: 0.22, wobble: 0.05, stripWidth: 2.6,
  walkOverCleanSpeed: [0.9, 1.15], turnSeconds: [3.4, 2.6],
  missStripChance: [0.3, 0.06], missStripGap: 0.45,
  stubbornThreshold: 0.28, scrubSeconds: [6, 4],
  fixupThreshold: 0.12, fixupRounds: 1, maxFixupLanes: 14, secondPassAt: 0.3,
  bigMessScale: 2.2, finishLaneIfLeft: 0.35,
  pushObjectsWithin: 8, endPauseChance: [0.16, 0.08],
};

export class Agent {
  constructor({ player, dirt, props, world, cfg, hooks = {} }) {
    Object.assign(this, { player, dirt, props, world, cfg, hooks });
    this.mode = 'play';            // play | pause | slow (e.g. reading chat)
    this.state = 'think'; this.timer = 0.5; this.task = null;
    this.nextLook = this.lookInterval();
    this.stroke = 0;               // stroke phase
    this.strokeLight = false;      // this half-stroke barely touches the floor
    this.sloppy = 0;               // 0..1 extra sloppiness (chaos mood, Phase 2)
    this.speedMul = 1;             // boosts (Phase 2)
    this.mopMul = 1;               // super-mop / soggy mop (Phase 2)
    this.sizeMul = 1;              // bigger cleaning footprint (super-mop, ride-on)
    this.reaction = null;          // a reaction move in progress: scrubbing pauses while it plays
    this.corner = { yaw: -0.55, pitch: -0.2 };   // where to look to glance at the desk cam corner
    this.areaMopped = 0;           // m² swept with the mop down
    this.t = 0;
    this.planVersion = 0;          // bumps whenever the lane plan changes (the overlay redraws)
    this.clearPlan();
  }

  get k() { return Math.max(0, Math.min(1, this.cfg.player.skill - this.sloppy * 0.6)); }
  P(name) { const p = this.cfg.player[name]; return Array.isArray(p) ? lerp(p[0], p[1], this.k) : p; }
  C(name) { const p = this.cfg.cleaning?.[name] ?? CLEAN_DEFAULTS[name]; return Array.isArray(p) ? lerp(p[0], p[1], this.k) : p; }
  lookInterval() { const [a, b] = this.cfg.player.randomLookEvery; return rnd(lerp(a[0], b[0], this.k), lerp(a[1], b[1], this.k)); }
  set(state, timer = 0) { this.state = state; this.timer = timer; this.stateT = 0; }

  setMode(mode) { this.mode = mode; }
  clearPlan() {
    this.sections = null;          // built lazily from the world
    this.sec = null;               // section being cleaned
    this.lanes = [];               // the current plan: lanes in order (done ones are kept, for the overlay)
    this.laneIdx = 0;
    this.lane = null;              // lane in progress
    this.lastLane = null;
    this.resumeLane = null;        // a lane he broke off (to deal with a big mess) and will come back to
    this.messes = [];              // new mess from gifts he hasn't decided about yet
    this.scrubbed = [];            // stubborn spots already scrubbed (so he doesn't keep stopping at the same one)
    this.task = null; this.patch = null;
    this.planVersion++;
  }
  reset(x, z, yaw) {
    const pl = this.player;
    pl.x = x; pl.z = z; pl.yaw = yaw; pl.speed = 0;
    pl.head.set(x + Math.sin(yaw) * REACH, this.world.floorY(x, z), z + Math.cos(yaw) * REACH);
    this.clearPlan();
    this.set('think', 0.8);
  }
  celebrate(seconds) { this.set('celebrate', seconds); this.player.speed = 0; this.endReaction(); this.clearPlan(); }

  // ---------------------------------------------------------------- reactions (gifts, chat)
  // kinds: list of REACT_KINDS played in order. focus: world point to look at (may move). hold: length for aim/read_chat.
  react(kinds, focus, hold) {
    if (this.state === 'celebrate') return 1.5;
    const list = kinds.filter((k) => REACT_KINDS[k]).map((k) => ({ k, d: (k === 'aim' || k === 'read_chat') && hold ? hold : REACT_KINDS[k] }));
    if (!list.length) return 0;
    if (this.reaction) this.endReaction(true);
    this.reaction = { list, i: 0, t: 0, total: 0, focus };
    return list.reduce((s, x) => s + x.d, 0);
  }
  endReaction(keepFx) {
    const r = this.reaction; if (!r) return;
    this.reaction = null;
    const pl = this.player;
    if (!keepFx) for (const k in pl.fxT) pl.fxT[k] = 0;
    pl.fx.shake = 0; pl.lookPoint = null;
    if (this.patch) this.patch.start += r.total;          // the reaction doesn't count against his patch time
    if (this.state === 'walk') this.timer += r.total;
  }
  updateReaction(dt) {
    const r = this.reaction, pl = this.player, mop = pl.mop, T = pl.fxT;
    const cur = r.list[r.i];
    r.t += dt; r.total += dt;
    const p = Math.min(1, r.t / cur.d), e = env(p), t = r.t;
    const f = r.focus || { x: pl.x + pl.forward[0] * 3, y: this.world.floorY(pl.x, pl.z), z: pl.z + pl.forward[1] * 3 };
    if (f.y == null) f.y = this.world.floorY(f.x, f.z);
    for (const k in T) T[k] = 0;
    pl.fx.shake = 0;
    pl.speed = lerp(pl.speed, 0, 1 - Math.exp(-7 * dt));
    mop.down = false; mop.lateral *= 0.92;
    switch (cur.k) {
      case 'glance': pl.lookAt(f); break;
      case 'stop_stare': pl.lookAt(f); T.roll = Math.sin(t * 9) * 0.035 * bump(p, 0.3, 0.75); break;
      case 'double_take':
        if (p < 0.22 || p > 0.45) pl.lookAt(f); else pl.look(0, -0.4);
        T.pitch = 0.1 * bump(p, 0.45, 0.62); T.y = 0.05 * bump(p, 0.45, 0.62);
        break;
      case 'head_shake': pl.lookAt(f); T.yaw = Math.sin(t * 13) * 0.1 * e; break;
      case 'sigh': pl.look(0, -0.6); T.y = -0.09 * e; T.pitch = -0.12 * e; break;
      case 'slump': pl.look(0, -0.8); T.y = -0.26 * e; T.pitch = -0.3 * e; T.roll = 0.08 * e; break;
      case 'drop':
        // lets go of the machine: still staring at whatever did it, the T-bar clatters down into view
        if (r.focus) pl.lookAt(f); else pl.lookAt({ x: pl.head.x, y: pl.head.y, z: pl.head.z });
        T.drop = env(p, 0.1, 0.2); T.pitch = -0.22 * e; T.y = -0.12 * e;
        if (p < 0.08) pl.fx.shake = 0.04;
        break;
      case 'rage_shake':
        pl.lookAt(f); pl.fx.shake = 0.05 * e; T.lift = 0.12 * e;
        mop.lateral = Math.sin(t * 28) * 0.35 * e;
        break;
      case 'tumble': {
        // feet go, falls flat on his back staring at the sky, then scrambles up
        const k = env(p, 0.09, 0.28);
        pl.look(0, 0);
        T.pitch = 1.05 * k + Math.sin(t * 2) * 0.02 * k; T.roll = 0.45 * k; T.y = -1.12 * k; T.drop = Math.min(1, k * 1.3);
        if (p < 0.12) pl.fx.shake = 0.07;
        break;
      }
      case 'look_up': pl.look(Math.sin(t * 0.9) * 0.25, 0.72); break;
      case 'happy_bounce': pl.look(0, 0.08); T.y = Math.abs(Math.sin(t * 8)) * 0.1 * e; mop.lateral = Math.sin(t * 8) * 0.15 * e; break;
      case 'fist_pump': pl.look(0, 0.15); T.lift = e * (0.28 + 0.08 * Math.sin(t * 14)); T.y = Math.abs(Math.sin(t * 7)) * 0.05 * e; break;
      case 'look_corner': pl.look(this.corner.yaw, this.corner.pitch); T.roll = -0.05 * e; break;
      case 'facepalm': pl.look(0, -0.25); T.palm = env(p, 0.18, 0.25); T.pitch = -0.1 * e; break;
      case 'read_chat': {
        // keeps going, slowly, glancing at the corner where chat is
        const reading = p > 0.1 && p < 0.85;
        if (reading) pl.look(this.corner.yaw, this.corner.pitch); else pl.lookPoint = null;
        mop.down = true; mop.lateral = Math.sin(t * 2) * 0.2;
        if (this.state === 'walk' && this.walkTarget) { this.turnToward(this.walkTarget.x, this.walkTarget.z, dt, 1); this.walk(dt, 0.35); }
        break;
      }
      case 'stretch': pl.look(Math.sin(t * 1.3) * 0.15, 0.55 * e); T.lift = 0.26 * e; T.y = 0.07 * e; T.pitch = 0.08 * e; T.roll = Math.sin(t * 2.2) * 0.05 * e; break;
      case 'aim': pl.lookAt(f); break;
    }
    if (p >= 1) { r.i++; r.t = 0; if (r.i >= r.list.length) this.endReaction(); }
  }


  // ---------------------------------------------------------------- sections and lanes
  // The floor is cut into sections. Cross sections (shallow end, slope, deep end) are cleaned in lanes that run
  // across the pool, wall to wall. The poolside strips (a band along each side wall) are cleaned in lanes that
  // run the length of the pool: walking towards a wall, the scrubber (out in front) reaches right into it, but
  // walking away from one it can't, so the bands by the side walls need lanes of their own.
  buildSections() {
    const p = this.world.pool, sl = this.world.slope || { z0: p.z0 + p.L * 0.42, z1: p.z0 + p.L * 0.62 };
    const S = Math.min(this.C('stripWidth'), p.W * 0.3);
    const cross = (name, z0, z1) => ({ name, axis: 'x', x0: p.x0 + S, x1: p.x1 - S, z0, z1 });
    this.sections = [
      cross('shallow end', p.z0, sl.z0),
      cross('slope', sl.z0, sl.z1),
      cross('deep end', sl.z1, p.z1),
      { name: 'left poolside strip', axis: 'z', x0: p.x0, x1: p.x0 + S, z0: p.z0, z1: p.z1 },
      { name: 'right poolside strip', axis: 'z', x0: p.x1 - S, x1: p.x1, z0: p.z0, z1: p.z1 },
    ];
    for (const s of this.sections) { s.done = false; s.doneCount = 0; s.fixRounds = 0; s.cells = this.cellsIn(s); }
  }
  cellsIn(r) {
    const d = this.dirt, out = [];
    for (let j = 0; j < d.gh; j++) for (let i = 0; i < d.gw; i++) {
      const [x, z] = d.cellCentre(i, j);
      if (x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1 && this.world.walkable(x, z, 0.05)) out.push(j * d.gw + i);
    }
    return out;
  }
  dirtyCells(sec, thr = this.C('fixupThreshold')) { const g = this.dirt.grid; return sec.cells.filter((i) => g[i] > thr); }
  // lanes are spaced by the part of the scrubber that cleans properly (its rim only half-cleans), so no faint stripes are left between lanes
  laneSpacing() { return (2 * this.cfg.player.mopRadius * this.C('cleanWidth') + 2 * this.C('laneSway')) * (1 - this.C('laneOverlap')); }

  // coordinates along / across a lane
  alongOf(axis, x, z) { return axis === 'x' ? x : z; }
  crossOf(axis, x, z) { return axis === 'x' ? z : x; }
  xz(axis, along, cross) { return axis === 'x' ? [along, cross] : [cross, along]; }

  // where the scrubber head may run (inside the pool, clear of the steps)
  headOk(x, z) {
    const p = this.world.pool, st = this.world.steps;
    return x > p.x0 + 0.25 && x < p.x1 - 0.25 && z > p.z0 + 0.25 && z < p.z1 - 0.25 && !(x > st.x0 - 0.3 && z < st.z1 + 0.3);
  }
  bodyOk(x, z) { const [bx, bz] = this.clampBody(x, z); return Math.hypot(bx - x, bz - z) < 0.02; }

  // one straight lane for the scrubber head at `cross`, going in direction dir (+1 / -1) along the axis,
  // between along positions lo..hi (clipped to what the head can actually reach). null if there's nothing to do.
  makeLane(axis, cross, dir, lo, hi, info = {}) {
    const step = 0.1;
    // clip to the floor the head may cover: keep the longest clear run
    let best = null, run = null;
    for (let a = lo; a <= hi + 1e-6; a += step) {
      const [x, z] = this.xz(axis, a, cross);
      if (this.headOk(x, z)) { run ||= { lo: a, hi: a }; run.hi = a; if (!best || run.hi - run.lo > best.hi - best.lo) best = { ...run }; }
      else run = null;
    }
    if (!best) return null;
    let a = dir > 0 ? best.lo : best.hi, b = dir > 0 ? best.hi : best.lo;
    // the head runs REACH in front of him: start where he has room to stand behind it
    for (let i = 0; i < 200; i++) {
      const [x, z] = this.xz(axis, a - dir * REACH, cross);
      if (this.bodyOk(x, z)) break;
      a += dir * step;
    }
    if ((b - a) * dir < 0.6) return null;
    const yaw = axis === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI);
    return { axis, cross, dir, a, b, yaw, done: false, ...info };
  }

  // plan a whole section in lawnmower lanes, starting from the side nearest Gaz
  // second: a full second pass, lanes offset half a lane from the first (no missed strips this time)
  planSection(sec, { second = false } = {}) {
    const pl = this.player, r = this.cfg.player.mopRadius, spacing = this.laneSpacing();
    const ax = sec.axis, p = this.world.pool;
    let c0 = this.crossOf(ax, sec.x0, sec.z0), c1 = this.crossOf(ax, sec.x1, sec.z1);
    // lanes' cross positions: first one a little in from the edge, then a lane-spacing apart
    const lim0 = ax === 'x' ? p.z0 + 0.5 : p.x0 + 0.5, lim1 = ax === 'x' ? p.z1 - 0.5 : p.x1 - 0.5;
    const first = clamp(c0 + r * 0.7 + (second ? spacing * 0.5 : 0), lim0, lim1), last = clamp(c1 - r * 0.7, lim0, lim1);
    const pos = [], gaps = [];
    for (let c = first; c < last - r * 0.5;) {
      pos.push(c);
      // now and then he steps over a bit too far and leaves a thin strip (he'll notice later)
      const miss = !second && !this.focused && Math.random() < this.C('missStripChance') + this.sloppy * 0.2;
      gaps.push(miss);
      c += spacing * (miss ? 1 + this.C('missStripGap') : 1) * rnd(0.95, 1.05);
    }
    pos.push(last); gaps.push(false);
    // start from the end nearest him
    const bc = this.crossOf(ax, pl.x, pl.z);
    if (Math.abs(bc - last) < Math.abs(bc - first)) { pos.reverse(); gaps.reverse(); }
    const ba = this.alongOf(ax, pl.x, pl.z), mid = ax === 'x' ? (p.x0 + p.x1) / 2 : (p.z0 + p.z1) / 2;
    let dir = ba < mid ? 1 : -1;
    const lo = ax === 'x' ? p.x0 : p.z0, hi = ax === 'x' ? p.x1 : p.z1;
    this.lanes = [];
    pos.forEach((c, i) => {
      const lane = this.makeLane(ax, c, dir, lo, hi, { section: sec.name, missAfter: gaps[i], second });
      if (lane) { this.lanes.push(lane); dir = -dir; }
    });
    this.laneIdx = 0;
    this.fixing = false;
    this.planVersion++;
  }

  // the end-of-section check: find the bits left behind (missed strips, stains) and plan short passes over them
  planFixups(rect, axis, thr = this.C('fixupThreshold')) {
    const d = this.dirt, g = d.grid, gw = d.gw;
    const cells = new Set((rect.cells || this.cellsIn(rect)).filter((i) => g[i] > thr && !this.isHopeless(i)));
    const clusters = [];
    for (const start of cells) {
      if (!cells.has(start)) continue;
      const stack = [start], cl = []; cells.delete(start);
      while (stack.length) {
        const c = stack.pop(); cl.push(c);
        const ci = c % gw, cj = Math.floor(c / gw);
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const n = (cj + dj) * gw + ci + di;
          if (ci + di >= 0 && ci + di < gw && cells.has(n)) { cells.delete(n); stack.push(n); }
        }
      }
      clusters.push(cl);
    }
    const pl = this.player, spacing = this.laneSpacing(), lanes = [];
    const p = this.world.pool, lo = axis === 'x' ? p.x0 : p.z0, hi = axis === 'x' ? p.x1 : p.z1;
    for (const cl of clusters) {
      let amin = Infinity, amax = -Infinity, cmin = Infinity, cmax = -Infinity;
      for (const c of cl) {
        const [x, z] = d.cellCentre(c % gw, Math.floor(c / gw));
        const a = this.alongOf(axis, x, z), cc = this.crossOf(axis, x, z);
        amin = Math.min(amin, a); amax = Math.max(amax, a); cmin = Math.min(cmin, cc); cmax = Math.max(cmax, cc);
      }
      const n = Math.max(1, Math.ceil((cmax - cmin + 0.25) / spacing));
      for (let k = 0; k < n; k++) {
        const c = n === 1 ? (cmin + cmax) / 2 : lerp(cmin, cmax, k / (n - 1));
        // a short pass over it, in whichever direction he can reach it from (nearest start first)
        const opts = [1, -1].map((dir) => this.makeLane(axis, c, dir, Math.max(lo, amin - 0.9), Math.min(hi, amax + 0.9), { section: rect.name || 'fix-up', fixup: true, cellsHit: cl }))
          .filter(Boolean)
          .filter((l) => (amax + 0.25 - l.a) * l.dir > 0 && (l.b - (amin - 0.25)) * l.dir > 0 && (l.dir > 0 ? l.a <= amax : l.a >= amin));
        if (!opts.length) { for (const c2 of cl) this.markTried(c2); continue; }
        const dist = (l) => { const [x, z] = this.xz(axis, l.a - l.dir * REACH, l.cross); return Math.hypot(x - pl.x, z - pl.z); };
        opts.sort((a, b) => dist(a) - dist(b));
        lanes.push(opts[0]);
      }
    }
    // nearest first, then each next one nearest to the last
    const out = [];
    let cx = pl.x, cz = pl.z;
    while (lanes.length) {
      let bi = 0, bd = Infinity;
      lanes.forEach((l, i) => { const [x, z] = this.xz(axis, l.a, l.cross); const dd = Math.hypot(x - cx, z - cz); if (dd < bd) { bd = dd; bi = i; } });
      const l = lanes.splice(bi, 1)[0]; out.push(l);
      [cx, cz] = this.xz(axis, l.b, l.cross);
    }
    for (const l of out) for (const c of l.cellsHit) this.markTried(c);
    return out;
  }
  // a spot he's had several goes at and can't shift (or can't reach) stops being chased
  markTried(i) { (this.tried ||= new Map()).set(i, (this.tried.get(i) || 0) + 1); }
  isHopeless(i) { return (this.tried?.get(i) || 0) >= 4; }

  pickSection() {
    const pl = this.player, thr = this.C('fixupThreshold');
    let best = null, bd = Infinity;
    for (const s of this.sections) {
      const n = this.dirtyCells(s, thr).filter((i) => !this.isHopeless(i)).length;
      s.dirtyNow = n;
      if (!n) continue;
      if (s.done && n <= s.doneCount + 4) continue;            // finished: only comes back for fresh mess
      const dx = Math.max(s.x0 - pl.x, 0, pl.x - s.x1), dz = Math.max(s.z0 - pl.z, 0, pl.z - s.z1);
      const dist = Math.hypot(dx, dz) + (s.done ? 4 : 0);
      if (dist < bd) { bd = dist; best = s; }
    }
    return best;
  }

  // ---------------------------------------------------------------- new mess from gifts
  // main.js calls this for every bit of mess an effect paints. He glances over (the gift reaction does that),
  // then decides: a big mess he goes and deals with; a small one can wait until he gets round to it.
  noteMess(x, z, scale = 1, tier = 'small') {
    const now = this.t;
    const near = this.messes.find((m) => Math.hypot(m.x - x, m.z - z) < 2.5 && now - m.t < 4);
    if (near) { near.size += scale * scale; near.x = (near.x + x) / 2; near.z = (near.z + z) / 2; near.tier = rankTier(near.tier) > rankTier(tier) ? near.tier : tier; return; }
    this.messes.push({ x, z, size: scale * scale, tier, t: now, decided: false });
    if (this.messes.length > 20) this.messes.shift();
  }
  isBigMess(m) { return rankTier(m.tier) >= 2 || m.size >= this.C('bigMessScale'); }
  // a big mess that's been seen (a moment after it landed) and not dealt with yet
  bigMessReady() {
    const now = this.t;
    this.messes = this.messes.filter((m) => now - m.t < 120);
    for (const m of this.messes) {
      if (m.decided || now - m.t < 0.8) continue;
      m.decided = true;
      if (this.isBigMess(m) && this.dirt.dirtAt(m.x, m.z, 1.0) > 0.08) { m.go = true; this.hooks.onDecide?.(m, true); }
      else this.hooks.onDecide?.(m, false);            // small: carries on, it'll get done with its section
    }
    return this.messes.find((m) => m.go && !m.handled) || null;
  }

  // the dirtiest bit of floor left in the whole pool, nearer ones first
  lastPatch() {
    const d = this.dirt, g = d.grid, pl = this.player;
    let best = null, bs = 0;
    for (let i = 0; i < g.length; i++) {
      if (g[i] < 0.04 || (this.patchTries?.get(i) || 0) >= 3) continue;
      const [x, z] = d.cellCentre(i % d.gw, Math.floor(i / d.gw));
      if (!this.world.walkable(x, z, 0.3)) continue;
      const sc = g[i] / (1 + Math.hypot(x - pl.x, z - pl.z) * 0.12);
      if (sc > bs) { bs = sc; best = { x, z, i }; }
    }
    if (best) { this.patchTries ||= new Map(); this.patchTries.set(best.i, (this.patchTries.get(best.i) || 0) + 1); }
    return best;
  }

  // ---------------------------------------------------------------- deciding what's next
  think() {
    this.noDirt = false;
    if (!this.sections) this.buildSections();
    // 1. a big mess to deal with?
    const m = this.bigMessReady();
    if (m) {
      m.handled = true;
      const t = this.localDirtiest(m.x, m.z, 2.2) || m;
      return this.goTo({ kind: 'dirt', x: t.x, z: t.z, big: true, mass: m.size * 4 });
    }
    // 2. back to the lane he broke off
    if (this.resumeLane) { const l = this.resumeLane; this.resumeLane = null; return this.travelTo(l); }
    // 3. rubbish: pushed to a bin at the end of a lane, never in the middle of one
    if (this.pushNext) {
      this.pushNext = false;
      const t = this.choosePush(this.C('pushObjectsWithin'));
      if (t) return this.approachObject(t);
    }
    // 3b. the last couple of % (hype stage 3): forget the plan, go straight for the last dirty patches anywhere
    if (this.focused) {
      const t = this.lastPatch();
      if (t) return this.goTo({ kind: 'dirt', x: t.x, z: t.z, big: false, mass: 1 });
    }
    // 4. next lane in the current section
    const sec = this.sec;
    if (sec && this.laneIdx < this.lanes.length) return this.travelTo(this.lanes[this.laneIdx]);
    // 5. lanes done: look back over the section for missed strips and stains
    if (sec) {
      if (sec.fixRounds < this.C('fixupRounds')) {
        const fx = this.planFixups(sec, sec.axis);
        // lots left all over (the first pass only half-shifted it): a proper second pass beats dozens of short ones
        const dirtyShare = this.dirtyCells(sec).length / Math.max(1, sec.cells.length);
        if (!sec.secondPass && (fx.length > this.C('maxFixupLanes') || dirtyShare > this.C('secondPassAt'))) {
          sec.secondPass = true;
          this.planSection(sec, { second: true });
          this.hooks.onFixup?.(sec, this.lanes.length, 'second pass');
          if (this.lanes.length) return this.travelTo(this.lanes[0]);
        }
        if (fx.length) {
          sec.fixRounds++;
          this.lanes = this.lanes.filter((l) => !l.fixup).concat(fx);
          this.laneIdx = this.lanes.length - fx.length; this.fixing = true; this.planVersion++;
          this.hooks.onFixup?.(sec, fx.length);
          return this.travelTo(this.lanes[this.laneIdx]);
        }
      }
      sec.done = true; sec.doneCount = this.dirtyCells(sec).length; this.sec = null;
      this.hooks.onSection?.(sec, 'done');
      // section finished: any rubbish left gets binned now
      const t = this.choosePush(Infinity);
      if (t) return this.approachObject(t);
    }
    // 6. the nearest section that still needs doing
    const next = this.pickSection();
    if (next) {
      this.sec = next; next.fixRounds = 0;
      if (next.done || next.dirtyNow < Math.max(12, next.cells.length * 0.12)) {
        // only a bit to do (fresh mess in a finished section, or leftovers): short passes, not the full pattern
        next.fixRounds = Math.max(0, this.C('fixupRounds') - 1);
        const fx = this.planFixups(next, next.axis);
        if (fx.length) { next.fixRounds++; this.lanes = fx; this.laneIdx = 0; this.fixing = true; this.planVersion++; this.hooks.onSection?.(next, 'touch-up'); return this.travelTo(fx[0]); }
        next.done = true; next.doneCount = next.dirtyNow; this.sec = null;
        return this.set('think', 0.3);
      }
      next.done = false; next.secondPass = false;
      this.planSection(next);
      this.hooks.onSection?.(next, 'start');
      if (this.lanes.length) return this.travelTo(this.lanes[0]);
      next.done = true; this.sec = null;
      return this.set('think', 0.3);
    }
    // 7. every section done but the counter isn't at the finish yet: a last look round the whole floor
    const p = this.world.pool;
    const whole = { name: 'final check', x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1 };
    const fx = this.planFixups(whole, 'x', this.C('fixupThreshold') * 0.5);
    if (fx.length) { this.sec = { ...whole, axis: 'x', cells: this.cellsIn(whole), fixRounds: 99, done: false }; this.lanes = fx; this.laneIdx = 0; this.fixing = true; this.planVersion++; return this.travelTo(fx[0]); }
    const t = this.choosePush(Infinity);
    if (t) return this.approachObject(t);
    // nothing left he can find: wander and look about
    this.noDirt = true;
    const [x, z] = this.dirt.randomPoint(2);
    this.goTo({ kind: 'wander', x, z });
  }

  choosePush(within) {
    const pl = this.player;
    const loose = this.props.loose().filter((o) => o.y <= 0.01 && Math.hypot(o.x - pl.x, o.z - pl.z) < within);
    if (!loose.length) return null;
    loose.sort((a, b) => Math.hypot(a.x - pl.x, a.z - pl.z) - Math.hypot(b.x - pl.x, b.z - pl.z));
    return { kind: 'push', obj: loose[0], tries: 0 };
  }

  // get to the start of a lane: one smooth 180° turn if it's the next lane over, otherwise walk round to it
  travelTo(lane) {
    const pl = this.player;
    const [bx, bz] = this.xz(lane.axis, lane.a - lane.dir * REACH, lane.cross);
    const [sx, sz] = this.clampBody(bx, bz);
    this.lane = lane;
    const last = this.lastLane, d = Math.hypot(sx - pl.x, sz - pl.z);
    const fwdDot = Math.sin(pl.yaw) * Math.sin(lane.yaw) + Math.cos(pl.yaw) * Math.cos(lane.yaw);
    if (last && this.justEnded && last.axis === lane.axis && fwdDot < -0.6 && d < this.laneSpacing() * 2.6 + 2.5) {
      return this.startTurn(sx, sz, lane.yaw);
    }
    if (d < 0.5 && Math.abs(angDiff(pl.yaw, lane.yaw)) < 0.3) return this.startLane();
    // walk round so he arrives from behind the lane start, already facing down it
    const [fx, fz] = [Math.sin(lane.yaw), Math.cos(lane.yaw)];
    const [ax, az] = this.clampBody(sx - fx * 1.2, sz - fz * 1.2);
    const pts = [];
    if (Math.hypot(ax - pl.x, az - pl.z) > 1.0 && Math.hypot(sx - pl.x, sz - pl.z) > 1.4) pts.push({ x: ax, z: az });
    pts.push({ x: sx, z: sz });
    this.task = { kind: 'lane' };
    this.waypoints = pts;
    this.walkTarget = { x: pts[0].x, z: pts[0].z, faceX: pts[0].x, faceZ: pts[0].z };
    this.set('walk', 30);
  }

  startTurn(sx, sz, yaw1) {
    const pl = this.player, f = [Math.sin(pl.yaw), Math.cos(pl.yaw)];
    const n = [sx - pl.x, sz - pl.z];
    const sign = n[0] * f[1] - n[1] * f[0] > 0 ? 1 : -1;     // turn towards the side the next lane is on
    const bulge = 0.7 + this.laneSpacing() * 0.3;
    this.turn = { p0: [pl.x, pl.z], p1: [pl.x + f[0] * bulge, pl.z + f[1] * bulge], p2: [sx + f[0] * bulge, sz + f[1] * bulge], p3: [sx, sz], y0: pl.yaw, sign, yaw1 };
    this.turnLen = this.C('turnSeconds') * rnd(0.9, 1.15) / Math.max(0.6, this.speedMul * 0.6 + 0.4);
    this.set('turn', 0);
  }

  startLane() {
    const l = this.lane;
    l.started = true;
    this.laneT = 0; this.lastProg = null; this.stuckT = 0; this.checkT = 0;
    this.wobPhase = [rnd(0, 6.28), rnd(0, 6.28)];
    this.set('lane', 0);
  }

  // finished a lane: maybe a breather, maybe bin some rubbish, then on to the next one
  endLane() {
    const l = this.lane, pl = this.player;
    l.done = true; this.lane = null; this.lastLane = l;
    if (this.lanes[this.laneIdx] === l) this.laneIdx++;
    else { const i = this.lanes.indexOf(l); if (i >= 0) this.laneIdx = Math.max(this.laneIdx, i + 1); }
    this.planVersion++;
    this.justEnded = true;
    pl.lookPoint = null;
    if (!l.fixup && this.props.loose().some((o) => o.y <= 0.01 && Math.hypot(o.x - pl.x, o.z - pl.z) < this.C('pushObjectsWithin'))) this.pushNext = true;
    if (!this.focused && Math.random() < this.C('endPauseChance')) {
      const kinds = pick([['look_up'], ['stretch'], ['look_corner'], ['look_up', 'look_corner']]);
      this.react(kinds);
      this.hooks.onBreather?.(kinds);
    }
    this.set('think', rnd(0.15, 0.5));
  }

  goTo(task) {
    this.task = task; this.waypoints = null;
    const pl = this.player;
    const a = Math.atan2(task.x - pl.x, task.z - pl.z);
    let bx = task.x - Math.sin(a) * REACH, bz = task.z - Math.cos(a) * REACH;
    if (task.kind === 'wander') { bx = task.x; bz = task.z; }
    [bx, bz] = this.clampBody(bx, bz);
    this.walkTarget = { x: bx, z: bz, faceX: task.x, faceZ: task.z };
    this.justEnded = false;
    this.set('walk', 25);
  }

  approachObject(task) {
    const o = task.obj, bin = this.props.nearestBin(o.x, o.z);
    task.bin = bin;
    const dx = bin.x - o.x, dz = bin.z - o.z, d = Math.hypot(dx, dz) || 1;
    // stand behind it so the mop head lands just behind the object, then shove towards the bin
    const reach = 2.1, back = o.r + 0.45;
    let bx = o.x - dx / d * (back + reach), bz = o.z - dz / d * (back + reach);
    [bx, bz] = this.clampBody(bx, bz);
    this.task = task; this.waypoints = null; this.justEnded = false;
    this.walkTarget = { x: bx, z: bz, faceX: o.x, faceZ: o.z };
    this.set('walk', 20);
  }

  clampBody(x, z) {
    const p = this.world.pool, m = 0.5, st = this.world.steps;
    x = Math.max(p.x0 + m, Math.min(p.x1 - m, x)); z = Math.max(p.z0 + m, Math.min(p.z1 - m, z));
    if (x > st.x0 - m && z < st.z1 + m) z = st.z1 + m;
    return [x, z];
  }

  localDirtiest(cx, cz, r) {
    const d = this.dirt; let best = null, bv = 0.006;
    for (let j = 0; j < d.gh; j++) for (let i = 0; i < d.gw; i++) {
      const val = d.grid[j * d.gw + i]; if (val <= bv) continue;
      const [x, z] = d.cellCentre(i, j);
      const dd = Math.hypot(x - cx, z - cz);
      if (dd < r && val / (dd + 0.6) > bv / 0.6) { bv = val; best = { x, z }; }
    }
    return best;
  }

  // ---------------------------------------------------------------- moving
  turnToward(x, z, dt, rate) {
    const pl = this.player;
    const want = Math.atan2(x - pl.x, z - pl.z), d = angDiff(pl.yaw, want);
    const step = Math.sign(d) * Math.min(Math.abs(d), rate * dt);
    pl.yaw += step;
    return Math.abs(d);
  }
  turnToYaw(want, dt, rate) {
    const pl = this.player, d = angDiff(pl.yaw, want);
    pl.yaw += Math.sign(d) * Math.min(Math.abs(d), rate * dt);
    return Math.abs(d);
  }
  walk(dt, speed) {
    const pl = this.player;
    pl.speed = lerp(pl.speed, speed, 1 - Math.exp(-6 * dt));
    const [fx, fz] = pl.forward;
    [pl.x, pl.z] = this.clampBody(pl.x + fx * pl.speed * dt, pl.z + fz * pl.speed * dt);
  }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    this.t += dt;
    this.stats = this.stats || {}; const sk = this.reaction ? 'react' : this.state; this.stats[sk] = (this.stats[sk] || 0) + dt;
    const pl = this.player, mop = pl.mop;
    const modeSpeed = this.mode === 'slow' ? 0.35 : 1;
    this.watchdog(dt);
    if (this.reaction) { this.updateReaction(dt); return; }
    this.timer -= dt; this.stateT = (this.stateT || 0) + dt;

    if (this.mode === 'pause') {
      // stands there, leaning on the machine, idly looking about
      pl.speed = lerp(pl.speed, 0, 1 - Math.exp(-6 * dt));
      mop.down = true; mop.reach = 2.0; mop.lateral = Math.sin(this.t * 0.7) * 0.05;
      pl.look(Math.sin(this.t * 0.31) * 0.5, -0.3 + Math.sin(this.t * 0.23) * 0.12);
      return;
    }
    // a random glance at something in the room, but only while walking about or spot-cleaning:
    // in a lane his eyes stay on the lane (breathers happen at the lane ends instead)
    this.nextLook -= dt;
    if (this.nextLook <= 0 && ['walk', 'mop'].includes(this.state)) {
      this.nextLook = this.lookInterval();
      this.resume = { state: this.state, timer: this.timer };
      this.poi = this.world.pois[Math.floor(Math.random() * this.world.pois.length)];
      this.set('look', rnd(1.2, 2.6));
      this.hooks.onLook?.(this.poi);
    }
    // reading chat: glances up at the corner where his desk cam is
    if (this.mode === 'slow' && this.state !== 'look' && Math.sin(this.t * 0.6) > 0.6) {
      pl.look(0.55, 0.25);
      this.walk(dt, 0.2);
      return;
    }

    switch (this.state) {
      case 'think': {
        pl.speed = lerp(pl.speed, 0, 1 - Math.exp(-6 * dt));
        mop.down = false; mop.lateral *= 0.9;
        if (this.timer <= 0) this.think();
        break;
      }
      case 'walk': {
        const w = this.walkTarget, dist = Math.hypot(w.x - pl.x, w.z - pl.z);
        const off = this.turnToward(w.x, w.z, dt, this.P('turnSpeed') * modeSpeed);
        const last = !this.waypoints || this.waypoints.length <= 1;
        const sp = this.P('walkSpeed') * this.speedMul * modeSpeed * Math.max(0, Math.cos(Math.min(off, Math.PI / 2))) * (last ? Math.min(1, dist / 0.8 + 0.25) : 1);
        this.walk(dt, sp);
        // machine tipped back and rolled along, not scrubbing
        mop.down = false; mop.reach = 2.1; mop.lateral = Math.sin(pl.bobPhase) * 0.04;
        // eyes on where he's going
        pl.look(clamp(angDiff(pl.yaw, Math.atan2(w.faceX - pl.x, w.faceZ - pl.z)) * 0.6, -0.8, 0.8), -0.3);
        if (dist < (last ? 0.3 : 0.6) || this.timer <= 0) {
          if (!last) { this.waypoints.shift(); const n = this.waypoints[0]; this.walkTarget = { x: n.x, z: n.z, faceX: n.x, faceZ: n.z }; }
          else this.arrive();
        }
        break;
      }
      case 'align': {
        // squares up to the lane before setting off
        pl.speed = lerp(pl.speed, 0, 1 - Math.exp(-6 * dt));
        mop.down = false;
        const off = this.turnToYaw(this.lane.yaw, dt, this.P('turnSpeed') * 0.8 * modeSpeed);
        pl.look(0, -0.3);
        if (off < 0.05 || this.stateT > 3) this.startLane();
        break;
      }
      case 'turn': this.updateTurn(dt, modeSpeed); break;
      case 'lane': this.updateLane(dt, modeSpeed); break;
      case 'scrub': this.updateScrub(dt, modeSpeed); break;
      case 'stare': {
        // stops dead and looks at the state of it
        pl.speed = lerp(pl.speed, 0, 1 - Math.exp(-8 * dt));
        pl.lookAt({ x: this.task.x, y: this.world.floorY(this.task.x, this.task.z), z: this.task.z });
        pl.fxT.roll = Math.sin(this.stateT * 9) * 0.03 * Math.max(0, 1 - this.stateT);  // little head shake
        if (this.timer <= 0) { pl.fxT.roll = 0; this.startMop(); }
        break;
      }
      case 'mop': this.updateMop(dt, modeSpeed); break;
      case 'push': this.updatePush(dt, modeSpeed); break;
      case 'look': {
        pl.speed = lerp(pl.speed, 0, 1 - Math.exp(-5 * dt));
        pl.lookAt(this.poi);
        mop.lateral *= 0.95;
        if (this.timer <= 0) { const r = this.resume; this.state = r.state; this.timer = r.timer; pl.lookPoint = null; }
        break;
      }
      case 'celebrate': {
        pl.speed = 0; mop.down = false; mop.reach = 1.9;
        mop.lateral = Math.sin(this.t * 10) * 0.25;
        pl.look(Math.sin(this.t * 1.5) * 0.3, 0.45);
        pl.fxT.y = Math.abs(Math.sin(this.t * 7)) * 0.12;
        if (this.timer <= 0) { pl.fxT.y = 0; this.set('think', 0.5); }
        break;
      }
    }
  }

  // never let him stand frozen: if he hasn't moved or turned for a while when he should be working,
  // drop whatever he was doing, step towards open floor and pick something new
  watchdog(dt) {
    const pl = this.player;
    if (this.mode === 'pause') { this.wd = null; return; }
    const w = (this.wd ||= { x: pl.x, z: pl.z, yaw: pl.yaw, t: 0, rt: 0 });
    if (this.reaction) {
      w.rt += dt;
      if (w.rt > 12) { this.endReaction(); w.rt = 0; this.set('think', 0.2); this.hooks.onStuck?.('reaction'); }
    } else w.rt = 0;
    const moved = Math.hypot(pl.x - w.x, pl.z - w.z) > 0.3 || Math.abs(angDiff(pl.yaw, w.yaw)) > 0.5;
    if (moved || this.reaction || this.state === 'celebrate' || this.state === 'look' || (this.state === 'think' && this.timer > 0)) {
      w.x = pl.x; w.z = pl.z; w.yaw = pl.yaw; w.t = 0; return;
    }
    w.t += dt;
    const limit = ['mop', 'scrub', 'stare'].includes(this.state) ? 25 : 6;
    if (w.t < limit / (this.mode === 'slow' ? 0.35 : 1)) return;
    this.unstick(this.state);
    w.x = pl.x; w.z = pl.z; w.yaw = pl.yaw; w.t = 0;
  }
  unstick(why) {
    const pl = this.player, p = this.world.pool;
    if (this.lane) { this.lane.done = true; if (this.lanes[this.laneIdx] === this.lane) this.laneIdx++; this.lane = null; }
    this.task = null; this.waypoints = null; this.turn = null; this.patch = null; this.resumeLane = null;
    pl.lookPoint = null; pl.speed = 0;
    for (const k in pl.fxT) pl.fxT[k] = 0;
    const cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2, d = Math.hypot(cx - pl.x, cz - pl.z) || 1;
    [pl.x, pl.z] = this.clampBody(pl.x + (cx - pl.x) / d * 0.8, pl.z + (cz - pl.z) / d * 0.8);
    pl.yaw = Math.atan2(cx - pl.x, cz - pl.z);
    this.planVersion++;
    this.set('think', 0.2);
    this.hooks.onStuck?.(why);
  }

  arrive() {
    const t = this.task, pl = this.player;
    pl.lookPoint = null;
    if (!t || t.kind === 'wander') return this.set('think', rnd(0.4, 1.2));
    if (t.kind === 'lane') { this.waypoints = null; return this.set('align', 0); }
    if (t.kind === 'push') { this.set('push', 14); this.pushLost = 0; return; }
    if (t.big && Math.random() < this.cfg.player.stareAtBigMessChance) {
      this.set('stare', rnd(1.2, 2.4));
      this.hooks.onStare?.(t);
      return;
    }
    this.startMop();
  }

  // one smooth 180° arc from the end of one lane onto the start of the next
  updateTurn(dt, modeSpeed) {
    const pl = this.player, mop = pl.mop, T = this.turn;
    const s = Math.min(1, this.stateT * modeSpeed / this.turnLen), e = smooth(s);
    const nx = (1 - e) ** 3 * T.p0[0] + 3 * (1 - e) ** 2 * e * T.p1[0] + 3 * (1 - e) * e * e * T.p2[0] + e ** 3 * T.p3[0];
    const nz = (1 - e) ** 3 * T.p0[1] + 3 * (1 - e) ** 2 * e * T.p1[1] + 3 * (1 - e) * e * e * T.p2[1] + e ** 3 * T.p3[1];
    const [cx, cz] = this.clampBody(nx, nz);
    pl.speed = Math.hypot(cx - pl.x, cz - pl.z) / Math.max(dt, 1e-3);
    pl.x = cx; pl.z = cz;
    pl.yaw = T.y0 + T.sign * Math.PI * e;
    // the machine keeps running round the turn; head leads into it a little
    mop.down = true; mop.reach = REACH; mop.lateral *= 0.9;
    pl.look(T.sign * 0.32 * Math.sin(Math.PI * s), -0.3);
    if (s >= 1) { pl.yaw = T.yaw1; pl.speed = 0.2; this.startLane(); }
  }

  // pushing the scrubber down a lane in a (nearly) straight line
  updateLane(dt, modeSpeed) {
    const pl = this.player, mop = pl.mop, L = this.lane, ax = L.axis;
    this.laneT += dt;
    const ba = this.alongOf(ax, pl.x, pl.z), bc = this.crossOf(ax, pl.x, pl.z);
    // a slow wobble in his line, corrected gently: never perfectly straight, never zig-zagging
    const wob = this.C('wobble') * (1 + this.sloppy) * (Math.sin(this.laneT * 0.37 + this.wobPhase[0]) * 0.65 + Math.sin(this.laneT * 0.93 + this.wobPhase[1]) * 0.35);
    const err = L.cross - bc;
    const corr = (ax === 'x' ? -L.dir : L.dir) * clamp(err * 0.45, -0.14, 0.14);
    this.turnToYaw(L.yaw + corr + wob, dt, 0.5);
    // slow where there's dirt in front of the scrubber, a steady walk over floor that's already clean
    const [fx, fz] = pl.forward;
    const ahead = this.dirt.dirtAt(pl.head.x + fx * 0.7, pl.head.z + fz * 0.7, this.cfg.player.mopRadius);
    const want = (ahead > 0.04 ? this.P('mopAdvance') : this.C('walkOverCleanSpeed')) * this.speedMul * modeSpeed;
    this.walk(dt, want);
    // the machine sways a touch side to side as it goes
    const rate = this.P('strokeRate') * 0.5 * (this.mode === 'slow' ? 0.6 : 1);
    const prev = this.stroke;
    this.stroke += dt * rate * Math.PI;
    if (Math.floor(prev / Math.PI) !== Math.floor(this.stroke / Math.PI)) this.hooks.sfx?.('swish');
    mop.down = true; mop.reach = REACH + Math.sin(this.stroke * 0.5) * 0.06;
    mop.lateral = Math.sin(this.stroke) * this.C('laneSway');
    // eyes straight down the lane, the scrubber at the bottom of the view; only a little natural sway
    const sway = Math.sin(this.laneT * 0.45) * 0.18;
    const [nx, nz] = ax === 'x' ? [0, 1] : [1, 0];
    pl.lookAt({ x: pl.head.x + fx * 3.4 + nx * sway, y: this.world.floorY(pl.head.x, pl.head.z), z: pl.head.z + fz * 3.4 + nz * sway });

    this.checkT -= dt;
    if (this.checkT <= 0) {
      this.checkT = 0.3;
      // a big mess from a gift: finish the lane if it's nearly done, otherwise break off now and come back
      if (this.bigMessReady()) {
        const left = (L.b - this.alongOf(ax, pl.head.x, pl.head.z)) * L.dir / Math.max(0.1, Math.abs(L.b - L.a));
        if (left > this.C('finishLaneIfLeft')) {
          const resume = { ...L, a: this.alongOf(ax, pl.head.x, pl.head.z) - L.dir * 0.4, done: false };
          this.lanes[this.lanes.indexOf(L)] = resume;
          this.resumeLane = resume; this.lane = null; this.justEnded = false;
          this.planVersion++;
          return this.set('think', 0.1);
        }
      }
      // a stubborn stain the scrubber went over and didn't shift: stop and work at it
      const sx = pl.head.x - fx * 0.8, sz = pl.head.z - fz * 0.8;
      const v = this.dirt.dirtAt(sx, sz, 0.3);
      if (v > this.C('stubbornThreshold') && this.laneT > 1.5 && !this.scrubbed.some((s) => Math.hypot(s.x - sx, s.z - sz) < 1.2)) {
        const stain = (this.dirt.features || []).some((f) => STUBBORN.includes(f.type) && Math.hypot(f.x - sx, f.z - sz) < 1.6);
        if (stain || v > 0.5) {
          this.scrubbed.push({ x: sx, z: sz }); if (this.scrubbed.length > 40) this.scrubbed.shift();
          this.scrubSpot = { x: sx, z: sz };
          this.hooks.onScrub?.(this.scrubSpot);
          return this.set('scrub', 0);
        }
      }
    }
    // end of the lane: the scrubber's reached the end (the wall), or he can't go any further
    const prog = (this.alongOf(ax, pl.head.x, pl.head.z) - L.b) * L.dir;
    const bodyEnd = (ba - (L.b - L.dir * REACH)) * L.dir;
    if (this.lastProg != null && Math.abs(ba - this.lastProg) < 0.04 * dt) this.stuckT += dt; else this.stuckT = 0;
    this.lastProg = ba;
    if (prog > -0.08 || bodyEnd > -0.05 || this.stuckT > 1.5 || this.laneT > 120) this.endLane();
  }

  // short back-and-forth scrubs on one spot until the stain comes up, then back into the lane
  updateScrub(dt, modeSpeed) {
    const pl = this.player, mop = pl.mop, S = this.scrubSpot;
    pl.speed = lerp(pl.speed, 0, 1 - Math.exp(-6 * dt));
    const rate = this.P('strokeRate') * 1.4 * (this.mode === 'slow' ? 0.6 : 1);
    const prev = this.stroke;
    this.stroke += dt * rate * Math.PI;
    if (Math.floor(prev / Math.PI) !== Math.floor(this.stroke / Math.PI)) this.hooks.sfx?.('swish');
    const base = Math.hypot(S.x - pl.x, S.z - pl.z);
    mop.down = true; mop.reach = clamp(base, 1.2, 2.6) + Math.sin(this.stroke) * 0.35;
    mop.lateral = Math.sin(this.stroke * 0.5) * 0.1;
    pl.lookAt({ x: S.x, y: this.world.floorY(S.x, S.z), z: S.z });
    pl.fxT.y = -0.03 * Math.abs(Math.sin(this.stroke));   // leaning into it
    if ((this.stateT > 1.2 && this.dirt.dirtAt(S.x, S.z, 0.4) < 0.05) || this.stateT > this.C('scrubSeconds') / modeSpeed) {
      pl.fxT.y = 0; pl.lookPoint = null;
      this.set('lane', 0);
    }
  }

  startMop() {
    const t = this.task;
    this.patch = { x: t.x, z: t.z, start: this.t, limit: this.P('giveUpPatchAfter') * (1 + Math.min(2, (t.mass || 2) / 6)) * rnd(0.8, 1.3) };
    this.set('mop', 0);
  }

  updateMop(dt, modeSpeed) {
    const pl = this.player, mop = pl.mop, d = this.dirt, P = this.cfg.player;
    // stroke back and forth across the patch
    const rate = this.P('strokeRate') * (this.mode === 'slow' ? 0.6 : 1) * (0.9 + this.speedMul * 0.1);
    const prev = this.stroke;
    this.stroke += dt * rate * Math.PI;
    if (Math.floor(prev / Math.PI) !== Math.floor(this.stroke / Math.PI)) {
      this.strokeLight = Math.random() > this.P('mopCoverage') - this.sloppy * 0.3;  // a lazy stroke that barely touches
      this.strokeAmp = rnd(0.42, 0.62);
      this.hooks.sfx?.('swish');
    }
    mop.lateral = Math.sin(this.stroke) * (this.strokeAmp || 0.5);
    mop.reach = 2.2 + Math.sin(this.stroke * 0.5) * 0.12;
    mop.down = !this.strokeLight || Math.abs(Math.sin(this.stroke)) > 0.8;

    // drift towards the dirtiest bit near the mop head
    if (!this.nextSteer || this.t > this.nextSteer) {
      this.nextSteer = this.t + rnd(0.35, 0.7);
      this.steer = this.localDirtiest(pl.head.x, pl.head.z, 1.9) || this.localDirtiest(this.patch.x, this.patch.z, 2.6);
    }
    if (this.steer) {
      const off = this.turnToward(this.steer.x, this.steer.z, dt, this.P('turnSpeed') * 0.35);
      const dist = Math.hypot(this.steer.x - pl.x, this.steer.z - pl.z);
      const want = dist - mop.reach;
      this.walk(dt, Math.abs(want) > 0.15 && off < 0.8 ? Math.sign(want) * this.P('mopAdvance') * modeSpeed * this.speedMul : 0);
    } else this.walk(dt, 0);
    // eyes on the mop
    // eyes a little ahead of the machine, so it sits in the bottom of the view
    const [lfx, lfz] = pl.forward;
    pl.lookAt({ x: pl.head.x * 0.8 + this.patch.x * 0.2 + lfx * 3.4, y: this.world.floorY(pl.head.x, pl.head.z), z: pl.head.z * 0.8 + this.patch.z * 0.2 + lfz * 3.4 });

    const left = d.dirtAt(this.patch.x, this.patch.z, 1.6);
    const tooLong = this.t - this.patch.start > this.patch.limit;
    if (!this.steer || left < 0.004 || tooLong) {
      pl.lookPoint = null;
      this.set('think', rnd(0.2, 0.8) * (1.4 - this.k * 0.6));
    }
  }

  updatePush(dt, modeSpeed) {
    const pl = this.player, mop = pl.mop, t = this.task, o = t.obj;
    if (o.state !== 'loose') { this.hooks.onBinned?.(o); pl.lookPoint = null; return this.set('think', rnd(0.4, 1)); }
    const bin = t.bin = this.props.nearestBin(o.x, o.z);
    const dx = bin.x - o.x, dz = bin.z - o.z, dd = Math.hypot(dx, dz) || 1;
    // aim the mop head just behind the object, on the far side from the bin
    const hx = o.x - dx / dd * (o.r * 0.5 + 0.15), hz = o.z - dz / dd * (o.r * 0.5 + 0.15);
    this.turnToward(hx + dx / dd, hz + dz / dd, dt, this.P('turnSpeed') * 0.6);
    const headToObj = Math.hypot(pl.head.x - o.x, pl.head.z - o.z);
    // the mop gets behind it and shoves: a firm sweep towards the bin, a bit wonky on purpose
    if (headToObj < o.r + 0.45 && o.y <= 0.01) {
      const wob = (Math.random() - 0.5) * (0.5 - this.k * 0.3);
      const c = Math.cos(wob), s = Math.sin(wob), ux = dx / dd, uz = dz / dd;
      const want = Math.min(1.6, 0.9 + dd * 0.2) * this.speedMul;
      o.vx += ((ux * c - uz * s) * want - o.vx) * Math.min(1, dt * 5);
      o.vz += ((ux * s + uz * c) * want - o.vz) * Math.min(1, dt * 5);
    }
    mop.down = true; mop.reach = 2.1;
    mop.lateral = Math.sin(this.t * 6) * 0.08;
    const dist = Math.hypot(hx - pl.x, hz - pl.z);
    this.walk(dt, dist > mop.reach - 0.1 ? 0.75 * modeSpeed * this.speedMul : 0.25);
    pl.lookAt({ x: o.x, y: this.world.floorY(o.x, o.z), z: o.z });
    if (headToObj > 1.6) this.pushLost += dt; else this.pushLost = 0;
    if (this.stateT > 4 && headToObj < 1.2 && o.y <= 0.01) {   // getting nowhere: one big frustrated shove
      o.vx = dx / dd * Math.min(4, dd * 1.6); o.vz = dz / dd * Math.min(4, dd * 1.6); this.stateT = 0; this.hooks.sfx?.('thunk');
    }
    if (this.pushLost > 1.2 || this.timer <= 0) {          // lost it / stuck: line up again, or give up
      pl.lookPoint = null;
      if (++t.tries < 3) this.approachObject(t); else this.set('think', 0.5);
    }
  }

  // apply the mop to the floor / rubbish (called by main after the player rig updates)
  applyMop(dt) {
    const pl = this.player;
    if (!pl.mop.down && pl.rideK < 0.5) return;
    const a = pl.headPrev, b = pl.head;
    const radius = this.cfg.player.mopRadius * this.sizeMul;
    const moved = Math.hypot(b.x - a.x, b.z - a.z);
    const dir = Math.atan2(b.z - a.z, b.x - a.x);
    // head width runs across the handle: perpendicular to the body's facing
    const widthAngle = Math.atan2(pl.right[1], pl.right[0]);
    let strength = this.P('mopStrength') * this.mopMul;
    if ((this.state === 'walk' || this.state === 'think') && pl.rideK < 0.5) strength *= 0.35;           // rolling it along
    if (moved > 0.002 || Math.random() < 0.3) this.dirt.mop(a.x, a.z, b.x, b.z, radius, strength, widthAngle);
    this.areaMopped += moved * radius * 2;
    const hit = this.props.push(b.x, b.z, pl.headVel.x, pl.headVel.z, radius);
    if (hit && Math.random() < 0.05) this.hooks.sfx?.('thunk');
    return { moved, dir };
  }
}
const rankTier = (t) => ['small', 'medium', 'big', 'huge'].indexOf(t);
