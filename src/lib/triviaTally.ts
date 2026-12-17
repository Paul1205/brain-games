import { isCount, isPlainObject, readJsonObject } from './storage'

/**
 * How many trivia questions of each category this device has answered, and how many right, for
 * the stats page. Practice rounds and Daily Trivia both count. Kept under its own key and
 * carried in backups.
 */

export const TALLY_KEY = 'brain-games:trivia-categories'

export type Tally = Record<string, { asked: number; right: number }>

/** Well-formed entries only: a category name, and right never more than asked. */
export function cleanTally(value: unknown): Tally {
  const out: Tally = {}
  if (!isPlainObject(value)) return out
  for (const [cat, v] of Object.entries(value)) {
    if (/^[a-z]+$/.test(cat) && isPlainObject(v) && isCount(v.asked) && isCount(v.right) && v.right <= v.asked) {
      out[cat] = { asked: v.asked, right: v.right }
    }
  }
  return out
}

export function getTally(): Tally {
  return cleanTally(readJsonObject(TALLY_KEY))
}

export function recordAnswer(category: string, right: boolean): void {
  const tally = getTally()
  const c = tally[category] ?? { asked: 0, right: 0 }
  tally[category] = { asked: c.asked + 1, right: c.right + (right ? 1 : 0) }
  try {
    localStorage.setItem(TALLY_KEY, JSON.stringify(tally))
  } catch {
    /* storage unavailable: the tally just won't grow */
  }
}

/** For restoring a backup: whichever device answered more in a category has the fuller record. */
export function mergeTally(a: Tally, b: Tally): Tally {
  const out: Tally = { ...a }
  for (const [cat, c] of Object.entries(b)) if (!out[cat] || c.asked > out[cat].asked) out[cat] = c
  return out
}
