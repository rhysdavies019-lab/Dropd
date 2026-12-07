// Particles: soap bubbles off the mop, confetti for a clean pool.
import * as THREE from 'three';
import { canvasTexture } from './toon.js';

const rnd = (a, b) => a + Math.random() * (b - a);

export class Bubbles {
  constructor(scene, max = 260, kind = 'bubble') {
    this.max = max; this.list = []; this.kind = kind;
    this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    const tex = kind === 'star' ? canvasTexture(64, 64, (g) => {
      // a four-point sparkle
      g.fillStyle = '#fffbe0'; g.shadowColor = '#ffe680'; g.shadowBlur = 8;
      g.beginPath(); g.moveTo(32, 2); g.quadraticCurveTo(36, 28, 62, 32); g.quadraticCurveTo(36, 36, 32, 62); g.quadraticCurveTo(28, 36, 2, 32); g.quadraticCurveTo(28, 28, 32, 2); g.fill();
    }) : canvasTexture(64, 64, (g) => {
      const gr = g.createRadialGradient(32, 32, 8, 32, 32, 30);
      gr.addColorStop(0, 'rgba(255,255,255,0.08)'); gr.addColorStop(0.75, 'rgba(200,240,255,0.35)'); gr.addColorStop(0.95, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 31, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(22, 20, 7, 4, -0.7, 0, 7); g.fill();
    });
    this.mat = new THREE.PointsMaterial({ map: tex, size: kind === 'star' ? 0.32 : 0.09, blending: kind === 'star' ? THREE.AdditiveBlending : THREE.NormalBlending, transparent: true, depthWrite: false, sizeAttenuation: true });
    this.mat.userData.outlineParameters = { visible: false };
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }
  emit(x, y, z, n = 1, spread = 0.25) {
    for (let i = 0; i < n; i++) {
      if (this.list.length >= this.max) this.list.shift();
      this.list.push({ x: x + rnd(-spread, spread), y: y + rnd(0, 0.06), z: z + rnd(-spread, spread), vx: rnd(-0.15, 0.15), vy: this.kind === 'star' ? rnd(0.3, 0.8) : rnd(0.12, 0.45), vz: rnd(-0.15, 0.15), life: this.kind === 'star' ? rnd(0.5, 0.9) : rnd(0.8, 2.2) });
    }
  }
  update(dt) {
    let n = 0;
    for (const b of this.list) {
      b.life -= dt;
      b.vy -= 0.08 * dt;
      b.x += b.vx * dt + Math.sin(b.life * 7) * 0.002; b.y += b.vy * dt; b.z += b.vz * dt;
    }
    this.list = this.list.filter((b) => b.life > 0);
    for (const b of this.list) { this.pos[n * 3] = b.x; this.pos[n * 3 + 1] = b.y; this.pos[n * 3 + 2] = b.z; n++; }
    this.geo.setDrawRange(0, n);
    this.geo.attributes.position.needsUpdate = true;
  }
}

export class Confetti {
  constructor(scene, max = 500) {
    this.max = max; this.list = [];
    const geo = new THREE.PlaneGeometry(0.07, 0.12);
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    mat.userData.outlineParameters = { visible: false };
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.count = 0; this.mesh.frustumCulled = false;
    const cols = [0xffd21a, 0xe53b3b, 0x2b8fd6, 0xa6e22e, 0xff7ad9, 0xffffff];
    for (let i = 0; i < max; i++) this.mesh.setColorAt(i, new THREE.Color(cols[i % cols.length]));
    scene.add(this.mesh);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.s = new THREE.Vector3(1, 1, 1); this.p = new THREE.Vector3();
  }
  burst(x, y, z, n = 300, spread = 3) {
    for (let i = 0; i < n; i++) {
      if (this.list.length >= this.max) this.list.shift();
      this.list.push({ x: x + rnd(-spread, spread), y: y + rnd(0, 2.5), z: z + rnd(-spread, spread), vx: rnd(-0.6, 0.6), vy: rnd(-0.2, 1.5), vz: rnd(-0.6, 0.6), rx: rnd(0, 6), ry: rnd(0, 6), sx: rnd(3, 9), sy: rnd(3, 9), life: rnd(3, 6) });
    }
  }
  update(dt) {
    this.list = this.list.filter((c) => (c.life -= dt) > 0);
    let i = 0;
    for (const c of this.list) {
      c.vy = Math.max(-0.9, c.vy - 2.5 * dt);
      c.x += (c.vx + Math.sin(c.life * 3) * 0.3) * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      c.rx += c.sx * dt; c.ry += c.sy * dt;
      this.m.compose(this.p.set(c.x, c.y, c.z), this.q.setFromEuler(this.e.set(c.rx, c.ry, 0)), this.s);
      this.mesh.setMatrixAt(i++, this.m);
    }
    this.mesh.count = i;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
