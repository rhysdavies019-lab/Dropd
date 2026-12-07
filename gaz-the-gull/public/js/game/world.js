// The maps. Every map is a big drained pool (shallow end with steps at -z, sloped floor, deep end at +z,
// diving boards, lane markings) with poolside bits (lifeguard chair, vending machine, changing-room corridor),
// dressed differently per map and lit for sunset.
import * as THREE from 'three';
import { toon, flat, canvasTexture, signTexture, box, cyl } from './toon.js';

const smooth = (t) => t * t * (3 - 2 * t);
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------------------------------------------------------------------------- themes
const THEMES = {
  indoor: {
    floor: ['#bfe9f7', '#d7f3fb', '#9fd3e6'], lane: '#16407a', wall: ['#5fc4ea', '#3aa6d4'], lip: '#1b5f9a',
    deck: ['#efe2c8', '#e4d4b4', '#cdb994'],
    background: 0x3a2850, fog: null,
    hemi: [0xffe2cc, 0x5a4a78, 1.0], sun: [0xffb070, 1.6, [-30, 9, 10]], ambient: [0xffffff, 0.35],
  },
  rooftop: {
    floor: ['#8fd3ef', '#a9e2f7', '#6fb8d8'], lane: '#0e2f63', wall: ['#2f8fd1', '#1f6fae'], lip: '#0e2f63',
    deck: ['#d9c7b0', '#cbb79e', '#a8937a'],
    background: 0xff9a5c, fog: [0xf08a5a, 55, 190],
    hemi: [0xffdcc4, 0x4a3a6a, 1.0], sun: [0xffa860, 1.8, [-40, 12, 60]], ambient: [0xffffff, 0.32],
  },
  beach: {
    floor: ['#9ff0ea', '#c2f7f2', '#78d6cf'], lane: '#0b5a6b', wall: ['#3fd1c7', '#22a89f'], lip: '#0b5a6b',
    deck: ['#f4e3c2', '#ead5ad', '#cdb48a'],
    background: 0xff8f5a, fog: [0xf7a56e, 70, 230],
    hemi: [0xffe0c8, 0x4a3f70, 1.0], sun: [0xffaa60, 1.8, [10, 8, 120]], ambient: [0xffffff, 0.32],
  },
};

// sunset sky texture
function sunsetSky({ sunX = 0.5, sunY = 0.62, stars = true } = {}) {
  return canvasTexture(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#1e1442'); gr.addColorStop(0.28, '#5b2a6e'); gr.addColorStop(0.45, '#c4477a');
    gr.addColorStop(0.56, '#ff7a45'); gr.addColorStop(0.64, '#ffc46b'); gr.addColorStop(0.7, '#ffe3a0'); gr.addColorStop(1, '#f39a6a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (stars) { g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 120; i++) g.fillRect(Math.random() * w, Math.random() * h * 0.22, 1.5, 1.5); }
    const sx = sunX * w, sy = sunY * h;
    const glow = g.createRadialGradient(sx, sy, 10, sx, sy, 260);
    glow.addColorStop(0, 'rgba(255,240,190,.95)'); glow.addColorStop(0.2, 'rgba(255,190,110,.55)'); glow.addColorStop(1, 'rgba(255,140,80,0)');
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff2c4'; g.beginPath(); g.arc(sx, sy, 34, 0, 7); g.fill();
    for (let i = 0; i < 14; i++) {
      const cy = h * rnd(0.3, 0.6), cx = Math.random() * w, cw = rnd(80, 260);
      g.fillStyle = `rgba(${cy > h * 0.48 ? '255,170,120' : '190,90,140'},${rnd(0.35, 0.7)})`;
      g.beginPath(); g.ellipse(cx, cy, cw, rnd(5, 12), 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,220,170,.55)'; g.beginPath(); g.ellipse(cx, cy + 4, cw * 0.8, 3, 0, 0, 7); g.fill();
    }
  });
}
function skyDome(add, opts = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(240, 32, 16), new THREE.MeshBasicMaterial({ map: sunsetSky(opts), side: THREE.BackSide, fog: false }));
  m.material.userData.outlineParameters = { visible: false };
  m.rotation.y = opts.rotY || 0;
  m.userData.dynamic = true;
  add(m);
  add.tick?.((dt) => { m.rotation.y += dt * 0.004; });
}

