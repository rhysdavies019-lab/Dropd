// Gaz's voice: text → speech, done here on the server so the API key never reaches the browser.
// Uses ElevenLabs when ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID are in .env (and VOICE_ENABLED isn't false).
// Every line is cached in data/tts-cache/, so repeated lines cost nothing and play instantly.
// Without a key the game falls back to the browser's built-in voice (see public/js/character/voice.js).
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export class Tts {
  constructor({ dir, getCfg = () => ({}), log = () => {} }) {
    this.dir = dir; this.getCfg = getCfg; this.log = log;
    fs.mkdirSync(dir, { recursive: true });
    this.inflight = new Map();
    this.failedAt = 0;
  }
  get key() { return process.env.ELEVENLABS_API_KEY; }
  get voiceId() { return this.getCfg().elevenlabs?.voiceId || process.env.ELEVENLABS_VOICE_ID; }
  get enabled() { return !/^(0|false|no|off)$/i.test(process.env.VOICE_ENABLED || '') && !!this.key && !!this.voiceId; }
  status() { return { server: this.enabled, provider: this.enabled ? 'elevenlabs' : 'browser' }; }

  // → { file } (mp3 on disk) or null (no voice set up, or it failed: the game uses the browser voice)
  async speak(text) {
    text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    if (!text || !this.enabled) return null;
    if (Date.now() - this.failedAt < 30000) return null;      // after an error, back off for 30 s
    const E = this.getCfg().elevenlabs || {};
    const model = E.model || 'eleven_flash_v2_5';
    const settings = { stability: E.stability ?? 0.35, similarity_boost: E.similarity ?? 0.8, style: E.style ?? 0.55, use_speaker_boost: true, speed: E.speed ?? 1.05 };
    const hash = crypto.createHash('sha1').update(JSON.stringify([text, this.voiceId, model, settings])).digest('hex').slice(0, 20);
    const file = path.join(this.dir, `${hash}.mp3`);
    if (fs.existsSync(file)) return { file };
    if (this.inflight.has(hash)) return this.inflight.get(hash);
    const job = (async () => {
      try {
        const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(this.voiceId)}?output_format=mp3_44100_128`, {
          method: 'POST',
          headers: { 'xi-api-key': this.key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
          body: JSON.stringify({ text, model_id: model, voice_settings: settings }),
          signal: AbortSignal.timeout(12000),
        });
        if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 160)}`);
        fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
        return { file };
      } catch (e) {
        this.failedAt = Date.now();
        this.log(`voice: ElevenLabs failed (${e.message}); using the browser voice for now`);
        return null;
      } finally { this.inflight.delete(hash); }
    })();
    this.inflight.set(hash, job);
    return job;
  }
}
