// Gift effects. Team Chaos wrecks the pool, Team Gaz helps him clean it.
// Each effect is a little self-contained scene: it builds what it needs, paints mess (credited to the sender),
// and can change how Gaz works (speed, scrubber strength, ride-on) through "mods" while it runs.
// Effects stack: any number can run at once; their mods multiply.
import * as THREE from 'three';
import { toon, flat, canvasTexture } from './toon.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ little models
function makeGull() {
  const g = new THREE.Group();
  const white = toon({ color: 0xffffff, emissive: 0x3a3a40 }), grey = toon(0xaab3bc), dark = toon(0x2a2f36), orange = toon(0xffa21a);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), white); body.scale.set(0.26, 0.22, 0.5); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), white); head.position.set(0, 0.12, 0.42); g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 8), orange); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.1, 0.62); g.add(beak);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), dark); eye.position.set(sx * 0.1, 0.18, 0.52); g.add(eye);
  }
  const wings = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * 0.18, 0.06, 0.02);
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.34), grey); w.position.x = sx * 0.42; pivot.add(w);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.3), dark); tip.position.x = sx * 0.88; pivot.add(tip);
    g.add(pivot); wings.push(pivot);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 4), grey); tail.rotation.x = -Math.PI / 2; tail.position.z = -0.52; g.add(tail);
  g.scale.setScalar(1.3);
  return { group: g, wings };
}

function makeBucket() {
  const g = new THREE.Group();
  const side = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.8, 20, 1, true), toon({ color: 0x3b7dd8, side: THREE.DoubleSide }));
  g.add(side);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), toon(0x2c5fa8)); bottom.rotation.x = Math.PI / 2; bottom.position.y = -0.4; g.add(bottom);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 8, 28), toon(0xd9dee4)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.4; g.add(rim);
  const slime = new THREE.Mesh(new THREE.CircleGeometry(0.52, 20), toon({ color: 0x7be33d, emissive: 0x1d4a0a })); slime.rotation.x = -Math.PI / 2; slime.position.y = 0.32; g.add(slime);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.025, 6, 20, Math.PI), toon(0xd9dee4)); handle.position.y = 0.4; g.add(handle);
  return { group: g, slime };
}

function makeCannon() {
  const g = new THREE.Group();
  const wood = toon(0x8a5a2b), iron = toon(0x2b2f35), gold = toon(0xd9a62e);
  const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 1.0), wood); carriage.position.y = 0.35; g.add(carriage);
  for (const sx of [-1, 1]) for (const sz of [-0.32, 0.32]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 14), wood); w.rotation.z = Math.PI / 2; w.position.set(sx * 0.4, 0.22, sz); g.add(w);
  }
  const barrelPivot = new THREE.Group(); barrelPivot.position.set(0, 0.6, 0); g.add(barrelPivot);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.24, 1.3, 16), iron); barrel.rotation.x = Math.PI / 2; barrel.position.z = 0.35; barrelPivot.add(barrel);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.03, 6, 16), gold); band.position.z = 0.95; barrelPivot.add(band);
  barrelPivot.rotation.x = -0.55;
  return { group: g, barrel: barrelPivot };
}

function makeDuck(size = 1, color = 0xffd21a) {
  const g = new THREE.Group();
  const y = toon(color), o = toon(0xff8a1a), k = toon(0x1b1b1f), w = toon({ color: 0xffffff, emissive: 0x404040, outline: false });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), y); body.scale.set(0.95, 0.72, 1.2); body.position.y = 0.72; g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.6, 10), y); tail.position.set(0, 1.05, -1.05); tail.rotation.x = -0.9; g.add(tail);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 14), y); head.position.set(0, 1.75, 0.55); g.add(head);
  const beak = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), o); beak.scale.set(0.42, 0.14, 0.38); beak.position.set(0, 1.62, 1.12); g.add(beak);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), k); eye.position.set(sx * 0.3, 1.95, 1.0); g.add(eye);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), w); hl.position.set(sx * 0.3 + 0.03, 2.0, 1.1); g.add(hl);
    const wing = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), y); wing.scale.set(0.18, 0.4, 0.7); wing.position.set(sx * 0.9, 0.85, -0.05); wing.rotation.z = sx * 0.25; g.add(wing);
  }
  g.scale.setScalar(size);
  g.traverse((c) => { if (c.isMesh) c.castShadow = true; });
  return g;
}

function blob(color, r = 0.1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), toon({ color, outline: false }));
  return m;
}

// ------------------------------------------------------------------ the manager
export class Effects {
  constructor({ scene, player, agent, sfx, fx, hooks, getGifts }) {
    Object.assign(this, { scene, player, agent, sfx, fx, hooks, getGifts });
    this.active = [];
    this.weights = new Map();      // sender → how much mess they painted since the last measure
    this.likes = 0;
    this.ducklings = [];
    this.t = 0;
  }
  setWorld(world, dirt, props) {
    this.clear();
    Object.assign(this, { world, dirt, props });
    this.baseLights = world.lights.children.map((l) => l.intensity);
    this.baseBg = this.scene.background?.isColor ? this.scene.background.clone() : null;
    this.baseFog = this.scene.fog ? this.scene.fog.color.clone() : null;
    for (const d of this.ducklings) { d.x = this.player.x + rnd(-1, 1); d.z = this.player.z - 1.5; }
  }
  cfg(name) { return this.getGifts()?.effects?.[name] || {}; }
  clear() {
    for (const e of this.active) e.dispose?.();
    this.active = [];
    if (this.world) this.applyMods({});
  }

