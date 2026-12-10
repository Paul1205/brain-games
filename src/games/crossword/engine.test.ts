import { describe, expect, it } from 'vitest'
import { seededRng } from '../../lib/random'
import { CLUE_BANK } from './clues'
import { extractRuns, generateCrossword } from './engine'

describe('crossword bank', () => {
  it('has clean, unique answers', () => {
    const answers = CLUE_BANK.map((e) => e.answer)
    expect(new Set(answers).size).toBe(answers.length)
    answers.forEach((a) => expect(a).toMatch(/^[A-Z]{3,9}$/))
    CLUE_BANK.forEach((e) => expect(e.clue.toUpperCase()).not.toContain(e.answer))
  })
})

describe('crossword generator', () => {
  it('produces grids where every letter run is exactly a placed, numbered word', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const cw = generateCrossword(CLUE_BANK, { words: 12, rng: seededRng(seed) })
      expect(cw.words.length).toBeGreaterThanOrEqual(10)
      expect(cw.rows).toBeLessThanOrEqual(13)
      expect(cw.cols).toBeLessThanOrEqual(13)

      const runs = extractRuns(cw.grid).map((r) => `${r.dir}:${r.row},${r.col}:${r.word}`).sort()
      const words = cw.words.map((w) => `${w.dir}:${w.row},${w.col}:${w.answer}`).sort()
      expect(runs).toEqual(words)

      for (const w of cw.words) expect(cw.numbers[w.row][w.col]).toBe(w.number)
      // numbering is sequential in reading order
      const nums = cw.numbers.flat().filter((n): n is number => n !== null)
      expect(nums).toEqual(nums.map((_, i) => i + 1))
      // every letter cell is reachable from every other (connected grid)
      const cells = cw.grid.flatMap((row, r) => row.map((v, c) => (v ? `${r},${c}` : null))).filter(Boolean)
      const seen = new Set([cells[0]!]); const stack = [cells[0]!]
      while (stack.length) {
        const [r, c] = stack.pop()!.split(',').map(Number)
        for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const k = `${r+dr},${c+dc}`
          if (cw.grid[r+dr]?.[c+dc] && !seen.has(k)) { seen.add(k); stack.push(k) }
        }
      }
      expect(seen.size).toBe(cells.length)
    }
  })
})
