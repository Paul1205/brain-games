import { parseAst } from 'vite'
import { describe, expect, it } from 'vitest'
import { keepOneLanguage } from '../../vite-plugin-split-lang'
import { contentId } from './hash'

const SOURCE = `export const QUESTIONS = [
  { c: 'science', en: ['What is H2O?', 'Water', 'Salt'], ro: ['Ce este H2O?', 'Apă', 'Sare'] },
  {
    c: 'history',
    ro: ['Cine?', 'El'],
    en: ["Who's first?", 'Him'],
  },
  { c: 'misc', note: { en: 'kept', fr: 'only one language here' } },
]
`
const load = (lang: string) => {
  const code = keepOneLanguage(SOURCE, lang, (c) => parseAst(c))
  parseAst(code) // still valid JavaScript
  return new Function(code.replace('export const QUESTIONS =', 'return'))() as Record<string, unknown>[]
}

describe('keepOneLanguage', () => {
  it('keeps only the asked language and adds the id from the English text', () => {
    expect(load('en')).toEqual([
      { id: contentId('What is H2O?'), c: 'science', en: ['What is H2O?', 'Water', 'Salt'] },
      { id: contentId("Who's first?"), c: 'history', en: ["Who's first?", 'Him'] },
      { c: 'misc', note: { en: 'kept', fr: 'only one language here' } },
    ])
    expect(load('ro')).toEqual([
      { id: contentId('What is H2O?'), c: 'science', ro: ['Ce este H2O?', 'Apă', 'Sare'] },
      { id: contentId("Who's first?"), c: 'history', ro: ['Cine?', 'El'] },
      { c: 'misc', note: { en: 'kept', fr: 'only one language here' } },
    ])
  })
})
