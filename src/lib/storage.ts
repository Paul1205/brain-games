/**
 * Reading saved data defensively. localStorage is shared by every page on this origin (on GitHub
 * Pages that is every project site of the same user), and can also be edited by hand, so anything
 * read back may be malformed: it must never be able to crash the app.
 */

/** A localStorage entry that should hold a JSON object. Anything else (missing, malformed, null, an array, a number…) reads as {}. */
export function readJsonObject(key: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '{}')
    return isPlainObject(value) ? value : {}
  } catch {
    return {}
  }
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** A finite, non-negative number, as every saved count and time is. */
export const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