export function buildWorld(scene, cfg, mapDef = {}) {
  const M = { ...cfg.map, ...mapDef };
  const T = THEMES[M.type] || THEMES.indoor;
  const W = M.poolWidth, L = M.poolLength;
  const x0 = -W / 2, x1 = W / 2, z0 = -L / 2, z1 = L / 2;
  const sideDeck = 6, endDeck = 7;

  const floorY = (x, z) => {
    const t = (z - z0) / L;
    if (t <= M.slopeStart) return -M.shallowDepth;
    if (t >= M.slopeEnd) return -M.deepDepth;
    return -M.shallowDepth - (M.deepDepth - M.shallowDepth) * smooth((t - M.slopeStart) / (M.slopeEnd - M.slopeStart));
  };

  const world = new THREE.Group();
  world.userData.tickers = [];
  scene.add(world);
  const add = (...o) => world.add(...o);
  add.tick = (f) => world.userData.tickers.push(f);

  // ---------------------------------------------------------------- lighting
  scene.background = new THREE.Color(T.background);
  scene.fog = T.fog ? new THREE.Fog(...T.fog) : null;
  const lights = new THREE.Group();
  lights.add(new THREE.HemisphereLight(...T.hemi));
  const sun = new THREE.DirectionalLight(T.sun[0], T.sun[1]);
  // long, low sunset shadows over the pool
  sun.position.set(...T.sun[2]).normalize().multiplyScalar(45);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 110 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  lights.add(sun, sun.target);
  lights.add(new THREE.AmbientLight(...T.ambient));
  scene.add(lights);

  // ---------------------------------------------------------------- pool floor
  const floorTex = canvasTexture(1024, 2048, (g, w, h) => {
    g.fillStyle = T.floor[0]; g.fillRect(0, 0, w, h);
    const tx = w / (W / 0.25), ty = h / (L / 0.25);
    g.fillStyle = T.floor[1];
    for (let i = 0; i < 900; i++) g.fillRect(Math.floor(Math.random() * (W / 0.25)) * tx, Math.floor(Math.random() * (L / 0.25)) * ty, tx, ty);
    g.strokeStyle = T.floor[2]; g.lineWidth = 2;
    for (let x = 0; x <= w; x += tx) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += ty) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = T.lane;
    const lanes = 6, lw = w / lanes;
    for (let i = 1; i < lanes; i++) {
      const cx = i * lw;
      g.fillRect(cx - 9, h * 0.06, 18, h * 0.88);
      g.fillRect(cx - 40, h * 0.06, 80, 16); g.fillRect(cx - 40, h * 0.94 - 16, 80, 16);
    }
    g.save(); g.translate(w / 2, h * 0.8); g.fillStyle = 'rgba(255,255,255,.55)'; g.font = `${Math.round(w * 0.2)}px Bangers, Impact`; g.textAlign = 'center';
    g.fillText(M.floorLogo || 'GAZ', 0, 0); g.restore();
  });
  const floorGeo = new THREE.PlaneGeometry(W, L, 4, 80);
  floorGeo.rotateX(-Math.PI / 2);
  const pos = floorGeo.attributes.position, uv = floorGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, floorY(x, z));
    uv.setXY(i, (x - x0) / W, 1 - (z - z0) / L);
  }
  floorGeo.computeVertexNormals();
  add(new THREE.Mesh(floorGeo, toon({ map: floorTex, outline: false })));

  // ---------------------------------------------------------------- pool walls
  const wallTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = T.wall[0]; g.fillRect(0, 0, w, h);
    g.strokeStyle = T.wall[1]; g.lineWidth = 4;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
    g.fillStyle = T.lip; g.fillRect(0, 0, w, 22);
  });
  const wallMat = (len, hgt) => { const t = wallTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(len, hgt); return toon({ map: t, outline: false, side: THREE.DoubleSide }); };
  for (const side of [-1, 1]) {
    const g = new THREE.PlaneGeometry(L, 1, 80, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = z0 + p.getX(i) + L / 2, top = p.getY(i) > 0;
      p.setXYZ(i, side * W / 2, top ? 0 : floorY(0, z) - 0.02, z);
    }
    g.computeVertexNormals();
    add(new THREE.Mesh(g, wallMat(L / 1.5, M.deepDepth / 1.5)));
  }
  for (const [z, d] of [[z0, M.shallowDepth], [z1, M.deepDepth]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, d), wallMat(W / 1.5, d / 1.5));
    m.position.set(0, -d / 2, z); add(m);
  }
  for (const [z, label, rot] of [[z0 + 0.01, `SHALLOW END ${M.shallowDepth}M`, 0], [z1 - 0.01, `DEEP END ${M.deepDepth}M`, Math.PI]]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.7), flat({ map: signTexture(label, { bg: '#ffd21a', w: 720, h: 128, size: 92 }) }));
    s.position.set(0, -0.5, z); s.rotation.y = rot; add(s);
  }

  // shallow-end steps (right-hand corner)
  const steps = { x0: x1 - 3, x1, z0, z1: z0 + 1.35 };
  for (let k = 1; k <= 3; k++) {
    const top = -k * (M.shallowDepth / 4), depth = k * 0.42, h = top + M.shallowDepth;
    add(box(3, h, depth, toon(0xeaf7fb), x1 - 1.5, -M.shallowDepth + h / 2, z0 + depth / 2));
    add(box(3, 0.04, 0.08, toon(0x1b5f9a), x1 - 1.5, top + 0.02, z0 + depth - 0.04));
  }
  for (const rx of [x1 - 0.2, x1 - 2.8]) { const rail = cyl(0.04, 0.04, 2.2, toon(0xd8dde2)); rail.position.set(rx, -0.2, z0 + 0.8); rail.rotation.x = -0.55; add(rail); }

  // ---------------------------------------------------------------- deck + coping
  const deckTex = canvasTexture(256, 256, (g) => {
    g.fillStyle = T.deck[0]; g.fillRect(0, 0, 256, 256);
    g.fillStyle = T.deck[1]; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128);
    g.strokeStyle = T.deck[2]; g.lineWidth = 4; for (const [a, b] of [[0, 0], [128, 0], [0, 128], [128, 128]]) g.strokeRect(a, b, 128, 128);
  });
  const deckMat = (sx, sz) => { const t = deckTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(sx / 2, sz / 2); return toon({ map: t, outline: false }); };
  const DX = W / 2 + sideDeck, DZ0 = z0 - endDeck, DZ1 = z1 + endDeck;
  for (const [x, z, w, d] of [[x0 - sideDeck / 2, (DZ0 + DZ1) / 2, sideDeck, DZ1 - DZ0], [x1 + sideDeck / 2, (DZ0 + DZ1) / 2, sideDeck, DZ1 - DZ0], [0, (DZ0 + z0) / 2, W, endDeck], [0, (z1 + DZ1) / 2, W, endDeck]])
    add(box(w, 0.3, d, deckMat(w, d), x, -0.15, z));
  const coping = toon(0xfafaf7);
  add(box(W + 0.6, 0.12, 0.3, coping, 0, 0.06, z0 - 0.15), box(W + 0.6, 0.12, 0.3, coping, 0, 0.06, z1 + 0.15));
  add(box(0.3, 0.12, L, coping, x0 - 0.15, 0.06, 0), box(0.3, 0.12, L, coping, x1 + 0.15, 0.06, 0));

  // ---------------------------------------------------------------- shared poolside props
  divingBoards(add, z1);
  lifeguardChair(add, x1 + 2.2, 2);
  vendingMachine(add, x0 - sideDeck + 0.8, -6, Math.PI / 2);
  loungers(add, x0 - 3.2, -8, 4);

  const pois = [
    new THREE.Vector3(x0 - sideDeck + 0.8, 1.4, -6),
    new THREE.Vector3(3.2, 3.2, z1 + 0.2),
    new THREE.Vector3(x1 + 2.2, 2.6, 2),
    new THREE.Vector3(0, 2, DZ0 - 4),
  ];

  // ---------------------------------------------------------------- the surroundings
  const POOL = { x0, x1, z0, z1 };
  if (M.type === 'rooftop') rooftop(add, { DX, DZ0, DZ1, pois, POOL });
  else if (M.type === 'beach') beach(add, { DX, DZ0, DZ1, pois, POOL });
  else indoorHall(add, { DX, DZ0, DZ1, pois });

  const tickers = world.userData.tickers || [];
  return {
    tick(dt, cam) { for (const f of tickers) f(dt, cam); },
    group: world, lights, floorY, floorGeo, name: M.name || 'Pool',
    pool: { x0, x1, z0, z1, W, L },
    slope: { z0: z0 + L * M.slopeStart, z1: z0 + L * M.slopeEnd },   // where the floor slopes from the shallow end down to the deep end
    steps, pois,
    walkable: (x, z, m = 0.45) => x > x0 + m && x < x1 - m && z > z0 + m && z < z1 - m && !(x > steps.x0 - m && z < steps.z1 + m),
    dispose() {
      scene.remove(world); scene.remove(lights);
      world.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } });
    },
  };
}

