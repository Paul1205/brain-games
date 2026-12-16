import { dailyRng, puzzleNumber } from '../../lib/daily'
import { shuffle } from '../../lib/random'
import type { Lang } from '../../lib/strings'
import { extractRuns, type Crossword, type PlacedWord } from '../crossword/engine'
import { MINI_CLUES_EN } from './clues.en'
import { MINI_CLUES_RO } from './clues.ro'
import { MINI_PUZZLES } from './puzzles'

export const MINI_CLUES: Record<Lang, Record<string, string>> = { en: MINI_CLUES_EN, ro: MINI_CLUES_RO }

/** Turns a pool entry ("CAT/A#E/...", "#" = black) into a numbered crossword with clues. */
export function parseMini(source: string, clues: Record<string, string>): Crossword {
  const grid = source.split('/').map((row) => [...row].map((ch) => (ch === '#' ? null : ch)))
  const rows = grid.length
  const cols = grid[0].length
  const runs = extractRuns(grid)
  const numbers: (number | null)[][] = grid.map((row) => row.map(() => null))
  let n = 0
  const words: PlacedWord[] = []
  // Standard numbering: reading row by row, each square that starts a word gets the next number.
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const starting = runs.filter((w) => w.row === r && w.col === c)
      if (!starting.length) continue
      numbers[r][c] = ++n
      for (const w of starting) {
        words.push({ answer: w.word, clue: clues[w.word] ?? '', row: r, col: c, dir: w.dir, number: n })
      }
    }
  }
  return { rows, cols, grid, numbers, words }
}

/**
 * Where each batch of puzzles starts in the pool. New puzzles are only ever appended as a new batch,
 * so the days already scheduled keep their puzzle: the first 60 (puzzles #1–#60 from 11 Dec 2026)
 * play in exactly the order they always had, then the next batch, and so on.
 */
export const MINI_BATCHES = [0, 60, 180]

/** The pool in a fixed shuffled order per language, batch by batch, so days don't follow generation order. */
function poolOrder(lang: Lang): number[] {
  const n = MINI_PUZZLES[lang].length
  return MINI_BATCHES.flatMap((start, b) => {
    const end = MINI_BATCHES[b + 1] ?? n
    const indices = Array.from({ length: end - start }, (_, k) => start + k)
    // batch 0 keeps the seed it has always used
    return shuffle(indices, dailyRng('mini', b === 0 ? 'pool-order' : `pool-order-${b}`, lang))
  })
}

/** Index into the pool for a given day; cycles through every puzzle before repeating. */
export function dailyMiniIndex(lang: Lang, key: string): number {
  const order = poolOrder(lang)
  const k = (((puzzleNumber(key) - 1) % order.length) + order.length) % order.length
  return order[k]
}

export function miniPuzzle(lang: Lang, index: number): Crossword {
  return parseMini(MINI_PUZZLES[lang][index], MINI_CLUES[lang])
}

/** A random pool puzzle for practice, avoiding today's daily (and the one just played, if given). */
export function randomMiniIndex(lang: Lang, todayKey: string, avoid?: number): number {
  const n = MINI_PUZZLES[lang].length
  const daily = dailyMiniIndex(lang, todayKey)
  let i: number
  do i = Math.floor(Math.random() * n)
  while (n > 2 && (i === daily || i === avoid))
  return i
}
