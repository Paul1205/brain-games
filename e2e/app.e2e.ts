import { devices, expect, test, type Page } from '@playwright/test'

/** Daily puzzle #1. Its English mini is pinned in src/games/mini/mini.test.ts, so it can be solved here. */
const DAY_ONE = new Date('2026-12-11T12:00:00')
const MINI_EN_DAY_ONE = ['HIS##', 'ANTI#', 'STING', '#ONCE', '##THE']

/** Records what the page shares instead of touching the real clipboard. */
async function captureShares(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { shared: string[] }
    w.shared = []
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text: string) => void w.shared.push(text) },
    })
  })
}
const shared = (page: Page) => page.evaluate(() => (window as unknown as { shared: string[] }).shared)

const cells = (page: Page) => page.locator('.crossword-board .cw-cell')

/** Types the mini's answer cell by cell, the way a player clicks a square and types. */
async function typeMini(page: Page, rows: string[], upTo = Infinity) {
  let typed = 0
  for (const [r, row] of rows.entries()) {
    for (const [c, ch] of [...row].entries()) {
      if (ch === '#' || typed >= upTo) continue
      await cells(page).nth(r * rows.length + c).click()
      await page.keyboard.type(ch)
      typed++
    }
  }
}

test('hub lists the daily puzzles and every game', async ({ page }) => {
  await page.clock.setFixedTime(DAY_ONE)
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Brain Games', level: 1 })).toBeVisible()
  await expect(page.locator('.daily-card')).toHaveCount(3)
  await expect(page.locator('.daily-card .daily-badge').first()).toHaveText('#1')
  await expect(page.locator('.game-card')).toHaveCount(6)
})

test('daily mini: green squares, then confetti, a solved card where you are, and a spoiler-free share', async ({ page }) => {
  await captureShares(page)
  await page.clock.setFixedTime(DAY_ONE)
  await page.goto('./#/daily/mini')
  await expect(cells(page)).toHaveCount(25)

  // first across word: each letter turns green and the cursor moves on to the next word
  await page.keyboard.type('HIS') // a physical keyboard types straight away
  await expect(page.locator('.cw-cell.correct')).toHaveCount(3)
  await expect(page.locator('.cw-cell.cursor .letter')).toHaveText('')

  await typeMini(page, MINI_EN_DAY_ONE)
  const card = page.getByRole('dialog', { name: 'Solved!' })
  await expect(card).toBeInViewport()
  await expect(page.locator('canvas.confetti')).toBeAttached()

  await card.getByRole('button', { name: 'Share result' }).click()
  await expect(card.getByRole('button', { name: 'Copied to clipboard!' })).toBeVisible()
  const [text] = await shared(page)
  expect(text.split('\n').slice(0, 6)).toEqual([
    'Daily Mini #1 ✅',
    '🟩🟩🟩⬛⬛',
    '🟩🟩🟩🟩⬛',
    '🟩🟩🟩🟩🟩',
    '⬛🟩🟩🟩🟩',
    '⬛⬛🟩🟩🟩',
  ])
  expect(text).toMatch(/#\/daily\/mini$/)
  expect(text).not.toMatch(/[A-Z]{2}/) // no answers in it

  await card.getByRole('button', { name: 'Close' }).click()
  await expect(card).toBeHidden()

  // coming back later: the result is there, but no second celebration
  await page.reload()
  await expect(page.locator('.daily-banner.solved')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.cw-cell.correct')).toHaveCount(19)
})

test('daily sudoku: solved with hints shares a yellow box grid', async ({ page }) => {
  await captureShares(page)
  await page.clock.setFixedTime(DAY_ONE)
  await page.goto('./#/daily/sudoku')
  await expect(page.locator('.sudoku-board .cell')).toHaveCount(81)
  const card = page.getByRole('dialog', { name: 'Solved!' })
  const hint = page.getByRole('button', { name: 'Hint', exact: true })
  for (let i = 0; i < 81 && !(await card.isVisible()); i++) await hint.click()
  await expect(card).toBeInViewport()
  await card.getByRole('button', { name: 'Share result' }).click()
  await expect.poll(() => shared(page)).toHaveLength(1)
  const [text] = await shared(page)
  expect(text).toContain('Daily Sudoku #1 ✅\n🟨🟨🟨\n🟨🟨🟨\n🟨🟨🟨\n')
})

test('practice crossword: revealing everything still celebrates, with a new-puzzle button', async ({ page }) => {
  await page.goto('./#/crossword')
  await page.getByRole('button', { name: 'Reveal all' }).click()
  const card = page.getByRole('dialog', { name: 'Solved!' })
  await expect(card).toBeInViewport()
  await card.getByRole('button', { name: 'New puzzle' }).click()
  await expect(card).toBeHidden()
  await expect(page.locator('.cw-cell.revealed')).toHaveCount(0)
})

test.describe('on a phone', () => {
  const { defaultBrowserType: _, ...pixel } = devices['Pixel 7']
  test.use(pixel)

  test('the on-screen keyboard types, and an unfinished daily is still there after a reload', async ({ page }) => {
    await page.clock.setFixedTime(DAY_ONE)
    await page.goto('./#/daily/mini')
    const keyboard = page.locator('.cw-keyboard')
    await expect(keyboard).toBeVisible()
    // the cursor starts on 1-across (tapping that square again would switch to 1-down)
    for (const ch of 'HIS') await keyboard.getByRole('button', { name: ch, exact: true }).tap()
    await expect(page.locator('.cw-cell.correct')).toHaveCount(3)

    await page.reload()
    await expect(cells(page).nth(0).locator('.letter')).toHaveText('H')
    await expect(page.locator('.cw-cell.correct')).toHaveCount(3)
  })
})

test('damaged saved data does not take the site down', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    localStorage.setItem('brain-games:stats:v1', 'null')
    localStorage.setItem('brain-games:daily:sudoku', '[1,2,3]')
    localStorage.setItem('brain-games:daily:mini-en', '{"2026-12-11": "oops"}')
    localStorage.setItem('brain-games:daily-progress:mini-en', '{not json')
  })
  await page.clock.setFixedTime(DAY_ONE)
  await page.goto('./')
  await expect(page.locator('.game-card')).toHaveCount(6)
  await page.goto('./#/daily/mini')
  await expect(cells(page)).toHaveCount(25)
  await expect(page.locator('.daily-banner.solved')).toHaveCount(0)
})

