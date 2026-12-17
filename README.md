# Brain Games

**Play it:** https://paul1205.github.io/brain-games/

A collection of browser games in **English and Romanian** — no account, no backend, no ads. Progress, best scores and your language choice are stored in `localStorage`.

It can be **installed** like an app (Add to Home Screen on phones, the install icon in desktop Chrome/Edge) and **works offline** after the first visit: a service worker keeps a copy of the whole site, about 200 KB. Each deploy replaces that copy; the newest version is picked up on the next visit online.

## Daily puzzles

Every day at local midnight there is a new **Daily Mini**, **Daily Sudoku** (medium until 3 Jan 2027; from Monday 4 Jan it gets harder through the week, like a newspaper's: easy Monday and Tuesday, medium Wednesday and Thursday, hard Friday and Saturday, expert Sunday), **Daily Crossword** and **Daily Trivia** (five questions from five different categories, 20 seconds each, one go: each answer is saved the moment it's given, so a reload carries on rather than starting over), numbered from #1 on 11 Dec 2026 and the same for everyone (the crosswords are the same for everyone playing in the same language). There is no server: Sudoku and the crossword are generated in the browser from a seed derived from the date, and the mini is picked from a fixed pool in a fixed order, so every device gets the same puzzle. Progress is saved as you play (entries, notes, timer, revealed letters), so reloading or closing the tab picks up where you left off. Your first solve of the day is saved, extends your 🔥 streak, and can be shared as a spoiler-free emoji picture: the mini square by square (🟩 solved, 🟨 revealed, ⬛ black), the crossword one square per word (across, then down), Sudoku by 3×3 box (🟩 clean, 🟨 hint used, 🟥 mistake made), and trivia one square per question (🟩 right, 🟥 wrong or out of time). Daily Trivia is one series for both languages, since the questions are the same. Finishing any crossword, mini or Sudoku sets off confetti and pops up a card with your time wherever you are on the page. Links: `#/daily/mini`, `#/daily/sudoku`, `#/daily/crossword`, `#/daily/trivia`.

Every past puzzle stays playable in the **archive**: `#/daily/<game>/<YYYY-MM-DD>`, reached from the ‹ › links on any daily puzzle or by clicking a day in the stats calendar. A puzzle solved after its day counts as solved (and shows in the calendar with a green outline) but never extends a streak, and its share text has no streak line. Archive puzzles keep their own in-progress save, so starting one never wipes today's.

> ⚠️ Daily puzzles are a function of the generator code **and** the word banks. Changing either changes the puzzles for every date, including today. `src/lib/daily.test.ts` pins puzzles so this can't happen by accident. The crossword's word bank grows without disturbing past days: new words go in `src/games/crossword/clues.more.ts`, and only dailies from `GROWN_FROM` (`clues.ts`, set to 21 Dec 2026, which must not be earlier than the day the words ship) use them. Earlier days, including any in the archive or half-solved today, keep the original lists and stay pinned. Each crossword is built from 40 words sampled from the bank of about 640 per language, so an answer comes back after a median of about a month and roughly 1 in 8 has appeared in the previous week. Before, with about 110 words, the median was 4 days and the share was 2 in 3; a test now keeps it below 1 in 5. To add more words later, append them, move `GROWN_FROM` to a future day and pin that day. The mini pool is different: it has 300 puzzles per language (enough until 6 Oct 2027 before the Daily Mini repeats) and can grow without disturbing any day already scheduled, because new puzzles are only appended as a new batch (`MINI_BATCHES` in `src/games/mini/mini.ts`) that plays after the earlier ones. `src/games/mini/scheduled-days.json` pins the first 180 days to catch a mistake, and a test fails once fewer than 90 days of new puzzles are left (from 9 July 2027), so CI says when to add a batch: `tools/mini/grow.py` generates one from the reviewed word lists, with no word in more than 6 of the new grids. Daily Trivia reads its questions in turn from a frozen play order, `src/games/trivia/daily-order.json` (question ids, grouped so each day has five categories). The 313 questions last 62 days, until 10 Feb 2027; after that the order starts over. `src/games/trivia/daily.test.ts` fails from 28 Jan 2027 (two weeks before that) and whenever a question is missing from the order: write new questions, then append their ids to the **end** of the file so no day already played changes. Editing a question's English wording changes its id, so update its entry in the order too.

