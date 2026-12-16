import { isCount, isPlainObject, readJsonObject } from './storage'

export type GameId = 'sudoku' | 'trivia' | 'crossword' | 'mini' | 'facts' | 'scramble'

export interface GameStats {
  played: number
  won: number
  /** Highest score (trivia, facts, scramble). */
  bestScore?: number
  /** Fastest solve in seconds, keyed by variant (e.g. sudoku difficulty). */
  bestTimes?: Record<string, number>
}

const KEY = 'brain-games:stats:v1'

/** Saved stats for one game, keeping only well-formed fields; anything malformed reads as a fresh start. */
export function cleanStats(value: unknown): GameStats {
  if (!isPlainObject(value) || !isCount(value.played) || !isCount(value.won)) return { played: 0, won: 0 }
  const s: GameStats = { played: value.played, won: value.won }
  if (isCount(value.bestScore)) s.bestScore = value.bestScore
  if (isPlainObject(value.bestTimes)) {
    const times = Object.entries(value.bestTimes).filter((e): e is [string, number] => isCount(e[1]))
    if (times.length) s.bestTimes = Object.fromEntries(times)
  }
  return s
}

function readAll(): Partial<Record<GameId, GameStats>> {
  const out: Partial<Record<GameId, GameStats>> = {}
  for (const [id, value] of Object.entries(readJsonObject(KEY))) out[id as GameId] = cleanStats(value)
  return out
}

export function getStats(id: GameId): GameStats {
  return readAll()[id] ?? { played: 0, won: 0 }
}

export function recordResult(
  id: GameId,
  result: { won: boolean; score?: number; time?: { variant: string; seconds: number } },
): GameStats {
  const all = readAll()
  const s: GameStats = { ...(all[id] ?? { played: 0, won: 0 }) }
  s.played += 1
  if (result.won) s.won += 1
  if (result.score !== undefined) s.bestScore = Math.max(s.bestScore ?? 0, result.score)
  if (result.time && result.won) {
    const prev = s.bestTimes?.[result.time.variant]
    if (prev === undefined || result.time.seconds < prev) {
      s.bestTimes = { ...s.bestTimes, [result.time.variant]: result.time.seconds }
    }
  }
  all[id] = s
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    /* storage unavailable (private mode) — stats just won't persist */
  }
  return s
}

export function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}
