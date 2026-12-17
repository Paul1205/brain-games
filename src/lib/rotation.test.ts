import { beforeEach, describe, expect, it } from 'vitest'
import { FACT_CARDS } from '../games/facts/facts'
import { CATEGORIES, QUESTIONS } from '../games/trivia/questions'
import { seededRng } from './random'
import { loadSeen, pickRound, questionId, saveSeen, type Rotatable } from './rotation'

describe('trivia rotation', () => {
  it('gives every question and fact card a distinct id', () => {
    expect(new Set(QUESTIONS.map(questionId)).size).toBe(QUESTIONS.length)
    expect(new Set(FACT_CARDS.map(questionId)).size).toBe(FACT_CARDS.length)
  })

  it.each([
    ['all', QUESTIONS] as const,
    ...CATEGORIES.map((c) => [c, QUESTIONS.filter((q) => q.c === c)] as const),
    ['fact cards', FACT_CARDS] as const,
  ])(
    'asks every question once before repeating any (%s)',
    (_name, pool: readonly Rotatable[]) => {
      const rng = seededRng(7)
      let seen = new Set<string>()
      const asked: string[] = []
      const fullRounds = Math.floor(pool.length / 10)
      for (let r = 0; r < fullRounds; r++) {
        const round = pickRound(pool, seen, 10, rng)
        seen = round.seen
        asked.push(...round.picked.map(questionId))
      }
      expect(new Set(asked).size).toBe(asked.length) // nothing repeated so far

      // the next round takes the leftovers, tops up with seen questions, and starts a new cycle
      const leftover = pool.filter((q) => !seen.has(questionId(q))).map(questionId)
      const next = pickRound(pool, seen, 10, rng)
      const ids = next.picked.map(questionId)
      expect(ids).toHaveLength(10)
      expect(new Set(ids).size).toBe(10)
      for (const id of leftover) expect(ids).toContain(id)
      expect([...next.seen].sort()).toEqual([...ids].sort())
    },
  )

  it('leaves other categories’ progress alone when one category starts over', () => {
    const science = QUESTIONS.filter((q) => q.c === 'science')
    const otherId = questionId(QUESTIONS.find((q) => q.c === 'arts')!)
    const allScience = new Set([...science.map(questionId), otherId])
    expect(pickRound(science, allScience, 10).seen.has(otherId)).toBe(true)
  })
})

describe('saved rotation history', () => {
  const store = new Map<string, string>()
  beforeEach(() => {
    store.clear()
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    } as Storage
  })

  it('round-trips, and reads damaged data as nothing seen', () => {
    saveSeen('trivia', new Set(['a', 'b']))
    expect(loadSeen('trivia')).toEqual(new Set(['a', 'b']))
    expect(loadSeen('facts')).toEqual(new Set()) // each game keeps its own
    for (const bad of ['not json', '[1,2]', '{"ids":"x"}', '{"ids":[1,null,"c"]}']) {
      store.set('brain-games:trivia-seen', bad)
      expect([...loadSeen('trivia')].every((id) => typeof id === 'string')).toBe(true)
    }
    expect(loadSeen('trivia')).toEqual(new Set(['c']))
  })
})
