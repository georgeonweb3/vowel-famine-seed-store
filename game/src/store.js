// store.js — Vowel Famine's rules engine: the purse, the rack, planting, earn-back,
// harvests, sun and famine. Pure state transitions (no DOM), so the screenshot scenes
// and the headless playtest drive exactly the rules the player plays.
import {
  VOWELS, RARE_CONSONANTS, SACK_CAP, START_PURSE, RACK_SIZE, REDRAW_AFTER_PLANT,
  MIN_WORD, HARVESTS, RESTOCK_AFTER, SUN_BONUS, RARE_POINTS, STREAK_EVERY,
  CONSONANT_WEIGHTS, lengthPoints, earnForWord,
} from './config.js';
import { rngFromState, pickWeighted } from './random.js';
import { WORDS, isWord, vowelCost, consonantsOf } from './words.js';

const MAX_DRAFT = 12;
const REPAIR_POOL = ['R', 'S', 'T', 'L', 'N', 'M', 'C', 'D', 'P', 'B', 'G', 'H', 'K', 'F', 'W'];
const MIN_FORMABLE = 8;

export function createStore(seed) {
  const state = {
    seed: seed >>> 0,
    rngCalls: 0,
    phase: 'howto',
    harvest: 0,
    purse: { ...START_PURSE },
    rack: [],
    draft: [],
    planted: [],
    allWords: [],
    sunUsed: 0,
    score: 0,
    streak: 0,
    vowelsSpent: 0,
    vowelsEarned: 0,
    bestWord: null,
    pendingEarn: 0,
    lastPlant: null,
    message: { text: '', kind: '' },
    outcome: null,
    harvestNote: '',
  };
  drawRack(state);
  return state;
}

export function currentHarvest(state) {
  return HARVESTS[state.harvest];
}

export function sunTotal(state) {
  return currentHarvest(state).quota + SUN_BONUS;
}

export function sunLeft(state) {
  return Math.max(0, sunTotal(state) - state.sunUsed);
}

export function purseTotal(state) {
  return VOWELS.reduce((n, v) => n + state.purse[v], 0);
}

export function draftWord(state) {
  return state.draft.map((d) => d.ch).join('');
}

function rackCounts(state) {
  const counts = {};
  for (const tile of state.rack) counts[tile.letter] = (counts[tile.letter] ?? 0) + 1;
  return counts;
}

// Per-word facts precomputed once, so rack repair and the autopilot scan the
// 11k-word book without rebuilding count maps for every word on every turn.
const WORD_META = WORDS.map((w) => {
  const cons = {};
  for (const c of consonantsOf(w)) cons[c] = (cons[c] ?? 0) + 1;
  const cost = vowelCost(w);
  return {
    w,
    pairs: Object.entries(cons),
    cost,
    spend: VOWELS.reduce((n, v) => n + cost[v], 0),
    rares: [...w].filter((c) => RARE_CONSONANTS.includes(c)).length,
    hasVowel: /[AEIOU]/.test(w),
    points: lengthPoints(w.length),
  };
});

function metaFits(meta, counts) {
  for (const [c, n] of meta.pairs) if ((counts[c] ?? 0) < n) return false;
  return true;
}

/** Dictionary words plantable from this rack right now (ignoring purse), for rack repair. */
export function formableWords(state) {
  const counts = rackCounts(state);
  const banned = currentHarvest(state).banned;
  const planted = new Set(state.planted.map((p) => p.word));
  const out = [];
  for (const m of WORD_META) {
    if (m.w.length < MIN_WORD || !m.hasVowel) continue;
    if (banned && m.w.includes(banned)) continue;
    if (planted.has(m.w)) continue;
    if (metaFits(m, counts)) out.push(m.w);
  }
  return out;
}

function repairRack(state) {
  const rng = rngFromState(state);
  let guard = 0;
  while (formableWords(state).length < MIN_FORMABLE && guard < 24) {
    const idx = Math.floor(rng() * RACK_SIZE);
    state.rack[idx] = { letter: REPAIR_POOL[guard % REPAIR_POOL.length], used: false, fresh: true };
    guard++;
  }
}

