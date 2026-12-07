// Loose rubbish on the pool floor (cans, rubber ducks, a boot, a traffic cone) and the bins they get pushed into.
import * as THREE from 'three';
import { toon, flat, signTexture, box, cyl } from './toon.js';

const rnd = (a, b) => a + Math.random() * (b - a);
export const OBJECT_KINDS = ['can', 'duck', 'boot', 'cone'];

function makeMesh(kind) {
  const g = new THREE.Group();
  const inner = new THREE.Group(); g.add(inner);      // inner spins/rolls, outer yaws
  let r = 0.22, h = 0.15, roll = false;
  if (kind === 'can') {
    const col = [0xe53b3b, 0x2b8fd6, 0xa6e22e, 0xffd21a][Math.floor(Math.random() * 4)];
    const body = cyl(0.11, 0.11, 0.32, toon(col), 14); body.rotation.z = Math.PI / 2; inner.add(body);
    const band = cyl(0.112, 0.112, 0.1, toon(0xffffff), 14); band.rotation.z = Math.PI / 2; inner.add(band);
    for (const s of [-1, 1]) { const end = cyl(0.1, 0.1, 0.02, toon(0xc9ced4), 14); end.rotation.z = Math.PI / 2; end.position.x = s * 0.165; inner.add(end); }
    r = 0.2; h = 0.11; roll = true;
  } else if (kind === 'duck') {
    const y = toon(0xffd21a);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), y); body.scale.set(1.15, 0.85, 1); body.position.y = 0.16; inner.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), y); head.position.set(0, 0.36, 0.12); inner.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.13, 8), toon(0xff8a1d)); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.34, 0.27); inner.add(beak);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.15, 8), y); tail.rotation.x = -2.2; tail.position.set(0, 0.26, -0.22); inner.add(tail);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), toon({ color: 0x111111, outline: false })); e.position.set(s * 0.065, 0.4, 0.22); inner.add(e); }
    r = 0.24; h = 0;
  } else if (kind === 'boot') {
    const m = toon(0x2f8a3a);
    inner.add(box(0.2, 0.42, 0.22, m, 0, 0.26, -0.05));
    inner.add(box(0.21, 0.14, 0.42, m, 0, 0.07, 0.06));
    inner.add(box(0.22, 0.05, 0.44, toon(0x1b1b1f), 0, 0.02, 0.06));
    inner.add(box(0.21, 0.05, 0.23, toon(0xffd21a), 0, 0.44, -0.05));
    inner.rotation.z = Math.PI / 2; inner.position.y = 0.11;   // lying on its side
    r = 0.25; h = 0;
  } else { // cone
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.62, 14), toon(0xff7a1a)); cone.position.y = 0.36; inner.add(cone);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.14, 0.12, 14), toon(0xffffff)); band.position.y = 0.36; inner.add(band);
    inner.add(box(0.46, 0.05, 0.46, toon(0x1b1b1f), 0, 0.025, 0));
    r = 0.26; h = 0;
  }
  return { mesh: g, inner, r, h, roll };
}

export class Props {
  constructor(scene, world, sfx) {
    this.scene = scene; this.world = world; this.sfx = sfx;
    this.items = [];
    this.binnedThisRound = 0;
    const p = world.pool;
    this.bins = [
      this.makeBin(p.x0 + 0.8, p.z0 + 0.8),            // shallow end corner
      this.makeBin(p.x0 + 0.8, p.z1 - 0.9),            // deep end corners
      this.makeBin(p.x1 - 0.8, p.z1 - 0.9),
      this.makeBin(p.x0 + 0.7, 0),                   // halfway down each side
      this.makeBin(p.x1 - 0.7, -2),
    ];
  }

