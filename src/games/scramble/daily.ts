import { dailyRng, puzzleNumber } from '../../lib/daily'
import { addDays } from '../../lib/history'
import type { Lang } from '../../lib/strings'
import { CLUE_BANKS } from '../crossword/clues'
import DAILY_ORDER from './daily-order.json'
import { scramble, type Word } from './word'

/**
 * Daily Word Scramble: five words a day per language, the same for everyone, read in turn from a
 * frozen play order (daily-order.json), shortest first. New words go at the END of a language's
 * list, so no day already played changes; daily.test.ts lists crossword words that are missing.
 */

export const DAILY_WORDS = 5
const FIRST_DAY = '2026-12-11'

export const SCRAMBLE_ORDER: Record<Lang, readonly string[]> = DAILY_ORDER

export function dailyScrambleWords(lang: Lang, key: string, order: readonly string[] = SCRAMBLE_ORDER[lang]): Word[] {
  const clues = new Map(CLUE_BANKS[lang].map((e) => [e.answer, e]))
  const start = (puzzleNumber(key) - 1) * DAILY_WORDS
  const rng = dailyRng('scramble', key, lang)
  return Array.from({ length: DAILY_WORDS }, (_, k) => order[(((start + k) % order.length) + order.length) % order.length])
    .sort((a, b) => a.length - b.length || (a < b ? -1 : 1))
    .map((answer) => ({ ...clues.get(answer)!, scrambled: scramble(answer, rng) }))
}

/** The last day whose words are all new; after it, the order starts over. */
export function lastFreshScrambleDay(lang: Lang, order: readonly string[] = SCRAMBLE_ORDER[lang]): string {
  return addDays(FIRST_DAY, Math.floor(order.length / DAILY_WORDS) - 1)
}
