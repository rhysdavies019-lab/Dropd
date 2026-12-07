// Gaz in first person: the camera is his eyes, his two white feathery wings hold a wooden mop
// whose head sits on the floor in the world. The AI (agent.js) drives this; the rig makes it look physical:
// smoothed looking, head bob, wing sway, a mop head that lags and drags.
import * as THREE from 'three';
import { toon } from './toon.js';

const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const v = () => new THREE.Vector3();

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
  arm.scale.set(0.085, 0.065, 0.56); arm.position.z = 0.46; g.add(arm);
  // trailing feathers along the outer edge (scalloped silhouette)
  for (let i = 0; i < 6; i++) {
    const f = feather(0.2 - i * 0.012, 0.055, i % 2 ? cream : white);
    f.position.set(side * (0.1 + i * 0.006), -0.02, 0.12 + i * 0.13);
    f.rotation.y = side * (0.55 - i * 0.04); g.add(f);
    const tip = feather(0.07, 0.05, i % 2 ? grey : dark);
    tip.position.set(side * (0.1 + i * 0.006) + side * Math.sin(0.55 - i * 0.04) * 0.2, -0.025, 0.12 + i * 0.13 + Math.cos(0.55 - i * 0.04) * 0.2);
    tip.rotation.y = f.rotation.y; g.add(tip);
  }
  // fluffy top edge
  for (let i = 0; i < 4; i++) {
    const f = feather(0.12, 0.06, white);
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

// a big fluffy cotton mop: chrome clamp, a mass of thick looped strands splayed on the floor
const MOP_CLEAN = [new THREE.Color(0xfbf8ee), new THREE.Color(0xeee7d4), new THREE.Color(0xdcd3bb)];
const MOP_DIRTY = [new THREE.Color(0xb3a27a), new THREE.Color(0x9c8c64), new THREE.Color(0x857652)];
function makeMopHead() {
  const g = new THREE.Group();
  const chrome = toon(0xd9dee4);
  const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.16, 12), chrome); clamp.position.y = 0.24; g.add(clamp);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 16), toon(0xe53b3b)); collar.rotation.x = Math.PI / 2; collar.position.y = 0.17; g.add(collar);
  const mats = [0, 1, 2].map((i) => new THREE.MeshToonMaterial({ color: MOP_CLEAN[i].clone(), emissive: 0x2a2a2e, gradientMap: toon(0xffffff).gradientMap }));
  for (const m of mats) m.userData.outlineParameters = { visible: true, thickness: 0.003, color: [0.08, 0.08, 0.1] };
  const puff = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), mats[0]); puff.scale.set(1, 0.6, 1); puff.position.y = 0.12; g.add(puff);
  const strands = [];
  const ring = (n, len, tilt, rad, y) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
      const geo = new THREE.CapsuleGeometry(0.052, len, 3, 6); geo.translate(0, -len / 2 - 0.02, 0);
      const st = new THREE.Mesh(geo, mats[i % 3]);
      const pivot = new THREE.Group(); pivot.position.set(Math.sin(a) * rad, y, Math.cos(a) * rad); pivot.rotation.y = a;
      st.rotation.x = -(tilt + (Math.random() - 0.5) * 0.25);
      st.userData.base = st.rotation.x; st.userData.dir = [Math.sin(a), Math.cos(a)];
      pivot.add(st); g.add(pivot); strands.push(st);
    }
  };
  ring(24, 0.3, 1.36, 0.08, 0.1);      // the outer skirt lying on the floor
  ring(16, 0.22, 1.0, 0.06, 0.14);     // fluffier middle
  ring(8, 0.14, 0.5, 0.03, 0.17);      // top tuft
  return { group: g, strands, mats };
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
    this.mop = { lateral: 0, reach: 1.25, down: true, scale: 1 };
    this.head = v().set(0, 0, 1.25);
    this.headPrev = this.head.clone();
    this.headVel = v();
    this.handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1, 10), toon(0xb07a43));
    this.handle.geometry.translate(0, 0.5, 0);
    scene.add(this.handle);
    const mh = makeMopHead();
    this.mopHead = mh.group; this.strands = mh.strands; this.mopMats = mh.mats;
    this.mopDirt = 0;                                      // strands go brown as he mops, then wring out
    scene.add(this.mopHead);

    // wings live in camera space
    this.wings = [makeWing(-1), makeWing(1)];
    for (const w of this.wings) this.camera.add(w);
    this.shoulders = [v().set(-0.3, -0.5, -0.2), v().set(0.32, -0.52, -0.24)];
    this.grip = v().set(0.05, -0.2, -0.46);               // where the upper wing holds the handle (camera space)

    // extra camera motion for reactions (Phase 2+): offsets added on top of everything
    this.fx = { pitch: 0, roll: 0, y: 0, shake: 0, yaw: 0 };
    this.t = 0;
    this.onStep = null;
  }

  get forward() { return [Math.sin(this.yaw), Math.cos(this.yaw)]; }
  get right() { return [-Math.cos(this.yaw), Math.sin(this.yaw)]; }

  // world point the mop head is aiming for
  headTarget() {
    const [fx, fz] = this.forward, [rx, rz] = this.right;
    const x = this.x + fx * this.mop.reach + rx * this.mop.lateral;
    const z = this.z + fz * this.mop.reach + rz * this.mop.lateral;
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
    const shake = this.fx.shake;
    const sx = shake ? (Math.random() - 0.5) * shake : 0, sy = shake ? (Math.random() - 0.5) * shake : 0;

    const cam = this.camera;
    cam.position.set(this.x + this.right[0] * sway, floor + P.eyeHeight + bob + breathe + this.fx.y, this.z + this.right[1] * sway);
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
    const lift = this.mop.down ? 0 : 0.12 + Math.abs(Math.sin(this.t * 3)) * 0.04;
    this.head.y = W.floorY(this.head.x, this.head.z) + lift;
    this.headVel.subVectors(this.head, this.headPrev).divideScalar(Math.max(dt, 1e-4));

    // handle from the head up to the upper wing's grip
    const grip = cam.localToWorld(this.grip.clone().add(v().set(Math.sin(this.t * 1.3) * 0.006, Math.sin(this.t * 1.1) * 0.006, 0)));
    const top = v().copy(this.head).add(v().set(0, 0.17, 0));
    const dir = v().subVectors(grip, top), len = dir.length();
    dir.normalize();
    this.handle.position.copy(top);
    this.handle.quaternion.setFromUnitVectors(v().set(0, 1, 0), dir);
    this.handle.scale.set(1, len + 0.3, 1);          // runs on past the grip, out of shot

    // head block turns so its width is across the handle
    const yawHead = Math.atan2(dir.x, dir.z);
    this.mopHead.position.copy(this.head);
    this.mopHead.rotation.set(0, yawHead, 0);
    this.mopHead.scale.setScalar(this.mop.scale);
    // strands drag behind the motion and flop about
    const lv = this.headVel;
    for (const st of this.strands) {
      const [dx, dz] = st.userData.dir;
      const c = Math.cos(yawHead), sn = Math.sin(yawHead);
      const wx = dx * c + dz * sn, wz = -dx * sn + dz * c;            // strand direction in the world
      const lead = Math.max(-1, Math.min(1, (lv.x * wx + lv.z * wz) * 0.35));
      st.rotation.x = st.userData.base + lead * 0.35 + Math.sin(this.t * 9 + dx * 5) * 0.02 * Math.min(1, lv.length());
    }
    this.mopDirt = Math.max(0, this.mopDirt - dt * 0.04);
    for (let i = 0; i < 3; i++) this.mopMats[i].color.copy(MOP_CLEAN[i]).lerp(MOP_DIRTY[i], Math.min(1, this.mopDirt));

    // ---------------------------------------------------------- wings grab the handle
    const lowerGripW = v().copy(top).addScaledVector(dir, len * 0.58);
    const grips = [cam.worldToLocal(lowerGripW.clone()), this.grip.clone()];
    // left wing takes the lower grip if the handle leans left, so the arms never cross
    const leftLower = grips[0].x < grips[1].x;
    const targets = leftLower ? [grips[0], grips[1]] : [grips[1], grips[0]];
    for (let i = 0; i < 2; i++) {
      const w = this.wings[i], sh = this.shoulders[i].clone();
      sh.y += Math.sin(this.bobPhase + i) * 0.015 * moving + Math.sin(this.t * 1.6 + i) * 0.008;
      w.position.copy(sh);
      w.lookAt(cam.localToWorld(targets[i].clone()));   // lookAt takes a world point (+z faces it)
      const d = sh.distanceTo(targets[i]);
      w.scale.set(1, 1, d);
    }
  }
}
