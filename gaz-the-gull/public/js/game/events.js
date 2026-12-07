// Viewer events → game actions.
// Every event (gift, like, follow, chat, share) lands in a queue, so nothing is lost when lots arrive at once.
// Gifts are resolved to { team, effect, tier } from gifts.config.json; the same viewer repeating the same gift
// within the combo window builds a combo that bumps the tier up.
export const TIERS = ['small', 'medium', 'big', 'huge'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function tierForCoins(coins, G) {
  const t = G.tiers || { small: 1, medium: 10, big: 100, huge: 1000 };
  if (coins >= t.huge) return 'huge';
  if (coins >= t.big) return 'big';
  if (coins >= t.medium) return 'medium';
  return 'small';
}
const bump = (tier, n) => TIERS[Math.min(TIERS.length - 1, TIERS.indexOf(tier) + n)];

export class EventQueue {
  constructor(getGifts) {
    this.getGifts = getGifts;    // () => current gifts config (hot-reloads)
    this.queue = [];
    this.combos = new Map();     // `${user}|${gift}` → { count, last, level }
    this.gap = 0;                // time until the next event may start
    this.seq = 0;
  }

  // normalise whatever arrives (test panel now, TikTok connector in Phase 3)
  push(raw) {
    const ev = {
      id: ++this.seq,
      type: raw.type || 'gift',
      user: String(raw.user || raw.uniqueId || raw.nickname || 'viewer'),
      nickname: String(raw.nickname || raw.user || raw.uniqueId || 'viewer').slice(0, 24),
      gift: raw.gift || raw.giftName || null,
      coins: Number(raw.coins ?? raw.diamondCount ?? NaN),
      count: Math.max(1, Number(raw.count ?? raw.repeatCount ?? 1)),
      text: raw.text || raw.comment || '',
      likes: Number(raw.likes ?? raw.likeCount ?? 0),
      units: raw.units ?? null,
      team: raw.team || null, effect: raw.effect || null, tier: raw.tier || null, forced: !!raw.effect,
      t: performance.now(),
    };
    if (ev.type === 'gift') this.resolveGift(ev);
    this.queue.push(ev);
    return ev;
  }

  resolveGift(ev) {
    const G = this.getGifts() || {};
    const def = (ev.gift && G.gifts?.[ev.gift]) || null;
    if (!Number.isFinite(ev.coins)) ev.coins = def?.coins ?? 1;
    const total = ev.coins * ev.count;
    // combo: same viewer, same gift, inside the window
    const key = `${ev.user}|${ev.gift || ev.effect}`, now = ev.t;
    const C = G.combo || { windowSeconds: 10, escalateAt: [5, 20, 60] };
    let c = this.combos.get(key);
    if (!c || now - c.last > C.windowSeconds * 1000) c = { count: 0, last: now, level: 0 };
    c.count += ev.count; c.last = now;
    const level = (C.escalateAt || []).filter((n) => c.count >= n).length;
    ev.combo = c.count; ev.comboUp = level > c.level; c.level = level;
    this.combos.set(key, c);
    // team / effect / tier
    const unm = G.unmapped || { team: 'chaos', effects: {} };
    ev.team ||= def?.team || (ev.effect && EFFECT_TEAM[ev.effect]) || unm.team || 'chaos';
    ev.baseTier = ev.tier || def?.tier || tierForCoins(total, G);
    ev.tier = bump(ev.baseTier, level);
    ev.effect ||= def?.effect || pick(unm.effects?.[ev.baseTier] || unm.effects?.small || ['footprints']);
    // a combo that just levelled up goes big: swap to a bigger effect from the same team
    // fixed-amount gifts (dirt / clean / reset / save) do exactly what the config says, combo or not
    if (FIXED.includes(ev.effect)) {
      const units = Number(ev.units ?? def?.units ?? 0);
      ev.units = units * (ev.unitsTotal ? 1 : ev.count);
    } else if (ev.comboUp && !ev.forced) {
      const pool = ev.team === 'gaz' ? GAZ_BY_TIER[ev.tier] : (unm.effects?.[ev.tier] || CHAOS_BY_TIER[ev.tier]);
      if (pool?.length) ev.effect = pick(pool);
    }
    ev.power = Math.min(3, 1 + Math.log2(ev.count) / 3);   // a x20 is noticeably bigger than a x1, not 20x bigger
  }

  // the next event to start, or null. Events are spaced out a little so each one can be seen and reacted to;
  // when lots are waiting the spacing shrinks, so the queue never backs up for long.
  next(dt) {
    this.gap -= dt;
    if (!this.queue.length || this.gap > 0) return null;
    // big things first, then oldest
    let bi = 0;
    for (let i = 1; i < this.queue.length; i++) {
      const a = this.queue[i], b = this.queue[bi];
      if (rank(a) > rank(b) + 1) bi = i;
    }
    const ev = this.queue.splice(bi, 1)[0];
    const backlog = this.queue.length;
    this.gap = ev.type === 'gift' ? Math.max(0.25, ({ small: 0.8, medium: 1.5, big: 2.5, huge: 4 }[ev.tier] || 1) / (1 + backlog * 0.5)) : 0.15;
    return ev;
  }
}
const rank = (e) => (e.type === 'gift' ? TIERS.indexOf(e.tier) + 1 : 0);

export const CHAOS_BY_TIER = {
  small: ['footprints', 'crumbs_cans'],
  medium: ['seagulls', 'slime_bucket', 'soggy_mop'],
  big: ['sewage', 'mud_cannon', 'slip', 'flicker'],
  huge: ['storm', 'green_refill', 'giant_duck'],
};
export const GAZ_BY_TIER = {
  small: ['speed_boost'],
  medium: ['super_mop', 'auto_bin'],
  big: ['ride_on'],
  huge: ['power_wash'],
};
// each effect's natural tier (used by the test panel buttons)
export const EFFECT_TIER = {};
for (const [tier, list] of Object.entries(CHAOS_BY_TIER)) for (const e of list) EFFECT_TIER[e] = tier;
for (const [tier, list] of Object.entries(GAZ_BY_TIER)) for (const e of list) EFFECT_TIER[e] = tier;
export const EFFECT_TEAM = {};
for (const list of Object.values(CHAOS_BY_TIER)) for (const e of list) EFFECT_TEAM[e] = 'chaos';
for (const list of Object.values(GAZ_BY_TIER)) for (const e of list) EFFECT_TEAM[e] = 'gaz';
// gifts with an exact, configured result
export const FIXED = ['dirt', 'clean', 'reset', 'save'];
Object.assign(EFFECT_TEAM, { dirt: 'chaos', reset: 'chaos', clean: 'gaz', save: 'gaz' });
