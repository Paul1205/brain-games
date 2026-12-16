import { beforeEach, describe, expect, it } from 'vitest'
import { CLUE_BANKS } from '../games/crossword/clues'
import { generateCrossword } from '../games/crossword/engine'
import { generatePuzzle } from '../games/sudoku/engine'
import { DAILY_DIFFICULTY } from '../games/sudoku/Sudoku'
import {
  clearProgress,
  currentStreak,
  dailyRng,
  dateKey,
  formatCountdown,
  getDailyResult,
  isArchiveDate,
  loadProgress,
  msUntilTomorrow,
  puzzleNumber,
  saveDailyResult,
  saveProgress,
} from './daily'
import { getStats, recordResult } from './stats'

const dailySudoku = (key: string) => generatePuzzle(DAILY_DIFFICULTY, dailyRng('sudoku', key)).puzzle.join('')
const dailyCrossword = (key: string, lang: 'en' | 'ro') =>
  generateCrossword(CLUE_BANKS[lang], { rng: dailyRng('crossword', key, lang) })
    .grid.map((row) => row.map((c) => c ?? '.').join(''))
    .join('/')

describe('daily calendar', () => {
  it('numbers puzzles from 11 Dec 2026, unaffected by daylight-saving changes', () => {
    expect(puzzleNumber('2026-12-11')).toBe(1)
    expect(puzzleNumber('2026-12-12')).toBe(2)
    expect(puzzleNumber('2027-03-28')).toBe(108) // EU clocks go forward this day
    expect(puzzleNumber('2027-03-29')).toBe(109)
    expect(puzzleNumber('2027-12-11')).toBe(366)
  })
  it('formats local dates and countdowns', () => {
    expect(dateKey(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05')
    expect(msUntilTomorrow(new Date(2027, 0, 5, 23, 0, 0))).toBe(3_600_000)
    expect(formatCountdown(3_723_000)).toBe('1:02:03')
  })
})

describe('daily puzzles are the same for everyone', () => {
  it('same date → same puzzle; different date → different puzzle', () => {
    expect(dailySudoku('2026-12-11')).toBe(dailySudoku('2026-12-11'))
    expect(dailySudoku('2026-12-11')).not.toBe(dailySudoku('2026-12-12'))
    expect(dailyCrossword('2026-12-11', 'en')).toBe(dailyCrossword('2026-12-11', 'en'))
    expect(dailyCrossword('2026-12-11', 'en')).not.toBe(dailyCrossword('2026-12-12', 'en'))
  })

  it('does not depend on the browser’s sort algorithm', () => {
    const dates = ['2026-12-11', '2026-12-25', '2027-06-01']
    const all = () => dates.map((k) => [dailySudoku(k), dailyCrossword(k, 'en'), dailyCrossword(k, 'ro')])
    const expected = all()
    // Swap in a different stable algorithm (insertion sort), which calls the comparator
    // in a different order and number of times than V8's TimSort — as Safari or Firefox would.
    const native = Array.prototype.sort
    Array.prototype.sort = function <T>(this: T[], cmp?: (a: T, b: T) => number) {
      const c = cmp ?? ((a: T, b: T) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0))
      for (let i = 1; i < this.length; i++) {
        const x = this[i]
        let j = i - 1
        while (j >= 0 && c(this[j], x) > 0) this[j + 1] = this[j--]
        this[j + 1] = x
      }
      return this
    }
    try {
      expect(all()).toEqual(expected)
    } finally {
      Array.prototype.sort = native
    }
  })

  // Golden values: if these change, every player's daily puzzle changes. Only update
  // them deliberately (e.g. when adding words), ideally on a day boundary.
  it('pins the first daily puzzles', () => {
    expect(dailySudoku('2026-12-11')).toMatchInlineSnapshot(`"002100709003924600010000000000208960007030500065407000000000090006549200908003100"`)
    expect(dailyCrossword('2026-12-11', 'en')).toMatchInlineSnapshot(`"...F.K.ANDES/...A.N.....H/...L.I.....I/C..C.GIRAFFE/O..O.H.....L/MAGNET.....D/P.L...R...../A.A..MADRID./S.C...I...../S.ISLAND..../..E...B...../TORNADO...../......W....."`)
    expect(dailyCrossword('2026-12-11', 'ro')).toMatchInlineSnapshot(`"...M......../...A.BERLIN./...N.U....../...G.C.BARZA/SUDOKU.U..../T.O..R.F.C.D/E.I..E.N.H.I/J.N..S.I.I.A/A.A..T.T.T.M/R..PRIMAVARA/.........R.N/....CAMILA.T"`)
  })
})

describe('streaks', () => {
  const store = new Map<string, string>()
  beforeEach(() => {
    store.clear()
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    } as Storage
  })
  const solve = (key: string) => saveDailyResult('sudoku', key, { seconds: 100, mistakes: 0, helps: 0 })

  it('counts consecutive days, keeps yesterday’s streak alive until today ends, and breaks on a gap', () => {
    expect(currentStreak('sudoku', '2026-12-20')).toBe(0)
    ;['2026-12-17', '2026-12-18', '2026-12-19'].forEach(solve)
    expect(currentStreak('sudoku', '2026-12-20')).toBe(3) // today not played yet
    solve('2026-12-20')
    expect(currentStreak('sudoku', '2026-12-20')).toBe(4)
    expect(currentStreak('sudoku', '2026-12-22')).toBe(0) // missed the 21st
    expect(currentStreak('sudoku', '2027-01-01')).toBe(0)
  })
  it('streaks cross month and year boundaries', () => {
    ;['2026-12-30', '2026-12-31', '2027-01-01'].forEach(solve)
    expect(currentStreak('sudoku', '2027-01-01')).toBe(3)
  })
  it('keeps the first result of the day', () => {
    saveDailyResult('sudoku', '2026-12-20', { seconds: 300, mistakes: 1, helps: 0 })
    saveDailyResult('sudoku', '2026-12-20', { seconds: 50, mistakes: 0, helps: 0 })
    expect(JSON.parse(store.get('brain-games:daily:sudoku')!)['2026-12-20'].seconds).toBe(300)
  })
})