  makeBin(x, z) {
    const g = new THREE.Group();
    const green = toon(0x2e8b57);
    g.add(box(0.7, 1.0, 0.7, green, 0, 0.5, 0));
    const lid = new THREE.Group(); lid.position.set(0, 1.02, -0.35);
    lid.add(box(0.76, 0.07, 0.78, toon(0x24704a), 0, 0, 0.39)); g.add(lid);
    lid.rotation.x = -0.5;
    for (const s of [-1, 1]) { const w = cyl(0.1, 0.1, 0.06, toon(0x1b1b1f)); w.rotation.z = Math.PI / 2; w.position.set(s * 0.37, 0.1, -0.3); g.add(w); }
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.2), flat({ map: signTexture('BIN', { bg: '#ffffff', fg: '#2e8b57', w: 256, h: 100, size: 80 }) }));
    label.position.set(0, 0.7, 0.355); g.add(label);
    const y = this.world.floorY(x, z);
    g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
    g.position.set(x, y, z);
    // face the middle of the pool
    g.rotation.y = Math.atan2(-x, -z * 0.2);
    this.scene.add(g);
    return { mesh: g, lid, x, z, r: 0.42, gulp: 0 };
  }

  spawn(kind, x, z, { drop = false } = {}) {
    if (!OBJECT_KINDS.includes(kind)) kind = OBJECT_KINDS[Math.floor(Math.random() * OBJECT_KINDS.length)];
    const p = this.world.pool;
    if (x == null) {
      for (let i = 0; i < 40; i++) {
        x = rnd(p.x0 + 1, p.x1 - 1); z = rnd(p.z0 + 1, p.z1 - 1);
        if (this.world.walkable(x, z, 0.6) && !this.bins.some((b) => Math.hypot(b.x - x, b.z - z) < 2.5)) break;
      }
    }
    const m = makeMesh(kind);
    m.mesh.rotation.y = rnd(0, Math.PI * 2);
    const o = { kind, ...m, x, z, vx: 0, vz: 0, y: drop ? 4 : 0, vy: 0, state: 'loose', t: 0, spin: 0 };
    o.mesh.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    this.scene.add(o.mesh);
    this.items.push(o);
    this.place(o);
    return o;
  }

  dispose() { this.clear(); for (const b of this.bins) this.scene.remove(b.mesh); this.bins = []; }
  clear() { for (const o of this.items) this.scene.remove(o.mesh); this.items = []; this.binnedThisRound = 0; }
  loose() { return this.items.filter((o) => o.state === 'loose'); }
  // send an object flying into the nearest bin right now (Team Gaz auto-bin, end of round)
  binNow(o) {
    if (o.state !== 'loose') return;
    o.state = 'binning'; o.t = 0; o.bin = this.nearestBin(o.x, o.z); o.sx = o.x; o.sz = o.z;
  }
  nearestBin(x, z) {
    let best = null, bd = Infinity;
    for (const b of this.bins) { const d = Math.hypot(b.x - x, b.z - z); if (d < bd) { bd = d; best = b; } }
    return best;
  }

  // the mop head sweeps through: shove anything it touches
  push(hx, hz, vx, vz, radius) {
    let hit = null;
    for (const o of this.items) {
      if (o.state !== 'loose' || o.y > 0.05) continue;
      const dx = o.x - hx, dz = o.z - hz, d = Math.hypot(dx, dz), reach = radius + o.r * 0.7;
      if (d < reach) {
        const n = d > 1e-4 ? [dx / d, dz / d] : [1, 0];
        const along = Math.max(0, vx * n[0] + vz * n[1]);
        // carry with the mop's motion and get pushed out of the head
        o.vx += vx * 0.6 + n[0] * (reach - d) * 6 + n[0] * along * 0.4;
        o.vz += vz * 0.6 + n[1] * (reach - d) * 6 + n[1] * along * 0.4;
        o.spin += (Math.random() - 0.5) * 4;
        hit = o;
      }
    }
    return hit;
  }

  update(dt) {
    const p = this.world.pool, fy = this.world.floorY;
    for (const o of this.items) {
      o.t += dt;
      if (o.state === 'binning') {
        // arc up and drop into the bin
        const k = Math.min(1, o.t / 0.6), b = o.bin;
        o.mesh.position.set(o.sx + (b.x - o.sx) * k, fy(b.x, b.z) + 0.4 + Math.sin(k * Math.PI) * 1.2 + k * 0.6, o.sz + (b.z - o.sz) * k);
        o.inner.rotation.x += dt * 9;
        o.mesh.scale.setScalar(1 - k * 0.5);
        if (k >= 1) { o.state = 'binned'; this.scene.remove(o.mesh); }
        continue;
      }
      if (o.state !== 'loose') continue;
      // dropping in from above
      if (o.y > 0) {
        o.vy -= 14 * dt; o.y += o.vy * dt;
        if (o.y <= 0) { o.y = 0; if (o.vy < -3) { o.vy = -o.vy * 0.3; o.y = 0.001; this.sfx?.('thunk'); } else o.vy = 0; }
      }
      // slope: everything creeps towards the deep end
      const slope = (fy(o.x, o.z - 0.1) - fy(o.x, o.z + 0.1)) / 0.2;
      o.vz += slope * 9.8 * (o.roll ? 0.35 : 0.12) * dt;
      const fr = o.roll ? 1.6 : 4.5;
      o.vx *= Math.exp(-fr * dt); o.vz *= Math.exp(-fr * dt);
      if (Math.hypot(o.vx, o.vz) < 0.03 && slope < 0.05) { o.vx = 0; o.vz = 0; }
      o.x += o.vx * dt; o.z += o.vz * dt;
      // walls + the shallow-end steps
      const m = o.r * 0.7;
      if (o.x < p.x0 + m) { o.x = p.x0 + m; o.vx = Math.abs(o.vx) * 0.4; }
      if (o.x > p.x1 - m) { o.x = p.x1 - m; o.vx = -Math.abs(o.vx) * 0.4; }
      if (o.z < p.z0 + m) { o.z = p.z0 + m; o.vz = Math.abs(o.vz) * 0.4; }
      if (o.z > p.z1 - m) { o.z = p.z1 - m; o.vz = -Math.abs(o.vz) * 0.4; }
      const st = this.world.steps;
      if (o.x > st.x0 - m && o.z < st.z1 + m) { o.z = st.z1 + m; o.vz = Math.abs(o.vz) * 0.4; }
      // bump into each other
      for (const q of this.items) {
        if (q === o || q.state !== 'loose') continue;
        const dx = q.x - o.x, dz = q.z - o.z, d = Math.hypot(dx, dz), min = (o.r + q.r) * 0.7;
        if (d > 1e-4 && d < min) { const push = (min - d) / 2; o.x -= dx / d * push; o.z -= dz / d * push; q.x += dx / d * push; q.z += dz / d * push; }
      }
      // into a bin?
      for (const b of this.bins) {
        if (Math.hypot(b.x - o.x, b.z - o.z) < b.r + o.r * 0.5) {
          o.state = 'binning'; o.t = 0; o.bin = b; o.sx = o.x; o.sz = o.z;
          b.gulp = 1; this.binnedThisRound++;
          this.sfx?.('bin');
          break;
        }
      }
      // motion: rolling cans spin about their long axis, others turn a bit
      const speed = Math.hypot(o.vx, o.vz);
      if (o.roll) {
        if (speed > 0.05) o.mesh.rotation.y = Math.atan2(o.vx, o.vz) + Math.PI / 2;
        o.inner.rotation.x += speed / 0.11 * dt;
      } else o.mesh.rotation.y += o.spin * dt;
      o.spin *= Math.exp(-3 * dt);
      this.place(o);
    }
    this.items = this.items.filter((o) => o.state !== 'binned');
    for (const b of this.bins) {
      b.gulp = Math.max(0, b.gulp - dt * 2.5);
      b.lid.rotation.x = -0.5 - Math.sin(b.gulp * Math.PI) * 1.1;
    }
  }

  place(o) {
    o.mesh.position.set(o.x, this.world.floorY(o.x, o.z) + o.h + o.y, o.z);
  }
}
