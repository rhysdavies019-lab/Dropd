// Toon look shared by everything: 3-band shading + optional ink outlines.
import * as THREE from 'three';

let gradient;
export function gradientMap() {
  if (gradient) return gradient;
  const data = new Uint8Array([90, 90, 90, 255, 185, 185, 185, 255, 255, 255, 255, 255]);
  gradient = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  return gradient;
}

const cache = new Map();
// toon(color) / toon({ color, map, outline:false, ... })
export function toon(opts) {
  if (typeof opts === 'number' || typeof opts === 'string') opts = { color: opts };
  const { outline = true, ...rest } = opts;
  const key = !rest.map && !rest.emissiveMap && !rest.transparent ? JSON.stringify([rest, outline]) : null;
  if (key && cache.has(key)) return cache.get(key);
  const m = new THREE.MeshToonMaterial({ gradientMap: gradientMap(), ...rest });
  m.userData.outlineParameters = { visible: outline, thickness: 0.0035, color: [0.08, 0.08, 0.1] };
  if (key) cache.set(key, m);
  return m;
}
export function flat(opts) {
  // signs sit just under the bloom threshold so they don't glow like lamps
  const m = new THREE.MeshBasicMaterial(opts.map && opts.color == null ? { color: 0xe0e0e0, ...opts } : opts);
  m.userData.outlineParameters = { visible: false };
  return m;
}

// canvas → texture helper
export function canvasTexture(w, h, draw, { repeat = null, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// a sign with bold cartoon lettering
export function signTexture(text, { bg = '#ffffff', fg = '#1b1b1f', w = 512, h = 160, size = 96, border = '#1b1b1f' } = {}) {
  return canvasTexture(w, h, (g) => {
    g.fillStyle = border; g.fillRect(0, 0, w, h);
    g.fillStyle = bg; g.fillRect(10, 10, w - 20, h - 20);
    g.fillStyle = fg; g.font = `${size}px Bangers, Impact, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const lines = text.split('\n');
    lines.forEach((ln, i) => g.fillText(ln, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 0.95 + 4));
  });
}

export function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}
export function cyl(rt, rb, h, mat, seg = 12) {
  return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
}
