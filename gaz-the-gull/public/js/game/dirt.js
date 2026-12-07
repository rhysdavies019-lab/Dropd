// Dirt painted onto the pool floor.
// One canvas covers the whole drained floor (canvas x = pool width, canvas y = pool length, shallow end at the top).
// Mess is painted into it; the mop erases it (destination-out). A second canvas holds the wet shine trail.
// The floor's dirt is measured on a coarse grid, which the AI uses to find mess and the HUD uses for "% clean".
import * as THREE from 'three';
import { gradientMap } from './toon.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const MESS_TYPES = ['mud', 'slime', 'footprints', 'drink', 'crumbs', 'seaweed'];

export class DirtMap {
  constructor(world, cfg, floorGeo) {
    this.world = world;
    const { W, L, x0, z0 } = world.pool;
    this.W = W; this.L = L; this.x0 = x0; this.z0 = z0;
    const S = cfg.graphics.dirtTextureSize || 1536;
    this.ch = S; this.cw = Math.round(S * W / L);
    this.ppm = S / L;                                  // canvas pixels per metre

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.cw; this.canvas.height = this.ch;
    this.g = this.canvas.getContext('2d', { willReadFrequently: true });
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;

    this.wetCanvas = document.createElement('canvas');
    this.wetCanvas.width = Math.round(this.cw / 2); this.wetCanvas.height = Math.round(this.ch / 2);
    this.wg = this.wetCanvas.getContext('2d');
    this.wetTex = new THREE.CanvasTexture(this.wetCanvas);

    // overlay meshes: copies of the floor lifted a touch, so dirt follows the slope
    const dirtMat = new THREE.MeshToonMaterial({ map: this.tex, gradientMap: gradientMap(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    dirtMat.userData.outlineParameters = { visible: false };
    const wetMat = new THREE.MeshBasicMaterial({ map: this.wetTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    wetMat.userData.outlineParameters = { visible: false };
    this.mesh = new THREE.Mesh(floorGeo, dirtMat);
    this.wetMesh = new THREE.Mesh(floorGeo, wetMat);
    this.mesh.renderOrder = 1; this.wetMesh.renderOrder = 2;
    this.mesh.position.y = 0.005; this.wetMesh.position.y = 0.01;

    // measuring grid (0.5 m cells)
    this.cell = 0.5;
    this.gw = Math.ceil(W / this.cell); this.gh = Math.ceil(L / this.cell);
    this.grid = new Float32Array(this.gw * this.gh);  // 0..1 dirty fraction per cell
    this.remaining = 0; this.peak = 1; this.lastRemaining = 0;
    this.grew = false; this.dirty = true; this.wetActive = 0;
    this.uploadTick = 0;
  }

  // ------------------------------------------------------------ coordinates
  px(x) { return (x - this.x0) * this.ppm; }
  py(z) { return (z - this.z0) * this.ppm; }
  clampPoint(x, z, m = 0.8) {
    const p = this.world.pool;
    return [Math.min(p.x1 - m, Math.max(p.x0 + m, x)), Math.min(p.z1 - m, Math.max(p.z0 + m, z))];
  }
  randomPoint(m = 1) {
    const p = this.world.pool;
    for (let i = 0; i < 30; i++) {
      const x = rnd(p.x0 + m, p.x1 - m), z = rnd(p.z0 + m, p.z1 - m);
      if (this.world.walkable(x, z, m * 0.6)) return [x, z];
    }
    return [0, 0];
  }

  // ------------------------------------------------------------ painting
  reset() {
    this.g.clearRect(0, 0, this.cw, this.ch);
    this.wg.clearRect(0, 0, this.wetCanvas.width, this.wetCanvas.height);
    this.grid.fill(0); this.remaining = 0; this.lastRemaining = 0; this.peak = 1;
    this.dirty = true; this.wetTex.needsUpdate = true;
    this.features = [];
  }

  // a film of grime over the WHOLE floor: the pool starts 100% dirty
  grime(tint = {}) {
    const g = this.g, w = this.cw, h = this.ch, ppm = this.ppm;
    const base = tint.base || '#5f6b38', dark = tint.dark || '#3a3f22', green = tint.green || '#4f7a33', light = tint.light || '#97a356';
    g.save();
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.96;
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.globalAlpha = 1;
    // colour variation only (source-atop keeps the coverage solid)
    g.globalCompositeOperation = 'source-atop';
    // deep end sat in water the longest: greener and darker
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(120,100,60,0.25)'); gr.addColorStop(0.5, 'rgba(70,80,40,0.25)'); gr.addColorStop(1, 'rgba(40,70,35,0.55)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.filter = `blur(${Math.round(ppm * 0.35)}px)`;
    for (let i = 0; i < 160; i++) {
      g.fillStyle = [dark, green, light, dark][i % 4]; g.globalAlpha = rnd(0.25, 0.6);
      g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rnd(0.5, 2.6) * ppm, rnd(0.4, 1.8) * ppm, rnd(0, 3), 0, 7); g.fill();
    }
    // algae creeping in from the walls
    g.globalAlpha = 0.55; g.fillStyle = '#3f6a2a';
    for (let i = 0; i < 70; i++) {
      const edge = i % 4, t = Math.random();
      const x = edge === 0 ? 0 : edge === 1 ? w : t * w, y = edge === 2 ? 0 : edge === 3 ? h : t * h;
      g.beginPath(); g.ellipse(x, y, rnd(0.4, 1.3) * ppm, rnd(0.4, 1.3) * ppm, 0, 0, 7); g.fill();
    }
    // brown silt patches
    for (let i = 0; i < 40; i++) {
      g.fillStyle = Math.random() < 0.5 ? '#6e5634' : '#7d6a3e'; g.globalAlpha = rnd(0.35, 0.65);
      g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rnd(0.6, 2.2) * ppm, rnd(0.5, 1.6) * ppm, rnd(0, 3), 0, 7); g.fill();
    }
    g.filter = 'none';
    // wet sheen: thin pale squiggles where leftover water catches the light
    g.lineCap = 'round';
    for (let i = 0; i < 110; i++) {
      let x = Math.random() * w, y = Math.random() * h, a = rnd(0, 6);
      g.strokeStyle = 'rgba(235,245,225,1)'; g.globalAlpha = rnd(0.25, 0.6); g.lineWidth = rnd(1, 2.2);
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { a += rnd(-1.2, 1.2); x += Math.cos(a) * ppm * 0.18; y += Math.sin(a) * ppm * 0.18; g.lineTo(x, y); }
      g.stroke();
    }
    // tide marks where puddles dried out
    g.lineWidth = Math.max(1.5, ppm * 0.04);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = Math.random() < 0.5 ? light : dark; g.globalAlpha = rnd(0.35, 0.7);
      g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rnd(0.6, 2) * ppm, rnd(0.4, 1.4) * ppm, rnd(0, 3), 0, 7); g.stroke();
    }
    // drip streaks running down the slope, grit and leaves
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * w, y = Math.random() * h;
      g.strokeStyle = dark; g.globalAlpha = rnd(0.2, 0.45); g.lineWidth = rnd(1, 3);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-6, 6), y + rnd(0.5, 2) * ppm); g.stroke();
    }
    for (let i = 0; i < 2200; i++) {
      g.fillStyle = Math.random() < 0.7 ? '#2e2a1a' : '#a69466'; g.globalAlpha = rnd(0.4, 0.9);
      g.fillRect(Math.random() * w, Math.random() * h, rnd(1, 3), rnd(1, 3));
    }
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = rnd(0.06, 0.13) * ppm;
      g.fillStyle = ['#8a5a2a', '#a8742f', '#6e7a2e'][i % 3]; g.globalAlpha = 0.9;
      g.save(); g.translate(x, y); g.rotate(rnd(0, 6)); g.beginPath(); g.ellipse(0, 0, r * 1.6, r, 0, 0, 7); g.fill();
      g.strokeStyle = '#3b2a14'; g.lineWidth = 1; g.beginPath(); g.moveTo(-r * 1.6, 0); g.lineTo(r * 1.6, 0); g.stroke(); g.restore();
    }
    g.restore();
    this.clearBlocked();
    this.grew = true; this.dirty = true;
  }

  paint(type, x, z, scale = 1) {
    if (x == null) [x, z] = this.randomPoint(1.2);
    [x, z] = this.clampPoint(x, z, 0.6);
    const g = this.g, s = this.ppm * scale, cx = this.px(x), cy = this.py(z);
    g.save();
    g.globalCompositeOperation = 'source-over';
    g.filter = `blur(${Math.max(0.6, this.ppm * 0.02).toFixed(1)}px)`;   // soft edges read as real muck, not stickers
    (PAINTERS[type] || PAINTERS.mud).call(this, g, cx, cy, s, x, z, scale);
    g.filter = 'none';
    this.clearBlocked();
    (this.features ||= []).push({ x, z, type, scale, seen: false });
    g.restore();
    this.grew = true; this.dirty = true;
    return { x, z, type };
  }

  // one muddy boot print (footprints walking across the floor one step at a time)
  printAt(x, z, ang, lr) {
    const g = this.g, fs = this.ppm;
    [x, z] = this.clampPoint(x, z, 0.3);
    g.save();
    g.filter = `blur(${Math.max(0.6, this.ppm * 0.015).toFixed(1)}px)`;
    g.translate(this.px(x), this.py(z)); g.rotate(ang);
    g.translate(0, 0.13 * fs * lr);
    g.fillStyle = '#3b2614';
    g.beginPath(); g.ellipse(0.05 * fs, 0, 0.17 * fs, 0.085 * fs, 0, 0, 7); g.ellipse(-0.16 * fs, 0, 0.075 * fs, 0.07 * fs, 0, 0, 7); g.fill();
    g.fillStyle = '#6e4a29';
    g.beginPath(); g.ellipse(0.05 * fs, 0, 0.145 * fs, 0.065 * fs, 0, 0, 7); g.ellipse(-0.16 * fs, 0, 0.055 * fs, 0.05 * fs, 0, 0, 7); g.fill();
    g.strokeStyle = '#4a2f17'; g.lineWidth = Math.max(1, 0.012 * fs);
    for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 0.045 * fs + 0.05 * fs, -0.05 * fs); g.lineTo(k * 0.045 * fs + 0.05 * fs, 0.05 * fs); g.stroke(); }
    g.restore();
    this.clearBlocked();
    this.grew = true; this.dirty = true;
  }

  // green algae film left behind wherever the floor is below a water level (after the green refill drains)
  algaeBelow(level) {
    const g = this.g, c = this.cell * this.ppm;
    g.save();
    g.filter = `blur(${(this.ppm * 0.05).toFixed(1)}px)`;
    for (let j = 0; j < this.gh; j++) for (let i = 0; i < this.gw; i++) {
      const [x, z] = this.cellCentre(i, j);
      const depth = level - this.world.floorY(x, z);
      if (depth < 0.03) continue;
      g.fillStyle = pick(['#4f7a33', '#5f8a3a', '#3f6a2a', '#6b8f3d']);
      g.globalAlpha = Math.min(0.95, 0.55 + depth * 0.6);
      g.beginPath(); g.arc(this.px(x) + rnd(-0.2, 0.2) * c, this.py(z) + rnd(-0.2, 0.2) * c, c * rnd(0.75, 1.0), 0, 7); g.fill();
    }
    g.restore();
    this.clearBlocked();
    this.grew = true; this.dirty = true;
  }

  // nothing may hide under the steps or the bins (the mop could never reach it)
  clearBlocked() {
    const g = this.g, st = this.world.steps;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1;
    g.fillRect(this.px(st.x0) - 2, this.py(st.z0) - 2, this.px(st.x1) - this.px(st.x0) + 4, this.py(st.z1) - this.py(st.z0) + 2);
    for (const b of this.blockers || []) { g.beginPath(); g.arc(this.px(b.x), this.py(b.z), b.r * this.ppm, 0, 7); g.fill(); }
    g.restore();
  }

  // ------------------------------------------------------------ mopping
  // erase along the mop head path. radius = half the head width (m), angle = direction of the head width on the floor: atan2(dz, dx)
  mop(ax, az, bx, bz, radius, strength, angle) {
    const g = this.g, r = radius * this.ppm;
    const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.ceil(d / (radius * 0.35)));
    g.save();
    g.globalCompositeOperation = 'destination-out';
    // a rotary scrubber cleans a round footprint: solid in the middle, softer at the rim
    const grad = g.createRadialGradient(0, 0, r * 0.55, 0, 0, r);
    grad.addColorStop(0, 'rgba(0,0,0,1)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, x = ax + dx * t, z = az + dz * t;
      g.setTransform(1, 0, 0, 1, this.px(x), this.py(z));
      g.globalAlpha = Math.min(1, strength * rnd(0.3, 0.6) * 0.5);
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
    }
    g.restore();
    // wet shine + a fringe of foam left along the edges of the clean path
    const wg = this.wg, k = 0.5;
    const nx = d > 1e-4 ? -dz / d : Math.cos(angle), nz = d > 1e-4 ? dx / d : Math.sin(angle);
    wg.save();
    wg.lineCap = 'round';
    wg.strokeStyle = 'rgba(225,248,255,0.11)'; wg.lineWidth = r * 1.8 * k;
    wg.beginPath(); wg.moveTo(this.px(ax) * k, this.py(az) * k); wg.lineTo(this.px(bx) * k, this.py(bz) * k); wg.stroke();
    wg.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 3; i++) {
      const side = Math.random() < 0.5 ? -1 : 1, off = radius * rnd(0.85, 1.05) * side;
      const fx = bx + nx * off + rnd(-0.05, 0.05), fz = bz + nz * off + rnd(-0.05, 0.05);
      wg.beginPath(); wg.arc(this.px(fx) * k, this.py(fz) * k, rnd(1, 3.2) * k * (this.ppm / 40), 0, 7); wg.fill();
    }
    wg.restore();
    this.dirty = true; this.wetActive = 3;
  }

  // wipe a round patch completely clean (Team Gaz clean gifts)
  wipe(x, z, radius) {
    const g = this.g;
    g.save(); g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(this.px(x), this.py(z), radius * this.ppm, 0, Math.PI * 2); g.fill();
    g.restore();
    this.dirty = true;
  }

  // how dirty is it right around a point (0..1), from the grid
  dirtAt(x, z, r = 0.6) {
    let sum = 0, n = 0;
    const c0 = Math.floor((x - r - this.x0) / this.cell), c1 = Math.floor((x + r - this.x0) / this.cell);
    const r0 = Math.floor((z - r - this.z0) / this.cell), r1 = Math.floor((z + r - this.z0) / this.cell);
    for (let j = Math.max(0, r0); j <= Math.min(this.gh - 1, r1); j++)
      for (let i = Math.max(0, c0); i <= Math.min(this.gw - 1, c1); i++) { sum += this.grid[j * this.gw + i]; n++; }
    return n ? sum / n : 0;
  }
  cellCentre(i, j) { return [this.x0 + (i + 0.5) * this.cell, this.z0 + (j + 0.5) * this.cell]; }

  // ------------------------------------------------------------ measuring (call a couple of times a second)
  measure() {
    const { cw, ch, gw, gh } = this;
    const data = this.g.getImageData(0, 0, cw, ch).data;
    const cellPx = this.cell * this.ppm, step = 3;
    const counts = new Float32Array(gw * gh), totals = new Float32Array(gw * gh);
    let remaining = 0;
    for (let y = 1; y < ch; y += step) {
      const j = Math.min(gh - 1, Math.floor(y / cellPx)), row = y * cw;
      for (let x = 1; x < cw; x += step) {
        const i = Math.min(gw - 1, Math.floor(x / cellPx)), idx = j * gw + i;
        totals[idx]++;
        const a = data[(row + x) * 4 + 3];
        if (a > 40) { counts[idx] += a / 255; remaining += a / 255; }
      }
    }
    for (let i = 0; i < counts.length; i++) this.grid[i] = totals[i] ? counts[i] / totals[i] : 0;
    if (this.grew && remaining > this.lastRemaining) this.peak += remaining - this.lastRemaining;
    this.grew = false;
    this.remaining = remaining; this.lastRemaining = remaining;
    this.peak = Math.max(this.peak, remaining, 1);
    return remaining;
  }

  // ------------------------------------------------------------ per frame
  update(dt) {
    // the wet trail dries
    if (this.wetActive > 0) {
      this.wetActive -= dt;
      const wg = this.wg;
      wg.save(); wg.globalCompositeOperation = 'destination-out';
      wg.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 0.35)})`;
      wg.fillRect(0, 0, this.wetCanvas.width, this.wetCanvas.height);
      wg.restore();
    }
    // upload textures at ~30 Hz
    this.uploadTick ^= 1;
    if (this.uploadTick) {
      if (this.dirty) { this.tex.needsUpdate = true; this.dirty = false; }
      if (this.wetActive > 0) this.wetTex.needsUpdate = true;
    }
  }
}

// ---------------------------------------------------------------------- painters
// each draws in canvas pixels. s = pixels per metre * scale.
function blobCluster(g, cx, cy, s, n, rMin, rMax, spread) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = rnd(0, Math.PI * 2), d = Math.sqrt(Math.random()) * spread * s;
    pts.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d, rnd(rMin, rMax) * s, rnd(0.75, 1.25), rnd(0, 3)]);
  }
  return pts;
}
function fillBlobs(g, pts, grow, color) {
  g.fillStyle = color;
  g.beginPath();
  for (const [x, y, r, e, rot] of pts) { g.moveTo(x + r + grow, y); g.ellipse(x, y, r + grow, (r + grow) * e, rot, 0, Math.PI * 2); }
  g.fill();
}
function splatter(g, cx, cy, s, n, spread, color, rMax = 0.08) {
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = rnd(0, Math.PI * 2), d = rnd(0.5, 1) * spread * s, r = rnd(0.02, rMax) * s;
    g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r, 0, 7); g.fill();
  }
}

const PAINTERS = {
  // seagull splat: white with a grey-green middle
  splat(g, cx, cy, s) {
    const pts = blobCluster(g, cx, cy, s * 0.45, Math.round(rnd(4, 7)), 0.25, 0.55, 0.7);
    fillBlobs(g, pts, s * 0.03, '#8b9184');
    fillBlobs(g, pts, 0, '#f4f4ee');
    fillBlobs(g, pts.slice(0, 2).map(([x, y, r, e, o]) => [x, y, r * 0.45, e, o]), 0, '#a5b18c');
    splatter(g, cx, cy, s * 0.6, 12, 1.6, '#eeeee6', 0.05);
  },
  // brown sewage sludge
  sewage(g, cx, cy, s) {
    const pts = blobCluster(g, cx, cy, s, Math.round(rnd(6, 10)), 0.3, 0.65, 0.8);
    fillBlobs(g, pts, s * 0.04, '#2a1d0c');
    fillBlobs(g, pts, 0, '#5a4418');
    fillBlobs(g, pts.slice(0, 3).map(([x, y, r, e, o]) => [x, y, r * 0.55, e, o]), 0, '#7a6224');
    g.fillStyle = 'rgba(190,170,90,.6)';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(cx + rnd(-0.6, 0.6) * s, cy + rnd(-0.6, 0.6) * s, rnd(0.02, 0.05) * s, 0, 7); g.fill(); }
  },
  // windblown leaves and grit (storm)
  leaves(g, cx, cy, s) {
    for (let i = 0; i < 26; i++) {
      const x = cx + rnd(-1.2, 1.2) * s, y = cy + rnd(-1.2, 1.2) * s, r = rnd(0.05, 0.11) * s, a = rnd(0, 7);
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = pick(['#8a5a1c', '#b9762a', '#6b7a2a', '#a33d1c']);
      g.beginPath(); g.ellipse(0, 0, r, r * 0.45, 0, 0, 7); g.fill();
      g.strokeStyle = '#3b2614'; g.lineWidth = Math.max(1, r * 0.12); g.stroke();
      g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.stroke();
      g.restore();
    }
    splatter(g, cx, cy, s, 20, 1.4, '#4a3a22', 0.03);
  },
  mud(g, cx, cy, s) {
    const pts = blobCluster(g, cx, cy, s, Math.round(rnd(6, 11)), 0.25, 0.6, 0.9);
    fillBlobs(g, pts, s * 0.05, '#3b2614');                 // ink edge
    fillBlobs(g, pts, 0, '#6e4a29');
    fillBlobs(g, pts.slice(0, 4).map(([x, y, r, e, o]) => [x + r * 0.15, y + r * 0.1, r * 0.55, e, o]), 0, '#55361b');
    g.fillStyle = 'rgba(176,132,84,.9)';
    for (const [x, y, r] of pts.slice(0, 5)) { g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.35, r * 0.18, r * 0.09, -0.6, 0, 7); g.fill(); }
    splatter(g, cx, cy, s, 18, 1.5, '#5b3c20');
  },
  slime(g, cx, cy, s) {
    const pts = blobCluster(g, cx, cy, s, Math.round(rnd(5, 8)), 0.25, 0.5, 0.6);
    // drips running off
    for (let i = 0; i < 4; i++) { const a = rnd(0, 7), d = rnd(0.7, 1.2); pts.push([cx + Math.cos(a) * d * s, cy + Math.sin(a) * d * s, rnd(0.08, 0.16) * s, 1, 0]); }
    fillBlobs(g, pts, s * 0.05, '#1f5e14');
    fillBlobs(g, pts, 0, '#7be33d');
    fillBlobs(g, pts.slice(0, 3).map(([x, y, r, e, o]) => [x, y, r * 0.6, e, o]), 0, '#9ff25a');
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (const [x, y, r] of pts.slice(0, 5)) { g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.4, r * 0.2, r * 0.1, -0.5, 0, 7); g.fill(); }
  },
  drink(g, cx, cy, s) {
    const [fill, edge, light] = pick([['#6b2e12', '#2e1207', '#a0522d'], ['#f39a1d', '#8a4c05', '#ffd27a'], ['#8f3fd1', '#43166b', '#c48af0'], ['#e0245e', '#6e0c2a', '#ff8fb2']]);
    const pts = blobCluster(g, cx, cy, s, Math.round(rnd(4, 7)), 0.35, 0.7, 0.55);
    g.globalAlpha = 0.95; fillBlobs(g, pts, s * 0.04, edge);
    g.globalAlpha = 0.85; fillBlobs(g, pts, 0, fill);
    g.globalAlpha = 1;
    g.strokeStyle = light; g.lineWidth = s * 0.03;
    for (const [x, y, r] of pts.slice(0, 3)) { g.beginPath(); g.arc(x, y, r * 0.6, 3.6, 4.8); g.stroke(); }
    splatter(g, cx, cy, s, 10, 1.3, fill, 0.06);
    // fizzy bubbles
    g.strokeStyle = light; g.lineWidth = s * 0.012;
    for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(cx + rnd(-0.6, 0.6) * s, cy + rnd(-0.6, 0.6) * s, rnd(0.02, 0.05) * s, 0, 7); g.stroke(); }
  },
  crumbs(g, cx, cy, s) {
    const n = Math.round(rnd(70, 120));
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 7), d = Math.pow(Math.random(), 0.7) * 1.1 * s, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8;
      const r = rnd(0.025, 0.07) * s, sides = 5;
      g.beginPath();
      for (let k = 0; k < sides; k++) { const t = k / sides * Math.PI * 2 + rnd(-0.3, 0.3), rr = r * rnd(0.6, 1.2); g.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr); }
      g.closePath();
      g.fillStyle = pick(['#e8b64c', '#d1922f', '#f5d27a', '#c47a24']); g.fill();
      g.lineWidth = Math.max(1, s * 0.008); g.strokeStyle = '#6b4211'; g.stroke();
    }
  },
  seaweed(g, cx, cy, s) {
    const n = Math.round(rnd(4, 8));
    g.lineCap = 'round'; g.lineJoin = 'round';
    const strands = [];
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), len = rnd(0.7, 1.6) * s;
      const x0 = cx + rnd(-0.35, 0.35) * s, y0 = cy + rnd(-0.35, 0.35) * s;
      const pts = [[x0, y0]];
      let ang = a;
      for (let k = 1; k <= 6; k++) { ang += rnd(-0.6, 0.6); const p = pts[k - 1]; pts.push([p[0] + Math.cos(ang) * len / 6, p[1] + Math.sin(ang) * len / 6]); }
      strands.push([pts, rnd(0.08, 0.16) * s]);
    }
    for (const [color, grow] of [['#123512', s * 0.04], ['#2f7a35', 0], ['#4fa452', -0.5]]) {
      g.strokeStyle = color;
      for (const [pts, w] of strands) {
        g.lineWidth = grow < 0 ? w * 0.3 : w + grow;
        g.beginPath(); g.moveTo(...pts[0]);
        for (let k = 1; k < pts.length - 1; k++) g.quadraticCurveTo(pts[k][0], pts[k][1], (pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2);
        g.stroke();
      }
    }
  },
  footprints(g, cx, cy, s, x, z, scale) {
    // a trail of muddy boot prints wandering across the floor
    let ang = rnd(0, Math.PI * 2), px = cx, py = cy;
    const steps = Math.round(rnd(12, 22)), stride = 0.55 * this.ppm, side = 0.13 * this.ppm, fs = this.ppm;
    for (let i = 0; i < steps; i++) {
      ang += rnd(-0.18, 0.18);
      px += Math.cos(ang) * stride; py += Math.sin(ang) * stride;
      // bounce off the pool walls
      if (px < fs || px > this.cw - fs) { ang = Math.PI - ang; px = Math.min(this.cw - fs, Math.max(fs, px)); }
      if (py < fs || py > this.ch - fs) { ang = -ang; py = Math.min(this.ch - fs, Math.max(fs, py)); }
      const lr = i % 2 ? 1 : -1;
      const fx = px + Math.cos(ang + Math.PI / 2) * side * lr, fy = py + Math.sin(ang + Math.PI / 2) * side * lr;
      g.save(); g.translate(fx, fy); g.rotate(ang);
      g.fillStyle = '#3b2614';
      g.beginPath(); g.ellipse(0.05 * fs, 0, 0.17 * fs, 0.085 * fs, 0, 0, 7); g.ellipse(-0.16 * fs, 0, 0.075 * fs, 0.07 * fs, 0, 0, 7); g.fill();
      g.fillStyle = '#6e4a29';
      g.beginPath(); g.ellipse(0.05 * fs, 0, 0.145 * fs, 0.065 * fs, 0, 0, 7); g.ellipse(-0.16 * fs, 0, 0.055 * fs, 0.05 * fs, 0, 0, 7); g.fill();
      // tread lines
      g.strokeStyle = '#4a2f17'; g.lineWidth = Math.max(1, 0.012 * fs);
      for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 0.045 * fs + 0.05 * fs, -0.05 * fs); g.lineTo(k * 0.045 * fs + 0.05 * fs, 0.05 * fs); g.stroke(); }
      g.restore();
    }
  },
};
