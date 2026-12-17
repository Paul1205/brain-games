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
  await expect(page.locator('.daily-card')).toHaveCount(5)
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

test('daily trivia: one go, kept across a reload, then a share of one square per question', async ({ page }) => {
  await captureShares(page)
  await page.clock.setFixedTime(DAY_ONE)
  await page.goto('./#/daily/trivia')
  // day one's answers, pinned in src/games/trivia/daily.test.ts
  const right = ['7', 'Neil Armstrong', 'Italy', 'Miguel de Cervantes', 'Fe']
  const options = page.locator('.options')
  const answerRight = (k: number) => options.getByRole('button', { name: right[k], exact: true }).click()
  await page.getByRole('button', { name: 'Start' }).click()
  await answerRight(0)
  await page.getByRole('button', { name: 'Next question' }).click()
  await page.locator('.options .option').filter({ hasNotText: right[1] }).first().click()
  await expect(page.locator('.option.incorrect')).toHaveCount(1)

  // a reload doesn't give the wrong answer back: it carries on with question 3
  await page.reload()
  await page.getByRole('button', { name: 'Continue with question 3 of 5' }).click()
  await expect(page.getByText('Question 3/5')).toBeVisible()
  for (const k of [2, 3, 4]) {
    await answerRight(k)
    await page.getByRole('button', { name: k < 4 ? 'Next question' : 'See results' }).click()
  }

  const card = page.getByRole('dialog', { name: 'Solved!' })
  await expect(card).toBeInViewport()
  await expect(card).toContainText('4 of 5 correct')
  await card.getByRole('button', { name: 'Share result' }).click()
  await expect.poll(() => shared(page)).toHaveLength(1)
  const [text] = await shared(page)
  expect(text).toContain('Daily Trivia #1 ✅\n🟩🟥🟩🟩🟩\n')
  expect(text).toContain('4 of 5 correct')
  expect(text).toMatch(/#\/daily\/trivia$/)
  await expect(page.locator('.trivia-review li')).toHaveCount(5)

  // solved for the day: reopening shows the result, not the questions again
  await page.reload()
  await expect(page.locator('.daily-banner.solved')).toContainText('4 of 5 correct')
  await expect(page.getByRole('button', { name: 'Start' })).toHaveCount(0)
  await page.goto('./')
  await expect(page.locator('.daily-card.solved')).toContainText('Daily Trivia')
})

test('daily scramble: help and give-ups show in the share, and a reload keeps the clue taken', async ({ page }) => {
  await captureShares(page)
  await page.clock.setFixedTime(DAY_ONE)
  await page.goto('./#/daily/scramble')
  // day one's English words, pinned in src/games/scramble/daily.test.ts
  const input = page.getByRole('textbox', { name: 'Your answer' })
  const solve = async (word: string, last = false) => {
    await input.fill(word)
    await input.press('Enter')
    await page.getByRole('button', { name: last ? 'See results' : 'Next word' }).click()
  }
  await input.fill('SALE')
  await input.press('Enter')
  await expect(page.locator('.game [role="status"]')).toHaveText('Not quite — try again (attempt 1).')
  await solve('SEAL')
  await page.getByRole('button', { name: 'Show clue' }).click()
  await page.reload() // the clue stays taken: RUGBY still counts as helped
  await expect(page.getByText('Word 2/5')).toBeVisible()
  await expect(page.locator('.clue')).toBeVisible()
  await solve('RUGBY')
  await page.getByRole('button', { name: 'Give up' }).click()
  await page.getByRole('button', { name: 'Next word' }).click()
  await solve('SUNSET')
  await solve('STOCKHOLM', true)

  const card = page.getByRole('dialog', { name: 'Solved!' })
  await expect(card).toContainText('4 of 5 words solved')
  await card.getByRole('button', { name: 'Share result' }).click()
  await expect.poll(() => shared(page)).toHaveLength(1)
  const [text] = await shared(page)
  expect(text).toContain('Daily Scramble #1 ✅\n🟩🟨🟥🟩🟩\n')
  expect(text).not.toMatch(/SEAL|RUGBY|OXYGEN/)
  await page.reload()
  await expect(page.locator('.daily-banner.solved')).toContainText('4 of 5 words solved')
})

test.describe('on a phone, the home page', () => {
  const { defaultBrowserType: _, ...pixel } = devices['Pixel 7']
  test.use(pixel)

  test('fits the dailies in two columns, and shares the whole day in one message', async ({ page }) => {
    await captureShares(page)
    await page.clock.setFixedTime(DAY_ONE)
    await page.addInitScript(() => {
      localStorage.setItem('brain-games:daily:trivia', JSON.stringify({ '2026-12-11': { seconds: 40, mistakes: 1, helps: 1, grid: '🟩🟩🟥🟩🟩' } }))
    })
    await page.goto('./')
    const cards = page.locator('.daily-card')
    await expect(cards).toHaveCount(5)
    const [a, b] = [await cards.nth(0).boundingBox(), await cards.nth(1).boundingBox()]
    expect(a!.y).toBe(b!.y) // side by side
    // the regular games start on the first screen
    expect((await page.locator('.game-card').first().boundingBox())!.y).toBeLessThan(page.viewportSize()!.height * 1.6)
    await page.getByRole('button', { name: 'Share today’s results' }).click()
    await expect.poll(() => shared(page)).toHaveLength(1)
    const [text] = await shared(page)
    expect(text).toContain('Brain Games · 11 Dec (#1)')
    expect(text).toContain('🧠 Daily Trivia: ✅ 4 of 5 correct')
    expect(text).toContain('🧩 Daily Mini: —')
  })
})

test('practice trivia: number keys answer, 50:50 takes away two wrong answers once, and categories add up on the stats page', async ({ page }) => {
  await page.goto('./#/trivia')
  await page.getByRole('button', { name: '🎲 Mixed bag' }).click()
  const fifty = page.getByRole('button', { name: /^50:50/ })
  await fifty.click()
  await expect(page.locator('.option.removed')).toHaveCount(2)
  await expect(fifty).toBeDisabled()
  // focus elsewhere first, as a keyboard user might be: "Next" must still take the focus
  await page.locator('.how-to summary').focus()
  // the 50:50 is random: press the key of an answer it left
  const left = await page.locator('.options .option').evaluateAll((els) => els.findIndex((el) => !el.classList.contains('removed')))
  await page.keyboard.press(String(left + 1))
  await expect(page.locator('.feedback')).toBeVisible()
  // screen readers hear the verdict, not just the focused "Next" button
  await expect(page.locator('.game [role="status"]')).toHaveText(/Correct!|The answer is/)
  await expect(page.locator('.feedback .report-link')).toHaveAttribute('href', /github\.com\/Paul1205\/brain-games\/issues\/new\?title=Trivia/)
  await page.keyboard.press('Enter')
  await expect(page.getByText('Question 2/10')).toBeVisible()
  await expect(page.locator('.option.removed')).toHaveCount(0)
  await expect(fifty).toBeDisabled() // once a round
  await page.keyboard.press('3')
  await expect(page.locator('.feedback')).toBeVisible()

  await page.goto('./#/stats')
  const cats = page.getByRole('region', { name: 'Trivia by category' })
  const counted = await cats.locator('.cat-pct').allTextContents()
  expect(counted.reduce((n, s) => n + Number(/of (\d+)\)/.exec(s)![1]), 0)).toBe(2)
})

