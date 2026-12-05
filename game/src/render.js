// render.js — paints Vowel Famine's store from store state: the five seed sacks with
// live spend ticks, the consonant rack, the draft word with its cost preview, the
// planted field, the sun arc, and the how-to-play / end overlays. No rules live here.
import { VOWELS, RARE_CONSONANTS, SACK_CAP, rarePrice } from './config.js';
import { currentHarvest, sunLeft, sunTotal, preview, draftWord } from './store.js';

const el = (id) => document.getElementById(id);

function seedsGlyph(n) {
  return '●'.repeat(n) + '○'.repeat(Math.max(0, SACK_CAP - n));
}

function renderPurse(state, p, view) {
  const purse = el('purse');
  purse.innerHTML = '';
  const banned = currentHarvest(state).banned;
  for (const v of VOWELS) {
    const sack = document.createElement('div');
    const spend = p.cost[v];
    sack.className = 'sack';
    if (spend > 0) sack.classList.add('spend');
    if (spend > state.purse[v]) sack.classList.add('short');
    if (state.purse[v] === 0) sack.classList.add('empty');
    if (banned === v) sack.classList.add('spoiled');
    if (state.phase === 'earn') sack.classList.add('earn-target');
    if (view.tickSacks[v] === 'up') sack.classList.add('tick-up');
    if (view.tickSacks[v] === 'down') sack.classList.add('tick-down');
    sack.dataset.vowel = v;
    const delta = document.createElement('div');
    delta.className = 'sack-delta';
    delta.textContent = spend > 0 ? `-${spend}` : '';
    const letter = document.createElement('div');
    letter.className = 'sack-letter';
    letter.textContent = v;
    const count = document.createElement('div');
    count.className = 'sack-count';
    count.textContent = state.purse[v] === 0 ? 'EMPTY' : `${state.purse[v]} seed`;
    const seeds = document.createElement('div');
    seeds.className = 'sack-seeds';
    seeds.textContent = seedsGlyph(state.purse[v]);
    sack.append(delta, letter, count, seeds);
    purse.appendChild(sack);
  }
  const banner = el('earn-banner');
  if (state.phase === 'earn') {
    banner.hidden = false;
    banner.textContent = `Earned seed! Tap a sack to refill it — ${state.pendingEarn} to place (keys A E I O U work too).`;
  } else {
    banner.hidden = true;
  }
}

function renderMarket(state) {
  let board = el('market-board');
  if (!board) {
    board = document.createElement('section');
    board.id = 'market-board';
    board.setAttribute('aria-label', 'Market day rare prices');
    el('purse-row').after(board);
  }
  const harvest = currentHarvest(state);
  board.innerHTML = '';
  const label = document.createElement('div');
  label.className = 'market-label';
  label.textContent = 'MARKET DAY — rare prices';
  board.appendChild(label);
  for (const ch of RARE_CONSONANTS) {
    const tile = document.createElement('div');
    tile.className = 'market-tile' + (ch === harvest.demand ? ' demand' : '');
    const letter = document.createElement('span');
    letter.className = 'market-letter';
    letter.textContent = ch;
    const price = document.createElement('span');
    price.className = 'market-price';
    price.textContent = `pays ${rarePrice(ch, harvest)} seed`;
    tile.append(letter, price);
    if (ch === harvest.demand) {
      const tag = document.createElement('span');
      tag.className = 'market-tag';
      tag.textContent = 'IN DEMAND';
      tile.appendChild(tag);
    }
    board.appendChild(tile);
  }
}

function renderField(state) {
  const field = el('field');
  field.innerHTML = '';
  const quota = currentHarvest(state).quota;
  state.planted.forEach((row, i) => {
    const div = document.createElement('div');
    div.className = 'field-row' + (viewFreshRow(state, i) ? ' sprout' : '');
    div.innerHTML = `&#127793; ${row.word}<span class="row-points">+${row.points}</span>`;
    field.appendChild(div);
  });
  for (let i = state.planted.length; i < quota; i++) {
    const div = document.createElement('div');
    div.className = 'field-row empty-slot';
    div.textContent = `row ${i + 1} — empty`;
    field.appendChild(div);
  }
}

