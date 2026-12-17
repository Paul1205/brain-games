import { isDailyResult } from './daily'
import { cleanStats, type GameStats } from './stats'
import { isPlainObject } from './storage'
import { cleanTally, mergeTally } from './triviaTally'

/**
 * Backing up and restoring everything the site saves, as a file. Progress lives only in this
 * browser's storage, which a new phone, clearing site data, or Safari's 7-day purge of sites that
 * aren't installed would wipe; a backup file is the way to carry it over without a server.
 *
 * Restoring merges instead of overwriting, so it can never lose anything already on this device,
 * and restoring the same file twice changes nothing.
 */

const PREFIX = 'brain-games:'
/** The keys a backup may carry; anything else in a file is ignored. */
const KEYS = /^brain-games:(stats:v1|trivia-categories|daily:[a-z]+(-[a-z]{2})?|daily-progress:[a-z]+(-[a-z]{2})?(:archive)?|lang|howto-closed:[a-z]+)$/
const MAX_FILE = 2_000_000

export interface Backup {
  app: 'brain-games'
  version: 1
  exported: string
  /** Each saved entry as stored: key → raw string value. */
  data: Record<string, string>
}

export class BackupError extends Error {
  readonly reason: 'notBackup' | 'tooBig' | 'storage'
  constructor(reason: BackupError['reason']) {
    super(reason)
    this.reason = reason
  }
}

function storedKeys(): string[] {
  const keys: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k && KEYS.test(k)) keys.push(k)
  }
  return keys.sort()
}

export function createBackup(now: Date = new Date()): Backup {
  const data: Record<string, string> = {}
  for (const k of storedKeys()) data[k] = localStorage.getItem(k) ?? ''
  return { app: 'brain-games', version: 1, exported: now.toISOString(), data }
}

const parse = (raw: string | null): unknown => {
  try {
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

/** Best of both: the higher counts and score, the faster time per variant. */
function mergeStats(a: GameStats, b: GameStats): GameStats {
  const out: GameStats = { played: Math.max(a.played, b.played), won: Math.max(a.won, b.won) }
  if (a.bestScore !== undefined || b.bestScore !== undefined) out.bestScore = Math.max(a.bestScore ?? 0, b.bestScore ?? 0)
  const times = { ...b.bestTimes }
  for (const [variant, s] of Object.entries(a.bestTimes ?? {})) times[variant] = Math.min(s, times[variant] ?? s)
  if (Object.keys(times).length) out.bestTimes = times
  return out
}

export interface RestoreSummary {
  /** Daily results added that weren't on this device. */
  dailies: number
  /** Games whose stats changed. */
  games: number
}

/** Merges a backup file's contents into this browser's storage. Throws BackupError. */
export function restoreBackup(text: string): RestoreSummary {
  if (text.length > MAX_FILE) throw new BackupError('tooBig')
  const file = parse(text)
  if (!isPlainObject(file) || file.app !== 'brain-games' || file.version !== 1 || !isPlainObject(file.data)) {
    throw new BackupError('notBackup')
  }
  const writes: [string, string][] = []
  const summary: RestoreSummary = { dailies: 0, games: 0 }

  for (const [key, raw] of Object.entries(file.data)) {
    if (!KEYS.test(key) || typeof raw !== 'string') continue
    const name = key.slice(PREFIX.length)
    const value = parse(raw)
    const local = localStorage.getItem(key)

    if (name === 'stats:v1') {
      if (!isPlainObject(value)) continue
      const mine = parse(local)
      const merged: Record<string, GameStats> = isPlainObject(mine) ? Object.fromEntries(Object.entries(mine).map(([id, s]) => [id, cleanStats(s)])) : {}
      for (const [id, s] of Object.entries(value)) {
        if (!/^[a-z]+$/.test(id)) continue
        const theirs = cleanStats(s)
        const next = merged[id] ? mergeStats(merged[id], theirs) : theirs
        if (JSON.stringify(next) !== JSON.stringify(merged[id])) summary.games++
        merged[id] = next
      }
      writes.push([key, JSON.stringify(merged)])
    } else if (name === 'trivia-categories') {
      const merged = mergeTally(cleanTally(parse(local)), cleanTally(value))
      if (Object.keys(merged).length) writes.push([key, JSON.stringify(merged)])
    } else if (name.startsWith('daily:')) {
      if (!isPlainObject(value)) continue
      const mine = parse(local)
      const merged: Record<string, unknown> = isPlainObject(mine) ? { ...mine } : {}
      for (const [date, result] of Object.entries(value)) {
        // this device's own result for a day wins: it's the first completion here
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isDailyResult(result) || isDailyResult(merged[date])) continue
        merged[date] = result
        summary.dailies++
      }
      writes.push([key, JSON.stringify(merged)])
    } else if (local === null) {
      // in-progress puzzles, language and closed guides: only filled in where this device has none
      writes.push([key, raw])
    }
  }

  try {
    for (const [k, v] of writes) localStorage.setItem(k, v)
  } catch {
    throw new BackupError('storage')
  }
  return summary
}

/** Offers the backup as a file download. */
export function downloadBackup(backup: Backup = createBackup()): void {
  const blob = new Blob([JSON.stringify(backup, null, 1)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `brain-games-backup-${backup.exported.slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
