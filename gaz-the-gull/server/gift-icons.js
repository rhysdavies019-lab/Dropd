// TikTok gift icons, so the game can show the real gift picture on its pop-up cards (and in the save line).
// The picture URL comes with every gift TikTok sends, and with the room's gift list when we connect.
// Icons are downloaded once into data/gift-icons/ (not committed) and served at /gift-icons/...
// Your own picture in assets/gift-icons/<Gift Name>.png (or .webp/.jpg) always wins over the downloaded one.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const EXT = { 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/gif': 'gif' };

// the picture URL out of a gift message or a gift-list entry (the connector has used a few shapes)
export function giftImageUrl(...objs) {
  for (const o of objs) {
    if (!o) continue;
    const c = [o.giftPictureUrl, o.giftImage?.url?.[0], o.giftImage?.urlList?.[0], o.giftImage?.url_list?.[0], o.image?.url_list?.[0], o.image?.urlList?.[0],
      o.image?.url?.[0], o.icon?.url_list?.[0], o.icon?.urlList?.[0], o.giftDetails?.giftImage?.url?.[0], o.giftDetails?.giftImage?.urlList?.[0]];
    const u = c.find((x) => typeof x === 'string' && /^https?:\/\//.test(x));
    if (u) return u;
  }
  return null;
}

export class GiftIcons {
  constructor({ dataDir, assetsDir, onChange = () => {}, log = () => {} }) {
    this.dir = dataDir; this.assets = assetsDir; this.onChange = onChange; this.log = log;
    fs.mkdirSync(this.dir, { recursive: true });
    this.indexFile = path.join(this.dir, 'index.json');
    try { this.index = JSON.parse(fs.readFileSync(this.indexFile, 'utf8')); } catch { this.index = {}; }   // name → { file, url }
    this.remote = new Map();     // name → picture URL from the room's gift list (downloaded only when needed)
    this.busy = new Set();
  }
  // a gift arrived (or a name from gifts.config.json): make sure its icon is on disk
  note(name, url) {
    if (!name) return;
    url = url || this.remote.get(name);
    if (!url) return;
    const have = this.index[name];
    if (have && fs.existsSync(path.join(this.dir, have.file))) return;
    this.download(name, url);
  }
  // the room's whole gift list: remember every picture, fetch the ones the game uses
  noteList(list, wanted = []) {
    if (!Array.isArray(list)) return;
    for (const g of list) { const u = giftImageUrl(g); if (g?.name && u) this.remote.set(String(g.name).trim(), u); }
    const byNorm = new Map([...this.remote.keys()].map((k) => [norm(k), k]));
    let n = 0;
    for (const w of wanted) { const k = byNorm.get(norm(w)); if (k) { this.note(k, this.remote.get(k)); n++; } }
    this.log(`gift icons: room gift list has ${this.remote.size} gifts, ${n} of yours found`);
  }
  async download(name, url) {
    if (this.busy.has(name)) return;
    this.busy.add(name);
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
      const type = (r.headers.get('content-type') || '').split(';')[0].trim();
      if (!r.ok || !EXT[type]) throw new Error(`${r.status} ${type || 'no type'}`);
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > 3e6) throw new Error('too big');
      const file = `${norm(name) || 'gift'}-${crypto.createHash('md5').update(url).digest('hex').slice(0, 6)}.${EXT[type]}`;
      fs.writeFileSync(path.join(this.dir, file), buf);
      this.index[name] = { file, url };
      fs.writeFileSync(this.indexFile, JSON.stringify(this.index, null, 1));
      this.onChange();
    } catch (e) {
      this.log(`gift icons: couldn't fetch the icon for "${name}" (${e.message})`);
    } finally { this.busy.delete(name); }
  }
  // name → URL the game can load. Your own pictures first, then the downloaded ones
  map() {
    const out = {};
    for (const [name, v] of Object.entries(this.index)) out[name] = `/gift-icons/${encodeURIComponent(v.file)}`;
    try {
      for (const f of fs.readdirSync(this.assets)) {
        const m = f.match(/^(.+)\.(png|webp|jpe?g|gif)$/i);
        if (m) out[m[1]] = `/assets/gift-icons/${encodeURIComponent(f)}`;
      }
    } catch { /* no custom icons */ }
    return out;
  }
}
