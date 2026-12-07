// The Gaz cam: a streamer's facecam. Gaz at his streaming desk: RGB-lit room, a neon LIVE sign, a WANTED poster,
// the monitor beside him showing the real live chat, podcast mic on a boom arm, a GAZ THE GULL mug and a
// lightning-bolt mouse mat, all inside a webcam-style frame. The character itself (sprites, 3D model or the
// illustrated stand-in) is drawn into .gc-char, between the room and the desk.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NAME_COLOURS = ['#ff7ad9', '#7ee0ff', '#ffd21a', '#9dff7a', '#ff9b5c', '#c59bff', '#5cffc8'];
const colourFor = (name) => { let h = 0; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return NAME_COLOURS[h % NAME_COLOURS.length]; };

const MIC_SVG = `<svg viewBox="0 0 300 420" class="gc-mic-svg" aria-hidden="true">
  <g stroke="#0c0c10" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
    <path d="M300 300 L210 250 L160 150" fill="none" stroke="#2a2a33" stroke-width="16"/>
    <path d="M300 300 L210 250 L160 150" fill="none" stroke="#3d3d48" stroke-width="7"/>
    <circle cx="210" cy="250" r="13" fill="#2a2a33"/>
    <path d="M150 150 L118 214" fill="none" stroke="#2a2a33" stroke-width="12"/>
    <ellipse cx="128" cy="150" rx="66" ry="20" fill="none" stroke="#22222a" stroke-width="6"/>
    <rect x="86" y="14" width="84" height="170" rx="42" fill="#1d1d24"/>
    <rect x="96" y="26" width="64" height="120" rx="32" fill="#2e2e38"/>
    <g stroke="#45454f" stroke-width="3">${Array.from({ length: 8 }, (_, i) => `<path d="M100 ${40 + i * 13} L156 ${40 + i * 13}"/>`).join('')}</g>
    <rect x="92" y="150" width="72" height="16" rx="5" fill="#3a3a44"/>
  </g>
</svg>`;

const MUG_SVG = `<svg viewBox="0 0 200 190" class="gc-mug-svg" aria-hidden="true">
  <g stroke="#0c0c10" stroke-width="6" stroke-linejoin="round">
    <path d="M150 62 C196 62 196 132 150 132" fill="none" stroke="#17171c" stroke-width="20"/>
    <path d="M20 30 L160 30 L152 172 C152 182 28 182 28 172 Z" fill="#18181d"/>
    <ellipse cx="90" cy="30" rx="70" ry="14" fill="#2a2a31"/>
    <ellipse cx="90" cy="32" rx="58" ry="9" fill="#3b2516" stroke="none"/>
  </g>
  <text x="90" y="88" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="40" fill="#e9e9ea" letter-spacing="1">GAZ</text>
  <text x="90" y="124" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="28" fill="#e9e9ea" letter-spacing="1">THE GULL</text>
  <text x="90" y="150" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="11.5" fill="#bdbdc2">PROPER CHAT</text>
  <text x="90" y="165" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="11.5" fill="#bdbdc2">NO NONSENSE</text>
</svg>`;