  // ---------------------------------------------------------------- helpers effects use
  get floorY() { return this.world.floorY; }
  add(obj) { this.scene.add(obj); return obj; }
  remove(...objs) { for (const o of objs) { if (!o) continue; this.scene.remove(o); o.traverse?.((c) => { if (c.isMesh) c.geometry.dispose(); }); } }
  // paint mess, credited to whoever sent it
  paint(ev, type, x, z, scale) {
    const r = this.dirt.paint(type, x, z, scale);
    this.hooks.mess?.(ev, r.x, r.z, scale);
    this.weights.set(ev.user, (this.weights.get(ev.user) || 0) + scale * scale);
    this.owners ||= new Map(); this.owners.set(ev.user, ev);
    return r;
  }
  credited(ev, w = 1) { this.weights.set(ev.user, (this.weights.get(ev.user) || 0) + w); this.owners ||= new Map(); this.owners.set(ev.user, ev); }
  takeWeights() { const w = this.weights; this.weights = new Map(); return { weights: w, owners: this.owners || new Map() }; }
  // a spot in front of Gaz, preferring floor he's already cleaned (so the damage shows)
  spot({ min = 2, max = 7, margin = 0.9, clean = true } = {}) {
    const d = this.dirt, pl = this.player, [fx, fz] = pl.forward;
    let best = null, bs = -1;
    for (let j = 0; j < d.gh; j++) for (let i = 0; i < d.gw; i++) {
      const [x, z] = d.cellCentre(i, j);
      const dx = x - pl.x, dz = z - pl.z, dist = Math.hypot(dx, dz);
      if (dist < min || dist > max) continue;
      const facing = (dx * fx + dz * fz) / dist;
      if (facing < 0.35) continue;
      if (!this.world.walkable(x, z, margin * 0.5)) continue;
      const s = (clean ? Math.pow(1.05 - d.grid[j * d.gw + i], 2) : 1) * (0.5 + facing) * rnd(0.5, 1.5);
      if (s > bs) { bs = s; best = [x, z]; }
    }
    if (!best) best = d.clampPoint(pl.x + fx * rnd(min, max) * 0.7, pl.z + fz * rnd(min, max) * 0.7, margin);
    return d.clampPoint(best[0], best[1], margin);
  }
  focus(x, z, y) { return { x, z, y: y ?? this.floorY(x, z) }; }
  inPool(x, z) { const p = this.world.pool; return x > p.x0 + 0.2 && x < p.x1 - 0.2 && z > p.z0 + 0.2 && z < p.z1 - 0.2; }
  label(ev, x, z) { this.hooks.label?.(ev, x, z); }

  // ---------------------------------------------------------------- start / update
  start(ev) {
    const make = EFFECTS[ev.effect] || EFFECTS.footprints;
    const e = make(this, ev);
    e.ev = ev; e.t = 0;
    this.active.push(e);
    return e;
  }
  addLikes(n) {
    const L = this.getGifts()?.likes || { perMeter: 300 };
    this.likes += n;
    if (this.likes >= L.perMeter) { this.likes -= L.perMeter; return true; }
    return false;
  }

  update(dt) {
    this.t += dt;
    for (let i = this.active.length - 1; i >= 0; i--) {
      const e = this.active[i];
      e.t += dt;
      if (e.update(dt, e.t) === false) { e.dispose?.(); this.active.splice(i, 1); }
    }
    // combine every running effect's mods
    const m = { speed: 1, mop: 1, size: 1, glow: 0, ride: 0, fov: 0, light: 1, dark: 0, shake: 0, wet: 1 };
    for (const e of this.active) {
      const x = e.mods; if (!x) continue;
      if (x.speed) m.speed *= x.speed;
      if (x.mop) m.mop *= x.mop;
      if (x.size) m.size = Math.max(m.size, x.size);
      if (x.glow) m.glow = 1;
      if (x.ride) m.ride = 1;
      if (x.fov) m.fov = Math.max(m.fov, x.fov);
      if (x.light != null) m.light *= x.light;
      if (x.dark) m.dark = Math.max(m.dark, x.dark);
      if (x.shake) m.shake = Math.max(m.shake, x.shake);
      if (x.wet) m.wet *= x.wet;
    }
    this.applyMods(m);
    this.updateDucklings(dt);
  }
  applyMods(m) {
    const a = this.agent, pl = this.player;
    a.speedMul = Math.min(2.2, m.speed ?? 1) * (m.wet ?? 1) * (a.focusMul || 1);   // focusMul: the last-2% hurry (hype.js)     // stacked boosts are capped so he doesn't go silly
    a.mopMul = Math.min(3, m.mop ?? 1);
    a.sizeMul = m.size ?? 1;
    pl.glow = m.glow || 0;
    pl.ride = m.ride || 0;
    pl.mop.scale = m.ride ? 1 : Math.min(1.5, m.size ?? 1);
    pl.fovKick = m.fov || 0;
    pl.envShake = m.shake || 0;
    const light = m.light ?? 1, dark = m.dark || 0;
    if (this.baseLights) this.world.lights.children.forEach((l, i) => { l.intensity = this.baseLights[i] * light; });
    const night = new THREE.Color(0x1d2330);
    if (this.baseBg && this.scene.background?.isColor) this.scene.background.copy(this.baseBg).lerp(night, dark);
    if (this.baseFog && this.scene.fog) this.scene.fog.color.copy(this.baseFog).lerp(night, dark);
  }
  // how much of Gaz's cleaning right now is thanks to each Team Gaz sender (for credit)
  cleanShares() {
    const out = new Map();
    for (const e of this.active) if (e.share && e.ev) out.set(e.ev.user, { share: e.share, ev: e.ev });
    return out;
  }

  // ---------------------------------------------------------------- follows: ducklings waddling after Gaz
  addDuckling(ev) {
    const F = this.getGifts()?.follows || { ducklings: true, max: 10 };
    if (F.ducklings === false) return null;
    if (this.ducklings.length >= (F.max || 10)) { const old = this.ducklings.shift(); this.remove(old.mesh); }
    const mesh = makeDuck(0.17, pick([0xffd21a, 0xffe36b, 0xffc21a]));
    const lead = this.ducklings[this.ducklings.length - 1];
    const d = { mesh, x: (lead?.x ?? this.player.x) + rnd(-0.5, 0.5), z: (lead?.z ?? this.player.z) - 0.8, yaw: 0, ph: rnd(0, 6), name: ev.nickname };
    this.add(mesh);
    this.ducklings.push(d);
    this.label(ev, d.x, d.z);
    this.sfx.play('squeak');
    return d;
  }
  updateDucklings(dt) {
    let lx = this.player.x, lz = this.player.z, gap = 1.1;
    for (const d of this.ducklings) {
      const dx = lx - d.x, dz = lz - d.z, dist = Math.hypot(dx, dz);
      if (dist > gap) { const sp = Math.min(3.2, (dist - gap) * 2.2); d.x += dx / dist * sp * dt; d.z += dz / dist * sp * dt; d.moving = sp > 0.15; } else d.moving = false;
      if (dist > 0.01) d.yaw = Math.atan2(dx, dz);
      [d.x, d.z] = this.dirt.clampPoint(d.x, d.z, 0.25);
      d.ph += dt * (d.moving ? 12 : 3);
      d.mesh.position.set(d.x, this.floorY(d.x, d.z) + Math.abs(Math.sin(d.ph)) * 0.03, d.z);
      d.mesh.rotation.set(0, d.yaw, Math.sin(d.ph) * (d.moving ? 0.18 : 0.04));
      lx = d.x; lz = d.z; gap = 0.6;
    }
  }
}

