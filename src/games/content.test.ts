import { describe, expect, it } from 'vitest'
import { GUIDES } from '../lib/howto'
import { LANGS, STRINGS } from '../lib/strings'
import { FACT_CARDS } from './facts/facts'
import { CATEGORIES, QUESTIONS } from './trivia/questions'

const langs = LANGS.map((l) => l.id)
const digits = (s: string) => s.replace(/[^0-9]/g, '')
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

describe('trivia questions', () => {
  it('has a healthy pool in every category', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(140)
    for (const c of CATEGORIES) expect(QUESTIONS.filter((q) => q.c === c).length).toBeGreaterThanOrEqual(15)
  })

  it('every question is translated with four distinct answers and no duplicates', () => {
    for (const lang of langs) {
      const texts = QUESTIONS.map((q) => q[lang][0])
      expect(new Set(texts).size).toBe(texts.length)
      for (const q of QUESTIONS) {
        const [text, answers] = q[lang]
        expect(text.trim().length, JSON.stringify(q.en)).toBeGreaterThan(5)
        expect(new Set(answers).size, text).toBe(4)
      }
    }
  })

  it('translations keep the same answers in the same order (numbers must match)', () => {
    // Romanian names blood group O as "0" (grupa 0), so its digits legitimately differ.
    const roDigits = (s: string) => digits(s.replace(/^0 (negativ|pozitiv)$/, 'O $1'))
    for (const q of QUESTIONS) {
      q.en[1].forEach((a, i) => expect(roDigits(q.ro[1][i]), `${q.en[0]} → ${a}`).toBe(digits(a)))
      expect(Boolean(q.en[2]), `note present in both: ${q.en[0]}`).toBe(Boolean(q.ro[2]))
    }
  })
})

describe('fact cards', () => {
  it('are numerous, balanced and translated', () => {
    expect(FACT_CARDS.length).toBeGreaterThanOrEqual(70)
    const facts = FACT_CARDS.filter((f) => f.isFact).length
    expect(Math.abs(facts - (FACT_CARDS.length - facts))).toBeLessThanOrEqual(4)
    for (const lang of langs) {
      const statements = FACT_CARDS.map((f) => f[lang][0])
      expect(new Set(statements).size).toBe(statements.length)
      FACT_CARDS.forEach((f) => expect(f[lang][1].length, f.en[0]).toBeGreaterThan(10))
    }
  })
})

describe('UI strings and guides', () => {
  it('every language has every key with the same {placeholders}', () => {
    for (const key of Object.keys(STRINGS.en) as (keyof typeof STRINGS.en)[]) {
      for (const lang of langs) {
        expect(STRINGS[lang][key], `${lang}:${key}`).toBeTruthy()
        expect(placeholders(STRINGS[lang][key]), `${lang}:${key}`).toEqual(placeholders(STRINGS.en[key]))
      }
    }
  })
  it('every game has a how-to-play guide in every language', () => {
    for (const guide of Object.values(GUIDES)) {
      for (const lang of langs) {
        expect(guide[lang].goal.length).toBeGreaterThan(10)
        expect(guide[lang].steps.length).toBeGreaterThanOrEqual(2)
      }
    }
  })
})
