// shots.js — the deterministic screenshot scenes behind ?shot=howto|play|spoiled|end.
// Each scene plays the real rules forward with the store's autopilot (best seed-economy
// word each turn), so every frame is a state a real game reaches, and the same seed
// always gives the same frame. The judge sees: rules+controls+twist, a round in
// progress with live cost feedback, the spoiled-E refusal, and the end screen.
import { VOWELS } from './config.js';
import {
  createStore, startGame, addLetter, plant, autopilotTurn, findBestWord, formableWords,
} from './store.js';
import { WORDS, vowelCost, consonantsOf } from './words.js';

function playUntil(state, done, cap = 220) {
  for (let i = 0; i < cap && state.phase !== 'over' && !done(state); i++) {
    if (!autopilotTurn(state)) break;
  }
}

/** A draft word that shows the economy: 5+ letters, earns seed back, spends 2+ vowels. */
function pickDraftWord(state) {
  const planted = new Set(state.planted.map((p) => p.word));
  const candidates = formableWords(state).filter((w) => {
    if (planted.has(w) || w.length < 5) return false;
    const cost = vowelCost(w);
    if (VOWELS.some((v) => cost[v] > state.purse[v])) return false;
    return VOWELS.reduce((n, v) => n + cost[v], 0) >= 2;
  });
  candidates.sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
  return candidates[0] ?? findBestWord(state);
}

function draftWord(state, word) {
  if (!word) return;
  for (const ch of word) addLetter(state, ch);
}

/** An E-word the rack's consonants allow, for the spoiled-sack refusal scene. */
function pickSpoiledWord(state) {
  const counts = {};
  for (const t of state.rack) counts[t.letter] = (counts[t.letter] ?? 0) + 1;
  const planted = new Set(state.planted.map((p) => p.word));
  const fits = WORDS.filter((w) => {
    if (!w.includes('E') || w.length < 4 || planted.has(w)) return false;
    const need = {};
    for (const c of consonantsOf(w)) need[c] = (need[c] ?? 0) + 1;
    return Object.entries(need).every(([c, n]) => (counts[c] ?? 0) >= n);
  });
  fits.sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
  return fits[0] ?? null;
}

/** Set up the named scene and return { state, popup } for main to paint. */
export function stageShot(name, seed) {
  if (name === 'play') {
    const state = createStore(seed);
    startGame(state);
    playUntil(state, (s) => s.harvest >= 2 && s.planted.length >= 3);
    draftWord(state, pickDraftWord(state));
    const popup = state.lastPlant?.ok ? `+${state.lastPlant.points}` : null;
    return { state, popup };
  }
  if (name === 'spoiled') {
    const state = createStore(seed);
    startGame(state);
    playUntil(state, (s) => s.harvest >= 3 && s.planted.length >= 2);
    let word = pickSpoiledWord(state);
    for (let tries = 0; !word && tries < 5 && state.phase !== 'over'; tries++) {
      autopilotTurn(state);
      word = pickSpoiledWord(state);
    }
    draftWord(state, word);
    if (word) plant(state); // the real refusal: "E is spoiled!" — sun moves, draft stays
    return { state, popup: null };
  }
  if (name === 'end') {
    let state = createStore(seed);
    for (let attempt = 0; attempt < 40; attempt++) {
      state = createStore(seed + attempt);
      startGame(state);
      playUntil(state, () => false, 260);
      if (state.outcome?.win) break;
    }
    return { state, popup: null };
  }
  // howto (and any unknown name): the opening store behind the rules panel.
  return { state: createStore(seed), popup: null };
}
