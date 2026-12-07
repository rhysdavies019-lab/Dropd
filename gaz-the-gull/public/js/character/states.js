// The Gaz cam's state names. Every character mode (sprites, 3D model, the illustrated stand-in) understands the
// same names, so the reactions and the streamer brain never need to know which one is switched on.
//
// The core nine are the animation clips a 3D model should have; the extras fall back to one of them.
export const CORE = ['idle', 'talk', 'read_chat', 'laugh', 'point', 'shock', 'rage', 'celebrate', 'deadpan'];
export const EXTRA = ['dance', 'wave', 'side_eye', 'facepalm', 'slump', 'nod'];
export const STATES = [...CORE, ...EXTRA];

// what an extra state uses when a mode doesn't have it (a missing pose image or animation clip)
export const FALLBACK = {
  dance: 'celebrate', wave: 'point', side_eye: 'deadpan', facepalm: 'deadpan', slump: 'deadpan', nod: 'talk',
};
// older names (from the first desk-cam rig) still work
export const ALIAS = {
  freeze: 'shock', disbelief: 'shock', meltdown: 'rage', collapse: 'slump', stare: 'deadpan', salute: 'wave',
  happy: 'laugh', reading_chat: 'read_chat', talking: 'talk', eat_chip: 'idle', settle: 'idle',
};
// how long each state plays when nobody says (ms)
export const DURATION = {
  idle: 1500, talk: 2500, read_chat: 2600, laugh: 2200, point: 2000, shock: 2400, rage: 3200, celebrate: 3200,
  deadpan: 2400, dance: 6000, wave: 1800, side_eye: 2400, facepalm: 2000, slump: 2600, nod: 1400,
};

export const canonical = (name) => ALIAS[name] || name;
// the chain a mode walks down until it finds something it can play: state → its fallback → idle
export function chain(name) {
  const out = [];
  let n = canonical(name);
  while (n && !out.includes(n)) { out.push(n); n = FALLBACK[n]; }
  if (!out.includes('idle')) out.push('idle');
  return out;
}
