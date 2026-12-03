// main.js — boot and wiring: builds the store, paints it, routes input into rules,
// and plays the feedback (sack ticks, score popup, shake, sounds) after each move.
// ?seed=N fixes the racks. ?shot=howto|play|spoiled|end stages that scene through
// the real rules, paints it, and sets window.__shotReady for a screenshot.
import { VOWELS } from './config.js';
import {
  createStore, startGame, addTile, addVowel, addLetter, backspace, clearDraft,
  plant, allocateEarn, draftWord, findBestWord,
} from './store.js';
import { render, showScorePopup } from './render.js';
import { attachInput } from './input.js';
import { plantSound, refuseSound, earnSound, harvestSound, endSound } from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
let seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

let state = createStore(seed);
const view = { tickSacks: {}, shake: false, showHowto: false };

function paint() {
  render(state, view);
}

function clearTicksLater() {
  setTimeout(() => {
    view.tickSacks = {};
    state.rack.forEach((t) => { t.fresh = false; });
    paint();
  }, 700);
}

function afterPlant(result) {
  if (!result) return;
  if (result.ok) {
    for (const v of VOWELS) if (result.cost[v] > 0) view.tickSacks[v] = 'down';
    showScorePopup(`+${result.points}${result.rain ? ' RAIN ×2' : ''}`);
    plantSound();
    if (state.harvestNote) harvestSound();
    if (state.phase === 'over') endSound(state.outcome.win);
    clearTicksLater();
  } else {
    view.shake = true;
    refuseSound();
    setTimeout(() => { view.shake = false; paint(); }, 460);
    if (state.phase === 'over') endSound(false);
  }
  state.harvestNote = '';
  paint();
}

function doPlant() {
  if (state.phase !== 'play' || draftWord(state).length === 0) return;
  afterPlant(plant(state));
}

function doSack(vowel) {
  if (state.phase !== 'earn') return;
  if (allocateEarn(state, vowel)) {
    view.tickSacks[vowel] = 'up';
    earnSound();
    if (state.phase === 'over') endSound(state.outcome.win);
    clearTicksLater();
  } else {
    refuseSound();
  }
  paint();
}

function doStart() {
  if (state.phase === 'howto') startGame(state);
  view.showHowto = false;
  document.getElementById('start-btn').textContent = 'Start planting';
  paint();
}

attachInput({
  tile: (idx) => { if (addTile(state, idx)) paint(); },
  vowel: (v) => { if (addVowel(state, v)) paint(); },
  sack: doSack,
  plant: doPlant,
  back: () => { if (backspace(state)) paint(); },
  clear: () => { clearDraft(state); paint(); },
  help: () => {
    view.showHowto = true;
    document.getElementById('start-btn').textContent = state.phase === 'howto' ? 'Start planting' : 'Back to the store';
    paint();
  },
  start: doStart,
  again: () => {
    seed = (seed + 1) >>> 0;
    state = createStore(seed);
    startGame(state);
    view.tickSacks = {};
    view.shake = false;
    view.showHowto = false;
    paint();
  },
  enter: () => {
    if (state.phase === 'howto' || view.showHowto) doStart();
    else doPlant();
  },
  escape: () => {
    if (view.showHowto && state.phase !== 'howto') {
      view.showHowto = false;
      paint();
    } else {
      clearDraft(state);
      paint();
    }
  },
  key: (ch) => {
    if (state.phase === 'howto' || view.showHowto || state.phase === 'over') return;
    if (state.phase === 'earn') {
      if (VOWELS.includes(ch)) doSack(ch);
      return;
    }
    if (addLetter(state, ch)) paint();
  },
});

// The playtest (and curious players in devtools) can read the live store.
window.__store = () => state;
window.__vf = { findBestWord };

if (shot) {
  const staged = stageShot(shot, seed);
  state = staged.state;
  let painted = 0;
  function paintShot() {
    paint();
    painted++;
    if (painted < 2) requestAnimationFrame(paintShot);
    else {
      if (staged.popup) showScorePopup(staged.popup, true);
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paintShot);
} else {
  paint();
}
