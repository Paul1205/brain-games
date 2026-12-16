import type { Difficulty } from './engine'

/**
 * The daily gets harder through the week, like a newspaper's: easy on Monday, expert on Sunday.
 * Everyone gets the same difficulty on the same day, so times stay comparable. Days before
 * WEEKLY_RAMP_FROM were all medium and stay that way, so no puzzle already played changes.
 */
export const WEEKLY_RAMP_FROM = '2027-01-04' // a Monday
const BY_WEEKDAY: Difficulty[] = ['expert', 'easy', 'easy', 'medium', 'medium', 'hard', 'hard'] // Sunday first, as getDay()

export function dailyDifficulty(key: string): Difficulty {
  if (key < WEEKLY_RAMP_FROM) return 'medium'
  const [y, m, d] = key.split('-').map(Number)
  return BY_WEEKDAY[new Date(y, m - 1, d).getDay()]
}