function drawRack(state) {
  const rng = rngFromState(state);
  state.rack = [];
  for (let i = 0; i < RACK_SIZE; i++) {
    state.rack.push({ letter: pickWeighted(rng, CONSONANT_WEIGHTS), used: false, fresh: false });
  }
  repairRack(state);
}

function redrawTiles(state, usedIdx) {
  const rng = rngFromState(state);
  const order = [...usedIdx];
  const rest = state.rack.map((_, i) => i).filter((i) => !usedIdx.includes(i));
  // Shuffle the unused indices with the seeded rng, then take enough to reach the redraw count.
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  const targets = [...order, ...rest].slice(0, REDRAW_AFTER_PLANT);
  for (const idx of targets) {
    state.rack[idx] = { letter: pickWeighted(rng, CONSONANT_WEIGHTS), used: false, fresh: true };
  }
  repairRack(state);
}

export function startGame(state) {
  if (state.phase === 'howto') state.phase = 'play';
}

export function addTile(state, idx) {
  if (state.phase !== 'play' || state.draft.length >= MAX_DRAFT) return false;
  const tile = state.rack[idx];
  if (!tile || tile.used) return false;
  tile.used = true;
  state.draft.push({ ch: tile.letter, rackIdx: idx });
  return true;
}

export function addVowel(state, vowel) {
  if (state.phase !== 'play' || state.draft.length >= MAX_DRAFT) return false;
  if (!VOWELS.includes(vowel)) return false;
  state.draft.push({ ch: vowel, rackIdx: null });
  return true;
}

/** Type a letter: vowels append freely (the preview prices them); consonants need a free tile. */
export function addLetter(state, ch) {
  const letter = ch.toUpperCase();
  if (VOWELS.includes(letter)) return addVowel(state, letter);
  const idx = state.rack.findIndex((t) => t.letter === letter && !t.used);
  if (idx === -1) return false;
  return addTile(state, idx);
}

export function backspace(state) {
  const last = state.draft.pop();
  if (last && last.rackIdx !== null) state.rack[last.rackIdx].used = false;
  return Boolean(last);
}

export function clearDraft(state) {
  for (const d of state.draft) if (d.rackIdx !== null) state.rack[d.rackIdx].used = false;
  state.draft = [];
}

function scarcestShortfall(state, cost) {
  let worst = null;
  for (const v of VOWELS) {
    if (cost[v] > state.purse[v] && (worst === null || cost[v] - state.purse[v] > cost[worst] - state.purse[worst])) worst = v;
  }
  return worst;
}

function pointsFor(state, word) {
  let points = lengthPoints(word.length);
  for (const ch of word) if (RARE_CONSONANTS.includes(ch)) points += RARE_POINTS;
  const rain = (state.streak + 1) % STREAK_EVERY === 0;
  if (rain) points *= 2;
  return { points, rain };
}

/**
 * The live draft preview: what the word spends (per sack), what it earns back, what it
 * scores, and the named hint the player reads while drafting. This is the legibility core.
 */
export function preview(state) {
  const word = draftWord(state);
  const cost = vowelCost(word);
  const short = scarcestShortfall(state, cost);
  const earn = word.length >= MIN_WORD ? earnForWord(word, currentHarvest(state)) : 0;
  const demandHit = word.includes(currentHarvest(state).demand);
  const { points, rain } = pointsFor(state, word);
  let hint = '';
  let canPlant = false;
  if (word.length === 0) {
    hint = 'Tap consonant tiles + vowel sacks, or type. Enter plants.';
  } else if (word.length < MIN_WORD) {
    hint = `Too short — words need ${MIN_WORD}+ letters.`;
  } else if (!/[AEIOU]/.test(word)) {
    hint = 'Needs a vowel — every word spends seed.';
  } else if (currentHarvest(state).banned && word.includes(currentHarvest(state).banned)) {
    hint = `${currentHarvest(state).banned} is spoiled! No ${currentHarvest(state).banned}-words this harvest.`;
  } else if (!isWord(word)) {
    hint = "Not in Baba Sule's word book — try another spelling.";
  } else if (state.planted.some((p) => p.word === word)) {
    hint = 'Already planted this harvest.';
  } else if (short) {
    hint = `Not enough ${short} seed — shorten it or swap a vowel.`;
  } else {
    canPlant = true;
    hint = `Ready to plant! ${word} scores ${points}${rain ? ' (rain streak ×2)' : ''}.`;
  }
  return { word, cost, short, earn, points, rain, hint, canPlant, demandHit };
}