describe('in-progress saves', () => {
  const store = new Map<string, string>()
  beforeEach(() => {
    store.clear()
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    } as Storage
  })

  it('restores progress only for the same day and the same puzzle', () => {
    saveProgress('sudoku', '2026-12-20', 'PUZZLE-A', { seconds: 42 })
    expect(loadProgress('sudoku', '2026-12-20', 'PUZZLE-A')).toEqual({ seconds: 42 })
    expect(loadProgress('sudoku', '2026-12-21', 'PUZZLE-A')).toBeUndefined() // next day: fresh puzzle
    expect(loadProgress('sudoku', '2026-12-20', 'PUZZLE-B')).toBeUndefined() // generator changed: stale
    expect(loadProgress('crossword-en', '2026-12-20', 'PUZZLE-A')).toBeUndefined() // other series
  })
  it("keeps only one day per series, so old days don't pile up", () => {
    saveProgress('sudoku', '2026-12-20', 'A', { seconds: 1 })
    saveProgress('sudoku', '2026-12-21', 'B', { seconds: 2 })
    expect(store.size).toBe(1)
    expect(loadProgress('sudoku', '2026-12-20', 'A')).toBeUndefined()
    expect(loadProgress('sudoku', '2026-12-21', 'B')).toEqual({ seconds: 2 })
  })
  it('survives corrupted storage and can be cleared', () => {
    store.set('brain-games:daily-progress:sudoku', '{not json')
    expect(loadProgress('sudoku', '2026-12-20', 'A')).toBeUndefined()
    saveProgress('sudoku', '2026-12-20', 'A', { seconds: 5 })
    clearProgress('sudoku')
    expect(loadProgress('sudoku', '2026-12-20', 'A')).toBeUndefined()
  })
})