test('trivia downloads only the questions in your language, and switching language mid-round keeps the round', async ({ page }) => {
  const banks: string[] = []
  page.on('response', (r) => {
    if (/\/assets\/questions-[\w-]+\.js$/.test(r.url())) banks.push(r.url())
  })
  await page.goto('./#/trivia')
  await page.getByRole('button', { name: '🎲 Mixed bag' }).click()
  await page.locator('.options .option').first().click()
  await page.getByRole('button', { name: /Next/ }).click()
  await expect(page.getByText('Question 2/10')).toBeVisible()
  const english = await page.locator('h2.question').textContent()
  expect(banks).toHaveLength(1)
  const [enBank] = banks
  const body = await (await page.request.get(enBank)).text()
  expect(body).toContain(english!)
  expect(body).not.toMatch(/\bro:\[/)

  await page.getByRole('group', { name: 'Language' }).getByRole('button', { name: 'RO' }).click()
  await expect(page.getByText('Întrebarea 2/10')).toBeVisible()
  await expect(page.locator('h2.question')).not.toHaveText(english!)
  expect(banks).toHaveLength(2)
  const ro = await (await page.request.get(banks[1])).text()
  expect(ro).toContain((await page.locator('h2.question').textContent())!)
  expect(ro).not.toContain(english!)
})

test('sudoku: a digit typed right after clicking a square goes into that square', async ({ page }) => {
  await page.goto('./#/sudoku')
  const cell = page.locator('.sudoku-board .cell.entry').first()
  await cell.click()
  await page.keyboard.press('5') // no pause: the key must reach the square just selected
  await expect(cell).toHaveText('5')
  await page.locator('.sudoku-board .cell.entry').nth(1).click()
  await page.keyboard.press('7')
  await expect(page.locator('.sudoku-board .cell.entry').nth(1)).toHaveText('7')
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
    // saved by the time the letter shows: closing the tab straight after typing loses nothing
    const saved = () => page.evaluate(() => localStorage.getItem('brain-games:daily-progress:mini-en') ?? '')
    expect(await saved()).toContain('"H","I","S"')
    await expect(page.locator('.cw-cell.correct')).toHaveCount(3)

    await page.reload()
    await expect(cells(page).nth(0).locator('.letter')).toHaveText('H')
    await expect(page.locator('.cw-cell.correct')).toHaveCount(3)
  })
})

