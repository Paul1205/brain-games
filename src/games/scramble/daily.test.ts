import { describe, expect, it } from 'vitest'
import { dateKey } from '../../lib/daily'
import { addDays } from '../../lib/history'
import { LANGS } from '../../lib/strings'
import { CLUE_BANKS } from '../crossword/clues'
import { dailyScrambleWords, DAILY_WORDS, lastFreshScrambleDay, SCRAMBLE_ORDER } from './daily'
import { markOf, scrambleShareGrid, wordPoints } from './word'

const FIRST = '2026-12-11'
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000)

describe.each(LANGS.map((l) => l.id))('daily scramble (%s)', (lang) => {
  const order = SCRAMBLE_ORDER[lang]

  it('only schedules words that are in the crossword bank, each once', () => {
    const bank = new Set(CLUE_BANKS[lang].map((e) => e.answer))
    // a word dropped or respelled in the bank has to be replaced in daily-order.json
    expect(order.filter((w) => !bank.has(w)), 'words in daily-order.json not in the bank').toEqual([])
    expect(new Set(order).size).toBe(order.length)
    for (const w of order) expect(w).toMatch(/^[A-Z]{4,9}$/)
  })

  it('uses every scheduled word once before any repeats, shortest first each day', () => {
    const fresh = Math.floor(order.length / DAILY_WORDS)
    const all = Array.from({ length: fresh }, (_, k) => dailyScrambleWords(lang, addDays(FIRST, k)))
    const used = all.flat().map((w) => w.answer)
    expect(new Set(used).size).toBe(used.length)
    for (const day of all) {
      expect(day.map((w) => w.answer.length)).toEqual(day.map((w) => w.answer.length).sort((a, b) => a - b))
      for (const w of day) {
        expect(w.clue).toBeTruthy()
        expect(w.scrambled).not.toBe(w.answer)
        expect([...w.scrambled].sort().join('')).toBe([...w.answer].sort().join(''))
      }
    }
  })

  it('is the same for everyone', () => {
    expect(dailyScrambleWords(lang, '2027-01-05')).toEqual(dailyScrambleWords(lang, '2027-01-05'))
    expect(dailyScrambleWords(lang, '2030-01-01')).toHaveLength(DAILY_WORDS) // wraps around
  })

  it('has at least two weeks of new words left (append words to daily-order.json before then)', () => {
    const left = daysBetween(dateKey(), lastFreshScrambleDay(lang))
    expect(left, `Daily Scramble (${lang}) runs out of new words on ${lastFreshScrambleDay(lang)}`).toBeGreaterThanOrEqual(14)
  })
})

it('first daily scrambles are pinned (changing the order or the bank changes everyone’s words)', () => {
  expect(dailyScrambleWords('en', FIRST).map((w) => `${w.answer}:${w.scrambled}`)).toMatchInlineSnapshot(`
    [
      "SEAL:ASLE",
      "RUGBY:RGBUY",
      "OXYGEN:EYNGXO",
      "SUNSET:UNESTS",
      "STOCKHOLM:MSKHOCLTO",
    ]
  `)
  expect(dailyScrambleWords('ro', FIRST).map((w) => `${w.answer}:${w.scrambled}`)).toMatchInlineSnapshot(`
    [
      "SUTA:USAT",
      "PILOT:LPITO",
      "GHETAR:GHTERA",
      "LONDRA:DAORLN",
      "COLINDA:OALICDN",
    ]
  `)
})

it('scores and draws each word', () => {
  expect(wordPoints({ guess: '', hints: 0, clue: false, status: 'solved' })).toBe(10)
  expect(wordPoints({ guess: '', hints: 2, clue: true, status: 'solved' })).toBe(4)
  expect(wordPoints({ guess: '', hints: 6, clue: true, status: 'solved' })).toBe(1)
  expect(markOf({ guess: '', hints: 0, clue: true, status: 'solved' })).toBe('helped')
  expect(markOf({ guess: '', hints: 0, clue: false, status: 'skipped' })).toBe('skipped')
  expect(scrambleShareGrid(['clean', 'helped', 'skipped'])).toBe('🟩🟨🟥')
})
