import { describe, expect, it } from 'vitest'
import { seededRng } from '../../lib/random'
import { CANDIDATES, CLUE_BANKS } from './clues'
import { extractRuns, generateCrossword } from './engine'

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()

describe.each(Object.entries(CLUE_BANKS))('word bank (%s)', (_lang, bank) => {
  it('has 600+ clean, unique answers whose clues do not give them away', () => {
    expect(bank.length).toBeGreaterThanOrEqual(600)
    const answers = bank.map((e) => e.answer)
    expect(new Set(answers).size).toBe(answers.length)
    answers.forEach((a) => expect(a).toMatch(/^[A-Z]{3,9}$/))
    bank.forEach((e) => expect(fold(e.clue), e.answer).not.toMatch(new RegExp(`\\b${e.answer}\\b`)))
  })
})

describe.each(Object.entries(CLUE_BANKS))('crossword generator (%s)', (_lang, bank) => {
  it('produces grids where every letter run is exactly a placed, numbered word', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const cw = generateCrossword(bank, { words: 12, rng: seededRng(seed), pool: CANDIDATES })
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
