// The three ways the Gaz cam can draw Gaz. All of them take the same state names (see states.js):
//   play(state, ms) → Promise<boolean>   (false if something newer interrupted it)
//   has(state), setTalk(amp 0..1), setMood(level), cancel(), busy
import { GazRig } from '../gaz-rig.js';
import { DURATION } from './states.js';

const wait = (ms, token) => new Promise((res) => { const t0 = performance.now(); const chk = () => (token.cancelled ? res(false) : performance.now() - t0 >= ms ? res(true) : setTimeout(chk, 30)); chk(); });
const rand = (a, b) => a + Math.random() * (b - a);

// ------------------------------------------------------------------------------------------------
// 1. The illustrated stand-in: the hand-drawn layered SVG rig, in streamer mode (old desk, chips, can and
//    corkboard hidden; the Gaz cam room draws the streaming desk round him). Used until pose images arrive.
export class StandInRenderer {
  static async create(el) {
    el.innerHTML = await (await fetch('/assets/character/gaz.svg')).text();
    const r = new StandInRenderer();
    r.rig = new GazRig(el.querySelector('svg'), { streamer: true, gameDir: { x: -0.7, y: -0.6 } });
    r.ownFeathers = true;          // the rig throws its own feathers when he rages
    return r;
  }
  get name() { return 'stand-in'; }
  has() { return true; }
  play(state, ms) { return this.rig.run(state, { ms: ms ?? DURATION[state] }); }
  get busy() { return this.rig.busy; }
  cancel() { this.rig.cancel(); }
  setTalk(a) { this.rig.flags.talk = true; this.rig.setTalk(a); }
  setMood(m) { this.rig.setMood(m); }
  recoverStep() { return this.rig.recoverStep(); }
}

