import { describe, expect, it } from 'vitest'
import { dateKey } from '../../lib/daily'
import { addDays } from '../../lib/history'
import { questionId } from '../../lib/rotation'
import { dailyTriviaQuestions, DAILY_QUESTIONS, lastFreshDay, triviaShareGrid } from './daily'
import DAILY_ORDER from './daily-order.json'
import { makeBank, textOf } from './bank'
import { QUESTIONS } from './questions'

const BANK = makeBank('en', QUESTIONS)

const FIRST = '2026-12-11'
const days = (n: number) => Array.from({ length: n }, (_, k) => dailyTriviaQuestions(addDays(FIRST, k), BANK))
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000)

describe('daily trivia', () => {
  it('schedules every question exactly once', () => {
    const ids = new Set(QUESTIONS.map(questionId))
    // a question whose English wording changed has a new id: update its entry in daily-order.json
    expect(DAILY_ORDER.filter((id) => !ids.has(id)), 'ids in daily-order.json with no question').toEqual([])
    // new questions are appended to the end of daily-order.json, so no day already played changes
    expect([...ids].filter((id) => !DAILY_ORDER.includes(id)), 'questions missing from daily-order.json').toEqual([])
    expect(new Set(DAILY_ORDER).size).toBe(DAILY_ORDER.length)
  })

  it('asks each question once before any repeats, five categories a day', () => {
    const fresh = Math.floor(DAILY_ORDER.length / DAILY_QUESTIONS)
    const all = days(fresh)
    const asked = all.flat().map(questionId)
    expect(new Set(asked).size).toBe(asked.length)
    for (const [k, day] of all.entries()) {
      expect(day).toHaveLength(DAILY_QUESTIONS)
      expect(new Set(day.map((q) => q.c)).size, `day ${k + 1}`).toBe(DAILY_QUESTIONS)
    }
    expect(lastFreshDay()).toBe(addDays(FIRST, fresh - 1))
  })

  it('is the same for everyone, with answers shuffled the same way', () => {
    const a = dailyTriviaQuestions('2027-01-05', BANK)
    const b = dailyTriviaQuestions('2027-01-05', BANK)
    expect(a).toEqual(b)
    for (const q of a) expect([...q.order].sort()).toEqual([0, 1, 2, 3])
    expect(a.map(questionId)).not.toEqual(dailyTriviaQuestions('2027-01-06', BANK).map(questionId))
  })

  it('keeps going after the order runs out, without breaking', () => {
    const late = dailyTriviaQuestions('2028-06-01', BANK)
    expect(late).toHaveLength(DAILY_QUESTIONS)
    late.forEach((q) => expect(textOf(BANK, q.id)[0]).toBeTruthy())
  })

  it('first days are pinned (changing the order or the questions changes everyone’s daily)', () => {
    expect(dailyTriviaQuestions(FIRST, BANK).map((q) => textOf(BANK, q.id)[0])).toMatchInlineSnapshot(`
      [
        "How many continents are there, by the most common count?",
        "Who was the first person to walk on the Moon?",
        "Which country is shaped like a boot?",
        "Who wrote “Don Quixote”?",
        "What is the chemical symbol for iron?",
      ]
    `)
  })

  it('draws one square per question', () => {
    expect(triviaShareGrid([0, 2, 0, -1, 0])).toBe('🟩🟥🟩🟥🟩')
  })

  /**
   * The runway: once the order runs out, days start re-asking old questions. This fails two weeks
   * before that happens, so there's time to write more questions and append their ids.
   */
  it('has at least two weeks of new questions left', () => {
    const left = daysBetween(dateKey(), lastFreshDay())
    if (left < 30) console.warn(`Daily Trivia: new questions run out on ${lastFreshDay()} (${left} days). Add questions.`)
    expect(left, `Daily Trivia runs out of new questions on ${lastFreshDay()}: add questions and append their ids to daily-order.json`).toBeGreaterThanOrEqual(14)
  })
})