function refuse(state, reason) {
  state.sunUsed++;
  state.streak = 0;
  state.message = { text: reason, kind: 'bad' };
  state.lastPlant = { ok: false, reason };
  if (sunLeft(state) === 0 && state.planted.length < currentHarvest(state).quota) {
    endGame(state, false, 'sunset');
  }
  return state.lastPlant;
}

function endGame(state, win, reason) {
  state.phase = 'over';
  state.outcome = { win, reason };
  state.message = win
    ? { text: 'All 6 harvests planted — the store is saved!', kind: 'good' }
    : { text: reason === 'famine' ? 'Famine! Every sack is empty.' : 'Sunset — the quota is unplanted.', kind: 'bad' };
}

function finishPlant(state, usedIdx) {
  redrawTiles(state, usedIdx);
  clearDraft(state);
  const harvest = currentHarvest(state);
  if (state.planted.length >= harvest.quota) {
    if (state.harvest === HARVESTS.length - 1) {
      endGame(state, true, 'saved');
      return;
    }
    const doneNumber = state.harvest + 1;
    let note = `Harvest ${doneNumber} complete!`;
    if (RESTOCK_AFTER.includes(doneNumber)) {
      for (const v of VOWELS) state.purse[v] = Math.min(SACK_CAP, state.purse[v] + 1);
      note += ' Market restock: +1 seed per sack.';
    }
    state.harvest++;
    state.planted = [];
    state.sunUsed = 0;
    state.harvestNote = note;
    state.message = { text: `${note} Now: Harvest ${state.harvest + 1} — ${currentHarvest(state).name}.`, kind: 'good' };
    drawRack(state);
    if (currentHarvest(state).banned) {
      state.message = { text: `${note} Careful: the ${currentHarvest(state).banned}-sack is spoiled — no ${currentHarvest(state).banned}-words!`, kind: 'bad' };
    }
    if (currentHarvest(state).dry) {
      state.message = { text: `${note} Dry season: word length earns nothing — only J Q X Z pay — ${currentHarvest(state).demand} is in demand and pays 2.`, kind: 'bad' };
    }
    return;
  }
  if (sunLeft(state) === 0) {
    endGame(state, false, 'sunset');
    return;
  }
  if (purseTotal(state) === 0) {
    endGame(state, false, 'famine');
  }
}

/** Plant the current draft. Every attempt (valid or refused) moves the sun one step. */
export function plant(state) {
  if (state.phase !== 'play') return null;
  if (purseTotal(state) === 0) {
    endGame(state, false, 'famine');
    return { ok: false, reason: 'Famine! Every sack is empty.' };
  }
  const p = preview(state);
  const word = p.word;
  if (word.length < MIN_WORD) return refuse(state, `Too short — words need ${MIN_WORD}+ letters.`);
  if (!/[AEIOU]/.test(word)) return refuse(state, 'Needs a vowel — every word spends seed.');
  const banned = currentHarvest(state).banned;
  if (banned && word.includes(banned)) return refuse(state, `${banned} is spoiled! No ${banned}-words this harvest.`);
  if (!isWord(word)) return refuse(state, "Not in Baba Sule's word book.");
  if (state.planted.some((x) => x.word === word)) return refuse(state, 'Already planted this harvest.');
  if (p.short) return refuse(state, `Not enough ${p.short} seed in the sack.`);

  const usedIdx = state.draft.filter((d) => d.rackIdx !== null).map((d) => d.rackIdx);
  for (const v of VOWELS) {
    state.purse[v] -= p.cost[v];
    state.vowelsSpent += p.cost[v];
  }
  state.streak++;
  state.score += p.points;
  const entry = { word, points: p.points };
  state.planted.push(entry);
  state.allWords.push({ ...entry, harvest: state.harvest + 1 });
  if (!state.bestWord || p.points > state.bestWord.points) state.bestWord = { word, points: p.points };
  state.sunUsed++;
  state.lastPlant = { ok: true, word, points: p.points, rain: p.rain, earn: p.earn, cost: p.cost };
  state.message = {
    text: `Planted ${word} for ${p.points} points${p.rain ? ' — rain streak ×2!' : ''}`,
    kind: 'good',
  };

  if (p.earn > 0 && VOWELS.some((v) => state.purse[v] < SACK_CAP)) {
    state.pendingEarn = p.earn;
    state.phase = 'earn';
    state.pendingUsedIdx = usedIdx;
    return state.lastPlant;
  }
  if (p.earn > 0) state.message = { text: `Planted ${word} for ${p.points} points — sacks full, extra seed spilled.`, kind: 'good' };
  finishPlant(state, usedIdx);
  return state.lastPlant;
}

