// input.js — every way a player touches Vowel Famine: rack tiles, vowel buttons,
// sacks (earn-back targets), action buttons, and the keyboard (type to draft,
// Enter plants, Backspace deletes, Esc clears, A E I O U bank earned seed).
const el = (id) => document.getElementById(id);

/** Wire all controls to the handler callbacks main supplies. */
export function attachInput(handlers) {
  el('rack').addEventListener('click', (event) => {
    const btn = event.target.closest('.tile');
    if (btn && !btn.disabled) handlers.tile(Number(btn.dataset.idx));
  });
  el('vowel-buttons').addEventListener('click', (event) => {
    const btn = event.target.closest('.vowel-btn');
    if (btn && !btn.disabled) handlers.vowel(btn.dataset.vowel);
  });
  el('purse').addEventListener('click', (event) => {
    const sack = event.target.closest('.sack');
    if (sack) handlers.sack(sack.dataset.vowel);
  });
  el('plant-btn').addEventListener('click', () => handlers.plant());
  el('back-btn').addEventListener('click', () => handlers.back());
  el('clear-btn').addEventListener('click', () => handlers.clear());
  el('help-btn').addEventListener('click', () => handlers.help());
  el('start-btn').addEventListener('click', () => handlers.start());
  el('again-btn').addEventListener('click', () => handlers.again());

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      handlers.enter();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      handlers.back();
    } else if (event.key === 'Escape') {
      handlers.escape();
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      handlers.key(event.key.toUpperCase());
    }
  });
}
