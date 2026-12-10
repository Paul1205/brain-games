import { describe, expect, it } from 'vitest'
import { QUESTIONS } from './trivia/questions'
import { FACT_CARDS } from './facts/facts'

describe('content banks', () => {
  it('trivia questions have four distinct answers and no duplicates', () => {
    QUESTIONS.forEach((q) => expect(new Set(q.answers).size).toBe(4))
    expect(new Set(QUESTIONS.map((q) => q.question)).size).toBe(QUESTIONS.length)
  })
  it('fact cards are balanced between fact and fiction', () => {
    const facts = FACT_CARDS.filter((f) => f.isFact).length
    expect(Math.abs(facts - (FACT_CARDS.length - facts))).toBeLessThanOrEqual(4)
  })
})
