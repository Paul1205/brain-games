import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Crossword } from '../games/crossword/engine'
import { classicShareGrid, miniShareGrid } from '../games/crossword/shareGrid'
import { miniPuzzle } from '../games/mini/mini'
import { sudokuShareGrid, HINTED, MISTAKE } from '../games/sudoku/shareGrid'
import type { Translate } from './context'
import { dailyShareText, todayShareText } from './share'
import { STRINGS } from './strings'

const t: Translate = (key, vars) => {
  let s: string = STRINGS.en[key]
  for (const [k, v] of Object.entries(vars ?? {})) s = s.split(`{${k}}`).join(String(v))
  return s
}

afterEach(() => vi.unstubAllGlobals())

describe('share pictures', () => {
  it('draws the mini cell by cell without giving away letters', () => {
    const cw = miniPuzzle('en', 0)
    const grid = miniShareGrid(cw, new Set(['0,0']))
    const rows = grid.split('\n')
    expect(rows).toHaveLength(cw.rows)
    rows.forEach((row, r) => {
      const squares = [...row]
      expect(squares).toHaveLength(cw.cols)
      squares.forEach((sq, c) => {
        if (cw.grid[r][c] === null) expect(sq).toBe('⬛')
        else expect(sq).toBe(r === 0 && c === 0 ? '🟨' : '🟩')
      })
    })
    expect(grid).not.toMatch(/[A-Z]/)
  })

  it('draws a classic crossword as one square per word, across then down', () => {
    // C A T
    // A . O
    // R . .
    const cw: Crossword = {
      rows: 3,
      cols: 3,
      grid: [['C', 'A', 'T'], ['A', null, 'O'], ['R', null, null]],
      numbers: [[1, null, 2], [null, null, null], [null, null, null]],
      words: [
        { answer: 'TO', clue: '', row: 0, col: 2, dir: 'down', number: 2 },
        { answer: 'CAT', clue: '', row: 0, col: 0, dir: 'across', number: 1 },
        { answer: 'CAR', clue: '', row: 0, col: 0, dir: 'down', number: 1 },
      ],
    }
    expect(classicShareGrid(cw, new Set())).toBe('➡️ 🟩\n⬇️ 🟩🟩')
    expect(classicShareGrid(cw, new Set(['2,0']))).toBe('➡️ 🟩\n⬇️ 🟨🟩') // R is only in 1-down
    expect(classicShareGrid(cw, new Set(['0,2']))).toBe('➡️ 🟨\n⬇️ 🟩🟨') // T is in 1-across and 2-down
  })

  it('draws sudoku as its 3×3 boxes; a mistake outranks a hint', () => {
    const marks = [0, HINTED, MISTAKE, HINTED | MISTAKE, 0, 0, 0, 0, HINTED]
    expect(sudokuShareGrid(marks)).toBe('🟩🟨🟥\n🟥🟩🟩\n🟩🟩🟨')
    expect(sudokuShareGrid([])).toBe('🟩🟩🟩\n🟩🟩🟩\n🟩🟩🟩')
  })
})

describe('share text', () => {
  it('has the title, picture, time, streak and a link to the daily', () => {
    vi.stubGlobal('location', { origin: 'https://example.test', pathname: '/brain-games/' })
    const text = dailyShareText(t, 'mini', 4, { seconds: 83, mistakes: 0, helps: 1, grid: '🟩🟨\n⬛🟩' }, 3)
    expect(text.split('\n')).toEqual([
      'Daily Mini #4 ✅',
      '🟩🟨',
      '⬛🟩',
      '⏱ 1:23 · Letters revealed: 1',
      '🔥 3-day streak',
      'https://example.test/brain-games/#/daily/mini',
    ])
  })

  it('leaves out the picture for results saved before pictures existed, and a one-day streak', () => {
    vi.stubGlobal('location', { origin: 'https://example.test', pathname: '/' })
    const text = dailyShareText(t, 'sudoku', 1, { seconds: 600, mistakes: 2, helps: 0 }, 1)
    expect(text).toBe('Daily Sudoku #1 ✅\n⏱ 10:00 · Mistakes: 2 · Hints: 0\nhttps://example.test/#/daily/sudoku')
  })

  it('shares a scramble day as one square per word', () => {
    vi.stubGlobal('location', { origin: 'https://example.test', pathname: '/' })
    const text = dailyShareText(t, 'scramble', 9, { seconds: 95, mistakes: 1, helps: 2, grid: '🟩🟨🟩🟥🟩' }, 1)
    expect(text).toBe('Daily Scramble #9 ✅\n🟩🟨🟩🟥🟩\n⏱ 1:35 · 4 of 5 words solved\nhttps://example.test/#/daily/scramble')
  })

  it('shares a trivia day as one square per question and the score', () => {
    vi.stubGlobal('location', { origin: 'https://example.test', pathname: '/' })
    const text = dailyShareText(t, 'trivia', 7, { seconds: 52, mistakes: 1, helps: 1, grid: '🟩🟩🟥🟩🟩' }, 2)
    expect(text).toBe('Daily Trivia #7 ✅\n🟩🟩🟥🟩🟩\n⏱ 0:52 · 4 of 5 correct\n🔥 2-day streak\nhttps://example.test/#/daily/trivia')
  })

  it('shares the whole day in one message, solved or not, without spoilers', () => {
    vi.stubGlobal('location', { origin: 'https://example.test', pathname: '/' })
    const text = todayShareText(t, 'en', '2026-12-17', 7, [
      { game: 'mini', emoji: '🧩', result: { seconds: 83, mistakes: 0, helps: 0, grid: '🟩' } },
      { game: 'crossword', emoji: '✏️' },
      { game: 'trivia', emoji: '🧠', result: { seconds: 40, mistakes: 1, helps: 1, grid: '🟩🟩🟥🟩🟩' } },
      { game: 'scramble', emoji: '🔤', result: { seconds: 90, mistakes: 0, helps: 1, grid: '🟩🟨🟩🟩🟩' } },
    ])
    expect(text.split('\n')).toEqual([
      'Brain Games · 17 Dec (#7)',
      '🧩 Daily Mini: ✅ 1:23',
      '✏️ Daily Crossword: —',
      '🧠 Daily Trivia: ✅ 4 of 5 correct',
      '🔤 Daily Scramble: ✅ 5 of 5 words solved',
      'https://example.test/',
    ])
  })
})
