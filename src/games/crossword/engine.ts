import { sample, shuffle, type Rng } from '../../lib/random'

export interface ClueEntry {
  answer: string // uppercase A–Z only
  clue: string
}

export type Direction = 'across' | 'down'

export interface PlacedWord extends ClueEntry {
  row: number
  col: number
  dir: Direction
  number: number
}

export interface Crossword {
  rows: number
  cols: number
  /** null = black square; otherwise the solution letter. */
  grid: (string | null)[][]
  /** Clue number shown in the top-left of a cell, if any. */
  numbers: (number | null)[][]
  words: PlacedWord[]
}

interface Placement {
  answer: string
  clue: string
  row: number
  col: number
  dir: Direction
}

const key = (r: number, c: number) => `${r},${c}`

/**
 * Builds a free-form ("criss-cross") crossword from a word bank.
 * Words only touch at genuine crossings, so every run of 2+ letters in the
 * finished grid is exactly one of the placed answers.
 */
class Board {
  cells = new Map<string, string>()
  placed: Placement[] = []
  minR = 0
  maxR = -1
  minC = 0
  maxC = -1

  get(r: number, c: number) {
    return this.cells.get(key(r, c))
  }

  /** Returns number of crossings if legal, or -1. */
  check(word: string, row: number, col: number, dir: Direction): number {
    const dr = dir === 'down' ? 1 : 0
    const dc = dir === 'across' ? 1 : 0
    // cell before the start and after the end must be empty
    if (this.get(row - dr, col - dc) !== undefined) return -1
    if (this.get(row + dr * word.length, col + dc * word.length) !== undefined) return -1

    let crossings = 0
    for (let k = 0; k < word.length; k++) {
      const r = row + dr * k
      const c = col + dc * k
      const existing = this.get(r, c)
      if (existing !== undefined) {
        if (existing !== word[k]) return -1
        // a crossing must be perpendicular: the existing letter may not already
        // belong to a word running in the same direction
        if (this.get(r - dr, c - dc) !== undefined || this.get(r + dr, c + dc) !== undefined) {
          return -1
        }
        crossings++
      } else {
        // new letter: its perpendicular neighbours must be empty
        if (this.get(r - dc, c - dr) !== undefined || this.get(r + dc, c + dr) !== undefined) {
          return -1
        }
      }
    }
    // must cross something, but must not simply overlay an existing word
    if (this.placed.length > 0 && (crossings === 0 || crossings === word.length)) return -1
    return crossings
  }

  place(p: Placement) {
    const dr = p.dir === 'down' ? 1 : 0
    const dc = p.dir === 'across' ? 1 : 0
    for (let k = 0; k < p.answer.length; k++) {
      const r = p.row + dr * k
      const c = p.col + dc * k
      this.cells.set(key(r, c), p.answer[k])
      if (this.placed.length === 0 && k === 0) {
        this.minR = this.maxR = r
        this.minC = this.maxC = c
      }
      this.minR = Math.min(this.minR, r)
      this.maxR = Math.max(this.maxR, r)
      this.minC = Math.min(this.minC, c)
      this.maxC = Math.max(this.maxC, c)
    }
    this.placed.push(p)
  }

  areaWith(p: Placement): number {
    const len = p.answer.length
    const endR = p.row + (p.dir === 'down' ? len - 1 : 0)
    const endC = p.col + (p.dir === 'across' ? len - 1 : 0)
    const h = Math.max(this.maxR, endR) - Math.min(this.minR, p.row) + 1
    const w = Math.max(this.maxC, endC) - Math.min(this.minC, p.col) + 1
    return h * w + Math.abs(h - w) * 4 // prefer squarish layouts
  }
}