// ============================================================================ pieces
// warm specks drifting in the light
function motes(add, x0, x1, z0, z1, y0, y1, n = 260) {
  const pos = new Float32Array(n * 3), vel = [];
  for (let i = 0; i < n; i++) { pos.set([rnd(x0, x1), rnd(y0, y1), rnd(z0, z1)], i * 3); vel.push([rnd(-0.05, 0.05), rnd(-0.02, 0.04), rnd(-0.05, 0.05)]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const tex = canvasTexture(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,230,180,1)'); gr.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
  const mat = new THREE.PointsMaterial({ map: tex, size: 0.07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 });
  mat.userData.outlineParameters = { visible: false };
  const pts = new THREE.Points(geo, mat); pts.userData.dynamic = true; pts.frustumCulled = false;
  add(pts);
  let t = 0;
  add.tick((dt) => {
    t += dt;
    for (let i = 0; i < n; i++) {
      const v = vel[i];
      pos[i * 3] += (v[0] + Math.sin(t * 0.3 + i) * 0.02) * dt; pos[i * 3 + 1] += v[1] * dt; pos[i * 3 + 2] += v[2] * dt;
      if (pos[i * 3 + 1] > y1) pos[i * 3 + 1] = y0;
      if (pos[i * 3 + 1] < y0) pos[i * 3 + 1] = y1;
    }
    geo.attributes.position.needsUpdate = true;
  });
}
// ground just under the deck, with a hole where the pool is
function slabAround(add, mat, X, Z0, Z1, p, y = -0.5, t = 0.4) {
  add(box(X * 2, t, p.z0 - Z0, mat, 0, y, (Z0 + p.z0) / 2));
  add(box(X * 2, t, Z1 - p.z1, mat, 0, y, (p.z1 + Z1) / 2));
  add(box(X + p.x0, t, p.z1 - p.z0, mat, (-X + p.x0) / 2, y, (p.z0 + p.z1) / 2));
  add(box(X - p.x1, t, p.z1 - p.z0, mat, (X + p.x1) / 2, y, (p.z0 + p.z1) / 2));
}
function divingBoards(add, z1) {
  add(box(0.6, 0.12, 4.2, toon(0xf6f5f0), -3, 1.0, z1 - 0.6));
  add(box(0.9, 1.0, 1.2, toon(0x2b6fd6), -3, 0.5, z1 + 1.2));
  const t = new THREE.Group();
  t.add(box(2.2, 0.25, 3.6, toon(0xdcdcd6), 0, 3.1, -1.0));
  for (const [lx, lz] of [[-0.9, 0.4], [0.9, 0.4], [-0.9, 1.6], [0.9, 1.6]]) t.add(box(0.25, 3.0, 0.25, toon(0xbfc3c8), lx, 1.5, lz));
  t.add(box(2.4, 0.08, 0.08, toon(0xd8dde2), 0, 3.9, 0.7));
  for (const lx of [-1.1, 1.1]) t.add(box(0.08, 0.8, 2.4, toon(0xd8dde2), lx, 3.6, 0.2));
  for (const lx of [-0.4, 0.4]) { const r = box(0.07, 3.6, 0.07, toon(0xd8dde2), lx, 1.7, 2.3); r.rotation.x = 0.2; t.add(r); }
  for (let i = 0; i < 8; i++) t.add(box(0.8, 0.05, 0.08, toon(0xd8dde2), 0, 0.3 + i * 0.42, 2.06 + i * 0.085));
  t.position.set(3.2, 0, z1 + 1);
  add(t);
}

function lifeguardChair(add, x, z) {
  const c = new THREE.Group(), white = toon(0xffffff);
  for (const [lx, lz] of [[-0.45, -0.35], [0.45, -0.35], [-0.45, 0.35], [0.45, 0.35]]) c.add(box(0.1, 2.2, 0.1, white, lx, 1.1, lz));
  for (let i = 0; i < 4; i++) c.add(box(0.9, 0.06, 0.1, white, 0, 0.4 + i * 0.5, -0.4));
  c.add(box(1.1, 0.12, 0.9, toon(0xe53b3b), 0, 2.25, 0), box(1.1, 0.9, 0.1, toon(0xe53b3b), 0, 2.7, 0.45));
  const pole = cyl(0.04, 0.04, 2, toon(0xbfc3c8)); pole.position.set(0, 3.2, 0.3); c.add(pole);
  const umb = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.6, 8), toon(0xffd21a)); umb.position.set(0, 4.3, 0.3); c.add(umb);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.36), flat({ map: signTexture('LIFEGUARD', { bg: '#e53b3b', fg: '#fff', w: 400, h: 140, size: 90 }) }));
  sign.position.set(0, 2.7, 0.39); sign.rotation.y = Math.PI; c.add(sign);
  c.position.set(x, 0, z); c.rotation.y = -Math.PI / 2;
  add(c);
}

