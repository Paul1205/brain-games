import { describe, expect, it } from 'vitest'
import { seededRng } from '../../lib/random'
import { CLUE_TARGETS, countSolutions, findConflicts, generatePuzzle, solve, type Difficulty } from './engine'

function isValidSolution(g: number[]) {
  const ok = (cells: number[]) => new Set(cells).size === 9 && cells.every((v) => v >= 1 && v <= 9)
  for (let k = 0; k < 9; k++) {
    const row = g.slice(k * 9, k * 9 + 9)
    const col = Array.from({ length: 9 }, (_, r) => g[r * 9 + k])
    const br = Math.floor(k / 3) * 3, bc = (k % 3) * 3
    const box = Array.from({ length: 9 }, (_, n) => g[(br + Math.floor(n / 3)) * 9 + bc + (n % 3)])
    if (!ok(row) || !ok(col) || !ok(box)) return false
  }
  return true
}

describe('sudoku engine', () => {
  for (const d of ['easy', 'medium', 'hard', 'expert'] as Difficulty[]) {
    it(`generates unique, consistent ${d} puzzles`, () => {
      for (let seed = 1; seed <= 15; seed++) {
        const { puzzle, solution } = generatePuzzle(d, seededRng(seed * 7919))
        expect(isValidSolution(solution)).toBe(true)
        expect(countSolutions(puzzle, 2)).toBe(1)
        puzzle.forEach((v, i) => v && expect(v).toBe(solution[i]))
        const givens = puzzle.filter(Boolean).length
        expect(givens).toBeGreaterThanOrEqual(CLUE_TARGETS[d] - 1)
        expect(givens).toBeLessThanOrEqual(CLUE_TARGETS[d] + 3)
        expect(solve(puzzle)).toEqual(solution)
      }
    })
  }
  it('detects conflicts', () => {
    const g = new Array(81).fill(0)
    g[0] = 5; g[8] = 5; g[40] = 3
    expect([...findConflicts(g)].sort()).toEqual([0, 8])
  })
  it('reports zero solutions for a contradictory grid', () => {
    const g = new Array(81).fill(0)
    g[0] = 1; g[1] = 1
    expect(countSolutions(g)).toBe(0)
  })
})