test('installable, and opens and plays offline after the first visit', async ({ page, context }) => {
  await page.goto('./')
  const manifest = await page.locator('link[rel="manifest"]').getAttribute('href')
  const res = await page.request.get(new URL(manifest!, page.url()).href)
  expect((await res.json()).display).toBe('standalone')

  // wait until the service worker has stored the site and controls this page
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Brain Games', level: 1 })).toBeVisible()
  await page.goto('./#/daily/sudoku')
  await expect(page.locator('.sudoku-board .cell')).toHaveCount(81)
  await context.setOffline(false)
})

test('games download separately: the home page fetches none up front, a link fetches only its game', async ({ page }) => {
  // game files that started downloading before the page finished loading (later, idle-time
  // downloads of the other games are fine: they make opening them instant)
  const early = () =>
    page.evaluate(() => {
      const loaded = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming).loadEventStart
      return performance
        .getEntriesByType('resource')
        .filter((e) => e.startTime < loaded)
        .map((e) => /\/(Sudoku|Crossword|Trivia|FactOrFiction|Scramble|Mini)-[^/]*\.js$/.exec(e.name)?.[1])
        .filter(Boolean)
    })

  await page.goto('./')
  await expect(page.locator('.game-card')).toHaveCount(6)
  expect(await early()).toEqual([])

  await page.goto('./#/daily/sudoku')
  await page.reload()
  await expect(page.locator('.sudoku-board .cell')).toHaveCount(81)
  expect(await early()).toEqual(['Sudoku'])
})

test('after a deploy removes the old game files, opening a game reloads into the new version', async ({ page }) => {
  // the first request for the game's file fails, as it would once a newer deploy has replaced it
  let failed = 0
  await page.route(/\/assets\/Trivia-.*\.js$/, (route) => (failed++ ? route.continue() : route.fulfill({ status: 404 })))
  await page.goto('./#/trivia')
  await expect(page.locator('.game.trivia')).toBeVisible()
  expect(failed).toBeGreaterThanOrEqual(2) // failed once, reloaded, then loaded
})