function vendingMachine(add, x, z, rot) {
  const v = new THREE.Group();
  v.add(box(1.4, 2.4, 0.9, toon(0xd62828), 0, 1.2, 0));
  const front = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.5), flat({
    map: canvasTexture(256, 384, (g) => {
      g.fillStyle = '#18181b'; g.fillRect(0, 0, 256, 384);
      const cols = ['#a6e22e', '#ffd21a', '#ff5f5f', '#7df9ff'];
      for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { g.fillStyle = cols[(r + c) % 4]; g.fillRect(18 + c * 58, 22 + r * 70, 40, 52); }
    }),
  }));
  front.position.set(-0.15, 1.45, 0.46); v.add(front);
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.4), flat({ map: signTexture('VOLT', { bg: '#18181b', fg: '#a6e22e', w: 400, h: 130, size: 110, border: '#a6e22e' }) }));
  logo.position.set(0, 2.15, 0.46); v.add(logo);
  v.position.set(x, 0, z); v.rotation.y = rot;
  add(v);
}

function loungers(add, x, z, n) {
  const cols = [0xffffff, 0xff7a59, 0x2bb5a8, 0xffd21a];
  for (let i = 0; i < n; i++) {
    const c = new THREE.Group(), m = toon(cols[i % cols.length]);
    c.add(box(0.6, 0.08, 1.8, m, 0, 0.35, 0));
    const back = box(0.6, 0.08, 0.7, m, 0, 0.6, 0.95); back.rotation.x = 0.8; c.add(back);
    c.add(box(0.06, 0.35, 0.06, toon(0x9aa0a6), -0.25, 0.17, -0.8), box(0.06, 0.35, 0.06, toon(0x9aa0a6), 0.25, 0.17, -0.8));
    c.add(box(0.5, 0.04, 0.9, toon(0xf2f2f2), 0, 0.4, -0.3));
    c.position.set(x, 0, z + i * 3.2); c.rotation.y = Math.PI / 2;
    add(c);
  }
}

