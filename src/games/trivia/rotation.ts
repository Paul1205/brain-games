import { sample, shuffle, type Rng } from '../../lib/random'
import { readJsonObject } from '../../lib/storage'
import type { Question } from './questions'

/**
 * Rounds draw questions this device hasn't seen yet, so every question in a category comes up
 * once before any repeats. When fewer unseen ones are left than a round needs, the round takes
 * them all, tops up with seen ones, and that category starts a fresh cycle.
 */

const KEY = 'brain-games:trivia-seen'

/** A short, stable id from the English wording (FNV-1a), so the saved list stays small. */
export function questionId(q: Question): string {
  let h = 0x811c9dc5
  for (let i = 0; i < q.en[0].length; i++) {
    h ^= q.en[0].charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36)
}

export function pickRound(pool: readonly Question[], seen: ReadonlySet<string>, n: number, rng: Rng = Math.random) {
  const unseen = pool.filter((q) => !seen.has(questionId(q)))
  const next = new Set(seen)
  let picked: Question[]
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

export function loadSeen(): Set<string> {
  const ids = readJsonObject(KEY).ids
  return new Set(Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [])
}

export function saveSeen(seen: ReadonlySet<string>) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ids: [...seen] }))
  } catch {
    // storage full or blocked (private mode): rounds just won't remember what was asked
  }
}