// ------------------------------------------------------------------------------------------------
// 2. Sprites: illustrated pose images in assets/character/poses/, brought to life in code.
//    <state>.png      the pose (transparent background, Gaz from the chest up)
//    <state>_talk.png optional: same pose with the beak open (swapped in time with his speech)
//    <state>_blink.png optional: same pose with the eyes shut
//    (.png, .webp or .jpg). A state with no image falls back (states.js) and finally to idle.png.
export class SpriteRenderer {
  static async create(el, opts = {}) {
    let files = [];
    try { files = (await (await fetch('/api/poses')).json()).files || []; } catch {}
    const map = {};
    for (const f of files) {
      const m = f.match(/^([a-z_]+?)(_talk|_blink)?\.(png|webp|jpe?g)$/i);
      if (!m) continue;
      const [, st, kind] = m;
      (map[st.toLowerCase()] ||= {})[kind ? kind.slice(1).toLowerCase() : 'base'] = `/assets/character/poses/${f}`;
    }
    if (!map.idle?.base) return null;          // no idle pose yet: use the stand-in
    const r = new SpriteRenderer(el, map, opts);
    await r.preload();
    return r;
  }
  constructor(el, map, opts) {
    this.el = el; this.map = map; this.opts = opts;
    el.innerHTML = '';
    this.wrap = document.createElement('div');
    this.wrap.className = 'gc-sprite';
    Object.assign(this.wrap.style, { position: 'absolute', inset: '0', transformOrigin: `${opts.xPct ?? 50}% ${100 - (opts.bottomPct ?? 0)}%` });
    el.append(this.wrap);
    const img = () => { const i = document.createElement('img'); i.alt = ''; i.draggable = false; Object.assign(i.style, { position: 'absolute', left: `${opts.xPct ?? 50}%`, bottom: `${opts.bottomPct ?? 0}%`, height: `${opts.heightPct || 96}%`, transform: 'translateX(-50%)', transition: 'opacity .16s linear', opacity: '0' }); this.wrap.append(i); return i; };
    this.layers = [img(), img()];       // cross-fade between poses
    this.talkImg = img(); this.talkImg.style.transition = 'none';
    this.blinkImg = img(); this.blinkImg.style.transition = 'none';
    this.front = 0; this.state = 'idle'; this.token = null;
    this.amp = 0; this.mood = 'calm';
    this.sq = { x: 1, y: 1, vx: 0, vy: 0 };          // squash-and-stretch spring
    this.blinkT = rand(2, 5); this.blinking = 0;
    this.show('idle', true);
    this.t = 0; this.last = performance.now();
    const loop = (now) => { this.tick(Math.min(0.05, (now - this.last) / 1000)); this.last = now; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  get name() { return 'sprites'; }
  async preload() { await Promise.all(Object.values(this.map).flatMap((m) => Object.values(m)).map((src) => new Promise((res) => { const i = new Image(); i.onload = i.onerror = res; i.src = src; }))); }
  has(state) { return !!this.map[state]?.base; }
  show(state, instant) {
    const m = this.map[state] || this.map.idle;
    const next = this.layers[1 - this.front], cur = this.layers[this.front];
    next.src = m.base; next.style.opacity = '1'; cur.style.opacity = instant ? '0' : '0';
    if (instant) next.style.transition = 'none'; else next.style.transition = cur.style.transition = 'opacity .16s linear';
    this.front = 1 - this.front;
    this.talkImg.src = m.talk || ''; this.blinkImg.src = m.blink || '';
    this.state = state;
    if (!instant) { this.sq.x = 1.07; this.sq.y = 0.93; }       // squash on the change, springs back
  }
  async play(state, ms) {
    this.cancel();
    const token = (this.token = { cancelled: false });
    this.show(this.has(state) ? state : 'idle');
    if (state === 'shock') { this.sq.x = 0.9; this.sq.y = 1.12; }
    const ok = await wait(ms ?? DURATION[state] ?? 2000, token);
    if (this.token === token) { this.token = null; if (state !== 'idle') this.show('idle'); }
    return ok;
  }
  get busy() { return !!this.token; }
  cancel() { if (this.token) this.token.cancelled = true; this.token = null; }
  setTalk(a) { this.amp = a; }
  setMood(m) { this.mood = m; }
  tick(dt) {
    this.t += dt;
    const t = this.t, st = this.state, s = this.sq;
    // spring the squash back to 1
    for (const k of ['x', 'y']) { const v = k === 'x' ? 'vx' : 'vy'; s[v] += (-(s[k] - 1) * 260 - s[v] * 14) * dt; s[k] += s[v] * dt; }
    const still = st === 'deadpan';
    const breathe = still ? 0.003 : this.mood === 'chaos' ? 0.02 : 0.012;
    const by = 1 + Math.sin(t * (this.mood === 'calm' ? 1.6 : 2.6)) * breathe;
    let rot = still ? 0 : Math.sin(t * 0.55) * 0.9 + Math.sin(t * 1.3) * 0.3;     // head / body sway (degrees)
    let tx = 0, ty = 0;
    if (st === 'rage') { tx = rand(-1, 1) * 1.2; ty = rand(-1, 1) * 0.8; rot += rand(-1.5, 1.5); }
    if (st === 'laugh' || st === 'celebrate') ty = -Math.abs(Math.sin(t * (st === 'laugh' ? 9 : 6))) * 2.2;
    if (st === 'read_chat') tx = 2.5;
    if (this.amp > 0.05) ty -= this.amp * 0.4;
    this.wrap.style.transform = `translate(${tx}%, ${ty}%) rotate(${rot}deg) scale(${s.x}, ${s.y * by})`;
    // beak in time with the speech
    this.talkImg.style.opacity = this.talkImg.getAttribute('src') && this.amp > 0.35 ? '1' : '0';
    // blinks
    this.blinkT -= dt;
    if (this.blinkT <= 0 && !still) { this.blinking = 0.13; this.blinkT = rand(2.5, 6); }
    if (this.blinking > 0) this.blinking -= dt;
    this.blinkImg.style.opacity = this.blinkImg.getAttribute('src') && this.blinking > 0 && this.amp <= 0.35 ? '1' : '0';
  }
}

// ------------------------------------------------------------------------------------------------
// 3. Model: a rigged 3D Gaz (assets/character/gaz.glb) with animation clips named after the states.
//    Rendered with three.js in the Gaz cam, with its own camera and lights: a warm key light and the blue glow
//    of the monitor. Clips cross-fade; a missing clip falls back (states.js) and finally to idle. The beak / jaw
//    bone opens with the speech volume.
export class ModelRenderer {
  static async create(el, opts = {}) {
    const THREE = await import('three');
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync(opts.file || '/assets/character/gaz.glb');
    return new ModelRenderer(el, THREE, gltf, opts);
  }
  constructor(el, THREE, gltf, opts) {
    this.THREE = THREE; this.opts = opts;
    el.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.className = 'gc-model';
    Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', left: '0', transform: 'none' });
    el.append(canvas);
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(opts.fov || 30, 1, 0.01, 100);
    // lighting: warm key from the front-left, blue monitor glow from the right, soft fill
    const key = new THREE.DirectionalLight(0xffd6a6, 2.4); key.position.set(-1.5, 2, 2.5);
    const monitor = new THREE.PointLight(0x4a8cff, 6, 6); monitor.position.set(1.6, 0.4, 0.6);
    const rim = new THREE.DirectionalLight(0xb36bff, 1.2); rim.position.set(0.5, 1.5, -2);
    this.scene.add(key, monitor, rim, new THREE.HemisphereLight(0xc9d6ff, 0x2a1a10, 0.6));
    this.model = gltf.scene;
    this.scene.add(this.model);
    // frame him from the chest up
    const box = new THREE.Box3().setFromObject(this.model), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const focusY = box.min.y + size.y * (opts.focus ?? 0.72);
    const dist = (size.y * (opts.frame ?? 0.62)) / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
    this.camera.position.set(c.x + (opts.offsetX || 0), focusY, c.z + dist);
    this.camera.lookAt(c.x, focusY - size.y * 0.04, c.z);
    // animation clips by name (case-insensitive)
    this.mixer = new THREE.AnimationMixer(this.model);
    this.clips = {};
    for (const clip of gltf.animations || []) this.clips[clip.name.toLowerCase()] = clip;
    this.actions = {};
    // jaw / beak: a bone, or a morph target
    const jawRe = new RegExp(opts.jawBone || 'jaw|beak_?low|lower_?beak|mouth', 'i');
    this.model.traverse((o) => {
      if (!this.jaw && (o.isBone || o.type === 'Object3D') && jawRe.test(o.name)) { this.jaw = o; this.jawRest = o.rotation.clone(); }
      if (!this.morph && o.morphTargetDictionary) {
        const k = Object.keys(o.morphTargetDictionary).find((n) => /jaw|mouth.?open|beak.?open/i.test(n));
        if (k) this.morph = { mesh: o, i: o.morphTargetDictionary[k] };
      }
    });
    this.amp = 0; this.jawAmt = 0; this.token = null; this.current = null;
    this.fade(this.has('idle') ? 'idle' : Object.keys(this.clips)[0]);
    this.clock = new THREE.Clock();
    const loop = () => { this.tick(this.clock.getDelta()); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  get name() { return 'model'; }
  has(state) { return !!this.clips[state]; }
  fade(state, seconds = 0.3) {
    const clip = this.clips[state]; if (!clip) return;
    const a = (this.actions[state] ||= this.mixer.clipAction(clip));
    a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.play();
    if (this.current && this.current !== a) this.current.crossFadeTo(a, seconds, false);
    this.current = a;
  }
  async play(state, ms) {
    this.cancel();
    const token = (this.token = { cancelled: false });
    this.fade(this.has(state) ? state : 'idle');
    const ok = await wait(ms ?? DURATION[state] ?? 2000, token);
    if (this.token === token) { this.token = null; if (state !== 'idle') this.fade('idle', 0.4); }
    return ok;
  }
  get busy() { return !!this.token; }
  cancel() { if (this.token) this.token.cancelled = true; this.token = null; }
  setTalk(a) { this.amp = a; }
  setMood() {}
  tick(dt) {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (w && (this.canvas.width !== Math.round(w * this.renderer.getPixelRatio()) || this._h !== h)) {
      this._h = h; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    }
    this.mixer.update(dt);
    // the beak opens with the voice (after the clip has posed the jaw, so it adds on top)
    this.jawAmt += (this.amp - this.jawAmt) * Math.min(1, dt * 18);
    const open = (this.opts.jawOpenDegrees ?? 22) * Math.PI / 180 * this.jawAmt;
    if (this.jaw) this.jaw.rotation.x += open * (this.opts.jawAxisSign ?? 1);
    if (this.morph) this.morph.mesh.morphTargetInfluences[this.morph.i] = Math.max(this.morph.mesh.morphTargetInfluences[this.morph.i] || 0, this.jawAmt);
    this.renderer.render(this.scene, this.camera);
    if (this.jaw) this.jaw.rotation.x -= open * (this.opts.jawAxisSign ?? 1);
  }
}
