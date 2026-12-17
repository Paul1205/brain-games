import { sample, shuffle, type Rng } from './random'
import { contentId } from './hash'
import { readJsonObject } from './storage'

/**
 * Rounds draw items (trivia questions, fact cards) this device hasn't seen yet, so every item in
 * a pool comes up once before any repeats. When fewer unseen ones are left than a round needs,
 * the round takes them all, tops up with seen ones, and that pool starts a fresh cycle.
 */

/** Anything with English text first, which is what its id is made from, or the id itself. */
export type Rotatable = { id: string; en?: unknown } | { id?: undefined; en: readonly [string, ...unknown[]] }

/** Where each game keeps the ids it has shown. Not part of backups: losing it only resets the cycle. */
export const SEEN_KEYS = { trivia: 'brain-games:trivia-seen', facts: 'brain-games:facts-seen' } as const
export type SeenKey = keyof typeof SEEN_KEYS

/** A short, stable id from the English wording (FNV-1a), so the saved list stays small. Content
 * downloaded in one language carries the id precomputed, since it has no English text. */
export function questionId(q: Rotatable): string {
  return q.id ?? contentId(q.en![0])
}

export function pickRound<T extends Rotatable>(pool: readonly T[], seen: ReadonlySet<string>, n: number, rng: Rng = Math.random) {
  const unseen = pool.filter((q) => !seen.has(questionId(q)))
  const next = new Set(seen)
  let picked: T[]
  if (unseen.length >= n) {
    picked = sample(unseen, n, rng)
  } else {
    const rest = sample(
      pool.filter((q) => seen.has(questionId(q))),
      n - unseen.length,
      rng,
    )
    picked = shuffle([...unseen, ...rest], rng)
    for (const q of pool) next.delete(questionId(q)) // new cycle for this pool
  }
  for (const q of picked) next.add(questionId(q))
  return { picked, seen: next }
}

export function loadSeen(game: SeenKey): Set<string> {
  const ids = readJsonObject(SEEN_KEYS[game]).ids
  return new Set(Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [])
}

export function saveSeen(game: SeenKey, seen: ReadonlySet<string>) {
  try {
    localStorage.setItem(SEEN_KEYS[game], JSON.stringify({ ids: [...seen] }))
  } catch {
    // storage full or blocked (private mode): rounds just won't remember what was asked
  }
}
