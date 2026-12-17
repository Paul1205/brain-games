import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/**
 * Automated accessibility scan (axe-core, WCAG 2.1 A and AA rules) of every page, in light and
 * dark mode. Automated checks catch roughly a third of real problems (labels, contrast, roles,
 * names); keyboard and screen-reader use still need a person.
 */

const PAGES: [string, string, string][] = [
  ['home', './', '.game-card'],
  ['stats', './#/stats', '.stats-table'],
  ['daily mini', './#/daily/mini', '.crossword-board .cw-cell'],
  ['daily sudoku', './#/daily/sudoku', '.sudoku-board .cell'],
  ['daily crossword', './#/daily/crossword', '.crossword-board .cw-cell'],
  ['daily trivia', './#/daily/trivia', '.game.trivia'],
  ['daily scramble', './#/daily/scramble', '.game.scramble'],
  ['archive sudoku', './#/daily/sudoku/2026-12-11', '.sudoku-board .cell'],
  ['sudoku', './#/sudoku', '.sudoku-board .cell'],
  ['mini', './#/mini', '.crossword-board .cw-cell'],
  ['crossword', './#/crossword', '.crossword-board .cw-cell'],
  ['trivia', './#/trivia', '.game.trivia'],
  ['fact or fiction', './#/facts', '.game'],
  ['word scramble', './#/scramble', '.game'],
]

async function scan(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  return violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n    ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n    ')}${v.nodes.length > 3 ? `\n    …and ${v.nodes.length - 3} more` : ''}`)
}

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} mode`, () => {
    test.use({ colorScheme: scheme })
    for (const [name, url, ready] of PAGES) {
      test(`${name} has no detectable accessibility problems`, async ({ page }) => {
        await page.addInitScript(() => {
          // some history, so the stats page draws its calendar, bars and table
          const solve = (seconds: number, helps = 0) => ({ seconds, mistakes: 0, helps })
          localStorage.setItem('brain-games:daily:mini-en', JSON.stringify({ '2026-12-11': solve(95), '2026-12-12': solve(140, 2) }))
          localStorage.setItem('brain-games:stats:v1', JSON.stringify({ sudoku: { played: 2, won: 2, bestTimes: { easy: 200 } } }))
        })
        await page.clock.setFixedTime(new Date('2026-12-13T12:00:00'))
        await page.goto(url)
        await page.locator(ready).first().waitFor()
        expect(await scan(page)).toEqual([])
      })
    }
  })
}

// states only reached by playing
test.describe('while playing', () => {
  for (const scheme of ['light', 'dark'] as const) {
    test(`a trivia question, answered (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto('./#/trivia')
      await page.getByRole('button', { name: '🎲 Mixed bag' }).click()
      await page.locator('.answers button, .options button').first().click()
      await page.getByRole('button', { name: 'Next question' }).waitFor()
      expect(await scan(page)).toEqual([])
    })

    test(`the solved card on the daily mini (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      await page.clock.setFixedTime(new Date('2026-12-11T12:00:00'))
      await page.goto('./#/daily/mini')
      const rows = ['HIS##', 'ANTI#', 'STING', '#ONCE', '##THE'] // puzzle #1, pinned in mini.test.ts
      for (const [r, row] of rows.entries())
        for (const [c, ch] of [...row].entries()) {
          if (ch === '#') continue
          await page.locator('.crossword-board .cw-cell').nth(r * 5 + c).click()
          await page.keyboard.type(ch)
        }
      await page.getByRole('dialog', { name: 'Solved!' }).waitFor()
      expect(await scan(page)).toEqual([])
    })
  }
})