test('stats page: streak calendar, solve times and personal bests from saved data', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    const solve = (seconds: number, helps = 0) => ({ seconds, mistakes: 0, helps })
    localStorage.setItem(
      'brain-games:daily:mini-en',
      JSON.stringify({ '2026-12-11': solve(95), '2026-12-12': solve(140, 2), '2026-12-13': solve(61), '2026-12-14': solve(80) }),
    )
    localStorage.setItem('brain-games:daily:sudoku', JSON.stringify({ '2026-12-12': solve(400) }))
    localStorage.setItem(
      'brain-games:stats:v1',
      JSON.stringify({
        sudoku: { played: 3, won: 3, bestTimes: { medium: 300, easy: 200 } },
        trivia: { played: 2, won: 1, bestScore: 1234 },
      }),
    )
  })
  await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'))
  await page.goto('./')
  await page.getByRole('link', { name: '📊 Your stats' }).click()
  await expect(page.getByRole('heading', { name: 'Your stats', level: 1 })).toBeVisible()

  const mini = page.getByRole('region', { name: 'Daily Mini' })
  const tile = (card: typeof mini, label: string) => card.locator('.stat-tile').filter({ has: page.getByText(label, { exact: true }) }).locator('dd')
  await expect(tile(mini, 'Current streak')).toHaveText('4 days')
  await expect(tile(mini, 'Best streak')).toHaveText('4 days')
  await expect(tile(mini, 'Unaided')).toHaveText('3')
  await expect(tile(mini, 'Best time')).toHaveText('1:01')
  await expect(tile(mini, 'Average time')).toHaveText('1:34')
  await expect(mini.locator('.cal-grid .cal-day.unaided')).toHaveCount(3)
  await expect(mini.getByRole('link', { name: '12 Dec: solved with help (2:20)' })).toBeVisible()
  await expect(mini.locator('.time-bars li')).toHaveCount(4)

  const sudoku = page.getByRole('region', { name: 'Daily Sudoku' })
  await expect(tile(sudoku, 'Current streak')).toHaveText('0 days')
  await expect(tile(sudoku, 'Best streak')).toHaveText('1 day')
  await expect(sudoku.locator('.cal-grid .cal-day.missed')).toHaveCount(2) // 11 and 13 Dec; today is still open

  const row = (name: string) => page.locator('.stats-table tbody tr').filter({ hasText: name })
  await expect(row('Sudoku').locator('td')).toHaveText(['3', '3 · 100%', /^Easy 3:20\s*Medium 5:00$/])
  await expect(row('Trivia').locator('td')).toHaveText(['2', '1 · 50%', '1234'])
  await expect(row('Word Scramble').locator('td')).toHaveText(['0', '0', '—'])

  await page.getByRole('group', { name: 'Language' }).getByRole('button', { name: 'RO' }).click()
  await expect(page.getByRole('heading', { name: 'Statisticile tale', level: 1 })).toBeVisible()
  // the word games keep a separate daily series per language
  await expect(page.getByRole('region', { name: 'Rebusul mini al zilei' })).toContainText('Nicio rezolvare încă.')
  await expect(tile(page.getByRole('region', { name: 'Sudoku-ul zilei' }), 'Rezolvate')).toHaveText('1')
})