function viewFreshRow(state, i) {
  return state.lastPlant?.ok && i === state.planted.length - 1 && state.planted[i].word === state.lastPlant.word;
}

function renderSun(state) {
  const total = sunTotal(state);
  const progress = total === 0 ? 1 : state.sunUsed / total;
  const angle = Math.PI * (1 - progress);
  const x = 130 + 112 * Math.cos(angle);
  const y = 102 - 78 * Math.sin(angle);
  const dot = el('sun-dot');
  dot.setAttribute('cx', x.toFixed(1));
  dot.setAttribute('cy', y.toFixed(1));
  dot.setAttribute('fill', sunLeft(state) <= 2 ? '#e07b2e' : '#f4b942');
  el('sun-label').textContent = `Sun: ${sunLeft(state)} steps left`;
}

function renderDraft(state, p, view) {
  const draft = el('draft');
  draft.innerHTML = '';
  if (state.draft.length === 0) {
    const span = document.createElement('span');
    span.className = 'draft-empty';
    span.textContent = state.phase === 'earn' ? 'bank your earned seed…' : 'your word grows here';
    draft.appendChild(span);
  } else {
    const seen = { A: 0, E: 0, I: 0, O: 0, U: 0 };
    for (const d of state.draft) {
      const span = document.createElement('span');
      span.className = 'draft-letter';
      if (VOWELS.includes(d.ch)) {
        span.classList.add('vowel');
        seen[d.ch]++;
        if (seen[d.ch] > state.purse[d.ch]) span.classList.add('unaffordable');
      }
      if (RARE_CONSONANTS.includes(d.ch)) span.classList.add('rare');
      span.textContent = d.ch;
      draft.appendChild(span);
    }
  }
  el('draft-hint').textContent = state.phase === 'earn'
    ? 'Tap a glowing sack to bank each earned seed.'
    : p.hint;
  const pv = el('draft-preview');
  if (p.word.length >= 3 && /[AEIOU]/.test(p.word)) {
    const spends = VOWELS.filter((v) => p.cost[v] > 0).map((v) => `${v}×${p.cost[v]}`).join(' ');
    if (p.canPlant) {
      const demand = currentHarvest(state).demand;
      const earnText = p.earn > 0
        ? `Earns back: +${p.earn} seed${p.demandHit ? ` (${demand} in demand: pays 2)` : ''}`
        : currentHarvest(state).dry
          ? `Earns back: 0 — dry season! Only J Q X Z pay — ${demand} pays 2`
          : 'Earns back: 0 — plant 5+ letters or J Q X Z to earn';
      pv.innerHTML = `<span class="pv-spend">Spends: ${spends}</span> &middot; <span class="pv-earn">${earnText}</span> &middot; <span class="pv-score">Scores: ${p.points}${p.rain ? ' (rain ×2)' : ''}</span>`;
    } else {
      pv.innerHTML = `<span class="pv-spend">Would spend: ${spends}</span> &middot; <span class="pv-refuse">Refused: ${p.hint}</span>`;
    }
  } else {
    pv.innerHTML = '';
  }
  el('draft-row').classList.toggle('shake', Boolean(view.shake));
}

function renderRack(state) {
  const rack = el('rack');
  rack.innerHTML = '';
  state.rack.forEach((tile, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tile' + (RARE_CONSONANTS.includes(tile.letter) ? ' rare' : '') + (tile.fresh ? ' fresh' : '');
    btn.textContent = tile.letter;
    btn.dataset.idx = String(i);
    btn.disabled = tile.used || state.phase !== 'play';
    btn.title = RARE_CONSONANTS.includes(tile.letter)
      ? `Rare consonant: +3 points, +${rarePrice(tile.letter, currentHarvest(state))} seed back${tile.letter === currentHarvest(state).demand ? ' (in demand)' : ''}`
      : 'Consonant tile';
    rack.appendChild(btn);
  });
}