| Game | What it does |
| --- | --- |
| **Sudoku** | Generates a new puzzle every game with a **guaranteed unique solution**. Four difficulties (by number of givens: 40 / 32 / 27 / 23), pencil marks, hints, mistake highlighting, keyboard controls. |
| **Mini Crossword** | A packed 5×5 or 6×6 grid where every square belongs to an across and a down word, from a hand-checked pool of 300 puzzles per language. Clue bar above the grid and an on-screen keyboard on phones. |
| **Crossword** | Builds a fresh free-form ("criss-cross") grid from a bank of about 640 words per language each game, drawn as one square with black squares around the words. Correct letters turn green and wrong ones red (toggleable), and finishing a word jumps to the next one; check/reveal letter, word or puzzle. Works with phone keyboards. Romanian answers are written without diacritics, as in a classic *rebus* — typing ș, ț, ă, â, î works. |
| **Trivia** | 10 timed questions (20 s each) from a bank of 313 across six categories (at least 50 each). Each device works through a category before any question repeats. Also a daily: see above. Speed bonus and a ×1.5 streak multiplier. |
| **Fact or Fiction** | Is the statement true or a myth? 200 cards (100 facts, 100 myths), each with an explanation of the real answer. Like Trivia, each device sees every card once before any repeats. |
| **Word Scramble** | Unscramble words; clues and revealed letters cost points. |

## Your stats

`#/stats` (the 📊 link on the home page) shows, for each daily series, how many you've solved (and how many without help), your current and best streak, best and average time, a calendar of the last six weeks (🟩 solved unaided, 🟨 solved with help, missed days outlined; for Daily Trivia, 🟩 means every answer right) and a bar chart of your last 14 solve times. Below that, every game's played/won counts, win rate and personal best: top score for Trivia, Fact or Fiction and Word Scramble, fastest clean solve for the crosswords, and fastest time per difficulty for Sudoku. It is all read from this browser's saved data (`src/lib/history.ts` does the arithmetic), so it's per device and nothing leaves it. Because of that, the page also offers **Download backup** / **Restore from file** (`src/lib/backup.ts`): a JSON file with every saved entry. Restoring merges rather than overwrites: daily results are added where this device has none for that day, stats take the best of both (higher counts and score, faster times), and in-progress puzzles and settings fill in only what's missing. So a restore never loses anything, and restoring the same file twice changes nothing. Files that aren't a backup, or entries with unknown keys, are ignored. The word games' daily series are per language, as on the home page.

## Run it

Needs **npm 11.10 or newer**, which comes with Node 24 or 26 (Node 22 ships npm 10; upgrade with `npm install -g npm@11`). `.npmrc` sets `min-release-age=7`, so npm never installs a package version published less than 7 days ago: a hijacked release is usually caught and pulled within that time. Older npm would silently ignore that setting, so `engine-strict` makes it refuse to run instead. Dependabot (`.github/dependabot.yml`) proposes updates weekly with the same 7-day wait (`cooldown`), and CI runs the unit and browser tests on each one.