function tryBuild(entries: ClueEntry[], wanted: number, maxSize: number, rng: Rng): Board {
  const board = new Board()
  // Roughly longest-first, with some randomness. Each word gets ONE random key up
  // front: calling rng() inside a sort comparator would make the result depend on
  // the browser's sort algorithm, and daily puzzles must be identical everywhere.
  const pool = shuffle(entries, rng)
    .map((e) => ({ e, key: e.answer.length + (rng() - 0.5) * 6 }))
    .sort((a, b) => b.key - a.key)
    .map((x) => x.e)

  const first = pool.shift()!
  board.place({ ...first, row: 0, col: 0, dir: rng() < 0.5 ? 'across' : 'down' })

  const skipped: ClueEntry[] = []
  for (let pass = 0; pass < 2 && board.placed.length < wanted; pass++) {
    const queue = pass === 0 ? pool : skipped.splice(0)
    for (const entry of queue) {
      if (board.placed.length >= wanted) break
      if (board.placed.some((p) => p.answer === entry.answer)) continue
      let best: { p: Placement; score: number } | null = null
      // find every position where a letter of `entry` matches a letter on the board
      for (const [k, letter] of board.cells) {
        const [r, c] = k.split(',').map(Number)
        for (let i = 0; i < entry.answer.length; i++) {
          if (entry.answer[i] !== letter) continue
          for (const dir of ['across', 'down'] as const) {
            const p: Placement = {
              ...entry,
              dir,
              row: dir === 'down' ? r - i : r,
              col: dir === 'across' ? c - i : c,
            }
            const crossings = board.check(entry.answer, p.row, p.col, dir)
            if (crossings < 1) continue
            const len = entry.answer.length
            const h = Math.max(board.maxR, p.row + (dir === 'down' ? len - 1 : 0)) - Math.min(board.minR, p.row) + 1
            const w = Math.max(board.maxC, p.col + (dir === 'across' ? len - 1 : 0)) - Math.min(board.minC, p.col) + 1
            if (h > maxSize || w > maxSize) continue
            const score = crossings * 40 - board.areaWith(p) + rng() * 8
            if (!best || score > best.score) best = { p, score }
          }
        }
      }
      if (best) board.place(best.p)
      else if (pass === 0) skipped.push(entry)
    }
  }
  return board
}

function finalize(board: Board): Crossword {
  const rows = board.maxR - board.minR + 1
  const cols = board.maxC - board.minC + 1
  const grid: (string | null)[][] = Array.from({ length: rows }, () => new Array(cols).fill(null))
  for (const [k, letter] of board.cells) {
    const [r, c] = k.split(',').map(Number)
    grid[r - board.minR][c - board.minC] = letter
  }

  const starts = new Map<string, Placement[]>()
  for (const p of board.placed) {
    const k = key(p.row - board.minR, p.col - board.minC)
    starts.set(k, [...(starts.get(k) ?? []), p])
  }

  const numbers: (number | null)[][] = Array.from({ length: rows }, () => new Array(cols).fill(null))
  const words: PlacedWord[] = []
  let n = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const here = starts.get(key(r, c))
      if (!here) continue
      n++
      numbers[r][c] = n
      for (const p of here) words.push({ answer: p.answer, clue: p.clue, dir: p.dir, row: r, col: c, number: n })
    }
  }
  return { rows, cols, grid, numbers, words }
}

export function generateCrossword(
  bank: ClueEntry[],
  opts: { words?: number; maxSize?: number; attempts?: number; rng?: Rng; pool?: number } = {},
): Crossword {
  const { words = 12, maxSize = 13, attempts = 40, rng = Math.random } = opts
  // With a large bank, build from a random sample of it: generation time grows with the number
  // of candidates, and a sample also caps how often any one word can come up.
  if (opts.pool !== undefined && opts.pool < bank.length) bank = sample(bank, opts.pool, rng)
  let best: Board | null = null
  let bestScore = -Infinity
  for (let a = 0; a < attempts; a++) {
    const board = tryBuild(bank, words, maxSize, rng)
    const area = (board.maxR - board.minR + 1) * (board.maxC - board.minC + 1)
    const score = board.placed.length * 1000 - area
    if (score > bestScore) {
      best = board
      bestScore = score
    }
    if (board.placed.length >= words && a >= 8) break
  }
  return finalize(best!)
}

/** All maximal horizontal/vertical runs of 2+ letters — used to verify a grid. */
export function extractRuns(grid: (string | null)[][]): { word: string; row: number; col: number; dir: Direction }[] {
  const out: { word: string; row: number; col: number; dir: Direction }[] = []
  const rows = grid.length
  const cols = grid[0]?.length ?? 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!grid[r][c]) continue
      if ((c === 0 || !grid[r][c - 1]) && c + 1 < cols && grid[r][c + 1]) {
        let w = ''
        for (let k = c; k < cols && grid[r][k]; k++) w += grid[r][k]
        out.push({ word: w, row: r, col: c, dir: 'across' })
      }
      if ((r === 0 || !grid[r - 1][c]) && r + 1 < rows && grid[r + 1][c]) {
        let w = ''
        for (let k = r; k < rows && grid[k][c]; k++) w += grid[k][c]
        out.push({ word: w, row: r, col: c, dir: 'down' })
      }
    }
  }
  return out
}
