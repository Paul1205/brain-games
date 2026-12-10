import { shuffle, type Rng } from '../../lib/random'

/** 81 cells, row-major; 0 means empty. */
export type Grid = number[]

export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert'

/** Target number of givens. Removal stops early if uniqueness would break. */
export const CLUE_TARGETS: Record<Difficulty, number> = {
  easy: 40,
  medium: 32,
  hard: 27,
  expert: 23,
}

const ALL = 0b1111111110 // bits 1..9

export const rowOf = (i: number) => Math.floor(i / 9)
export const colOf = (i: number) => i % 9
export const boxOf = (i: number) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3)

/** Indices sharing a row, column or box with each cell (excluding the cell). */
export const PEERS: number[][] = Array.from({ length: 81 }, (_, i) => {
  const peers = new Set<number>()
  for (let j = 0; j < 81; j++) {
    if (j !== i && (rowOf(j) === rowOf(i) || colOf(j) === colOf(i) || boxOf(j) === boxOf(i))) {
      peers.add(j)
    }
  }
  return [...peers]
})

function popcount(n: number): number {
  let c = 0
  while (n) {
    n &= n - 1
    c++
  }
  return c
}

/**
 * Backtracking search with bitmasks and minimum-remaining-values ordering.
 * Counts solutions up to `limit`; if `onSolution` is given it receives each solution.
 */
function search(grid: Grid, limit: number, rng?: Rng, onSolution?: (g: Grid) => void): number {
  const g = grid.slice()
  const rows = new Array(9).fill(0)
  const cols = new Array(9).fill(0)
  const boxes = new Array(9).fill(0)
  for (let i = 0; i < 81; i++) {
    const v = g[i]
    if (!v) continue
    const bit = 1 << v
    if (rows[rowOf(i)] & bit || cols[colOf(i)] & bit || boxes[boxOf(i)] & bit) return 0 // invalid
    rows[rowOf(i)] |= bit
    cols[colOf(i)] |= bit
    boxes[boxOf(i)] |= bit
  }

  let count = 0
  const recurse = (): boolean => {
    // pick the empty cell with the fewest candidates
    let best = -1
    let bestMask = 0
    let bestCount = 10
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue
      const mask = ALL & ~(rows[rowOf(i)] | cols[colOf(i)] | boxes[boxOf(i)])
      const c = popcount(mask)
      if (c < bestCount) {
        best = i
        bestMask = mask
        bestCount = c
        if (c <= 1) break
      }
    }
    if (best === -1) {
      count++
      onSolution?.(g.slice())
      return count >= limit
    }
    if (bestCount === 0) return false

    let digits: number[] = []
    for (let d = 1; d <= 9; d++) if (bestMask & (1 << d)) digits.push(d)
    if (rng) digits = shuffle(digits, rng)

    const r = rowOf(best)
    const c = colOf(best)
    const b = boxOf(best)
    for (const d of digits) {
      const bit = 1 << d
      g[best] = d
      rows[r] |= bit
      cols[c] |= bit
      boxes[b] |= bit
      if (recurse()) return true
      rows[r] &= ~bit
      cols[c] &= ~bit
      boxes[b] &= ~bit
    }
    g[best] = 0
    return false
  }
  recurse()
  return count
}

export function countSolutions(grid: Grid, limit = 2): number {
  return search(grid, limit)
}

export function solve(grid: Grid): Grid | null {
  let result: Grid | null = null
  search(grid, 1, undefined, (s) => (result = s))
  return result
}

export function generateSolution(rng: Rng): Grid {
  let result: Grid | null = null
  search(new Array(81).fill(0), 1, rng, (s) => (result = s))
  if (!result) throw new Error('failed to generate a sudoku solution')
  return result
}

export interface Puzzle {
  puzzle: Grid
  solution: Grid
  difficulty: Difficulty
}

/**
 * Generate a puzzle with exactly one solution. Cells are removed in symmetric
 * pairs (180° rotation) in random order; a removal is undone if it creates a
 * second solution.
 */
export function generatePuzzle(difficulty: Difficulty, rng: Rng = Math.random): Puzzle {
  const solution = generateSolution(rng)
  const puzzle = solution.slice()
  let givens = 81
  const target = CLUE_TARGETS[difficulty]

  const order = shuffle(
    Array.from({ length: 41 }, (_, i) => i), // 0..40; 40 is the centre cell
    rng,
  )
  for (const i of order) {
    if (givens <= target) break
    const j = 80 - i
    const cells = i === j ? [i] : [i, j]
    const saved = cells.map((k) => puzzle[k])
    cells.forEach((k) => (puzzle[k] = 0))
    if (countSolutions(puzzle, 2) === 1) {
      givens -= cells.length
    } else {
      cells.forEach((k, n) => (puzzle[k] = saved[n]))
    }
  }
  // Symmetric removal can stall above the target; finish with single cells.
  if (givens > target) {
    for (const i of shuffle(Array.from({ length: 81 }, (_, k) => k), rng)) {
      if (givens <= target) break
      if (!puzzle[i]) continue
      const saved = puzzle[i]
      puzzle[i] = 0
      if (countSolutions(puzzle, 2) === 1) givens--
      else puzzle[i] = saved
    }
  }
  return { puzzle, solution, difficulty }
}

/** Cells whose current value clashes with another filled peer. */
export function findConflicts(grid: Grid): Set<number> {
  const out = new Set<number>()
  for (let i = 0; i < 81; i++) {
    if (!grid[i]) continue
    for (const p of PEERS[i]) {
      if (grid[p] === grid[i]) {
        out.add(i)
        break
      }
    }
  }
  return out
}
