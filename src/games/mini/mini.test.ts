import { describe, expect, it } from 'vitest'
import { dateKey, puzzleNumber } from '../../lib/daily'
import { LANGS } from '../../lib/strings'
import { extractRuns } from '../crossword/engine'
import SCHEDULED_DAYS from './scheduled-days.json'
import { dailyMiniIndex, MINI_BATCHES, MINI_CLUES, miniPuzzle, parseMini, randomMiniIndex } from './mini'
import { MINI_PUZZLES } from './puzzles'

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()

const addDays = (key: string, n: number) => {
  const [y, m, d] = key.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + n))
  return t.toISOString().slice(0, 10)
}

describe.each(LANGS.map((l) => l.id))('mini crossword pool (%s)', (lang) => {
  const pool = MINI_PUZZLES[lang]
  const clues = MINI_CLUES[lang]

  it('has 300 distinct puzzles, half 5×5 and half 6×6', () => {
    expect(pool).toHaveLength(300)
    expect(new Set(pool).size).toBe(pool.length)
    const sizes = pool.map((p) => p.split('/').length)
    expect(sizes.filter((n) => n === 5)).toHaveLength(150)
    expect(sizes.filter((n) => n === 6)).toHaveLength(150)
  })

  it('has at least 90 days of new puzzles left before they start repeating', () => {
    // Fails 90 days before the pool runs out: time to append another batch (see README).
    const left = pool.length - puzzleNumber(dateKey())
    expect(left, `the daily mini repeats in ${left} days`).toBeGreaterThanOrEqual(90)
  })

  it.each(pool.map((p, i) => [i, p]))('puzzle %i is a dense, valid grid', (_, source) => {
    const rows = (source as string).split('/')
    rows.forEach((row) => expect(row).toMatch(new RegExp(`^[A-Z#]{${rows.length}}$`)))
    const grid = rows.map((row) => [...row].map((ch) => (ch === '#' ? null : ch)))
    const runs = extractRuns(grid)
    // every word is 3+ letters, appears once, and has a clue
    runs.forEach((w) => expect(w.word.length).toBeGreaterThanOrEqual(3))
    expect(new Set(runs.map((w) => w.word)).size).toBe(runs.length)
    runs.forEach((w) => expect(clues[w.word], w.word).toBeTruthy())
    // every letter square is part of one across and one down word (no unchecked squares)
    grid.forEach((row, r) =>
      row.forEach((v, c) => {
        if (v === null) return
        const inRun = (dir: 'across' | 'down') =>
          runs.some((w) =>
            w.dir === dir
              ? dir === 'across'
                ? w.row === r && c >= w.col && c < w.col + w.word.length
                : w.col === c && r >= w.row && r < w.row + w.word.length
              : false,
          )
        expect(inRun('across') && inRun('down'), `${r},${c}`).toBe(true)
      }),
    )
  })

  it('has a clean clue for every word, and no unused clues', () => {
    const used = new Set(pool.flatMap((p) => extractRuns(parseMini(p, clues).grid).map((w) => w.word)))
    expect(Object.keys(clues).sort()).toEqual([...used].sort())
    for (const [answer, clue] of Object.entries(clues)) {
      expect(answer).toMatch(/^[A-Z]{3,6}$/)
      // the clue must not give the answer away as a whole word
      const words = fold(clue).split(/[^A-Z]+/)
      expect(words, `${answer}: ${clue}`).not.toContain(answer)
    }
  })

  it('numbers squares in reading order and matches each word to its clue', () => {
    for (let i = 0; i < pool.length; i++) {
      const cw = miniPuzzle(lang, i)
      for (const w of cw.words) {
        expect(cw.numbers[w.row][w.col]).toBe(w.number)
        expect(w.clue).toBe(clues[w.answer])
      }
      const nums = cw.numbers.flat().filter((n): n is number => n !== null)
      expect(nums).toEqual(nums.map((_, k) => k + 1))
    }
  })

  it('keeps every day already scheduled exactly as it was before the pool grew', () => {
    // days 1–180, captured from the 180-puzzle pool (days 1–60 already from the 60-puzzle one):
    // adding puzzles must never change a day that players may already have seen
    const days = SCHEDULED_DAYS[lang]
    expect(days).toHaveLength(180)
    days.forEach((source, k) => expect(pool[dailyMiniIndex(lang, addDays('2026-12-11', k))], `day ${k + 1}`).toBe(source))
  })

  it('plays each batch of new puzzles after the earlier ones', () => {
    for (const [b, start] of MINI_BATCHES.entries()) {
      const end = MINI_BATCHES[b + 1] ?? pool.length
      for (let k = start; k < end; k++) {
        const i = dailyMiniIndex(lang, addDays('2026-12-11', k))
        expect(i).toBeGreaterThanOrEqual(start)
        expect(i).toBeLessThan(end)
      }
    }
  })

  it('gives every puzzle once before repeating, the same for everyone', () => {
    const start = '2026-12-11'
    const first = Array.from({ length: pool.length }, (_, k) => dailyMiniIndex(lang, addDays(start, k)))
    expect(new Set(first).size).toBe(pool.length)
    expect(dailyMiniIndex(lang, addDays(start, pool.length))).toBe(first[0])
    expect(dailyMiniIndex(lang, start)).toBe(dailyMiniIndex(lang, start))
  })

  it('practice puzzles avoid today’s daily and the one just played', () => {
    const today = '2026-12-11'
    const daily = dailyMiniIndex(lang, today)
    for (let k = 0; k < 200; k++) {
      const i = randomMiniIndex(lang, today, 7)
      expect(i).not.toBe(daily)
      expect(i).not.toBe(7)
    }
  })
})

it('first daily minis are pinned (changing the pool or its order changes everyone’s puzzle)', () => {
  expect(MINI_PUZZLES.en[dailyMiniIndex('en', '2026-12-11')]).toMatchInlineSnapshot(`"HIS##/ANTI#/STING/#ONCE/##THE"`)
  expect(MINI_PUZZLES.ro[dailyMiniIndex('ro', '2026-12-11')]).toMatchInlineSnapshot(`"ALTA##/RAURI#/ECRAN#/#ANTIC/#SEAMA/##UMAR"`)
})
