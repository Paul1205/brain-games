# Brain Games

**Play it:** https://paul1205.github.io/brain-games/

A collection of browser games in **English and Romanian** — no account, no backend, no ads. Progress, best scores and your language choice are stored in `localStorage`.

## Daily puzzles

Every day at local midnight there is a new **Daily Sudoku** (medium) and **Daily Crossword**, numbered from #1 on 11 Dec 2026 and the same for everyone (the crossword is the same for everyone playing in the same language). There is no server: each puzzle is generated in the browser from a seed derived from the date, so it is identical on every device. Progress is saved as you play (entries, notes, timer, revealed letters), so reloading or closing the tab picks up where you left off. Your first solve of the day is saved, extends your 🔥 streak, and can be shared as text. Links: `#/daily/sudoku`, `#/daily/crossword`.

> ⚠️ Daily puzzles are a function of the generator code **and** the word banks. Changing either changes the puzzles for every date, including today. `src/lib/daily.test.ts` pins the first puzzles so this can't happen by accident; if you add crossword words, expect to update those snapshots (`npx vitest -u`), ideally deploying just after midnight.

| Game | What it does |
| --- | --- |
| **Sudoku** | Generates a new puzzle every game with a **guaranteed unique solution**. Four difficulties (by number of givens: 40 / 32 / 27 / 23), pencil marks, hints, mistake highlighting, keyboard controls. |
| **Crossword** | Builds a fresh free-form ("criss-cross") grid from a 100+ word bank per language each game. Wrong letters turn the square red (toggleable); check/reveal letter, word or puzzle. Works with phone keyboards. Romanian answers are written without diacritics, as in a classic *rebus* — typing ș, ț, ă, â, î works. |
| **Trivia** | 10 timed questions (20 s each) from a bank of ~146 across six categories. Speed bonus and a ×1.5 streak multiplier. |
| **Fact or Fiction** | Is the statement true or a myth? 76 cards, each with an explanation of the real answer. |
| **Word Scramble** | Unscramble words; clues and revealed letters cost points. |

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # engine + content tests (vitest)
npm run build    # static site in dist/
```

## Keyboard

- **Sudoku:** `1–9` enter · `Backspace` erase · arrows move · `N` toggle notes
- **Crossword:** type letters · arrows move · `Space` switch direction · `Tab`/`Shift+Tab` next/previous clue

## How it works

- `src/games/sudoku/engine.ts` — bitmask backtracking solver with minimum-remaining-values ordering. Puzzles are made by removing cells in 180°-symmetric pairs from a random full grid, rejecting any removal that allows a second solution. Difficulty is approximated by clue count, which is a rough proxy (true difficulty depends on which solving techniques are required).
- `src/games/crossword/engine.ts` — greedy placement over many randomized attempts, keeping the densest layout. Words may only touch at true crossings, so every run of letters in the grid is a real answer; tests verify this on 60 seeded grids.
- Content banks: `trivia/questions.ts`, `facts/facts.ts`, `crossword/clues.ts`. Each trivia question and fact card holds both languages side by side; the crossword has one word bank per language. Tests check for duplicates, malformed answers, and that both translations of a trivia question keep the same answers in the same order.
- Translations: UI text lives in `src/lib/strings.ts`, how-to-play guides in `src/lib/howto.ts`. To add a language, add it to `Lang`/`LANGS`, then fill in every `ro`-style entry — TypeScript and the tests will flag anything missing.

## Adding a game

1. Create `src/games/<name>/<Name>.tsx` exporting a default component (use `useI18n()` from `src/lib/context.ts` for text).
2. Add its id to `GameId` in `src/lib/stats.ts`, its title/blurb to `src/lib/strings.ts` and a guide to `src/lib/howto.ts`.
3. Register it in the `GAMES` array in `src/App.tsx`.

## Deploy

The build is a static site (`base: './'`), so it can be hosted anywhere. GitHub Pages: make the repo public, set Settings → Pages → Source to **GitHub Actions**, and every push to `main` deploys to https://paul1205.github.io/brain-games/.