/** Put one earned seed into the chosen sack. Returns false when that sack is full. */
export function allocateEarn(state, vowel) {
  if (state.phase !== 'earn' || state.pendingEarn <= 0) return false;
  if (!VOWELS.some((v) => state.purse[v] < SACK_CAP)) {
    // Every sack is full: the remaining earned seed spills and the turn ends.
    state.pendingEarn = 0;
    state.phase = 'play';
    const usedIdx = state.pendingUsedIdx ?? [];
    state.pendingUsedIdx = null;
    state.message = { text: 'Sacks full — extra seed spilled.', kind: 'good' };
    finishPlant(state, usedIdx);
    return true;
  }
  if (state.purse[vowel] >= SACK_CAP) {
    state.message = { text: `The ${vowel} sack is full (max ${SACK_CAP}) — pick another sack.`, kind: 'bad' };
    return false;
  }
  state.purse[vowel]++;
  state.vowelsEarned++;
  state.pendingEarn--;
  state.message = { text: `+1 ${vowel} seed banked.`, kind: 'good' };
  if (state.pendingEarn === 0) {
    state.phase = 'play';
    const usedIdx = state.pendingUsedIdx ?? [];
    state.pendingUsedIdx = null;
    finishPlant(state, usedIdx);
  } else if (!VOWELS.some((v) => state.purse[v] < SACK_CAP)) {
    state.pendingEarn = 0;
    state.phase = 'play';
    const usedIdx = state.pendingUsedIdx ?? [];
    state.pendingUsedIdx = null;
    finishPlant(state, usedIdx);
  }
  return true;
}

/** Build a draft from a whole word (autopilot + tests), then plant it. */
export function plantWord(state, word) {
  clearDraft(state);
  for (const ch of word.toUpperCase()) {
    if (!addLetter(state, ch)) return { ok: false, reason: `Rack has no ${ch} left.` };
  }
  return plant(state);
}

/**
 * The autopilot's pick: the affordable, unplanted word with the best seed economy
 * (earn-back minus spend), then length and rares. Used by screenshot scenes and the
 * headless playtest — it plays the real rules, it does not cheat them.
 */
export function findBestWord(state) {
  const counts = rackCounts(state);
  const banned = currentHarvest(state).banned;
  const harvest = currentHarvest(state);
  const planted = new Set(state.planted.map((p) => p.word));
  let best = null;
  let bestScore = -Infinity;
  for (const m of WORD_META) {
    const w = m.w;
    if (w.length < MIN_WORD || !m.hasVowel) continue;
    if (banned && w.includes(banned)) continue;
    if (planted.has(w)) continue;
    if (!metaFits(m, counts)) continue;
    if (VOWELS.some((v) => m.cost[v] > state.purse[v])) continue;
    const earn = earnForWord(w, harvest);
    const score = (earn - m.spend) * 10 + w.length + m.rares * 4 + lengthPoints(w.length) * 0.1;
    if (score > bestScore || (score === bestScore && best && w < best)) {
      bestScore = score;
      best = w;
    }
  }
  return best;
}

/** Play one full autopilot turn: best word, earn into the scarcest sack. */
export function autopilotTurn(state) {
  const word = findBestWord(state);
  if (!word) return null;
  const result = plantWord(state, word);
  while (state.phase === 'earn' && state.pendingEarn > 0) {
    const target = [...VOWELS].sort((a, b) => state.purse[a] - state.purse[b])[0];
    if (!allocateEarn(state, target)) break;
  }
  return result;
}