function changingCorridor(add, zFront, wallC, { door = 3.2, len = 10, sign = 'CHANGING ROOMS' } = {}) {
  const cz = zFront - len / 2;
  add(box(door, 0.2, len, toon({ color: 0x9aa7b0, outline: false }), 0, -0.1, cz));
  add(box(0.3, 3.2, len, wallC, -door / 2 - 0.15, 1.6, cz), box(0.3, 3.2, len, wallC, door / 2 + 0.15, 1.6, cz));
  add(box(door + 0.6, 0.3, len, toon({ color: 0xcfd6dc, outline: false }), 0, 3.35, cz));
  add(box(door, 3.2, 0.3, toon(0x2b8fd6), 0, 1.6, zFront - len));
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    add(box(0.5, 2, 0.9, toon(0x3a7bd5), s * (door / 2 - 0.25), 1, zFront - 1.5 - i * 1.3));
    add(box(0.02, 0.1, 0.3, toon(0x1b1b1f), s * (door / 2 - 0.51), 1.4, zFront - 1.5 - i * 1.3));
  }
  add(box(door, 0.06, 0.6, flat({ color: 0xfff1c4 }), 0, 3.15, cz));
  const s = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.7), flat({ map: signTexture(sign, { bg: '#2b8fd6', fg: '#ffffff', w: 760, h: 160, size: sign.length > 16 ? 70 : 96 }) }));
  s.position.set(0, 3.6, zFront + 0.22); add(s);
}

