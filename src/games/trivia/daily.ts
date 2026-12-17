import { addDays } from '../../lib/history'
import { dailyRng, puzzleNumber } from '../../lib/daily'
import { shuffle } from '../../lib/random'
import DAILY_ORDER from './daily-order.json'
import type { Bank } from './bank'
import type { RoundQuestion } from './round'

/**
 * Daily Trivia: five questions a day, the same for everyone, read in turn from a fixed play
 * order (daily-order.json, question ids), so every question is asked once before any repeats and
 * each day mixes five different categories.
 *
 * The order is frozen: adding questions must not change a day already played. New questions go at
 * the END of daily-order.json (daily.test.ts lists any that are missing). Changing a question's
 * English wording changes its id, so its entry in the order has to be updated to match.
 */

export const DAILY_QUESTIONS = 5
const FIRST_DAY = '2026-12-11'

/** The day's five questions, the same in either language's bank (only the text differs). */
export function dailyTriviaQuestions(key: string, bank: Bank, order: readonly string[] = DAILY_ORDER): RoundQuestion[] {
  const start = (puzzleNumber(key) - 1) * DAILY_QUESTIONS
  // answers come in the same shuffled order for everyone, so shared results match
  const rng = dailyRng('trivia', key)
  return Array.from({ length: DAILY_QUESTIONS }, (_, k) => {
    const id = order[(((start + k) % order.length) + order.length) % order.length]
    return { id, c: bank.byId.get(id)!.c, order: shuffle([0, 1, 2, 3], rng) }
  })
}

/** The last day whose questions are all asked for the first time; after it, the order starts over. */
export function lastFreshDay(order: readonly string[] = DAILY_ORDER): string {
  return addDays(FIRST_DAY, Math.floor(order.length / DAILY_QUESTIONS) - 1)
}

/** The share picture: one square per question, in order (-1, the clock running out, is wrong too). */
export const triviaShareGrid = (picks: number[]) => picks.map((p) => (p === 0 ? '🟩' : '🟥')).join('')