describe('corrupted saved data never crashes the app', () => {
  const store = new Map<string, string>()
  beforeEach(() => {
    store.clear()
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    } as Storage
  })

  // anything another page on the origin, a browser extension or a hand edit could leave behind
  const junk = ['null', '[]', '[1,2]', '5', '"text"', 'true', '{not json', '', '{"2026-12-14": null}', '{"2026-12-14": 5}', '{"2026-12-14": {"seconds": "9"}}', '{"2026-12-14": {"seconds": -1, "mistakes": 0, "helps": 0}}']

  it.each(junk)('daily results stored as %j read as "not solved"', (raw) => {
    store.set('brain-games:daily:sudoku', raw)
    expect(getDailyResult('sudoku', '2026-12-14')).toBeUndefined()
    expect(currentStreak('sudoku', '2026-12-14')).toBe(0)
    // and saving still works, replacing the junk with a real result
    saveDailyResult('sudoku', '2026-12-14', { seconds: 90, mistakes: 1, helps: 0 })
    expect(getDailyResult('sudoku', '2026-12-14')).toEqual({ seconds: 90, mistakes: 1, helps: 0 })
  })

  it('keeps the good days when only some saved days are malformed', () => {
    store.set('brain-games:daily:sudoku', JSON.stringify({ '2026-12-13': { seconds: 60, mistakes: 0, helps: 0 }, '2026-12-14': 'oops' }))
    expect(getDailyResult('sudoku', '2026-12-13')).toEqual({ seconds: 60, mistakes: 0, helps: 0 })
    expect(currentStreak('sudoku', '2026-12-14')).toBe(1)
  })

  it.each(junk)('progress stored as %j is ignored', (raw) => {
    store.set('brain-games:daily-progress:sudoku', raw)
    expect(loadProgress('sudoku', '2026-12-14', 'PUZZLE')).toBeUndefined()
  })

  it.each([...junk, '{"sudoku": null}', '{"sudoku": {"played": "3", "won": 1}}'])(
    'stats stored as %j read as a fresh start and can be recorded again',
    (raw) => {
      store.set('brain-games:stats:v1', raw)
      expect(getStats('sudoku')).toEqual({ played: 0, won: 0 })
      expect(recordResult('sudoku', { won: true, time: { variant: 'easy', seconds: 100 } })).toEqual({
        played: 1,
        won: 1,
        bestTimes: { easy: 100 },
      })
    },
  )

  it('keeps well-formed stats and drops only the malformed fields', () => {
    store.set('brain-games:stats:v1', JSON.stringify({ sudoku: { played: 4, won: 2, bestScore: 'x', bestTimes: { easy: 80, hard: 'slow' } } }))
    expect(getStats('sudoku')).toEqual({ played: 4, won: 2, bestTimes: { easy: 80 } })
    store.set('brain-games:stats:v1', JSON.stringify({ sudoku: { played: 3, won: 1, bestTimes: 7 } }))
    expect(getStats('sudoku')).toEqual({ played: 3, won: 1 })
  })
})

describe('archive', () => {
  it('opens past days from puzzle #1 up to yesterday, and nothing else', () => {
    const today = '2026-12-16'
    expect(isArchiveDate('2026-12-11', today)).toBe(true)
    expect(isArchiveDate('2026-12-15', today)).toBe(true)
    expect(isArchiveDate('2026-12-16', today)).toBe(false) // today is the normal daily
    expect(isArchiveDate('2026-12-17', today)).toBe(false)
    expect(isArchiveDate('2026-12-10', today)).toBe(false) // before puzzle #1
    expect(isArchiveDate('2027-02-30', '2027-06-01')).toBe(false)
    expect(isArchiveDate('16-12-2026', today)).toBe(false)
  })

  it('late solves from the archive count as solved but never toward a streak', () => {
    const store = new Map<string, string>()
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    } as Storage
    saveDailyResult('sudoku', '2026-12-14', { seconds: 100, mistakes: 0, helps: 0 })
    saveDailyResult('sudoku', '2026-12-15', { seconds: 100, mistakes: 0, helps: 0, late: true })
    saveDailyResult('sudoku', '2026-12-16', { seconds: 100, mistakes: 0, helps: 0 })
    expect(getDailyResult('sudoku', '2026-12-15')?.late).toBe(true)
    expect(currentStreak('sudoku', '2026-12-16')).toBe(1)
  })
})