`package.json` `overrides` pins `css-what` to 8.1 or newer. Older versions have moderate advisories (GHSA-4x64-245j-54h4, GHSA-2xp8-p559-r942, GHSA-9j36-46c5-8qff), and the Preact Vite plugin pulls in 6.x through `css-select` 5, which asks for `^6.1.0`. That code only runs at build time and the built site is byte-identical either way. Remove the override once `css-select` accepts 8.1, then check that `npm audit` stays clean.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # engine + content tests (vitest)
npm run build    # static site in dist/
npm run size     # after a build: fails if the home page's download is over budget
npm run test:e2e # builds, serves and plays the site in Chromium (Playwright)
```

The browser tests (`e2e/`) solve the daily mini and Sudoku, play a Daily Trivia across a reload, check the share text, use the on-screen keyboard in phone emulation, feed the site damaged saved data and reload it offline. They need Chromium once: `npx playwright install chromium` (or point `PW_CHROMIUM` at an installed Chromium). CI runs them on every pull request. `e2e/a11y.e2e.ts` also scans every page, in light and dark mode, plus a trivia question and the solved card, with axe-core against the WCAG 2.1 A/AA rules, and fails on any violation. That catches missing labels, broken ARIA and low contrast. It can't judge whether the site is pleasant with a keyboard or screen reader; that still takes a person.

`npm run size` (`tools/check-size.mjs`) gzips what the home page downloads — `index.html`, the app script and the stylesheet — and fails if it is over **35 KB** (the app script alone 28 KB, the stylesheet 6 KB, any game or page fetched on demand 50 KB). Today the home page is about 24 KB. CI runs it after every build, so a heavy dependency or a word bank accidentally pulled into the main script fails the pull request instead of slowing every visit. To raise a limit, change it in that file on purpose.

## Keyboard

- **Sudoku:** `1–9` enter · `Backspace` erase · arrows move · `N` toggle notes
- **Crossword / Mini:** type letters · arrows move · `Space` switch direction · `Tab`/`Shift+Tab` next/previous clue

## How it works

- `src/games/sudoku/engine.ts` — bitmask backtracking solver with minimum-remaining-values ordering. Puzzles are made by removing cells in 180°-symmetric pairs from a random full grid, rejecting any removal that allows a second solution. Difficulty is approximated by clue count, which is a rough proxy (true difficulty depends on which solving techniques are required).
- `src/games/crossword/engine.ts` — greedy placement over many randomized attempts, keeping the densest layout. Words may only touch at true crossings, so every run of letters in the grid is a real answer; tests verify this on 60 seeded grids.
- `tools/mini/fill.py` — offline generator for the mini pool: symmetric black-square layouts where every square is checked both ways, filled by backtracking over common words that pass a dictionary check (Hunspell for Romanian), minus a reviewed blacklist and limited to a reviewed word list. To extend the pool, pass the current pool as EXISTING with a larger N (earlier puzzles are kept in place), review every word the new grids introduce (add rejects to the blacklist and rerun until none are left), append the new grids as a new batch and add its start to `MINI_BATCHES`. The output is frozen in `src/games/mini/puzzles.ts`, and clues are hand-written in `src/games/mini/clues.<lang>.ts`; tests check every grid is dense and valid, every word has exactly one clue, and no clue contains its answer.
- `vite-plugin-sw.ts` — generates `sw.js` at build time with the list of every built file and a hash of their contents as the cache name. Pages load from the network when online (falling back to the stored copy offline or after 4 s); the hashed JS/CSS and icons are served from the cache. Only registered in production builds.
- Content banks: `trivia/questions.ts`, `facts/facts.ts`, `crossword/clues.ts`. Each trivia question and fact card holds both languages side by side; the crossword has one word bank per language. Tests check for duplicates, malformed answers, and that both translations of a trivia question keep the same answers in the same order.
- Loading: each game, and the stats page, is a separate download (`src/games.ts`), so the home page only loads the shared code. A link straight to a game starts that game's download together with the main script (`vite-plugin-route-preload.ts`), and once the home page is idle the other games download in the background so opening one is instant. If a new deploy has removed a game's old file, opening it reloads the page once into the new version.
- Translations: UI text lives in `src/lib/strings.ts`, how-to-play guides in `src/lib/howto.ts`. To add a language, add it to `Lang`/`LANGS`, then fill in every `ro`-style entry — TypeScript and the tests will flag anything missing.

## Adding a game

1. Create `src/games/<name>/<Name>.tsx` exporting a default component (use `useI18n()` from `src/lib/context.ts` for text).
2. Add its id to `GameId` in `src/lib/stats.ts`, its title/blurb to `src/lib/strings.ts` and a guide to `src/lib/howto.ts`.
3. Register it in the `GAMES` array in `src/games.ts` and in `routePreload` in `vite.config.ts`.

## Deploy

The build is a static site (`base: './'`), so it can be hosted anywhere. GitHub Pages: make the repo public, set Settings → Pages → Source to **GitHub Actions**, and every push to `main` deploys to https://paul1205.github.io/brain-games/.

## Preact instead of React

The code is written against React's API (`import … from 'react'`), but the build runs it on **Preact** through `preact/compat` (`@preact/preset-vite` in `vite.config.ts` swaps the imports). That cuts the home page from about 82 KB to 24 KB gzip, and loads it in about 0.5 s instead of 0.8 s on a slow mobile connection. React types (`@types/react`) are still used for type-checking. One behaviour differed and mattered: Preact runs `useEffect` up to a frame after a render, while React runs it before the next click or key press. That let a letter typed just before closing the tab go unsaved, and a digit typed right after clicking a Sudoku square land in the previous one. `src/main.tsx` sets `options.requestAnimationFrame = queueMicrotask`, so effects run right after each render, as in React. Tests cover both cases.