// ---------------------------------------------------------------- map 1: leisure centre, sunset pouring through the windows
function indoorHall(add, { DX, DZ0, DZ1, pois }) {
  const roomH = 10, wallC = toon({ color: 0xf0dcc8, outline: false });
  add(box(0.4, roomH, DZ1 - DZ0, wallC, DX + 0.2, roomH / 2, (DZ0 + DZ1) / 2));
  add(box(DX * 2, roomH, 0.4, wallC, 0, roomH / 2, DZ1 + 0.2));
  const door = 3.2;
  add(box(DX - door / 2, roomH, 0.4, wallC, -(DX + door / 2) / 2, roomH / 2, DZ0 - 0.2));
  add(box(DX - door / 2, roomH, 0.4, wallC, (DX + door / 2) / 2, roomH / 2, DZ0 - 0.2));
  add(box(door, roomH - 3, 0.4, wallC, 0, 3 + (roomH - 3) / 2, DZ0 - 0.2));
  // the west wall is one big window: sunset outside
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(DZ1 - DZ0, roomH - 1.4), flat({ map: sunsetSky({ sunX: 0.55, sunY: 0.66, stars: false }), fog: false }));
  glass.position.set(-DX - 0.4, roomH / 2 + 0.7, (DZ0 + DZ1) / 2); glass.rotation.y = Math.PI / 2; add(glass);
  add(box(0.4, 1.4, DZ1 - DZ0, wallC, -DX - 0.2, 0.7, (DZ0 + DZ1) / 2));
  const frame = toon(0x2a2236);
  for (let i = 0; i <= 8; i++) add(box(0.25, roomH - 1.4, 0.25, frame, -DX - 0.2, roomH / 2 + 0.7, DZ0 + i * (DZ1 - DZ0) / 8));
  add(box(0.25, 0.25, DZ1 - DZ0, frame, -DX - 0.2, 5.3, (DZ0 + DZ1) / 2), box(0.25, 0.3, DZ1 - DZ0, frame, -DX - 0.2, roomH - 0.1, (DZ0 + DZ1) / 2));
  // warm light shafts falling across the hall
  const rayTex = canvasTexture(64, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,200,120,0.3)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); });
  const rayMat = new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  rayMat.userData.outlineParameters = { visible: false };
  for (let i = 0; i < 6; i++) {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 16), rayMat);
    ray.position.set(-DX + 6, 4.5, DZ0 + 5 + i * 6); ray.rotation.set(0, 0, -1.0);
    ray.userData.dynamic = true; add(ray);
  }
  const stripe = toon({ color: 0x2b8fd6, outline: false });
  add(box(0.05, 0.6, DZ1 - DZ0, stripe, DX - 0.01, 1.4, (DZ0 + DZ1) / 2), box(DX * 2, 0.6, 0.05, stripe, 0, 1.4, DZ1 - 0.01));
  add(box(DX * 2 + 3, 0.3, DZ1 - DZ0 + 1, toon({ color: 0x8c7a8e, outline: false }), -1, roomH + 0.15, (DZ0 + DZ1) / 2));
  for (let z = DZ0 + 4; z < DZ1 - 2; z += 6) for (const x of [-5, 5]) add(box(3.4, 0.08, 1.2, flat({ color: 0xffe6b8 }), x, roomH - 0.04, z));
  changingCorridor(add, DZ0, wallC);
  const norun = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.8), flat({ map: signTexture('NO RUNNING', { bg: '#ffffff', fg: '#e53b3b', w: 600, h: 200, size: 120, border: '#e53b3b' }) }));
  norun.position.set(DX - 0.02, 3.2, -4); norun.rotation.y = -Math.PI / 2; add(norun);
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.7, 24), flat({ map: canvasTexture(256, 256, (g) => {
    g.fillStyle = '#1b1b1f'; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
    g.strokeStyle = '#1b1b1f'; g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(60, 128); g.moveTo(128, 128); g.lineTo(150, 60); g.stroke();
  }) }));
  clock.position.set(0, 6.5, DZ1 - 0.02); clock.rotation.y = Math.PI; add(clock);
  motes(add, -DX + 1, DX - 2, DZ0 + 2, DZ1 - 2, 0.5, 8);
  pois.push(new THREE.Vector3(0, 6.5, DZ1), new THREE.Vector3(-DX - 1, 5, 2), new THREE.Vector3(-DX - 1, 4, -8));
}

