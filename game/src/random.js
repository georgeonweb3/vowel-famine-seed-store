// random.js — mulberry32 seeded RNG. The sim never touches Math.random or the clock,
// so two runs of the same seed produce byte-identical games (and screenshots).
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function rngFromState(state) {
  // Rebuild a generator positioned where the sim left it (state.rngCalls draws in).
  const next = makeRng(state.seed);
  for (let i = 0; i < state.rngCalls; i++) next();
  return () => { state.rngCalls++; return next(); };
}
export function pickWeighted(rng, weights) {
  const entries = Object.entries(weights);
  let total = 0;
  for (const [, w] of entries) total += w;
  let roll = rng() * total;
  for (const [letter, w] of entries) {
    roll -= w;
    if (roll <= 0) return letter;
  }
  return entries[entries.length - 1][0];
}