// ------------------------------------------------------------------ the effects
// Each returns { update(dt, t) → false when finished, dispose(), mods?, share?, focus?, lead?, fp?, hold? }
const EFFECTS = {
  // ================================================================ TEAM CHAOS · small
  footprints(E, ev) {
    const [sx, sz] = E.spot({ min: 1.5, max: 5 });
    const pl = E.player;
    // a muddy walker strolls across the bit he just cleaned
    let ang = Math.atan2(pl.right[1], pl.right[0]) + rnd(-0.4, 0.4) + (Math.random() < 0.5 ? Math.PI : 0);
    let x = sx - Math.cos(ang) * 2.5, z = sz - Math.sin(ang) * 2.5;
    const steps = Math.round(rnd(12, 18) * ev.power);
    let n = 0, next = 0;
    E.label(ev, sx, sz);
    const focus = E.focus(sx, sz);
    return {
      focus,
      update(dt, t) {
        if (t < next) return true;
        next = t + 0.24;
        ang += rnd(-0.15, 0.15);
        x += Math.cos(ang) * 0.5; z += Math.sin(ang) * 0.5;
        const p = E.world.pool;
        if (x < p.x0 + 0.4 || x > p.x1 - 0.4) ang = Math.PI - ang;
        if (z < p.z0 + 0.4 || z > p.z1 - 0.4) ang = -ang;
        E.dirt.printAt(x, z, ang, n % 2 ? 1 : -1);
        E.credited(ev, 0.06);
        focus.x = x; focus.z = z;
        if (n % 2 === 0) E.sfx.play('step');
        return ++n < steps;
      },
    };
  },

  crumbs_cans(E, ev) {
    const [x, z] = E.spot({ min: 2, max: 5 });
    E.paint(ev, 'crumbs', x, z, rnd(0.9, 1.2) * ev.power);
    const n = Math.min(4, Math.round(1 + ev.power));
    for (let i = 0; i < n; i++) {
      const [ox, oz] = E.dirt.clampPoint(x + rnd(-1.2, 1.2), z + rnd(-1.2, 1.2), 0.6);
      E.hooks.spawnObject(ev, pick(['can', 'can', 'duck', 'boot']), ox, oz);
    }
    E.label(ev, x, z);
    E.sfx.play('pop');
    let t0 = 0;
    return { focus: E.focus(x, z), update(dt) { return (t0 += dt) < 1; } };
  },

  // ================================================================ TEAM CHAOS · medium
  seagulls(E, ev) {
    const pl = E.player, [cx, cz] = E.spot({ min: 2.2, max: 4.5, clean: true });
    const [rx, rz] = pl.right, a = rnd(-0.5, 0.5);
    const dir = v3(rx * Math.cos(a) - rz * Math.sin(a), 0, rx * Math.sin(a) + rz * Math.cos(a)).multiplyScalar(Math.random() < 0.5 ? 1 : -1);
    const n = Math.round(3 + ev.power * 1.5), gulls = [], bombs = [];
    const deck = 0;
    for (let i = 0; i < n; i++) {
      const g = makeGull();
      const off = v3(-dir.z, 0, dir.x).multiplyScalar(rnd(-2.2, 2.2));
      const start = v3(cx, deck + rnd(2.6, 3.8), cz).addScaledVector(dir, -11 - i * 1.4).add(off);
      g.group.position.copy(start);
      E.add(g.group);
      const drops = Array.from({ length: Math.round(rnd(2, 3) * Math.min(1.6, ev.power)) }, () => rnd(-3.2, 3.2));
      gulls.push({ ...g, start, ph: rnd(0, 6), drops, speed: rnd(6.5, 8) });
    }
    E.sfx.play('squawk');
    // Gaz's eyes follow the lead gull across the sky
    const focus = { x: cx, y: deck + 2.5, z: cz };
    let labelled = false;
    return {
      focus, lead: 'glance',
      update(dt, t) {
        let alive = false;
        const lead = gulls[0].group.position;
        if (gulls[0].group.visible) { focus.x += (lead.x - focus.x) * Math.min(1, dt * 3); focus.y += (lead.y - focus.y) * Math.min(1, dt * 3); focus.z += (lead.z - focus.z) * Math.min(1, dt * 3); }
        for (const g of gulls) {
          const travelled = t * g.speed;
          const pos = g.start.clone().addScaledVector(dir, travelled);
          pos.y += Math.sin(t * 2 + g.ph) * 0.2;
          g.group.position.copy(pos);
          g.group.lookAt(pos.clone().add(dir));
          for (const [k, w] of g.wings.entries()) w.rotation.z = (k ? -1 : 1) * Math.sin(t * 13 + g.ph) * 0.6;
          // along-track distance from the target point: drop when overhead
          const along = (pos.x - cx) * dir.x + (pos.z - cz) * dir.z;
          for (let i = g.drops.length - 1; i >= 0; i--) if (along > g.drops[i]) {
            g.drops.splice(i, 1);
            const b = blob(0xf4f4ee, 0.08); b.position.copy(pos); E.add(b);
            bombs.push({ mesh: b, vy: 0, vx: dir.x * g.speed * 0.4, vz: dir.z * g.speed * 0.4 });
          }
          if (travelled < 26) alive = true;
          else g.group.visible = false;
        }
        for (let i = bombs.length - 1; i >= 0; i--) {
          const b = bombs[i], p = b.mesh.position;
          b.vy -= 14 * dt; p.y += b.vy * dt; p.x += b.vx * dt; p.z += b.vz * dt;
          const fy = E.inPool(p.x, p.z) ? E.floorY(p.x, p.z) : 0;
          if (p.y <= fy) {
            if (E.inPool(p.x, p.z)) {
              E.paint(ev, 'splat', p.x, p.z, rnd(0.6, 0.9));
              if (!labelled) { E.label(ev, p.x, p.z); labelled = true; }
              E.sfx.play('splat');
              E.fx.bubbles.emit(p.x, fy + 0.05, p.z, 3, 0.3);
            }
            E.remove(b.mesh); bombs.splice(i, 1);
          }
        }
        if (Math.floor((t - dt) / 1.4) !== Math.floor(t / 1.4) && alive) E.sfx.play('squawk');
        return alive || bombs.length > 0;
      },
      dispose() { for (const g of gulls) E.remove(g.group); for (const b of bombs) E.remove(b.mesh); },
    };
  },

  slime_bucket(E, ev) {
    const [x, z] = E.spot({ min: 2.5, max: 5.5 });
    const fy = E.floorY(x, z), b = makeBucket();
    b.group.position.set(x, fy + 4.5, z); b.group.scale.setScalar(0.01);
    b.group.rotation.y = rnd(0, 6);
    E.add(b.group);
    const drops = []; let splashed = false;
    E.sfx.play('pop');
    const focus = E.focus(x, z, fy + 2.4);
    return {
      focus, lead: 'glance',
      update(dt, t) {
        const g = b.group;
        if (t < 0.35) g.scale.setScalar(smooth(t / 0.35) * 1.3);
        if (t < 0.9) g.position.y = fy + 4.5 - smooth((t - 0.35) / 0.55) * 1.6;
        focus.y = t < 1.2 ? g.position.y - 0.4 : Math.max(fy, focus.y - dt * 3);
        if (t > 0.8 && t < 1.4) g.rotation.z = smooth((t - 0.8) / 0.6) * 2.3;
        if (t > 1.0 && t < 1.9) {
          b.slime.visible = t < 1.6;
          for (let i = 0; i < 3; i++) {
            const d = blob(i % 2 ? 0x7be33d : 0x9ff25a, rnd(0.07, 0.14));
            d.position.set(x + rnd(-0.25, 0.25), fy + 2.6, z + rnd(-0.25, 0.25)); E.add(d);
            drops.push({ mesh: d, vy: rnd(-1, 0), vx: rnd(-0.6, 0.6), vz: rnd(-0.6, 0.6) });
          }
        }
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i], p = d.mesh.position;
          d.vy -= 16 * dt; p.y += d.vy * dt; p.x += d.vx * dt; p.z += d.vz * dt;
          if (p.y <= fy) {
            if (!splashed) {
              splashed = true;
              E.paint(ev, 'slime', x, z, 1.5 * ev.power);
              for (let k = 0; k < 3; k++) E.paint(ev, 'slime', x + rnd(-1.4, 1.4), z + rnd(-1.4, 1.4), rnd(0.5, 0.8));
              E.label(ev, x, z);
              E.sfx.play('splash');
            }
            E.fx.bubbles.emit(p.x, fy + 0.05, p.z, 1, 0.4);
            E.remove(d.mesh); drops.splice(i, 1);
          }
        }
        if (t > 2.2) { const k = 1 - smooth((t - 2.2) / 0.5); g.scale.setScalar(Math.max(0.01, k * 1.3)); g.position.y += dt * 2; }
        return t < 2.8 || drops.length > 0;
      },
      dispose() { E.remove(b.group); for (const d of drops) E.remove(d.mesh); },
    };
  },

  soggy_mop(E, ev) {
    const C = E.cfg('soggy_mop'), secs = (C.seconds || 20) * (0.8 + ev.power * 0.2);
    const pl = E.player, drips = [];
    let smearT = 0, dripT = 0;
    E.label(ev, pl.head.x, pl.head.z);
    E.sfx.play('squelch');
    return {
      focus: pl.head, mods: { mop: C.strength || 0.4 },
      update(dt, t) {
        // brown water drips off the machine, and it smears muck about instead of cleaning it
        if ((dripT -= dt) <= 0 && t < secs) {
          dripT = 0.08;
          const d = blob(0x6b4a1f, 0.035); d.position.set(pl.head.x + rnd(-0.4, 0.4), pl.head.y + 0.3, pl.head.z + rnd(-0.4, 0.4)); E.add(d);
          drips.push({ mesh: d, vy: 0 });
        }
        for (let i = drips.length - 1; i >= 0; i--) {
          const d = drips[i]; d.vy -= 12 * dt; d.mesh.position.y += d.vy * dt;
          if (d.mesh.position.y < E.floorY(d.mesh.position.x, d.mesh.position.z)) { E.remove(d.mesh); drips.splice(i, 1); }
        }
        if ((smearT -= dt) <= 0 && t < secs && pl.mop.down) {
          smearT = rnd(0.5, 0.9);
          const v = pl.headVel, sp = Math.hypot(v.x, v.z);
          if (sp > 0.2) E.paint(ev, 'mud', pl.head.x - v.x / sp * 0.6, pl.head.z - v.z / sp * 0.6, rnd(0.25, 0.4));
        }
        if (t >= secs) this.mods = null;
        return t < secs || drips.length > 0;
      },
      dispose() { for (const d of drips) E.remove(d.mesh); },
    };
  },

  // ================================================================ TEAM CHAOS · big
  sewage(E, ev) {
    const pl = E.player, p = E.world.pool;
    // prefer the deep end, but somewhere Gaz can see
    let [x, z] = E.spot({ min: 3, max: 9, margin: 1.5 });
    if (Math.random() < 0.6) z = Math.max(z, (p.z0 + p.z1) / 2 + rnd(0, 3));
    [x, z] = E.dirt.clampPoint(x, z, 1.5);
    const fy = E.floorY(x, z);
    const grate = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.35, 20), toon({ color: 0x2b2f35, polygonOffset: true, polygonOffsetFactor: -6 }));
    disc.rotation.x = -Math.PI / 2; grate.add(disc);
    for (let i = -2; i <= 2; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.03, 0.05), toon(0x8e979f)); bar.position.set(0, 0.02, i * 0.11); grate.add(bar); }
    grate.position.set(x, fy + 0.02, z); E.add(grate);
    const pud = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshToonMaterial({ color: 0x6a5220, transparent: true, opacity: 0.0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8 }));
    pud.material.userData.outlineParameters = { visible: false };
    pud.rotation.x = -Math.PI / 2; pud.position.set(x, fy + 0.03, z); E.add(pud);
    const dur = 7.5 * (0.8 + ev.power * 0.2);
    let next = 0, gurg = 0;
    E.label(ev, x, z);
    E.sfx.play('gurgle');
    return {
      focus: E.focus(x, z),
      update(dt, t) {
        const r = 0.4 + 3.2 * Math.pow(Math.min(1, t / dur), 0.6);
        pud.scale.setScalar(r);
        pud.material.opacity = t < dur ? 0.55 : Math.max(0, 0.55 - (t - dur));
        if (t < dur && (next -= dt) <= 0) {
          next = 0.18;
          const a = rnd(0, 7), d = Math.sqrt(Math.random()) * r * 0.85;
          E.paint(ev, 'sewage', x + Math.cos(a) * d, z + Math.sin(a) * d, rnd(0.55, 0.95));
          if (Math.random() < 0.5) E.fx.bubbles.emit(x + Math.cos(a) * d, fy + 0.05, z + Math.sin(a) * d, 2, 0.3);
        }
        if ((gurg -= dt) <= 0 && t < dur) { gurg = 0.9; E.sfx.play('gurgle'); }
        if (t > dur + 0.6) grate.scale.setScalar(Math.max(0.01, 1 - (t - dur - 0.6) * 2));
        return t < dur + 1.1;
      },
      dispose() { E.remove(grate, pud); },
    };
  },

  mud_cannon(E, ev) {
    const p = E.world.pool, [sx, sz] = E.spot({ min: 2.5, max: 7, margin: 1 });
    // the cannon sits on the deck straight ahead of Gaz, past the mess, firing back towards him
    const pl = E.player, c = makeCannon();
    let dx = sx - pl.x, dz = sz - pl.z; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
    let k = 0; while (k < 40 && sx + dx * k > p.x0 && sx + dx * k < p.x1 && sz + dz * k > p.z0 && sz + dz * k < p.z1) k += 0.25;
    const cx = sx + dx * (k + 1.3), cz = sz + dz * (k + 1.3);
    c.group.position.set(cx, 0, cz);
    c.group.rotation.y = Math.atan2(sx - cx, sz - cz);
    c.group.scale.setScalar(0.01);
    E.add(c.group);
    const n = Math.round(6 + 3 * ev.power), balls = [];
    let fired = 0, next = 0.6, labelled = false;
    const muzzle = () => c.barrel.localToWorld(v3(0, 0, 1.0));
    return {
      focus: E.focus(sx, sz),
      update(dt, t) {
        c.group.scale.setScalar(t < 0.4 ? smooth(t / 0.4) * 1.8 : fired >= n && t > next + 1 ? Math.max(0.01, 1.8 - (t - next - 1) * 4) : 1.8);
        c.group.updateMatrixWorld(true);
        c.barrel.position.z = Math.max(0, c.barrel.position.z - dt * 1.5);
        if (fired < n && t > next) {
          next = t + rnd(0.28, 0.45); fired++;
          const from = muzzle();
          const tx = clamp(sx + rnd(-2.2, 2.2), p.x0 + 0.6, p.x1 - 0.6), tz = clamp(sz + rnd(-2.2, 2.2), p.z0 + 0.6, p.z1 - 0.6);
          const m = blob(0x6e4a29, 0.16); m.position.copy(from); E.add(m);
          balls.push({ mesh: m, from, to: v3(tx, E.floorY(tx, tz), tz), t: 0, dur: rnd(0.7, 0.95) });
          c.barrel.position.z = -0.18;
          E.sfx.play('boom');
          E.fx.bubbles.emit(from.x, from.y, from.z, 3, 0.3);
        }
        for (let i = balls.length - 1; i >= 0; i--) {
          const b = balls[i]; b.t += dt;
          const k = Math.min(1, b.t / b.dur);
          b.mesh.position.lerpVectors(b.from, b.to, k);
          b.mesh.position.y += Math.sin(k * Math.PI) * 2.4;
          if (k >= 1) {
            E.paint(ev, 'mud', b.to.x, b.to.z, rnd(0.7, 1.05));
            if (!labelled) { E.label(ev, b.to.x, b.to.z); labelled = true; }
            E.sfx.play('splat');
            E.fx.bubbles.emit(b.to.x, b.to.y + 0.05, b.to.z, 4, 0.4);
            E.remove(b.mesh); balls.splice(i, 1);
          }
        }
        return fired < n || balls.length > 0 || t < next + 1.4;
      },
      dispose() { E.remove(c.group); for (const b of balls) E.remove(b.mesh); },
    };
  },

  slip(E, ev) {
    const pl = E.player;
    // a slick of slime right under his feet: down he goes
    const [x, z] = E.dirt.clampPoint(pl.x + pl.forward[0] * 0.6, pl.z + pl.forward[1] * 0.6, 0.6);
    E.paint(ev, 'slime', x, z, 0.9);
    E.paint(ev, 'drink', pl.head.x, pl.head.z, 0.7);
    E.label(ev, x, z);
    E.sfx.play('whiff');
    let thud = false;
    return {
      fp: ['tumble'], focus: E.focus(x, z),
      update(dt, t) {
        if (!thud && t > 0.4) { thud = true; E.sfx.play('thunk'); E.sfx.play('splash'); E.fx.bubbles.emit(pl.x, E.floorY(pl.x, pl.z) + 0.1, pl.z, 8, 0.6); }
        this.mods = t < 0.5 ? { shake: 0.03 } : null;
        return t < 4;
      },
    };
  },

  flicker(E, ev) {
    const C = E.cfg('flicker'), secs = (C.seconds || 6) * (0.8 + ev.power * 0.2);
    let next = 0, dark = false, sneaks = Math.round(4 * ev.power), labelled = false;
    E.sfx.play('buzz');
    const mods = { light: 1 };
    return {
      lead: 'look_up', mods,
      update(dt, t) {
        if ((next -= dt) <= 0) {
          dark = !dark && Math.random() < 0.7;
          next = dark ? rnd(0.12, 0.55) : rnd(0.05, 0.4);
          E.sfx.play('buzz');
          // something sneaks in while the lights are out
          if (dark && sneaks > 0) {
            sneaks--;
            const [x, z] = E.spot({ min: 1.5, max: 7 });
            E.paint(ev, pick(['mud', 'drink', 'slime', 'crumbs']), x, z, rnd(0.7, 1.1));
            if (!labelled) { E.label(ev, x, z); labelled = true; }
          }
        }
        mods.light = t < secs ? (dark ? 0.08 : 0.9 + Math.random() * 0.3) : 1;
        return t < secs;
      },
    };
  },

  // ================================================================ TEAM CHAOS · huge
  storm(E, ev) {
    const C = E.cfg('storm'), secs = (C.seconds || 14) * (0.85 + ev.power * 0.15);
    const pl = E.player, N = 1600, box = [26, 16, 26];
    const pos = new Float32Array(N * 6), seeds = [];
    const wind = v3(rnd(-1, 1), 0, rnd(-1, 1)).normalize().multiplyScalar(rnd(3, 5));
    for (let i = 0; i < N; i++) seeds.push([rnd(-box[0] / 2, box[0] / 2), rnd(-4, box[1]), rnd(-box[2] / 2, box[2] / 2), rnd(14, 20)]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({ color: 0xc8d6ee, transparent: true, opacity: 0, depthWrite: false });
    const rain = new THREE.LineSegments(geo, mat); rain.frustumCulled = false; E.add(rain);
    let bolt = rnd(0.8, 1.6), flash = 0, gust = 1, paintT = 0.5, rainT = 0, labelled = false;
    const mods = { light: 0.5, dark: 0.7, shake: 0, speed: 0.85 };
    // debris crashes through the roof
    for (let i = 0; i < Math.round(1 + ev.power); i++) {
      const [x, z] = E.spot({ min: 2, max: 8, clean: false });
      E.hooks.spawnObject(ev, pick(['cone', 'boot', 'can']), x, z);
    }
    E.sfx.play('thunder');
    return {
      lead: 'look_up', mods,
      update(dt, t) {
        const fade = Math.min(1, t / 1.5, (secs - t) / 1.5);
        const live = Math.max(0, fade);
        mat.opacity = 0.55 * live;
        const c = pl.camera.position;
        const slant = wind.clone().multiplyScalar(0.05);
        for (let i = 0; i < N; i++) {
          const s = seeds[i];
          s[1] -= s[3] * dt; s[0] += wind.x * dt; s[2] += wind.z * dt;
          if (s[1] < -4) { s[1] += box[1] + 4; s[0] = rnd(-box[0] / 2, box[0] / 2); s[2] = rnd(-box[2] / 2, box[2] / 2); }
          if (s[0] > box[0] / 2) s[0] -= box[0]; if (s[0] < -box[0] / 2) s[0] += box[0];
          if (s[2] > box[2] / 2) s[2] -= box[2]; if (s[2] < -box[2] / 2) s[2] += box[2];
          const x = c.x + s[0], y = c.y + s[1] - 3, z = c.z + s[2];
          pos.set([x, y, z, x - slant.x, y + 0.55, z - slant.z], i * 6);
        }
        geo.attributes.position.needsUpdate = true;
        // lightning
        if ((bolt -= dt) <= 0 && t < secs - 1) { bolt = rnd(1.8, 3.6); flash = 1; E.hooks.flash?.(0.9); setTimeout(() => E.sfx.play('thunder'), 250); }
        flash = Math.max(0, flash - dt * 5);
        mods.light = (0.5 + 1.6 * flash) * live + (1 - live);
        mods.dark = 0.7 * live * (1 - flash * 0.6);
        // wind gusts shove the rubbish about and rattle Gaz
        if ((gust -= dt) <= 0) {
          gust = rnd(1.2, 2.2);
          for (const o of E.props.loose()) { o.vx += wind.x * rnd(0.3, 0.6); o.vz += wind.z * rnd(0.3, 0.6); }
          mods.shake = 0.025;
          E.sfx.play('whoosh');
        } else mods.shake *= 0.9;
        // leaves and weed blown all over the clean floor; the floor goes shiny wet
        if ((paintT -= dt) <= 0 && t < secs - 1) {
          paintT = rnd(0.35, 0.6) / ev.power;
          const [x, z] = E.spot({ min: 1.5, max: 9 });
          E.paint(ev, Math.random() < 0.6 ? 'leaves' : 'seaweed', x, z, rnd(0.6, 1.0));
          if (!labelled) { E.label(ev, x, z); labelled = true; }
          const wg = E.dirt.wg; wg.strokeStyle = 'rgba(225,240,255,0.08)'; wg.lineWidth = rnd(10, 30); wg.beginPath();
          wg.moveTo(rnd(0, E.dirt.wetCanvas.width), rnd(0, E.dirt.wetCanvas.height)); wg.lineTo(rnd(0, E.dirt.wetCanvas.width), rnd(0, E.dirt.wetCanvas.height)); wg.stroke();
          E.dirt.wetActive = 3; E.dirt.dirty = true;
        }
        if ((rainT -= dt) <= 0) { rainT = 0.45; E.sfx.play('rain'); }
        if (t > secs) { this.mods = null; return false; }
        return true;
      },
      dispose() { E.remove(rain); },
    };
  },

  green_refill(E, ev) {
    const C = E.cfg('green_refill'), secs = (C.seconds || 10) * (0.85 + ev.power * 0.15);
    const p = E.world.pool, deep = Math.min(E.floorY(0, p.z1 - 0.5), E.floorY(0, p.z1 - 3));
    const maxLevel = Math.min(1.15, 0.7 + ev.power * 0.2);
    const tex = canvasTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#5aa636'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(190,240,140,.55)'; g.lineWidth = 4;
      for (let i = 0; i < 40; i++) { const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.arc(x, y, 10 + Math.random() * 26, 0.2, 2.2); g.stroke(); }
      g.fillStyle = 'rgba(40,90,20,.35)';
      for (let i = 0; i < 25; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 10, 0, 7); g.fill(); }
    }, { repeat: [3, 6] });
    const mat = new THREE.MeshToonMaterial({ map: tex, color: 0xffffff, emissive: 0x2a5a12, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
    mat.userData.outlineParameters = { visible: false };
    const water = new THREE.Mesh(new THREE.PlaneGeometry(p.W, p.L), mat);
    water.rotation.x = -Math.PI / 2; water.position.set((p.x0 + p.x1) / 2, deep, (p.z0 + p.z1) / 2);
    water.renderOrder = 3;
    E.add(water);
    let level = 0, algae = false, bub = 0;
    E.label(ev, 0, p.z1 - 3);
    E.sfx.play('gush');
    const mods = { wet: 1 };
    return {
      focus: E.focus(0, p.z1 - 3), mods,
      update(dt, t) {
        const rise = 3, drain = 3;
        level = t < rise ? smooth(t / rise) : t < secs - drain ? 1 : 1 - smooth((t - (secs - drain)) / drain);
        water.position.y = deep + 0.02 + level * maxLevel;
        tex.offset.x += dt * 0.03; tex.offset.y += dt * 0.05;
        // wading through it slows him down
        const wy = water.position.y, pl = E.player;
        mods.wet = E.floorY(pl.x, pl.z) < wy - 0.05 ? 0.6 : 1;
        if ((bub -= dt) <= 0) { bub = 0.15; const x = rnd(p.x0 + 1, p.x1 - 1), z = rnd(p.z0 + 1, p.z1 - 1); if (E.floorY(x, z) < wy - 0.1) E.fx.bubbles.emit(x, wy, z, 2, 0.2); }
        if (!algae && t > secs - drain * 0.5) { algae = true; E.dirt.algaeBelow(deep + maxLevel * 0.9); E.credited(ev, 30); E.sfx.play('gurgle'); }
        return t < secs;
      },
      dispose() { E.remove(water); tex.dispose(); },
    };
  },

  giant_duck(E, ev) {
    const C = E.cfg('giant_duck'), secs = (C.seconds || 9) * (0.85 + ev.power * 0.15);
    const [x, z] = E.spot({ min: 3.8, max: 6.5, margin: 2, clean: false });
    const fy = E.floorY(x, z), duck = makeDuck(1.25 + ev.power * 0.15);
    duck.position.set(x, fy + 14, z);
    duck.rotation.y = Math.atan2(E.player.x - x, E.player.z - z) + rnd(-0.5, 0.5);
    E.add(duck);
    let landed = false, squeak = 2;
    const mods = { shake: 0 };
    const focus = { x, y: fy + 9, z };
    E.sfx.play('whoosh');
    return {
      lead: 'glance', focus, mods,
      update(dt, t) {
        const fall = 1.1;
        focus.y += (Math.max(fy + 1.2, duck.position.y + 1.5) - focus.y) * Math.min(1, dt * 6);
        if (t < fall) { duck.position.y = fy + 14 * (1 - (t / fall) ** 2); duck.rotation.z = Math.sin(t * 9) * 0.15; }
        else if (!landed) {
          landed = true;
          duck.position.y = fy;
          // SPLAT: mess sprayed in a ring, rubbish blasted away
          E.paint(ev, 'crumbs', x, z, 1.4);
          E.paint(ev, 'mud', x, z, 1.6);
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2 + rnd(-0.2, 0.2), d = rnd(1.8, 3.2);
            E.paint(ev, pick(['mud', 'slime', 'drink', 'crumbs']), x + Math.cos(a) * d, z + Math.sin(a) * d, rnd(0.55, 0.95));
          }
          for (const o of E.props.loose()) { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz) || 1; if (d < 4.5) { o.vx += dx / d * 5; o.vz += dz / d * 5; } }
          E.label(ev, x, z);
          E.sfx.play('boom'); E.sfx.play('squeak'); E.sfx.play('splash');
          E.fx.bubbles.emit(x, fy + 0.2, z, 40, 2.4);
          E.hooks.flash?.(0.3);
          mods.shake = 0.12;
        }
        if (landed) {
          const lt = t - fall;
          mods.shake *= Math.exp(-dt * 4);
          // squash and wobble back, then sit there bobbing, looking pleased with itself
          const sq = lt < 0.9 ? 1 - 0.4 * Math.exp(-lt * 6) * Math.cos(lt * 18) : 1;
          duck.scale.y = duck.scale.x * sq; duck.scale.z = duck.scale.x * (2 - sq) ** 0.5;
          duck.rotation.z = Math.sin(lt * 2.2) * 0.07;
          if ((squeak -= dt) <= 0 && t < secs - 1.2) { squeak = rnd(1.4, 2.6); E.sfx.play('squeak'); }
          if (t > secs - 1.2) {
            // bounces off out of the pool
            const k = (t - (secs - 1.2)) / 1.2;
            duck.position.y = fy + Math.sin(k * Math.PI * 0.9) * 6 + k * 10;
            duck.position.x += dt * 3; duck.rotation.x = -k * 1.2;
          }
        }
        return t < secs;
      },
      dispose() { E.remove(duck); },
    };
  },

  // ================================================================ TEAM GAZ
  speed_boost(E, ev) {
    const C = ev.params || E.cfg('speed_boost'), secs = (C.seconds || 12) * (0.8 + ev.power * 0.2), sp = C.speed || 1.6;
    const pl = E.player;
    E.sfx.play('zap');
    E.label(ev, pl.head.x, pl.head.z);
    return {
      mods: { speed: sp, fov: 7 }, share: 1 - 1 / sp,
      update(dt, t) {
        if (Math.random() < 0.6) E.fx.sparkles.emit(pl.head.x + rnd(-0.4, 0.4), pl.head.y + 0.15, pl.head.z + rnd(-0.4, 0.4), 1, 0.2);
        return t < secs;
      },
    };
  },

  super_mop(E, ev) {
    const C = E.cfg('super_mop'), secs = (C.seconds || 20) * (0.8 + ev.power * 0.2);
    const pl = E.player;
    E.sfx.play('zap'); E.sfx.play('win');
    E.label(ev, pl.head.x, pl.head.z);
    const mods = { mop: C.strength || 2, size: C.size || 1.4, glow: 1 };
    return {
      mods, share: 1 - 1 / ((C.strength || 2) * (C.size || 1.4)), focus: pl.head,
      update(dt, t) {
        if (Math.random() < 0.5) E.fx.sparkles.emit(pl.head.x + rnd(-0.6, 0.6), pl.head.y + 0.2, pl.head.z + rnd(-0.6, 0.6), 1, 0.3);
        return t < secs;
      },
    };
  },

  auto_bin(E, ev) {
    const C = E.cfg('auto_bin'), want = Math.round((C.objects || 3) * ev.power);
    const pl = E.player;
    const loose = E.props.loose().filter((o) => o.state === 'loose').sort((a, b) => Math.hypot(a.x - pl.x, a.z - pl.z) - Math.hypot(b.x - pl.x, b.z - pl.z));
    const jobs = [];
    for (let i = 0; i < want; i++) jobs.push(loose[i] ? { obj: loose[i] } : { patch: true });
    let i = 0, next = 0.3;
    E.sfx.play('zap');
    E.label(ev, pl.head.x, pl.head.z);
    const effect = {
      share: 0, focus: E.focus(pl.head.x, pl.head.z),
      update(dt, t) {
        effect.share = 0;
        if (i < jobs.length && t > next) {
          next = t + 0.4;
          const j = jobs[i++];
          if (j.obj && j.obj.state === 'loose') {
            E.props.binNow(j.obj);
            E.fx.sparkles.emit(j.obj.x, j.obj.y + 0.3, j.obj.z, 12, 0.6);
            E.hooks.creditObject(ev);
            Object.assign(effect.focus, { x: j.obj.x, z: j.obj.z });
          } else {
            // nothing to bin: magic sparkle-clean a dirty patch near Gaz instead
            const p = E.agent.localDirtiest(pl.x + pl.forward[0] * 2.5, pl.z + pl.forward[1] * 2.5, 4) || E.agent.localDirtiest(pl.x, pl.z, 8);
            if (p) {
              for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; E.dirt.mop(p.x, p.z, p.x + Math.cos(a) * 0.8, p.z + Math.sin(a) * 0.8, 0.85, 5, 0); }
              E.fx.sparkles.emit(p.x, E.floorY(p.x, p.z) + 0.2, p.z, 16, 0.9);
              effect.share = 0.95; effect.cleanBurst = 0.6;
              Object.assign(effect.focus, { x: p.x, z: p.z });
            }
          }
          E.sfx.play('ting');
        }
        if (effect.cleanBurst > 0) { effect.cleanBurst -= dt; effect.share = 0.95; }
        return i < jobs.length || t < next + 0.8;
      },
    };
    return effect;
  },

  ride_on(E, ev) {
    const C = E.cfg('ride_on'), secs = (C.seconds || 15) * (0.8 + ev.power * 0.2);
    const pl = E.player, width = C.width || 2.6;
    let rumble = 0;
    E.sfx.play('engine');
    E.label(ev, pl.x, pl.z);
    const mods = { ride: 1, speed: C.speed || 1.5, size: width / 2 / (E.agent.cfg.player.mopRadius || 0.62) };
    return {
      mods, share: 0.75,
      update(dt, t) {
        if ((rumble -= dt) <= 0) { rumble = 0.6; E.sfx.play('engine'); }
        if (Math.random() < 0.5) E.fx.bubbles.emit(pl.head.x + rnd(-1.2, 1.2), pl.head.y + 0.05, pl.head.z, 1, 0.2);
        if (t > secs) { this.mods = null; return false; }
        return true;
      },
    };
  },

  power_wash(E, ev) {
    const C = E.cfg('power_wash'), secs = (C.seconds || 4) * (0.85 + ev.power * 0.15), R = C.radius || 1.25;
    const pl = E.player, yaw = pl.yaw;
    const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)], [rx, rz] = [-Math.cos(yaw), Math.sin(yaw)];
    const target = { x: pl.head.x, y: 0, z: pl.head.z };
    let prev = null;
    // the jet: a bright beam from a nozzle under his wing to the floor
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x9fd8f5, transparent: true, opacity: 0.55, depthWrite: false });
    beamMat.userData.outlineParameters = { visible: false };
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.12, 1, 10, 1, true), beamMat);
    beam.geometry.translate(0, 0.5, 0);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.32, 10), toon(0xffd21a));
    E.add(beam);
    pl.camera.add(nozzle); nozzle.position.set(0.16, -0.32, -0.55); nozzle.rotation.x = -1.1;
    let sprayT = 0;
    E.sfx.play('spray');
    E.label(ev, target.x, target.z);
    return {
      fp: ['aim'], hold: secs + 0.3, focus: target, share: 0.95,
      update(dt, t) {
        const p = clamp(t / secs, 0, 1);
        // zig-zags across a big area in front of him
        const rows = 4, tri = (u) => 1 - Math.abs(((u % 2) + 2) % 2 - 1) * 2;
        const w = 1.6 + 6.5 * p, u = 3.4 * tri(p * rows);
        let x = pl.x + fx * w + rx * u, z = pl.z + fz * w + rz * u;
        [x, z] = E.dirt.clampPoint(x, z, 0.3);
        Object.assign(target, { x, z, y: E.floorY(x, z) });
        if (t < secs) {
          if (prev) E.dirt.mop(prev[0], prev[1], x, z, R, 6, 0);
          prev = [x, z];
          E.props.push(x, z, (x - pl.x) * 0.6, (z - pl.z) * 0.6, R);
          if (Math.random() < 0.6) E.fx.bubbles.emit(x + rnd(-0.4, 0.4), target.y + 0.1, z + rnd(-0.4, 0.4), 1, 0.5);
          if (Math.random() < 0.12) E.fx.sparkles.emit(x, target.y + 0.4, z, 1, 0.6);
          if ((sprayT -= dt) <= 0) { sprayT = 0.35; E.sfx.play('spray'); }
        }
        nozzle.updateMatrixWorld(true);
        const from = nozzle.localToWorld(v3(0, 0.16, 0)), to = v3(x, target.y, z);
        const d = to.clone().sub(from), len = d.length();
        beam.position.copy(from); beam.scale.set(1 + Math.sin(t * 40) * 0.15, len, 1 + Math.sin(t * 40) * 0.15);
        beam.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize());
        beam.visible = t < secs;
        return t < secs + 0.3;
      },
      dispose() { E.remove(beam); pl.camera.remove(nozzle); },
    };
  },
};
export const EFFECT_NAMES = Object.keys(EFFECTS);
