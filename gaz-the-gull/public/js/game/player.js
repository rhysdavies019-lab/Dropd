// Gaz in first person: the camera is his eyes, his two white feathery wings hold a wooden mop
// whose head sits on the floor in the world. The AI (agent.js) drives this; the rig makes it look physical:
// smoothed looking, head bob, wing sway, a mop head that lags and drags.
import * as THREE from 'three';
import { toon, canvasTexture } from './toon.js';

const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const v = () => new THREE.Vector3();
const _m = new THREE.Matrix4(), _up = new THREE.Vector3(0, 1, 0);

function feather(len, wid, mat) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), mat);
  m.scale.set(wid, wid * 0.35, len);
  return m;
}

function makeWing(side) {
  // built pointing along +z (shoulder at 0, grip at z = 1); scaled to length each frame
  const g = new THREE.Group();
  const white = toon({ color: 0xffffff, emissive: 0x5a5a62 }), cream = toon({ color: 0xf4f1ea, emissive: 0x4e4e56 }), grey = toon(0xb9c0c8), dark = toon(0x8e979f);
  const arm = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), white);
  arm.scale.set(0.07, 0.055, 0.56); arm.position.z = 0.46; g.add(arm);
  // trailing feathers along the outer edge (scalloped silhouette)
  for (let i = 0; i < 6; i++) {
    const f = feather(0.17 - i * 0.012, 0.045, i % 2 ? cream : white);
    f.position.set(side * (0.1 + i * 0.006), -0.02, 0.12 + i * 0.13);
    f.rotation.y = side * (0.55 - i * 0.04); g.add(f);
    const tip = feather(0.07, 0.05, i % 2 ? grey : dark);
    tip.position.set(side * (0.1 + i * 0.006) + side * Math.sin(0.55 - i * 0.04) * 0.2, -0.025, 0.12 + i * 0.13 + Math.cos(0.55 - i * 0.04) * 0.2);
    tip.rotation.y = f.rotation.y; g.add(tip);
  }
  // fluffy top edge
  for (let i = 0; i < 4; i++) {
    const f = feather(0.1, 0.045, white);
    f.position.set(-side * 0.07, 0.04, 0.25 + i * 0.17); f.rotation.y = -side * 0.4; g.add(f);
  }
  // feather "fingers" wrapped round the handle at the tip
  const hand = new THREE.Group(); hand.position.z = 1; g.add(hand);
  for (let i = 0; i < 4; i++) {
    const a = -1.2 + i * 0.75;
    const f = feather(0.07, 0.035, i === 3 ? grey : white);
    f.position.set(Math.sin(a) * 0.055 * side, Math.cos(a) * 0.055, (i - 1.5) * 0.03);
    f.rotation.set(0, side * 0.3, a * side);
    hand.add(f);
  }
  const cuff = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), white); cuff.position.z = 0.93; cuff.scale.set(1, 0.8, 1.2); g.add(cuff);
  return g;
}

// a rotary floor scrubber: spinning brush deck with a vented motor cover, a ring of soapy foam,
// and a pole up to a T-bar that Gaz holds in both wings
function makeScrubber() {
  const g = new THREE.Group();
  const teal = toon(0x1d6b73), dark = toon(0x22313a), chrome = toon(0xd9dee4);
  // spinning brush skirt underneath
  const brushTex = canvasTexture(256, 32, (c, w, h) => {
    c.fillStyle = '#2b2f33'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 4) { c.fillStyle = x % 8 ? '#4a5157' : '#1a1d20'; c.fillRect(x, 0, 2, h); }
  }, { repeat: [4, 1] });
  const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.49, 0.06, 32), toon({ map: brushTex }));
  brush.position.y = 0.03; g.add(brush);
  // the deck
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.1, 32), teal); deck.position.y = 0.1; g.add(deck);
  const bumper = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.028, 8, 40), dark); bumper.rotation.x = Math.PI / 2; bumper.position.y = 0.12; g.add(bumper);
  // vented motor cover on top
  const ventTex = canvasTexture(256, 256, (c) => {
    c.fillStyle = '#b9925e'; c.beginPath(); c.arc(128, 128, 128, 0, 7); c.fill();
    c.strokeStyle = '#3a2a18'; c.lineWidth = 7;
    for (let r = 26; r < 122; r += 16) for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(128, 128, r, k * 1.047 + 0.12, k * 1.047 + 0.92); c.stroke(); }
    c.fillStyle = '#3a2a18'; c.beginPath(); c.arc(128, 128, 14, 0, 7); c.fill();
  });
  const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.1, 28), toon(0xb9925e)); cover.position.y = 0.2; g.add(cover);
  const vent = new THREE.Mesh(new THREE.CircleGeometry(0.24, 28), toon({ map: ventTex, outline: false })); vent.rotation.x = -Math.PI / 2; vent.position.y = 0.251; g.add(vent);
  // little solution tank + pole yoke at the back
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.12), toon(0xf2efe6)); tank.position.set(0.14, 0.24, -0.3); g.add(tank);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), toon(0xe53b3b)); cap.position.set(0.14, 0.335, -0.3); g.add(cap);
  for (const sx of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.22), chrome); arm.position.set(sx * 0.07, 0.24, -0.32); arm.rotation.x = -0.5; g.add(arm); }
  // foam ring round the edge
  const foamMat = toon({ color: 0xf4f7f8, emissive: 0x2a2a30, outline: false });
  const foam = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), foamMat);
    f.position.set(Math.sin(a) * 0.5, 0.03, Math.cos(a) * 0.5);
    f.userData.a = a; f.userData.ph = Math.random() * 6; f.userData.s = 0.7 + Math.random() * 0.8;
    g.add(f); foam.push(f);
  }
  return { group: g, brush, foam };
}

