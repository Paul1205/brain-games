import { useEffect, useRef } from 'react'
import { recordAnswer } from '../../lib/triviaTally'
import type { CategoryId } from './categories'

/** A question in a round: its id (the text comes from the bank, in the current language), its
 * category, and `order`, a shuffled permutation of answer indexes (0 = correct). */
export type RoundQuestion = { id: string; c: CategoryId; order: number[] }

export const SECONDS = 20

/** One round of questions, played one at a time against the clock. Shared by practice and the daily. */
export interface Round {
  questions: RoundQuestion[]
  index: number
  score: number
  correct: number
  streak: number
  /** answer index picked; -1 = timed out; null = not answered yet */
  picked: number | null
  timeLeft: number
  /** What was picked for each question answered so far (-1 = timed out). */
  picks: number[]
  /** Time spent answering, summed over the questions. */
  seconds: number
  /** The 50:50 lifeline is still unused this round (practice only). */
  lifeline: boolean
  /** Wrong answers taken away from the current question by the 50:50. */
  removed: number[]
}

export function newRound(questions: Round['questions'], { lifeline = false } = {}): Round {
  return { questions, index: 0, score: 0, correct: 0, streak: 0, picked: null, timeLeft: SECONDS, picks: [], seconds: 0, lifeline, removed: [] }
}

/** 50:50: takes away two of the three wrong answers, once a round. */
export function fiftyFifty(r: Round, rng: () => number = Math.random): Round {
  if (!r.lifeline || r.picked !== null) return r
  const wrong = [1, 2, 3]
  wrong.splice(Math.floor(rng() * 3), 1) // the one wrong answer that stays
  return { ...r, lifeline: false, removed: wrong }
}

/** The clock running out on the current question counts as a wrong answer. */
function tick(r: Round): Round {
  if (r.picked !== null) return r
  if (r.timeLeft > 1) return { ...r, timeLeft: r.timeLeft - 1 }
  return { ...r, timeLeft: 0, picked: -1, streak: 0, picks: [...r.picks, -1], seconds: r.seconds + SECONDS }
}

export function answer(r: Round, answerIndex: number): Round {
  if (r.picked !== null || r.removed.includes(answerIndex)) return r
  const right = answerIndex === 0
  // 100 base + up to 100 speed bonus, ×1.5 once you're on a 3+ streak
  const streak = right ? r.streak + 1 : 0
  const points = right ? Math.round((100 + (r.timeLeft / SECONDS) * 100) * (streak >= 3 ? 1.5 : 1)) : 0
  return {
    ...r,
    picked: answerIndex,
    score: r.score + points,
    correct: r.correct + (right ? 1 : 0),
    streak,
    picks: [...r.picks, answerIndex],
    seconds: r.seconds + (SECONDS - r.timeLeft),
  }
}

export const nextQuestion = (r: Round): Round => ({ ...r, index: r.index + 1, picked: null, timeLeft: SECONDS, removed: [] })

/** Counts down the current question once a second until it's answered. */
export function useQuestionTimer(round: Round | null, setRound: (f: (r: Round | null) => Round | null) => void, paused: boolean) {
  const waiting = round !== null && round.picked === null && !paused
  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(() => setRound((r) => r && tick(r)), 1000)
    return () => clearTimeout(timer)
  }, [round, waiting, setRound])
}

/**
 * Adds each new answer to the per-category tally on the stats page. A round seen for the first
 * time (a new one, or a daily resumed after a reload) only sets the starting point, so answers
 * given before a reload aren't counted twice.
 */
export function useCategoryTally(round: Round | null) {
  const counted = useRef<{ questions: Round['questions'] | null; n: number }>({ questions: null, n: 0 })
  useEffect(() => {
    if (!round) return
    const c = counted.current
    if (c.questions !== round.questions) {
      counted.current = { questions: round.questions, n: round.picks.length }
      return
    }
    for (let k = c.n; k < round.picks.length; k++) recordAnswer(round.questions[k].c, round.picks[k] === 0)
    c.n = round.picks.length
  }, [round])
}
