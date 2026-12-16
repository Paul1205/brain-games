import { dateKey, puzzleNumber, type DailyResult } from './daily'

/**
 * Summaries of a daily series' saved results, for the stats page. Pure functions of the saved
 * results and today's date, so they can be tested without a browser.
 */

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** The YYYY-MM-DD date `days` calendar days after `key` (negative for earlier). */
export function addDays(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number)
  return dateKey(new Date(y, m - 1, d + days))
}

/** Longest run of consecutive calendar days in `dates` (any order, duplicates ignored). */
export function bestStreak(dates: string[]): number {
  const sorted = [...new Set(dates)].sort()
  let best = 0
  let run = 0
  for (const [i, date] of sorted.entries()) {
    run = i > 0 && addDays(sorted[i - 1], 1) === date ? run + 1 : 1
    best = Math.max(best, run)
  }
  return best
}

export interface Solve {
  date: string
  seconds: number
  /** Solved without hints or reveals. */
  unaided: boolean
  /** Caught up on later, from the archive. */
  late: boolean
}

export interface SeriesSummary {
  solved: number
  unaided: number
  /** Solved later from the archive (not part of any streak). */
  late: number
  /** Consecutive days solved on the day, ending today, or yesterday if today isn't solved yet. */
  current: number
  best: number
  bestTime?: number
  avgTime?: number
  /** Every solve up to today, oldest first. */
  solves: Solve[]
}

export function summarize(results: Record<string, DailyResult>, today: string = dateKey()): SeriesSummary {
  // a date from the future (the device clock was ahead) or a malformed key isn't a real solve
  const solves: Solve[] = Object.entries(results)
    .filter(([date]) => DATE.test(date) && date <= today)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, r]) => ({ date, seconds: r.seconds, unaided: r.helps === 0, late: r.late === true }))
  // streaks count puzzles solved on their own day; catching up from the archive doesn't extend them
  const solvedOn = new Set(solves.filter((s) => !s.late).map((s) => s.date))
  let day = solvedOn.has(today) ? today : addDays(today, -1)
  let current = 0
  while (solvedOn.has(day)) {
    current++
    day = addDays(day, -1)
  }
  const times = solves.map((s) => s.seconds)
  return {
    solved: solves.length,
    unaided: solves.filter((s) => s.unaided).length,
    late: solves.filter((s) => s.late).length,
    current,
    best: bestStreak([...solvedOn]),
    bestTime: times.length ? Math.min(...times) : undefined,
    avgTime: times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : undefined,
    solves,
  }
}

export type DayState = 'unaided' | 'helped' | 'late' | 'missed' | 'today' | 'future' | 'none'

export interface CalendarDay {
  date: string
  state: DayState
  seconds?: number
}

/**
 * `weeks` rows of Monday-to-Sunday days, the last row holding today. Days before puzzle #1
 * had no puzzle ('none'); today unsolved is still open ('today'), not missed; a missed day solved
 * later from the archive is 'late'.
 */
export function calendar(results: Record<string, DailyResult>, weeks: number, today: string = dateKey()): CalendarDay[][] {
  const [y, m, d] = today.split('-').map(Number)
  const sinceMonday = (new Date(y, m - 1, d).getDay() + 6) % 7
  const start = addDays(today, -sinceMonday - 7 * (weeks - 1))
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => {
      const date = addDays(start, w * 7 + i)
      const r = results[date]
      if (date > today) return { date, state: 'future' }
      if (r) return { date, state: r.late ? 'late' : r.helps === 0 ? 'unaided' : 'helped', seconds: r.seconds }
      if (puzzleNumber(date) < 1) return { date, state: 'none' }
      return { date, state: date === today ? 'today' : 'missed' }
    }),
  )
}