function makeTBar() {
  const g = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 10), toon(0xc9ced4)); bar.rotation.z = Math.PI / 2; g.add(bar);
  for (const sx of [-1, 1]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.12, 10), toon(0x22313a)); grip.rotation.z = Math.PI / 2; grip.position.x = sx * 0.17; g.add(grip);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 10), toon(0xc9ced4)); g.add(hub);
  return g;
}

// the big ride-on scrubber (Team Gaz big gift): Gaz sits on it, wings on the steering wheel
function makeRideOn() {
  const g = new THREE.Group();
  const yellow = toon(0xf2c12e), dark = toon(0x22313a), grey = toon(0x8e979f), black = toon(0x1b1b1f);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 1.2), yellow); body.position.set(0, 0.38, 0.05); g.add(body);
  const bonnet = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.32, 0.85), yellow); bonnet.position.set(0, 0.6, 0.85); bonnet.rotation.x = 0.12; g.add(bonnet);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.07, 0.87), black); stripe.position.set(0, 0.62, 0.85); stripe.rotation.x = 0.12; g.add(stripe);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.04), dark); grille.position.set(0, 0.55, 1.29); g.add(grille);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 10), grey); column.position.set(0, 0.88, 0.42); column.rotation.x = -0.55; g.add(column);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 8, 28), dark); wheel.position.set(0, 1.12, 0.3); wheel.rotation.x = -1.0; g.add(wheel);
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.03), dark); wheel.add(spoke);
  for (const sx of [-1, 1]) for (const sz of [-0.35, 0.95]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 16), black); w.rotation.z = Math.PI / 2; w.position.set(sx * 0.62, 0.2, sz); g.add(w);
  }
  // wide squeegee + brushes out front
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.09, 0.14), dark); bar.position.set(0, 0.07, 1.55); g.add(bar);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.4), grey); arm.position.set(0, 0.12, 1.35); g.add(arm);
  const foamMat = toon({ color: 0xf4f7f8, emissive: 0x2a2a30, outline: false });
  const foam = [];
  for (let i = 0; i < 18; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), foamMat); f.position.set(-1.2 + i * 0.14, 0.04, 1.66); f.userData.ph = Math.random() * 6; g.add(f); foam.push(f); }
  const beacons = [];
  for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffa31a })); b.position.set(sx * 0.45, 0.8, 1.2); b.material.userData.outlineParameters = { visible: false }; g.add(b); beacons.push(b); }
  g.traverse((c) => { if (c.isMesh) c.castShadow = true; });
  return { group: g, wheel, foam, beacons };
}