function renderControls(state) {
  const vb = el('vowel-buttons');
  vb.innerHTML = '';
  for (const v of VOWELS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'vowel-btn';
    btn.textContent = v;
    btn.dataset.vowel = v;
    btn.disabled = state.phase !== 'play';
    btn.title = `Add ${v} (spends 1 ${v} seed when planted)`;
    vb.appendChild(btn);
  }
  el('plant-btn').disabled = state.phase !== 'play' || draftWord(state).length === 0;
  el('back-btn').disabled = state.phase !== 'play' || state.draft.length === 0;
  el('clear-btn').disabled = state.phase !== 'play' || state.draft.length === 0;
}

function renderHeader(state) {
  const h = currentHarvest(state);
  el('harvest-name').textContent = `Harvest ${state.harvest + 1} of 6 — ${h.name}${h.dry ? ' (dry)' : ''}`;
  el('quota-now').textContent = String(state.planted.length);
  el('quota-goal').textContent = String(h.quota);
  el('score-value').textContent = String(state.score);
  el('streak-line').textContent = state.streak > 0
    ? `Rain streak: ${state.streak} in a row${(state.streak + 1) % 3 === 0 ? ' — next plant ×2!' : ''}`
    : '';
  el('spoiled-wrap').hidden = !h.banned;
  if (h.banned) el('spoiled-letter').textContent = h.banned;
}

function renderEnd(state) {
  const end = el('end-screen');
  if (state.phase !== 'over' || !state.outcome) {
    end.hidden = true;
    return;
  }
  end.hidden = false;
  const { win, reason } = state.outcome;
  el('end-title').textContent = win ? 'The store is saved!' : reason === 'famine' ? 'Famine!' : 'Sunset!';
  el('end-line').textContent = win
    ? `All 6 harvests planted. Baba Sule's sacks still hold seed — Kano eats this year.`
    : reason === 'famine'
      ? `Every sack is empty in harvest ${state.harvest + 1}. Long words and rare consonants earn seed back — spend slower next time.`
      : `The sun set on harvest ${state.harvest + 1} with ${state.planted.length} of ${currentHarvest(state).quota} rows planted. Fewer wasted attempts next time.`;
  const stats = el('end-stats');
  stats.innerHTML = '';
  const cards = [
    [String(state.score), 'SCORE'],
    [String(state.allWords.length), 'WORDS PLANTED'],
    [state.bestWord ? state.bestWord.word : '—', state.bestWord ? `BEST WORD (+${state.bestWord.points})` : 'BEST WORD'],
    [String(state.vowelsSpent), 'SEED SPENT'],
    [String(state.vowelsEarned), 'SEED EARNED BACK'],
  ];
  for (const [num, name] of cards) {
    const card = document.createElement('div');
    card.className = 'stat-card';
    card.innerHTML = `<div class="stat-num"></div><div class="stat-name"></div>`;
    card.querySelector('.stat-num').textContent = num;
    card.querySelector('.stat-name').textContent = name;
    stats.appendChild(card);
  }
}

/** Paint everything from state. `view` carries transient animation flags from main. */
export function render(state, view = { tickSacks: {}, shake: false, showHowto: false }) {
  const p = preview(state);
  renderHeader(state);
  renderSun(state);
  renderField(state);
  renderPurse(state, p, view);
  renderMarket(state);
  renderDraft(state, p, view);
  renderRack(state);
  renderControls(state);
  const msg = el('message');
  msg.textContent = state.message.text;
  msg.className = state.message.kind;
  el('status-sr').textContent = state.message.text;
  el('howto').style.display = (state.phase === 'howto' || view.showHowto) ? 'flex' : 'none';
  renderEnd(state);
}

/** A floating "+12" over the field after a plant (main positions it). Sticky pops stay for screenshots. */
export function showScorePopup(text, sticky = false) {
  const field = el('field-wrap');
  const rect = field.getBoundingClientRect();
  const pop = document.createElement('div');
  pop.className = 'score-popup';
  pop.textContent = text;
  pop.style.left = `${rect.left + rect.width - 118}px`;
  pop.style.top = `${rect.top + 4}px`;
  if (sticky) {
    pop.style.animation = 'none';
    pop.style.opacity = '1';
  }
  document.body.appendChild(pop);
  if (!sticky) setTimeout(() => pop.remove(), 1450);
}
