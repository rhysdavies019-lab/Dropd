// Debug overlay: draws Gaz's cleaning plan on the pool floor (toggle it from the test panel).
// Section outlines, the planned lanes with arrows (grey once done), the lane he's on (yellow),
// look-back fix-up passes (orange) and a marker where he chose to leave a strip.
import * as THREE from 'three';

const COLORS = { section: 0x7fd3ff, current: 0xffd21a, todo: 0xffffff, done: 0x6b6b6b, fixup: 0xff8a3d, miss: 0xff4d6d, sectionNow: 0x4fcf62 };

export class LanesOverlay {
  constructor(scene) {
    this.scene = scene; this.group = new THREE.Group(); this.group.renderOrder = 50; this.group.visible = false;
    scene.add(this.group);
    this.version = -1; this.on = false;
  }
  set(on) { this.on = on; this.group.visible = on; this.version = -1; }
  dispose() { for (const c of [...this.group.children]) { this.group.remove(c); c.geometry.dispose(); c.material.dispose(); } }

  line(points, color, width = 1) {
    const g = new THREE.BufferGeometry().setFromPoints(points);
    const m = new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true, opacity: width > 1 ? 1 : 0.85 });
    const l = new THREE.LineSegments(g, m); l.renderOrder = 50; this.group.add(l);
  }

  update(agent, world) {
    if (!this.on || !world) return;
    const curKey = agent.lane ? agent.lanes.indexOf(agent.lane) : -2;
    const key = `${agent.planVersion}|${curKey}|${agent.sec?.name}|${agent.state}`;
    if (key === this.version) return;
    this.version = key;
    this.dispose();
    const y = (x, z) => world.floorY(x, z) + 0.06;
    const P = (x, z) => new THREE.Vector3(x, y(x, z), z);
    // sections
    for (const s of agent.sections || []) {
      const c = s === agent.sec ? COLORS.sectionNow : COLORS.section, pts = [];
      const corners = [[s.x0, s.z0], [s.x1, s.z0], [s.x1, s.z1], [s.x0, s.z1]];
      for (let i = 0; i < 4; i++) {
        const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4];
        for (let k = 0; k < 8; k++) { const t0 = k / 8, t1 = (k + 0.55) / 8; pts.push(P(ax + (bx - ax) * t0, az + (bz - az) * t0), P(ax + (bx - ax) * t1, az + (bz - az) * t1)); }
      }
      this.line(pts, c);
    }
    // lanes
    const groups = { done: [], todo: [], fixup: [], current: [], miss: [] };
    for (const l of agent.lanes) {
      const [ax, az] = agent.xz(l.axis, l.a, l.cross), [bx, bz] = agent.xz(l.axis, l.b, l.cross);
      const g = l === agent.lane ? groups.current : l.done ? groups.done : l.fixup ? groups.fixup : groups.todo;
      const a = P(ax, az), b = P(bx, bz);
      g.push(a, b);
      // arrow head at the end of the lane
      const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
      for (const s of [1, -1]) g.push(b, P(bx - ux * 0.45 - uz * 0.25 * s, bz - uz * 0.45 + ux * 0.25 * s));
      if (l.missAfter && !l.fixup) { const mx = (ax + bx) / 2, mz = (az + bz) / 2; const [ox, oz] = l.axis === 'x' ? [0, 0.35] : [0.35, 0]; groups.miss.push(P(mx - ox - uz * 0.2, mz - oz + ux * 0.2), P(mx + ox + uz * 0.2, mz + oz - ux * 0.2)); }
    }
    for (const [k, pts] of Object.entries(groups)) if (pts.length) this.line(pts, COLORS[k], k === 'current' ? 2 : 1);
  }
}
