import { seededRng, type Rng } from './random'
import { isCount, isPlainObject, readJsonObject } from './storage'

/**
 * Daily puzzles are generated from the date alone, so everyone gets the same puzzle
 * without a server. The day changes at local midnight (like most daily word games):
 * everyone playing on the same calendar date gets puzzle #N.
 *
 * Changing a generator, or a word bank the generator draws from, changes the daily
 * puzzles too — engine.test.ts pins today's output so that can't happen by accident.
 */

export type DailyGame = 'sudoku' | 'crossword' | 'mini' | 'trivia' | 'scramble'

/**
 * Where a daily series' results and streak are kept. Word puzzles have a separate series per
 * language (different word banks); Sudoku and Trivia (the same questions in both) have one.
 */
export function dailySlot(game: DailyGame, lang: string): string {
  return game === 'sudoku' || game === 'trivia' ? game : `${game}-${lang}`
}

/** Puzzle #1 is on this date. */
const EPOCH_UTC = Date.UTC(2026, 11, 11)
const DAY_MS = 86_400_000

/** Local calendar date as YYYY-MM-DD. */
export function dateKey(d: Date = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** 1-based puzzle number for a YYYY-MM-DD date (calendar days, so DST can't skew it). */
export function puzzleNumber(key: string): number {
  const [y, m, d] = key.split('-').map(Number)
  return Math.round((Date.UTC(y, m - 1, d) - EPOCH_UTC) / DAY_MS) + 1
}

/** FNV-1a: a stable 32-bit hash of a string. */
function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** Seeded RNG for one game on one date (and language, where the content differs). */
export function dailyRng(game: DailyGame, key: string, variant = ''): Rng {
  return seededRng(hash(`brain-games/daily/${game}/${variant}/${key}`))
}

/**
 * A past day's puzzle that can still be played from the archive: a real YYYY-MM-DD date from
 * puzzle #1 up to yesterday.
 */
export function isArchiveDate(key: string, today: string = dateKey()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || key >= today || puzzleNumber(key) < 1) return false
  const [y, m, d] = key.split('-').map(Number)
  return dateKey(new Date(y, m - 1, d)) === key // rejects 2027-02-30 and the like
}

export function msUntilTomorrow(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return next.getTime() - now.getTime()
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

// ── results & streaks ─────────────────────────────────────────────

export interface DailyResult {
  seconds: number
  /** Sudoku: wrong entries. Trivia: wrong answers. Scramble: words given up. Crossword: unused (0). */
  mistakes: number
  /** Sudoku hints, or crossword squares revealed. Trivia: wrong answers again, so only a perfect day counts as unaided. */
  helps: number
  /** Emoji picture of how the solve went, for sharing (e.g. 🟩 solved unaided, 🟨 needed help). */
  grid?: string
  /** Solved from the archive after its day: counts as solved, but not toward streaks. */
  late?: boolean
}

const resultsKey = (slot: string) => `brain-games:daily:${slot}`

type Results = Record<string, DailyResult> // by date key

export const isDailyResult = (v: unknown): v is DailyResult =>
  isPlainObject(v) &&
  isCount(v.seconds) &&
  isCount(v.mistakes) &&
  isCount(v.helps) &&
  (v.grid === undefined || (typeof v.grid === 'string' && v.grid.length <= 400)) &&
  (v.late === undefined || typeof v.late === 'boolean')

/** `slot` identifies the puzzle series, e.g. "sudoku" or "crossword-ro". Malformed entries are skipped. */
export function getDailyResults(slot: string): Results {
  const out: Results = {}
  for (const [key, value] of Object.entries(readJsonObject(resultsKey(slot)))) if (isDailyResult(value)) out[key] = value
  return out
}

export function getDailyResult(slot: string, key: string): DailyResult | undefined {
  return getDailyResults(slot)[key]
}

export function saveDailyResult(slot: string, key: string, result: DailyResult): void {
  const all = getDailyResults(slot)
  if (all[key]) return // first completion counts
  all[key] = result
  try {
    localStorage.setItem(resultsKey(slot), JSON.stringify(all))
  } catch {
    /* storage unavailable */
  }
}

/**
 * Consecutive days solved on the day, ending today (or yesterday, if today isn't solved yet).
 * Puzzles caught up on later from the archive don't count. `solvedToday` counts today even if its
 * result hasn't been written yet.
 */
export function currentStreak(slot: string, today: string = dateKey(), solvedToday = false): number {
  const results: Record<string, unknown> = {}
  for (const [key, r] of Object.entries(getDailyResults(slot))) if (!r.late) results[key] = true
  if (solvedToday) results[today] = true
  const [y, m, d] = today.split('-').map(Number)
  const day = (offset: number) => dateKey(new Date(y, m - 1, d - offset))
  let offset = results[today] ? 0 : 1
  let streak = 0
  while (results[day(offset)]) {
    streak++
    offset++
  }
  return streak
}

// ── in-progress state ─────────────────────────────────────────────
//
// One entry per series (e.g. "sudoku", "crossword-ro"), holding only the current day:
// saving today's progress replaces yesterday's, so old days never pile up.

interface SavedProgress<T> {
  date: string
  /** Fingerprint of the puzzle the progress belongs to; a mismatch means it's stale. */
  puzzle: string
  data: T
}

const progressKey = (slot: string) => `brain-games:daily-progress:${slot}`

/** Progress saved for this date and this exact puzzle, if any. */
export function loadProgress<T>(slot: string, key: string, puzzle: string): T | undefined {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(progressKey(slot)) ?? 'null')
    // the caller still validates `data` against its puzzle before using it
    return isPlainObject(saved) && saved.date === key && saved.puzzle === puzzle ? (saved.data as T) : undefined
  } catch {
    return undefined
  }
}

export function saveProgress<T>(slot: string, key: string, puzzle: string, data: T): void {
  try {
    localStorage.setItem(progressKey(slot), JSON.stringify({ date: key, puzzle, data } satisfies SavedProgress<T>))
  } catch {
    /* storage unavailable or full: progress just won't survive a reload */
  }
}

export function clearProgress(slot: string): void {
  try {
    localStorage.removeItem(progressKey(slot))
  } catch {
    /* ignore */
  }
}
