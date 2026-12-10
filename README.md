# Brain Games

**Play it:** https://paul1205.github.io/brain-games/

A collection of browser games — no account, no backend, no ads. Progress and best scores are stored in `localStorage`.

| Game | What it does |
| --- | --- |
| **Sudoku** | Generates a new puzzle every game with a **guaranteed unique solution**. Four difficulties (by number of givens: 40 / 32 / 27 / 23), pencil marks, hints, mistake highlighting, keyboard controls. |
| **Crossword** | Builds a fresh free-form ("criss-cross") grid from a 100+ word clue bank each game. Check/reveal letter, word or puzzle. Works with phone keyboards. |
| **Trivia** | 10 timed questions (20 s each) from six categories. Speed bonus and a ×1.5 streak multiplier. |
| **Fact or Fiction** | Is the statement true or a myth? Every card explains the real answer — learn something each round. |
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
- Content banks: `trivia/questions.ts`, `facts/facts.ts`, `crossword/clues.ts`. Add entries there — the tests check for duplicates and malformed answers.

## Adding a game

1. Create `src/games/<name>/<Name>.tsx` exporting a default component.
2. Add its id to `GameId` in `src/lib/stats.ts`.
3. Register it in the `GAMES` array in `src/App.tsx`.

## Deploy

The build is a static site (`base: './'`), so it can be hosted anywhere. GitHub Pages: make the repo public, set Settings → Pages → Source to **GitHub Actions**, and every push to `main` deploys to https://paul1205.github.io/brain-games/.
