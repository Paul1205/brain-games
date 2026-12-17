import { describe, expect, it } from 'vitest'
import { contentRunway } from './runway'

describe('contentRunway', () => {
  it('counts the days each daily series has left before it repeats', () => {
    const days = Object.fromEntries(contentRunway('2027-03-01').map((r) => [r.series, [r.lastFresh, r.daysLeft]]))
    expect(days).toEqual({
      'Daily Trivia': ['2027-04-11', 41],
      'Daily Scramble (EN)': ['2027-04-13', 43],
      'Daily Scramble (RO)': ['2027-04-18', 48],
      'Daily Mini (EN)': ['2027-10-06', 219],
      'Daily Mini (RO)': ['2027-10-06', 219],
    })
  })
})