export class GazCamRoom {
  constructor(host, { chatLines = 7, showRoom = true } = {}) {
    this.host = host;
    host.classList.add('gazcam');
    host.innerHTML = `
      <div class="gc-room${showRoom ? '' : ' gc-noroom'}">
        <div class="gc-wall"></div>
        <div class="gc-rgb"><i></i><i></i><i></i></div>
        <div class="gc-shelf"><div class="gc-plant"></div><div class="gc-bulb"></div></div>
        <div class="gc-poster"><b>WANTED</b><span class="gc-wanted-name">NOBODY YET</span><em>FOR CRIMES AGAINST THE POOL</em></div>
        <div class="gc-live">LIVE</div>
        <div class="gc-hero"><b>★ HERO ★</b><span></span></div>
        <div class="gc-monitor"><div class="gc-screen">
          <div class="gc-screen-head"><span class="gc-livepill">● LIVE</span><span>CHAT</span></div>
          <ul class="gc-chat"></ul>
        </div></div>
        <div class="gc-char"></div>
        <div class="gc-desk"><div class="gc-mat"><svg viewBox="0 0 100 100"><path d="M58 4 L22 56 L46 56 L36 96 L78 40 L52 40 Z" fill="#ffd21a" stroke="#0c0c10" stroke-width="4" stroke-linejoin="round"/></svg></div><div class="gc-mug">${MUG_SVG}</div></div>
        <div class="gc-mic">${MIC_SVG}</div>
        <canvas class="gc-particles"></canvas>
        <div class="gc-dim"></div>
        <div class="gc-caption"><span></span></div>
        <div class="gc-frame">
          <i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="br"></i>
          <div class="gc-rec"><b>●</b> GAZ CAM</div>
          <div class="gc-meta"><span class="gc-clock">00:00:00</span> · 1080p</div>
        </div>
      </div>`;
    this.el = (sel) => host.querySelector(sel);
    this.charEl = this.el('.gc-char');
    this.chatEl = this.el('.gc-chat');
    this.captionEl = this.el('.gc-caption');
    this.chatLines = chatLines;
    this.messages = [];
    this.started = performance.now();
    this.canvas = this.el('.gc-particles');
    this.g = this.canvas.getContext('2d');
    this.parts = [];
    this.last = performance.now();
    const loop = (now) => { this.tick(Math.min(0.05, (now - this.last) / 1000)); this.last = now; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  // ---------------------------------------------------------------- the live chat on his monitor
  addChat(user, text, id) {
    const m = { id: id ?? `${Date.now()}-${Math.random()}`, user: String(user || 'viewer').slice(0, 20), text: String(text || '').slice(0, 120) };
    this.messages.push(m);
    while (this.messages.length > this.chatLines) this.messages.shift();
    this.renderChat();
    return m.id;
  }
  renderChat() {
    this.chatEl.innerHTML = this.messages.map((m) => `<li data-id="${esc(m.id)}"${m.id === this.highlight ? ' class="hl"' : ''}><b style="color:${colourFor(m.user)}">${esc(m.user)}</b> ${esc(m.text)}</li>`).join('');
  }
  highlightChat(id) { this.highlight = id; this.renderChat(); }

  setWanted(name) {
    const el = this.el('.gc-wanted-name');
    const n = (name || 'NOBODY YET').toUpperCase();
    el.textContent = n;
    el.style.fontSize = `${Math.max(0.5, Math.min(1, 9 / Math.max(6, n.length)))}em`;
  }
  // the HERO plaque on the wall: whoever last saved the pool from a reset (stays for the session)
  setHero(name) {
    const el = this.el('.gc-hero');
    el.classList.toggle('on', !!name);
    const n = String(name || '').toUpperCase().slice(0, 18);
    el.lastElementChild.textContent = n;
    el.lastElementChild.style.fontSize = `${Math.max(0.55, Math.min(1, 10 / Math.max(6, n.length)))}em`;
    if (name) { el.classList.remove('new'); void el.offsetWidth; el.classList.add('new'); }
  }
  setMood(m) { const r = this.el('.gc-room'); r.classList.remove('mood-calm', 'mood-stressed', 'mood-chaos'); r.classList.add(`mood-${m}`); }

  // room effects (work the same for every way of drawing Gaz, they move the whole character layer):
  //   shake, slam (fist on the desk), tilt (headset knocked sideways), forward (sits forward, keen),
  //   fall (off the chair, stays down) / climb (back up), dark (lights out), hype (lights pulse to the music)
  fx(name, on = true, ms) {
    const r = this.el('.gc-room'), cls = `gc-${name}`;
    clearTimeout(this.fxT?.[name]);
    if (name === 'climb') r.classList.remove('gc-fall');
    if (name === 'fall') r.classList.remove('gc-climb');
    r.classList.remove(cls);
    if (!on) return;
    void r.offsetWidth;
    r.classList.add(cls);
    const auto = { shake: 650, slam: 550, climb: 2700 }[name];
    if (ms || auto) (this.fxT ||= {})[name] = setTimeout(() => r.classList.remove(cls), ms || auto);
  }
  clearFx() { const r = this.el('.gc-room'); for (const c of [...r.classList]) if (/^gc-(shake|slam|tilt|forward|fall|climb|dark|hype|boogie|spin|disco)$/.test(c)) r.classList.remove(c); }

  // subtitles for what Gaz says (typed out as he says it)
  caption(text, seconds) {
    const span = this.captionEl.firstElementChild;
    clearInterval(this.capTimer); clearTimeout(this.capHide);
    if (!text) { this.captionEl.classList.remove('on'); return; }
    this.captionEl.classList.add('on');
    let i = 0;
    const step = Math.max(12, (seconds * 1000 * 0.8) / text.length);
    span.textContent = '';
    this.capTimer = setInterval(() => { i++; span.textContent = text.slice(0, i); if (i >= text.length) clearInterval(this.capTimer); }, step);
    this.capHide = setTimeout(() => this.captionEl.classList.remove('on'), seconds * 1000 + 1200);
  }

  // ---------------------------------------------------------------- particles (feathers when he rages, confetti when he celebrates)
  burst(kind, n = 24) {
    const w = this.canvas.width, h = this.canvas.height;
    for (let i = 0; i < n; i++) {
      if (kind === 'confetti') this.parts.push({ kind, x: Math.random() * w, y: -10 - Math.random() * h * 0.3, vx: (Math.random() - 0.5) * 60, vy: 80 + Math.random() * 120, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 12, c: NAME_COLOURS[i % NAME_COLOURS.length], life: 3.5 });
      else this.parts.push({ kind, x: w * (0.3 + Math.random() * 0.35), y: h * (0.25 + Math.random() * 0.3), vx: (Math.random() - 0.5) * 260, vy: -80 - Math.random() * 160, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 5, life: 2.6 + Math.random() });
    }
  }

  tick(dt) {
    // clock in the webcam frame
    const s = Math.floor((performance.now() - this.started) / 1000);
    const clock = this.el('.gc-clock');
    if (clock && this._s !== s) { this._s = s; clock.textContent = [s / 3600, (s / 60) % 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, '0')).join(':'); }
    const c = this.canvas, r = c.getBoundingClientRect();
    const W = Math.round(c.offsetWidth), H = Math.round(c.offsetHeight);
    if (W && (c.width !== W || c.height !== H)) { c.width = W; c.height = H; }
    void r;
    const g = this.g;
    g.clearRect(0, 0, c.width, c.height);
    for (const p of [...this.parts]) {
      p.life -= dt;
      if (p.life <= 0 || p.y > c.height + 30) { this.parts.splice(this.parts.indexOf(p), 1); continue; }
      if (p.kind === 'confetti') { p.vy += 30 * dt; p.vx *= 0.99; }
      else { p.vy += 70 * dt; p.vx *= 0.97; p.vy = Math.min(p.vy, 60); p.x += Math.sin(p.life * 4) * 20 * dt; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.min(1, p.life);
      if (p.kind === 'confetti') { g.fillStyle = p.c; g.fillRect(-5, -3, 10, 6); }
      else {
        const s2 = c.width / 420;
        g.scale(s2, s2);
        g.fillStyle = '#f4f4f0'; g.strokeStyle = '#1b1b1f'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, -14); g.bezierCurveTo(9, -6, 9, 6, 0, 14); g.bezierCurveTo(-9, 6, -9, -6, 0, -14); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 17); g.strokeStyle = '#9ba0a7'; g.stroke();
      }
      g.restore();
    }
  }
}