test('backup: download progress, lose it, and restore it from the file', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    const solve = (seconds: number) => ({ seconds, mistakes: 0, helps: 0 })
    localStorage.setItem('brain-games:daily:mini-en', JSON.stringify({ '2026-12-13': solve(70), '2026-12-14': solve(65) }))
    localStorage.setItem('brain-games:stats:v1', JSON.stringify({ trivia: { played: 4, won: 2, bestScore: 1500 } }))
  })
  await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'))
  await page.goto('./#/stats')
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download backup' }).click()
  const download = await downloading
  expect(download.suggestedFilename()).toBe('brain-games-backup-2026-12-14.json')
  const file = await download.path()

  // a new phone, or Safari clearing a site after a week away
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  const mini = page.getByRole('region', { name: 'Daily Mini' })
  await expect(mini.getByText('No solves yet.')).toBeVisible()

  const restore = page.getByLabel('Restore from file')
  await restore.setInputFiles({ name: 'photo.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') })
  await expect(page.getByRole('status')).toHaveText("That file isn't a Brain Games backup.")

  await restore.setInputFiles(file)
  await expect(page.getByRole('status')).toHaveText('Restored. Daily results added: 2. Games updated: 1.')
  await expect(mini.locator('.stat-tile').filter({ hasText: 'Current streak' }).locator('dd')).toHaveText('2 days')
  await expect(page.locator('.stats-table tbody tr').filter({ hasText: 'Trivia' }).locator('td').first()).toHaveText('4')
})