// ---------------------------------------------------------------- map 2: rooftop lido above the city
function rooftop(add, { DX, DZ0, DZ1, pois, POOL }) {
  skyDome(add);
  const roof = toon({ color: 0x8c7f86, outline: false });
  slabAround(add, roof, DX + 4, DZ0 - 4, DZ1 + 4, POOL);
  const par = toon(0xe9d8c4);
  add(box(0.4, 1.1, DZ1 - DZ0 + 8, par, -DX - 4, 0.25, (DZ0 + DZ1) / 2), box(0.4, 1.1, DZ1 - DZ0 + 8, par, DX + 4, 0.25, (DZ0 + DZ1) / 2), box(DX * 2 + 8, 1.1, 0.4, par, 0, 0.25, DZ1 + 4));
  // city skyline all round, windows lit
  const winTex = canvasTexture(128, 256, (g) => {
    g.fillStyle = '#2b2140'; g.fillRect(0, 0, 128, 256);
    for (let y = 8; y < 256; y += 16) for (let x = 8; x < 128; x += 14) { g.fillStyle = Math.random() < 0.45 ? '#ffd27a' : '#3d2f58'; g.fillRect(x, y, 8, 9); }
  });
  const bmats = [0, 1, 2, 3].map((i) => { const t = winTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 + i * 0.4, 2 + i * 0.6); return toon({ map: t, outline: false }); });
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + rnd(-0.05, 0.05), r = rnd(55, 95), h = rnd(14, 50), w = rnd(6, 14);
    const b = box(w, h, w, bmats[i % 4], Math.sin(a) * r, h / 2 - 20, Math.cos(a) * r + (DZ0 + DZ1) / 2);
    b.rotation.y = a; add(b);
  }
  // string lights over the pool
  const bulbs = [flat({ color: 0xfff1b0 }), flat({ color: 0xff9ad5 }), flat({ color: 0x9ef0ff })];
  for (let k = 0; k < 4; k++) {
    const z = DZ0 + 5 + k * ((DZ1 - DZ0 - 10) / 3);
    for (let i = 0; i <= 22; i++) {
      const t = i / 22, b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), bulbs[i % 3]);
      b.position.set(-DX + t * DX * 2, 5.2 - Math.sin(t * Math.PI) * 1.1, z); add(b);
    }
    for (const s of [-1, 1]) { const p = cyl(0.06, 0.06, 5.4, toon(0x3a3142)); p.position.set(s * DX, 2.7, z); add(p); }
  }
  // changing cabin + water tank
  add(box(DX * 2, 3.6, 0.4, toon(0xf4c27a), -0, 1.8, DZ0 - 0.2));
  changingCorridor(add, DZ0 - 0.1, toon({ color: 0xffe0b0, outline: false }), { len: 9 });
  const tank = cyl(1.6, 1.6, 3, toon(0x6c8aa8), 16); tank.position.set(DX + 1.5, 3.2, DZ1 + 1.5); add(tank);
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(box(0.15, 1.8, 0.15, toon(0x3a3142), DX + 1.5 + lx, 0.9, DZ1 + 1.5 + lz));
  umbrellas(add, DX);
  pois.push(new THREE.Vector3(0, 5, DZ1 + 40), new THREE.Vector3(-60, 20, 0), new THREE.Vector3(0, 4.8, 0));
}

