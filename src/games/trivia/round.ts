import { useEffect } from 'react'
import type { Question } from './questions'

export const SECONDS = 20

/** One round of questions, played one at a time against the clock. Shared by practice and the daily. */
export interface Round {
  /** `order` is a shuffled permutation of answer indexes (0 = correct), shared by both languages. */
  questions: (Question & { order: number[] })[]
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
}

export function newRound(questions: Round['questions']): Round {
  return { questions, index: 0, score: 0, correct: 0, streak: 0, picked: null, timeLeft: SECONDS, picks: [], seconds: 0 }
}

/** The clock running out on the current question counts as a wrong answer. */
function tick(r: Round): Round {
  if (r.picked !== null) return r
  if (r.timeLeft > 1) return { ...r, timeLeft: r.timeLeft - 1 }
  return { ...r, timeLeft: 0, picked: -1, streak: 0, picks: [...r.picks, -1], seconds: r.seconds + SECONDS }
}

export function answer(r: Round, answerIndex: number): Round {
  if (r.picked !== null) return r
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

export const nextQuestion = (r: Round): Round => ({ ...r, index: r.index + 1, picked: null, timeLeft: SECONDS })

/** Counts down the current question once a second until it's answered. */
export function useQuestionTimer(round: Round | null, setRound: (f: (r: Round | null) => Round | null) => void, paused: boolean) {
  const waiting = round !== null && round.picked === null && !paused
  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(() => setRound((r) => r && tick(r)), 1000)
    return () => clearTimeout(timer)
  }, [round, waiting, setRound])
}
