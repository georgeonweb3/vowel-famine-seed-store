// config.js — every number of Vowel Famine in one place: Baba Sule's Seed Store, Kano.
export const VOWELS = ['A', 'E', 'I', 'O', 'U'];
export const RARE_CONSONANTS = ['J', 'Q', 'X', 'Z'];
export const SACK_CAP = 6;
export const START_PURSE = { A: 3, E: 4, I: 3, O: 3, U: 2 };
export const RACK_SIZE = 10;
export const REDRAW_AFTER_PLANT = 3;
export const MIN_WORD = 3;
// Six harvests: rows to plant, the spoiled (banned) vowel, whether length still pays,
// and the market-day demand rare (pays 2 seed instead of 1 that harvest).
export const HARVESTS = [
  { quota: 4, banned: null, dry: false, name: 'First Rains', demand: 'J' },
  { quota: 5, banned: null, dry: false, name: 'Market Week', demand: 'Q' },
  { quota: 5, banned: null, dry: false, name: 'Long Sun', demand: 'X' },
  { quota: 6, banned: 'E', dry: false, name: 'The Spoiled Sack', demand: 'Z' },
  { quota: 6, banned: null, dry: true, name: 'Dry Season', demand: 'J' },
  { quota: 7, banned: null, dry: false, name: 'Last Harvest', demand: 'Q' },
];
export const RESTOCK_AFTER = [2, 4]; // harvest numbers after which the market restocks +1 each sack
export const SUN_BONUS = 5; // sun steps per harvest = quota + SUN_BONUS
// Score by word length; each rare consonant adds RARE_POINTS.
export const LENGTH_POINTS = { 3: 3, 4: 5, 5: 8, 6: 12, 7: 17, 8: 23 };
export const RARE_POINTS = 3;
export const STREAK_EVERY = 3; // every 3rd consecutive planted word scores double
// Consonant draw weights for the rack (rares are scarce but always present).
export const CONSONANT_WEIGHTS = {
  B: 3, C: 3, D: 3, F: 2, G: 3, H: 2, J: 1, K: 2, L: 4, M: 3, N: 4,
  P: 3, Q: 1, R: 4, S: 4, T: 4, V: 2, W: 2, X: 1, Y: 2, Z: 1,
};
export function lengthPoints(len) {
  return LENGTH_POINTS[Math.min(len, 8)] ?? 23;
}
export function rarePrice(ch, harvest) {
  return ch === harvest.demand ? 2 : 1;
}
export function earnForWord(word, harvest) {
  let earn = 0;
  if (!harvest.dry) {
    if (word.length >= 7) earn += 2;
    else if (word.length >= 5) earn += 1;
  }
  for (const ch of word) if (RARE_CONSONANTS.includes(ch)) earn += rarePrice(ch, harvest);
  return earn;
}
