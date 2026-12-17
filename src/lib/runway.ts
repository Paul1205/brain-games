import { MINI_PUZZLES } from '../games/mini/puzzles'
import { lastFreshScrambleDay } from '../games/scramble/daily'
import { lastFreshDay } from '../games/trivia/daily'
import { addDays } from './history'

/**
 * How long each daily series has before it starts repeating. Read by the weekly runway check
 * (`tools/runway.mjs`, `.github/workflows/runway.yml`), which opens an issue when one gets close.
 */
export type Runway = { series: string; lastFresh: string; daysLeft: number; howToGrow: string }

/** Day 1 of every daily series, the date `puzzleNumber` counts from. */
const FIRST_DAY = '2026-12-11'

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000)

export function contentRunway(today: string): Runway[] {
  const series = [
    {
      series: 'Daily Trivia',
      lastFresh: lastFreshDay(),
      howToGrow: 'write new questions in `src/games/trivia/questions.ts` and append their ids to the end of `src/games/trivia/daily-order.json`',
    },
    ...(['en', 'ro'] as const).map((lang) => ({
      series: `Daily Scramble (${lang.toUpperCase()})`,
      lastFresh: lastFreshScrambleDay(lang),
      howToGrow: `pick words from the crossword word bank (\`src/games/crossword/clues.more.ts\`, where new words go) and append them to the end of \`src/games/scramble/daily-order.json\``,
    })),
    ...(['en', 'ro'] as const).map((lang) => ({
      series: `Daily Mini (${lang.toUpperCase()})`,
      // puzzle n is played on day n, so the pool lasts one day per puzzle
      lastFresh: addDays(FIRST_DAY, MINI_PUZZLES[lang].length - 1),
      howToGrow: 'generate a new batch with `tools/mini/grow.py` and add it to `MINI_BATCHES` in `src/games/mini/mini.ts`',
    })),
  ]
  return series.map((s) => ({ ...s, daysLeft: daysBetween(today, s.lastFresh) }))
}
