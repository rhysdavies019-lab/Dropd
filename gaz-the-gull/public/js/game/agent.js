// The "player" AI: makes Gaz mop like a person playing the game.
// Walks to a dirty patch, has a look, mops it with back-and-forth strokes, misses bits and goes back,
// sometimes walks straight past mess, stops to stare at big messes, glances at random things,
// and shoves rubbish into the bins with the mop.
const rnd = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, t) => a + (b - a) * t;
const MIN = 0.006;   // a grid cell with less than this much dirt counts as clean
const env = (p, a = 0.15, b = 0.25) => { const k = Math.max(0, Math.min(1, p / a, (1 - p) / b)); return k * k * (3 - 2 * k); };
const bump = (p, a, b) => (p > a && p < b ? Math.sin((p - a) / (b - a) * Math.PI) : 0);
// how long each first-person reaction move lasts (s)
export const REACT_KINDS = {
  glance: 1.1, stop_stare: 2.0, double_take: 1.9, head_shake: 1.6, sigh: 1.8, slump: 2.8, drop: 3.6, rage_shake: 2.2,
  tumble: 4.2, look_up: 1.7, happy_bounce: 1.7, fist_pump: 1.9, look_corner: 2.0, facepalm: 2.4, read_chat: 3.5, aim: 4,
};
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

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
    this.lastPatch = null;
    this.ignore = [];              // cells he decided to leave for now: { x, z, until }
    this.t = 0;
  }

  get k() { return Math.max(0, Math.min(1, this.cfg.player.skill - this.sloppy * 0.6)); }
  P(name) { const p = this.cfg.player[name]; return Array.isArray(p) ? lerp(p[0], p[1], this.k) : p; }
  lookInterval() { const [a, b] = this.cfg.player.randomLookEvery; return rnd(lerp(a[0], b[0], this.k), lerp(a[1], b[1], this.k)); }
  set(state, timer = 0) { this.state = state; this.timer = timer; this.stateT = 0; }

  setMode(mode) { this.mode = mode; }
  reset(x, z, yaw) {
    const pl = this.player;
    pl.x = x; pl.z = z; pl.yaw = yaw; pl.speed = 0;
    pl.head.set(x + Math.sin(yaw) * 2.2, this.world.floorY(x, z), z + Math.cos(yaw) * 2.2);
    this.set('think', 0.8); this.task = null; this.ignore = [];
  }
  celebrate(seconds) { this.set('celebrate', seconds); this.player.speed = 0; this.endReaction(); }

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
      case 'aim': pl.lookAt(f); break;
    }
    if (p >= 1) { r.i++; r.t = 0; if (r.i >= r.list.length) this.endReaction(); }
  }

  // ---------------------------------------------------------------- choosing what to do
  chooseDirt() {
    const d = this.dirt, pl = this.player, now = this.t;
    this.ignore = this.ignore.filter((c) => c.until > now);
    const walkPast = Math.random() < this.P('walkPastMessChance') + this.sloppy * 0.25;
    let best = null, bestScore = 0;
    for (let j = 0; j < d.gh; j++) for (let i = 0; i < d.gw; i++) {
      const val = d.grid[j * d.gw + i];
      if (val < MIN) continue;
      const [x, z] = d.cellCentre(i, j);
      if (this.ignore.some((c) => Math.hypot(c.x - x, c.z - z) < 1.2)) continue;
      const dist = Math.hypot(x - pl.x, z - pl.z);
      if (walkPast && dist < 5) continue;                  // strolls straight past the nearby stuff
      const facing = Math.cos(angDiff(pl.yaw, Math.atan2(x - pl.x, z - pl.z)));
      const score = Math.pow(val, 0.6) * (1.2 + facing * 0.4) / Math.pow(dist + 1.5, 1.25) * rnd(0.6, 1.4);
      if (score > bestScore) { bestScore = score; best = { x, z }; }
    }
    if (!best) return null;
    // centre on the local blob and measure how big it is
    let sx = 0, sz = 0, sw = 0, mass = 0;
    for (let j = 0; j < d.gh; j++) for (let i = 0; i < d.gw; i++) {
      const val = d.grid[j * d.gw + i]; if (val < MIN) continue;
      const [x, z] = d.cellCentre(i, j);
      const dd = Math.hypot(x - best.x, z - best.z);
      if (dd < 1.6) { sx += x * val; sz += z * val; sw += val; }
      if (dd < 3) mass += val;
    }
    // a "big mess" = a splat of mud/slime/etc. he hasn't clocked yet
    const tx = sx / sw, tz = sz / sw;
    const feat = (d.features || []).find((f) => !f.seen && f.scale > 1.05 && Math.hypot(f.x - tx, f.z - tz) < 2.2);
    if (feat) feat.seen = true;
    return { kind: 'dirt', x: tx, z: tz, big: !!feat, mass };
  }

  choosePush() {
    const loose = this.props.loose().filter((o) => o.y <= 0.01);
    if (!loose.length) return null;
    const pl = this.player;
    loose.sort((a, b) => Math.hypot(a.x - pl.x, a.z - pl.z) - Math.hypot(b.x - pl.x, b.z - pl.z));
    const o = loose[Math.random() < 0.75 ? 0 : Math.floor(Math.random() * loose.length)];
    return { kind: 'push', obj: o, tries: 0 };
  }

  think() {
    const pct = 1 - this.dirt.remaining / this.dirt.peak;
    const loose = this.props.loose().length;
    // go back for a bit he just missed?
    if (this.lastPatch && Math.random() < this.P('goBackChance') && this.dirt.dirtAt(this.lastPatch.x, this.lastPatch.z, 1.4) > 0.02) {
      const t = this.localDirtiest(this.lastPatch.x, this.lastPatch.z, 2.2);
      this.lastPatch = null;
      if (t) return this.goTo({ kind: 'dirt', x: t.x, z: t.z, big: false, goBack: true });
    }
    this.lastPatch = null;
    const wantPush = loose && (Math.random() < 0.3 || pct > 0.8);
    let task = wantPush ? this.choosePush() : this.chooseDirt();
    if (!task) task = this.choosePush() || this.chooseDirt();
    this.noDirt = !task || (task.kind === 'push' && !this.chooseDirt());
    if (!task) {                                           // nothing to do: wander and look about
      const [x, z] = this.dirt.randomPoint(2);
      return this.goTo({ kind: 'wander', x, z });
    }
    if (task.kind === 'push') return this.approachObject(task);
    this.goTo(task);
  }

  goTo(task) {
    this.task = task;
    const pl = this.player, reach = 2.2;
    const a = Math.atan2(task.x - pl.x, task.z - pl.z);
    let bx = task.x - Math.sin(a) * reach, bz = task.z - Math.cos(a) * reach;
    if (task.kind === 'wander') { bx = task.x; bz = task.z; }
    [bx, bz] = this.clampBody(bx, bz);
    this.walkTarget = { x: bx, z: bz, faceX: task.x, faceZ: task.z };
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
    this.task = task;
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
    const d = this.dirt; let best = null, bv = MIN;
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
    if (this.reaction) { this.updateReaction(dt); return; }
    this.timer -= dt; this.stateT = (this.stateT || 0) + dt;

    if (this.mode === 'pause') {
      // stands there, leaning on the mop, idly looking about
      pl.speed = lerp(pl.speed, 0, 1 - Math.exp(-6 * dt));
      mop.down = true; mop.reach = 2.0; mop.lateral = Math.sin(this.t * 0.7) * 0.05;
      pl.look(Math.sin(this.t * 0.31) * 0.5, -0.3 + Math.sin(this.t * 0.23) * 0.12);
      return;
    }
    // random glance at something in the room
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
        mop.down = true; mop.lateral *= 0.9;
        if (this.timer <= 0) this.think();
        break;
      }
      case 'walk': {
        const w = this.walkTarget, dist = Math.hypot(w.x - pl.x, w.z - pl.z);
        const off = this.turnToward(w.x, w.z, dt, this.P('turnSpeed') * modeSpeed);
        const sp = this.P('walkSpeed') * this.speedMul * modeSpeed * Math.max(0, Math.cos(Math.min(off, Math.PI / 2))) * Math.min(1, dist / 0.8 + 0.25);
        this.walk(dt, sp);
        // mop carried, swinging a little; sloppy Gaz drags it along the floor
        const drag = this.task?.kind === 'dirt' && dist < 2.5 && Math.random() < 0.6;
        mop.down = drag; mop.reach = 2.1; mop.lateral = Math.sin(pl.bobPhase) * 0.06;
        // head leads the turn, eyes on where he's going
        pl.look(Math.max(-0.8, Math.min(0.8, angDiff(pl.yaw, Math.atan2(w.faceX - pl.x, w.faceZ - pl.z)) * 0.6)), -0.3);
        if (dist < 0.35 || this.timer <= 0) this.arrive();
        break;
      }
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

  arrive() {
    const t = this.task, pl = this.player;
    pl.lookPoint = null;
    if (!t || t.kind === 'wander') return this.set('think', rnd(0.4, 1.2));
    if (t.kind === 'push') { this.set('push', 14); this.pushLost = 0; return; }
    if (t.big && !t.goBack && Math.random() < this.cfg.player.stareAtBigMessChance) {
      this.set('stare', rnd(1.2, 2.4));
      this.hooks.onStare?.(t);
      return;
    }
    this.startMop();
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
      if (tooLong && left > 0.004) this.ignore.push({ x: this.patch.x, z: this.patch.z, until: this.t + rnd(8, 20) });   // "that'll do" — comes back later
      this.lastPatch = { x: this.patch.x, z: this.patch.z };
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
    if (this.state === 'walk' && pl.rideK < 0.5) strength *= 0.35;           // dragging it along
    if (moved > 0.002 || Math.random() < 0.3) this.dirt.mop(a.x, a.z, b.x, b.z, radius, strength, widthAngle);
    this.areaMopped += moved * radius * 2;
    const hit = this.props.push(b.x, b.z, pl.headVel.x, pl.headVel.z, radius);
    if (hit && Math.random() < 0.05) this.hooks.sfx?.('thunk');
    return { moved, dir };
  }
}
