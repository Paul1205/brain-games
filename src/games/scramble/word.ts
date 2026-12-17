import type { ClueEntry } from '../crossword/engine'
import { shuffle, type Rng } from '../../lib/random'

export type Word = ClueEntry & { scrambled: string }

/** How one word went: solved without help, solved after a clue or letters, or given up. */
export type Mark = 'clean' | 'helped' | 'skipped'

export interface WordState {
  guess: string
  /** Letters revealed from the start of the word. */
  hints: number
  clue: boolean
  status: 'playing' | 'solved' | 'skipped'
}

export const freshWord: WordState = { guess: '', hints: 0, clue: false, status: 'playing' }

export function scramble(word: string, rng: Rng = Math.random): string {
  if (new Set(word).size < 2) return word
  let s = word
  while (s === word) s = shuffle(word.split(''), rng).join('')
  return s
}

/** Uppercase A–Z only; diacritics are folded (ș→S) since answers are written without them. */
export const clean = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z]/g, '').toUpperCase()

/** 10 points, -2 for the clue, -2 per revealed letter, minimum 1. */
export const wordPoints = (s: WordState) => Math.max(1, 10 - (s.clue ? 2 : 0) - s.hints * 2)

export const markOf = (s: WordState): Mark => (s.status === 'skipped' ? 'skipped' : s.clue || s.hints ? 'helped' : 'clean')

/** The share picture: 🟩 solved unaided, 🟨 with help, 🟥 given up. */
export const scrambleShareGrid = (marks: Mark[]) => marks.map((m) => (m === 'clean' ? '🟩' : m === 'helped' ? '🟨' : '🟥')).join('')
