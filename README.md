# vowel-famine-seed-store

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/georgeonweb3/vowel-famine-seed-store/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/georgeonweb3/vowel-famine-seed-store/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Vowel Famine — Baba Sule's Seed Store, Kano. A complete word game where vowels are currency: every vowel in a word you plant spends 1 seed from its sack (A×3 E×4 I×3 O×3 U×2, cap 6), while long words and rare consonants earn seed back (5–6 letters +1, 7+ +2, each J/Q/X/Z +1 — you choose the sack). Build words of 3+ letters from a 10-tile consonant rack (3 tiles redraw after every plant) against an 11,388-word book, with a live draft preview pricing every word before you commit: red spend ticks on the sacks, green earn-back forecast, named hints. Plant the quota across 6 harvests (4, 5, 5, 6, 6, 7 rows) before the sun runs out (quota + 5 steps, every attempt moves it); harvest 4 spoils the E-sack, harvest 5 is dry (length pays nothing), the market restocks after harvests 2 and 4, and every 3rd plant in a row scores double. Lose to famine or sunset; win and the store is saved. Keyboard and touch, synthesised WebAudio feedback, a pure seeded simulation (the same seed replays byte for byte), how-to-play panel, and win/lose screens with full stats.

## How to play

Tap consonant tiles and vowel sacks, or type letters. Enter plants the word, Backspace deletes, Esc clears. Watch the draft preview: red ticks show the vowel seed a word will spend, green shows what it earns back, and every refusal names its reason. Earned seed is placed by tapping a sack or pressing A, E, I, O or U. The how-to-play panel in the game restates the full rules, quotas and scoring.

## Scoring and harvests at a glance

| Word length | Score | Seed earned back |
| --- | ---: | --- |
| 3 letters | 3 | — |
| 4 letters | 5 | — |
| 5–6 letters | 8 / 12 | +1 seed |
| 7 letters | 17 | +2 seed |
| 8+ letters | 23 | +2 seed |

Each J, Q, X or Z in a planted word adds +3 score and +1 seed. Every third planted word in a row scores double (rain streak). You choose which sack each earned seed goes into.

| Harvest | Rows to plant | Sun steps | Twist |
| ---: | ---: | ---: | --- |
| 1 | 4 | 9 | — |
| 2 | 5 | 10 | Market restock +1 seed per sack after |
| 3 | 5 | 10 | — |
| 4 | 6 | 11 | E-sack spoiled: E-words are refused |
| 5 | 6 | 11 | Dry: word length earns no seed, rare consonants still do |
| 6 | 7 | 12 | Final harvest: plant the quota to save the store |

## Run it

```sh
node serve.ts
# then open http://localhost:8080
# hand the entry in (writes out/dossier.json):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=eqkgefdh&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