export class Player {
  constructor(scene, world, cfg) {
    this.scene = scene; this.world = world; this.cfg = cfg;
    const P = cfg.player;
    this.camera = new THREE.PerspectiveCamera(cfg.graphics.fov || 72, 1080 / 1920, 0.05, 200);
    this.camera.rotation.order = 'YXZ';
    scene.add(this.camera);

    // body (placed properly by agent.reset once a map is loaded)
    this.x = 0; this.z = 0; this.yaw = 0;                 // yaw 0 = facing the deep end (+z)
    this.speed = 0;                                       // current walking speed (m/s)
    this.bobPhase = 0;
    // head (look) relative to body, smoothed
    this.lookYaw = 0; this.lookPitch = -0.35;
    this.tLookYaw = 0; this.tLookPitch = -0.35;
    this.lookPoint = null;                                // world point to look at, or null

    // mop
    this.mop = { lateral: 0, reach: 2.2, down: true, scale: 1 };
    this.head = v().set(0, 0, 1.25);
    this.headPrev = this.head.clone();
    this.headVel = v();
    this.handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 1, 10), toon(0xc9ced4));   // the scrubber's pole
    this.handle.geometry.translate(0, 0.5, 0);
    scene.add(this.handle);
    const sc = makeScrubber();
    this.mopHead = sc.group; this.brush = sc.brush; this.foam = sc.foam;
    this.mopDirt = 0;
    this.spin = 0;                                         // brush speed, spins up when it touches the floor
    this.mopHead.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    this.handle.castShadow = true;
    scene.add(this.mopHead);
    this.tbar = makeTBar();
    this.camera.add(this.tbar);

    // wings live in camera space
    this.wings = [makeWing(-1), makeWing(1)];
    for (const w of this.wings) this.camera.add(w);
    this.shoulders = [v().set(-0.3, -0.62, -0.26), v().set(0.3, -0.62, -0.26)];
    this.grip = v().set(0, -0.36, -0.58);               // where the upper wing holds the handle (camera space)

    // extra camera motion for reactions (Phase 2+): offsets added on top of everything
    // fx = what's applied, fxT = targets the reaction moves set (smoothed so moves blend into each other)
    // drop: lets go of the scrubber · lift: raises the T-bar (fist pump) · palm: a wing over the face
    this.fx = { pitch: 0, roll: 0, y: 0, shake: 0, yaw: 0, drop: 0, lift: 0, palm: 0 };
    this.fxT = { pitch: 0, roll: 0, y: 0, yaw: 0, drop: 0, lift: 0, palm: 0 };
    this.fovKick = 0;                                     // speed boost widens the view a touch
    // ride-on scrubber (Team Gaz big)
    this.ride = 0; this.rideK = 0;
    const ro = makeRideOn();
    this.rideOn = ro.group; this.rideParts = ro;
    this.rideOn.visible = false;
    scene.add(this.rideOn);
    // super-mop glow ring round the scrubber
    this.glow = 0;
    this.glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.glowRing.material.userData.outlineParameters = { visible: false };
    this.glowRing.rotation.x = Math.PI / 2; this.glowRing.position.y = 0.05;
    this.mopHead.add(this.glowRing);
    this.t = 0;
    this.onStep = null;
  }

  get forward() { return [Math.sin(this.yaw), Math.cos(this.yaw)]; }
  get right() { return [-Math.cos(this.yaw), Math.sin(this.yaw)]; }

  // world point the mop head is aiming for
  headTarget() {
    const [fx, fz] = this.forward, [rx, rz] = this.right;
    const k = this.rideK > 0.5 ? 1 : 0;                   // on the ride-on: cleaning bar fixed out front
    const reach = k ? 1.55 : this.mop.reach, lat = k ? 0 : this.mop.lateral;
    const x = this.x + fx * reach + rx * lat;
    const z = this.z + fz * reach + rz * lat;
    return [x, z];
  }

  look(yaw, pitch) { this.lookPoint = null; this.tLookYaw = yaw; this.tLookPitch = pitch; }
  lookAt(p) { this.lookPoint = p; }

  update(dt, skillK) {
    this.t += dt;
    const P = this.cfg.player, W = this.world;
    const floor = W.floorY(this.x, this.z);

    // ---------------------------------------------------------- where the head points
    if (this.lookPoint) {
      const eye = floor + P.eyeHeight;
      const dx = this.lookPoint.x - this.x, dz = this.lookPoint.z - this.z;
      this.tLookYaw = Math.max(-1.7, Math.min(1.7, angDiff(this.yaw, Math.atan2(dx, dz))));
      this.tLookPitch = Math.max(-1.0, Math.min(0.8, Math.atan2(this.lookPoint.y - eye, Math.hypot(dx, dz))));
    }
    const ls = lerp(P.lookSmoothing[0], P.lookSmoothing[1], skillK);
    this.lookYaw = damp(this.lookYaw, this.tLookYaw, ls, dt);
    this.lookPitch = damp(this.lookPitch, this.tLookPitch, ls, dt);

    // ---------------------------------------------------------- head bob
    const moving = Math.min(1, this.speed / 1.2);
    const prev = this.bobPhase;
    this.bobPhase += dt * (this.speed > 0.05 ? 3.4 + this.speed * 2.2 : 0);
    if (Math.floor(prev / Math.PI) !== Math.floor(this.bobPhase / Math.PI)) this.onStep?.();
    const bob = Math.abs(Math.sin(this.bobPhase)) * P.headBob * moving * 1.4 - P.headBob * moving * 0.7;
    const sway = Math.sin(this.bobPhase) * 0.012 * moving;
    const breathe = Math.sin(this.t * 1.7) * 0.006;
    // reaction moves: damp towards their targets
    for (const k in this.fxT) this.fx[k] = damp(this.fx[k], this.fxT[k], k === 'drop' ? 7 : 9, dt);
    this.rideK = damp(this.rideK, this.ride, 4, dt);
    const fov = (this.cfg.graphics.fov || 72) + this.fovKick;
    if (Math.abs(this.camera.fov - fov) > 0.05) { this.camera.fov = damp(this.camera.fov, fov, 4, dt); this.camera.updateProjectionMatrix(); }
    const shake = this.fx.shake + (this.envShake || 0);
    const sx = shake ? (Math.random() - 0.5) * shake : 0, sy = shake ? (Math.random() - 0.5) * shake : 0;

    const cam = this.camera;
    cam.position.set(this.x + this.right[0] * sway, floor + P.eyeHeight + 0.22 * this.rideK + bob * (1 - this.rideK * 0.7) + breathe + this.fx.y, this.z + this.right[1] * sway);
    cam.rotation.set(this.lookPitch + this.fx.pitch + sy * 0.5, this.yaw + this.lookYaw + Math.PI + this.fx.yaw + sx * 0.5, Math.sin(this.bobPhase) * 0.012 * moving + this.fx.roll);
    cam.updateMatrixWorld(true);

    // ---------------------------------------------------------- mop head: chases its target with a bit of drag
    const [tx, tz] = this.headTarget();
    const follow = this.mop.down ? 9 : 14;
    this.headPrev.copy(this.head);
    this.head.x = damp(this.head.x, tx, follow, dt);
    this.head.z = damp(this.head.z, tz, follow, dt);
    // keep it in the pool
    const p = W.pool;
    this.head.x = Math.max(p.x0 + 0.28, Math.min(p.x1 - 0.28, this.head.x));
    this.head.z = Math.max(p.z0 + 0.15, Math.min(p.z1 - 0.15, this.head.z));
    const lift = this.mop.down || this.fx.drop > 0.3 || this.rideK > 0.5 ? 0 : 0.12 + Math.abs(Math.sin(this.t * 3)) * 0.04;
    this.head.y = W.floorY(this.head.x, this.head.z) + lift;
    this.headVel.subVectors(this.head, this.headPrev).divideScalar(Math.max(dt, 1e-4));

    // T-bar in both wings; it rocks a little as he swings the machine side to side
    const lean = Math.max(-0.35, Math.min(0.35, -this.mop.lateral * 0.35));
    const raise = this.fx.lift, drop = this.fx.drop;
    const gripL = this.grip.clone().add(v().set(Math.sin(this.t * 1.3) * 0.005 + lean * 0.05, Math.sin(this.t * 1.1) * 0.005 + raise * 0.9, -raise * 0.25));
    let tbRot = [0.15 + raise * 1.2, lean * 0.6, lean * 0.5];
    if (drop > 0.01) {
      // let go: the pole falls back towards Gaz and the T-bar lands on the floor in front of his feet
      const [bfx, bfz] = this.forward;
      const fallen = v().set(this.head.x - bfx * 1.3, W.floorY(this.head.x - bfx * 1.3, this.head.z - bfz * 1.3) + 0.04, this.head.z - bfz * 1.3);
      const local = cam.worldToLocal(fallen);
      gripL.lerp(local, drop);
      tbRot = tbRot.map((r, i) => lerp(r, [1.4, 0.3, 0.2][i], drop));
    }
    this.tbar.position.copy(gripL);
    this.tbar.rotation.set(...tbRot);
    this.tbar.updateMatrixWorld(true);
    const grip = this.tbar.localToWorld(v());
    // pole from the machine up to the T-bar
    const top = v().copy(this.head).add(v().set(0, 0.24, 0)).addScaledVector(v().set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), 0.3);
    const dir = v().subVectors(grip, top), len = dir.length();
    dir.normalize();
    this.handle.position.copy(top);
    this.handle.quaternion.setFromUnitVectors(v().set(0, 1, 0), dir);
    this.handle.scale.set(1, len, 1);

    // the machine faces along the pole; brush spins, foam churns while it's on the floor
    const yawHead = Math.atan2(dir.x, dir.z) + Math.PI;
    this.mopHead.position.copy(this.head);
    this.mopHead.rotation.set(-drop * 0.18, yawHead, 0);
    this.mopHead.scale.setScalar(this.mop.scale);
    this.spin = damp(this.spin, drop > 0.5 ? 0 : this.mop.down ? 1 : 0.25, 3, dt);
    this.glowRing.material.opacity = damp(this.glowRing.material.opacity, this.glow ? 0.75 + Math.sin(this.t * 9) * 0.2 : 0, 5, dt);
    this.glowRing.visible = this.glowRing.material.opacity > 0.02;
    this.glowRing.rotation.z += dt * 3;
    this.brush.rotation.y += dt * 28 * this.spin;
    this.mopHead.position.y += Math.sin(this.t * 60) * 0.003 * this.spin;   // motor judder
    for (const f of this.foam) {
      const k = this.spin * f.userData.s * (0.75 + 0.35 * Math.sin(this.t * 7 + f.userData.ph));
      f.scale.set(k * 1.3, k * 0.7, k * 1.3);
      f.visible = this.mop.down;
    }

    // ---------------------------------------------------------- ride-on: swap the walk-behind scrubber for the big machine
    const riding = this.rideK > 0.5;
    this.rideOn.visible = riding;
    this.mopHead.visible = this.handle.visible = this.tbar.visible = !riding;
    if (riding) {
      const ro = this.rideOn, rp = this.rideParts;
      ro.position.set(this.x, floor, this.z); ro.rotation.y = this.yaw;
      ro.position.y += Math.sin(this.t * 40) * 0.004;                       // engine rumble
      rp.wheel.rotation.z = -this.lookYaw * 1.5 + Math.sin(this.t * 0.9) * 0.2;
      for (const f of rp.foam) { const k = 0.8 + 0.4 * Math.sin(this.t * 8 + f.userData.ph); f.scale.set(k, k * 0.6, k); }
      rp.beacons.forEach((b, i) => { b.visible = Math.sin(this.t * 8 + i * Math.PI) > 0; });
      ro.updateMatrixWorld(true);
    }

    // ---------------------------------------------------------- wings hold the two ends of the T-bar (or the steering wheel)
    let ends = [this.tbar.localToWorld(v().set(-0.17, 0, 0)), this.tbar.localToWorld(v().set(0.17, 0, 0))];
    if (riding) ends = [this.rideParts.wheel.localToWorld(v().set(-0.16, 0, 0)), this.rideParts.wheel.localToWorld(v().set(0.16, 0, 0))];
    for (let i = 0; i < 2; i++) {
      const w = this.wings[i], sh = this.shoulders[i].clone();
      sh.y += Math.sin(this.bobPhase + i) * 0.015 * moving + Math.sin(this.t * 1.6 + i) * 0.008;
      w.position.copy(sh);
      let end = cam.worldToLocal(ends[i].clone());
      // dropped the scrubber: wings flop down out of view
      if (drop > 0.01) end.lerp(v().set(i ? 0.36 : -0.36, -1.05, -0.12), Math.min(1, drop * 1.2));
      // facepalm: one wing comes up over the eyes
      if (i === 0 && this.fx.palm > 0.01) end.lerp(v().set(0.05, -0.13, -0.3), this.fx.palm);
      // orient in camera space (camera's up), so the wing doesn't roll when the head pitches
      _m.lookAt(end, sh, _up); w.quaternion.setFromRotationMatrix(_m);
      w.scale.set(1, 1, Math.max(0.15, sh.distanceTo(end)));
    }
  }
}