// ---------------------------------------------------------------- map 3: palm beach lido by the sea
function beach(add, { DX, DZ0, DZ1, pois, POOL }) {
  skyDome(add, { sunY: 0.66, rotY: Math.PI });
  slabAround(add, toon({ color: 0xf2cf94, outline: false }), 70, -60, DZ1 + 9, POOL);
  const seaTex = canvasTexture(512, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#3b2f6e'); gr.addColorStop(0.6, '#c25a7a'); gr.addColorStop(1, '#ff9a5a');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 180; i++) { const y = 512 - Math.pow(Math.random(), 1.6) * 512, w = (y / 512) * 60 + 10; g.fillStyle = `rgba(255,230,160,${0.3 + Math.random() * 0.5})`; g.fillRect(256 - w * (Math.random() * 1.4 - 0.2), y, w, 2); }
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 300), flat({ map: seaTex }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.9, DZ1 + 159); sea.userData.dynamic = true; add(sea);
  seaTex.wrapS = THREE.RepeatWrapping; add.tick((dt) => { seaTex.offset.x += dt * 0.004; });
  add(box(DX * 2 + 10, 0.8, 0.5, toon(0xffffff), 0, 0.1, DZ1 + 6));
  for (let i = -10; i <= 10; i++) add(box(0.06, 0.9, 0.06, toon(0x2bb5a8), i * (DX + 5) / 10, 0.9, DZ1 + 6));
  add(box(DX * 2 + 10, 0.08, 0.08, toon(0x2bb5a8), 0, 1.35, DZ1 + 6));
  for (const [x, z] of [[-DX - 2, -12], [-DX - 2.5, 0], [-DX - 2, 12], [DX + 2.5, -10], [DX + 2.8, 9], [-8, DZ1 + 9], [9, DZ1 + 10], [-DX - 8, DZ1 + 2], [DX + 9, -2]]) palm(add, x, z);
  const stripes = [0xff6f61, 0x2bb5a8, 0xffd21a, 0x7b6cf6];
  for (let i = 0; i < 8; i++) {
    const x = -DX + 1.4 + i * 2.6; if (Math.abs(x) < 3) continue;
    hut(add, x, DZ0 - 0.4, stripes[i % 4]);
  }
  changingCorridor(add, DZ0, toon({ color: 0xfbe7c6, outline: false }), { len: 8, sign: 'CHANGING HUTS' });
  umbrellas(add, DX);
  const fl = new THREE.Group(), pink = toon(0xff8fc8);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.25, 10, 20), pink); ring.rotation.x = Math.PI / 2; ring.position.y = 0.25; fl.add(ring);
  const neck = cyl(0.12, 0.14, 1.1, pink); neck.position.set(0, 0.9, 0.55); neck.rotation.x = -0.25; fl.add(neck);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), pink); hd.position.set(0, 1.45, 0.75); fl.add(hd);
  const bk = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.25, 8), toon(0x1b1b1f)); bk.rotation.x = 2.2; bk.position.set(0, 1.35, 0.95); fl.add(bk);
  fl.position.set(DX - 2, 0, -12); add(fl);
  pois.push(new THREE.Vector3(0, 2, DZ1 + 80), new THREE.Vector3(-DX - 2, 6, 0), new THREE.Vector3(DX - 2, 1.2, -12));
}

function palm(add, x, z) {
  const trunkM = toon(0x9a6a3c), leafM = toon(0x2f9e57), leafD = toon(0x217a42);
  const lx = rnd(-0.12, 0.12), lz = rnd(-0.12, 0.12);
  let px = x, py = 0, pz = z;
  for (let i = 0; i < 7; i++) {
    const seg = cyl(0.22 - i * 0.015, 0.26 - i * 0.015, 1.05, trunkM, 8);
    px += lx * i * 0.25; pz += lz * i * 0.25;
    seg.position.set(px, py + 0.5, pz); seg.rotation.set(lz * 1.5, 0, -lx * 1.5); add(seg);
    py += 1.0;
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.35, 3.2, 4), i % 2 ? leafM : leafD);
    leaf.scale.set(1, 1, 0.25);
    leaf.position.set(px + Math.sin(a) * 1.3, py - 0.2, pz + Math.cos(a) * 1.3);
    leaf.rotation.set(Math.cos(a) * 1.9, 0, -Math.sin(a) * 1.9);
    add(leaf);
  }
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), toon(0x5a3a1c)); c.position.set(px + Math.sin(i * 2) * 0.25, py - 0.25, pz + Math.cos(i * 2) * 0.25); add(c); }
}

function hut(add, x, z, color) {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) g.add(box(0.36, 2.4, 2, toon(i % 2 ? 0xffffff : color), -0.9 + i * 0.36, 1.2, 0));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1, 4), toon(color)); roof.rotation.y = Math.PI / 4; roof.position.y = 2.9; g.add(roof);
  g.add(box(0.7, 1.6, 0.05, toon(0x7a4a2a), 0, 0.85, 1.01));
  g.position.set(x, 0, z - 1); add(g);
}

function umbrellas(add, DX) {
  const cols = [0xff6f61, 0x2bb5a8, 0xffd21a];
  for (let i = 0; i < 3; i++) {
    const x = DX - 2.5, z = -14 + i * 9;
    const p = cyl(0.05, 0.05, 2.6, toon(0xffffff)); p.position.set(x, 1.3, z); add(p);
    const u = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.6, 10), toon(cols[i])); u.position.set(x, 2.7, z); add(u);
    add(box(0.8, 0.5, 0.8, toon(0xffffff), x + 1.2, 0.25, z));
  }
}
