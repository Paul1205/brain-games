import { beforeEach, describe, expect, it } from 'vitest'
import { BackupError, createBackup, restoreBackup } from './backup'
import { cleanTally, getTally, mergeTally, recordAnswer, TALLY_KEY } from './triviaTally'

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  globalThis.localStorage = {
    get length() {
      return store.size
    },
    key: (i: number) => [...store.keys()][i] ?? null,
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
  } as Storage
})

const solve = (seconds: number, helps = 0) => ({ seconds, mistakes: 0, helps })
const get = (k: string) => JSON.parse(store.get(k)!)

describe('backup', () => {
  it('carries every saved entry, and nothing that is not the site’s', () => {
    store.set('brain-games:stats:v1', JSON.stringify({ sudoku: { played: 2, won: 2 } }))
    store.set('brain-games:daily:mini-en', JSON.stringify({ '2026-12-11': solve(60) }))
    store.set('brain-games:lang', 'ro')
    store.set('other-site:token', 'secret')
    const b = createBackup(new Date('2026-12-16T10:00:00Z'))
    expect(b).toMatchObject({ app: 'brain-games', version: 1, exported: '2026-12-16T10:00:00.000Z' })
    expect(Object.keys(b.data)).toEqual(['brain-games:daily:mini-en', 'brain-games:lang', 'brain-games:stats:v1'])
  })

  it('restores onto an empty device exactly', () => {
    store.set('brain-games:stats:v1', JSON.stringify({ trivia: { played: 3, won: 1, bestScore: 900 } }))
    store.set('brain-games:daily:sudoku', JSON.stringify({ '2026-12-12': solve(300, 1) }))
    store.set('brain-games:lang', 'ro')
    const file = JSON.stringify(createBackup())
    const before = new Map(store)
    store.clear()
    expect(restoreBackup(file)).toEqual({ dailies: 1, games: 1 })
    expect(store).toEqual(before)
  })

  it('merges with what is already here, losing nothing, and a second restore changes nothing', () => {
    store.set('brain-games:stats:v1', JSON.stringify({ sudoku: { played: 5, won: 4, bestTimes: { easy: 200, hard: 900 } } }))
    store.set('brain-games:daily:mini-en', JSON.stringify({ '2026-12-11': solve(60), '2026-12-12': solve(70) }))
    const file = JSON.stringify({
      app: 'brain-games',
      version: 1,
      exported: '2026-12-16T10:00:00.000Z',
      data: {
        'brain-games:stats:v1': JSON.stringify({
          sudoku: { played: 3, won: 3, bestTimes: { easy: 150, medium: 400 } },
          facts: { played: 1, won: 0, bestScore: 6 },
        }),
        'brain-games:daily:mini-en': JSON.stringify({ '2026-12-12': solve(999), '2026-12-13': solve(80, 2), junk: 1, '2026-12-14': 'oops' }),
        'brain-games:lang': 'ro',
        'other-site:token': 'x',
      },
    })
    store.set('brain-games:lang', 'en')
    expect(restoreBackup(file)).toEqual({ dailies: 1, games: 2 })
    expect(get('brain-games:stats:v1')).toEqual({
      sudoku: { played: 5, won: 4, bestTimes: { easy: 150, hard: 900, medium: 400 } },
      facts: { played: 1, won: 0, bestScore: 6 },
    })
    // this device's own result for a day wins; malformed entries are dropped
    expect(get('brain-games:daily:mini-en')).toEqual({ '2026-12-11': solve(60), '2026-12-12': solve(70), '2026-12-13': solve(80, 2) })
    expect(store.get('brain-games:lang')).toBe('en')
    expect(store.has('other-site:token')).toBe(false)

    const snapshot = new Map(store)
    expect(restoreBackup(file)).toEqual({ dailies: 0, games: 0 })
    expect(store).toEqual(snapshot)
  })

  it('refuses anything that is not a backup', () => {
    for (const text of ['', 'not json', '[]', '{"app":"other","version":1,"data":{}}', '{"app":"brain-games","version":2,"data":{}}']) {
      expect(() => restoreBackup(text)).toThrow(BackupError)
    }
    expect(() => restoreBackup('x'.repeat(2_000_001))).toThrow(new BackupError('tooBig'))
  })
})

describe('trivia category tally', () => {
  it('counts answers per category, and reads damaged data as nothing', () => {
    recordAnswer('science', true)
    recordAnswer('science', false)
    recordAnswer('arts', true)
    expect(getTally()).toEqual({ science: { asked: 2, right: 1 }, arts: { asked: 1, right: 1 } })
    expect(cleanTally({ x1: { asked: 1, right: 0 }, history: { asked: 1, right: 2 }, sports: 'no', general: { asked: 3, right: 3 } })).toEqual({
      general: { asked: 3, right: 3 },
    })
    store.set(TALLY_KEY, '{oops')
    expect(getTally()).toEqual({})
  })

  it('is backed up, and a restore keeps the fuller record per category', () => {
    store.set(TALLY_KEY, JSON.stringify({ science: { asked: 10, right: 7 }, arts: { asked: 2, right: 1 } }))
    const file = JSON.stringify(createBackup())
    expect(file).toContain('trivia-categories')
    store.set(TALLY_KEY, JSON.stringify({ science: { asked: 4, right: 4 }, sports: { asked: 5, right: 2 } }))
    restoreBackup(file)
    expect(get(TALLY_KEY)).toEqual({ science: { asked: 10, right: 7 }, arts: { asked: 2, right: 1 }, sports: { asked: 5, right: 2 } })
    expect(mergeTally({}, {})).toEqual({})
  })
})
