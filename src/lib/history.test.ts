import { describe, expect, it } from 'vitest'
import type { DailyResult } from './daily'
import { addDays, bestStreak, calendar, summarize } from './history'

const solve = (seconds: number, helps = 0): DailyResult => ({ seconds, mistakes: 0, helps })

describe('daily history', () => {
  it('steps across month, year and daylight-saving boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29') // EU clocks go forward on the 28th
  })

  it('finds the longest run of consecutive days', () => {
    expect(bestStreak([])).toBe(0)
    expect(bestStreak(['2027-01-05'])).toBe(1)
    expect(bestStreak(['2027-01-03', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-01', '2027-01-05'])).toBe(3)
  })

  it('summarizes streaks and times, ignoring future and malformed dates', () => {
    const results = {
      '2026-12-11': solve(100),
      '2026-12-12': solve(200, 2),
      '2026-12-13': solve(90),
      '2026-12-15': solve(60),
      '2026-12-16': solve(150, 1),
      '2026-12-14': { ...solve(300), late: true }, // caught up from the archive: no streak
      '2026-12-30': solve(1), // device clock was ahead
      yesterday: solve(1),
    }
    const s = summarize(results, '2026-12-16')
    expect(s).toMatchObject({ solved: 6, unaided: 4, late: 1, current: 2, best: 3, bestTime: 60, avgTime: 150 })
    expect(s.solves.map((x) => x.date)).toEqual(['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16'])
    // today not solved yet: the streak still counts up to yesterday
    expect(summarize(results, '2026-12-17').current).toBe(2)
    expect(summarize(results, '2026-12-18').current).toBe(0)
    expect(summarize({}, '2026-12-16')).toMatchObject({ solved: 0, current: 0, best: 0, bestTime: undefined, avgTime: undefined })
  })

  it('lays out whole Monday-to-Sunday weeks ending with this one', () => {
    // 2026-12-16 is a Wednesday; puzzle #1 was Friday 2026-12-11
    const weeks = calendar({ '2026-12-11': solve(100), '2026-12-14': solve(80, 3), '2026-12-13': { ...solve(90), late: true } }, 2, '2026-12-16')
    expect(weeks.map((w) => w.map((d) => d.date.slice(8)))).toEqual([
      ['07', '08', '09', '10', '11', '12', '13'],
      ['14', '15', '16', '17', '18', '19', '20'],
    ])
    expect(weeks.flat().map((d) => d.state)).toEqual([
      'none', 'none', 'none', 'none', 'unaided', 'missed', 'late',
      'helped', 'missed', 'today', 'future', 'future', 'future', 'future',
    ])
    expect(weeks[1][0].seconds).toBe(80)
  })
})