test('archive: a missed day opens from the stats calendar, and solving it late keeps streaks honest', async ({ page }) => {
  await captureShares(page)
  await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'))
  await page.goto('./#/stats')
  const mini = page.getByRole('region', { name: 'Daily Mini' })
  await expect(mini.getByText('No solves yet.')).toBeVisible()

  // nothing solved yet, so go via today's puzzle and step back to #1
  await page.goto('./#/daily/mini')
  await expect(page.locator('.daily-banner .daily-badge')).toHaveText('Daily')
  await page.getByRole('link', { name: 'Previous puzzle, #3' }).click()
  await page.getByRole('link', { name: 'Previous puzzle, #2' }).click()
  await page.getByRole('link', { name: 'Previous puzzle, #1' }).click()
  await expect(page).toHaveURL(/#\/daily\/mini\/2026-12-11$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Daily Mini #1/)
  await expect(page.locator('.daily-banner .daily-badge')).toHaveText('Archive')
  await expect(page.getByRole('link', { name: /Previous puzzle/ })).toHaveCount(0)

  await typeMini(page, MINI_EN_DAY_ONE)
  const card = page.getByRole('dialog', { name: 'Solved!' })
  await card.getByRole('button', { name: 'Share result' }).click()
  const [text] = await shared(page)
  expect(text).toContain('#1')
  expect(text).not.toContain('streak') // a late solve has no streak to brag about
  // an archive puzzle keeps its own in-progress save (cleared once solved) and never replaces today's
  const progress = (slot: string) => page.evaluate((s) => localStorage.getItem(`brain-games:daily-progress:${s}`), slot)
  expect(JSON.parse((await progress('mini-en'))!).date).toBe('2026-12-14')
  expect(await progress('mini-en:archive')).toBeNull()

  await page.goto('./#/stats')
  await expect(mini.locator('.stat-tile').filter({ hasText: 'Solved' }).locator('dd')).toHaveText('1')
  await expect(mini.locator('.stat-tile').filter({ hasText: 'Current streak' }).locator('dd')).toHaveText('0 days')
  await expect(mini.getByRole('link', { name: /^11 Dec: solved later, from the archive/ })).toHaveCount(1)

  // the calendar opens a missed day straight away
  await mini.getByRole('link', { name: '12 Dec: missed' }).click()
  await expect(page).toHaveURL(/#\/daily\/mini\/2026-12-12$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Daily Mini #2/)
  await page.getByRole('link', { name: 'Next puzzle, #3' }).click()
  await page.getByRole('link', { name: "Today's puzzle" }).click()
  await expect(page).toHaveURL(/#\/daily\/mini$/)

  // days with no puzzle (yet) aren't in the archive
  await page.goto('./#/daily/mini/2026-12-20')
  await expect(page.getByRole('heading', { name: 'Brain Games', level: 1 })).toBeVisible()
})

test('archive: past Daily Trivia and Daily Scramble days save apart from today, and their results count as late', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'))
  const stored = (key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(`brain-games:${k}`) ?? 'null'), key)

  await page.goto('./#/daily/trivia/2026-12-12')
  await expect(page.locator('.daily-banner .daily-badge')).toHaveText('Archive')
  await page.getByRole('button', { name: 'Start' }).click()
  await page.locator('.options .option').first().click()
  expect((await stored('daily-progress:trivia:archive')).date).toBe('2026-12-12')
  expect(await stored('daily-progress:trivia')).toBeNull()
  await page.reload()
  await page.getByRole('button', { name: 'Continue with question 2 of 5' }).click()
  for (let k = 1; k < 5; k++) {
    await page.locator('.options .option').first().click()
    await page.getByRole('button', { name: k < 4 ? 'Next question' : 'See results' }).click()
  }
  await expect(page.getByRole('dialog', { name: 'Solved!' })).toBeVisible()
  expect((await stored('daily:trivia'))['2026-12-12']).toMatchObject({ late: true })
  expect(await stored('daily-progress:trivia:archive')).toBeNull()

  await page.goto('./#/daily/scramble/2026-12-13')
  await expect(page.locator('.daily-banner .daily-badge')).toHaveText('Archive')
  for (let k = 0; k < 5; k++) {
    await page.getByRole('button', { name: 'Give up' }).click()
    if (k === 0) {
      expect((await stored('daily-progress:scramble-en:archive')).date).toBe('2026-12-13')
      expect(await stored('daily-progress:scramble-en')).toBeNull()
    }
    await page.getByRole('button', { name: k < 4 ? 'Next word' : 'See results' }).click()
  }
  await expect(page.getByRole('dialog', { name: 'Solved!' })).toBeVisible()
  expect((await stored('daily:scramble-en'))['2026-12-13']).toMatchObject({ mistakes: 5, late: true })
  expect(await stored('daily-progress:scramble-en:archive')).toBeNull()
  // today's games are untouched
  expect((await stored('daily:trivia'))['2026-12-14']).toBeUndefined()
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
  await page.goto('./#/stats')
  await expect(page.locator('.stats-table tbody tr')).toHaveCount(6)
  await expect(page.getByText('Nothing played yet')).toBeVisible()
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
        .map((e) => /\/(Sudoku|Crossword|Trivia|FactOrFiction|Scramble|Mini|Stats)-[^/]*\.js$/.exec(e.name)?.[1])
        .filter(Boolean)
    })

  await page.goto('./')
  await expect(page.locator('.game-card')).toHaveCount(6)
  expect(await early()).toEqual([])

  await page.goto('./#/daily/sudoku')
  await page.reload()
  await expect(page.locator('.sudoku-board .cell')).toHaveCount(81)
  expect(await early()).toEqual(['Sudoku'])

  // a link into the archive preloads its game too
  await page.goto('./#/daily/sudoku/2026-12-11')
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
