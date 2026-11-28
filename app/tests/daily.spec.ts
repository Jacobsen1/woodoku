import { expect, test, type Page } from '@playwright/test'
import { dragPiece, expectScore, expectTray, piece, playUntilGameOver } from './helpers'

// The hub's daily challenge: with ctx.daily ({ date, seed }) the pieces come from a PRNG
// seeded with it, so everyone gets the same game that day. The standalone page takes a
// daily from window.__gameHubDaily, which is how these tests inject one.

type Daily = { date: string; seed: number }
const DAILY: Daily = { date: '2026-11-28', seed: 20261128 }
const OTHER_DAY: Daily = { date: '2026-11-29', seed: 20261129 }
// This seed deals Caden, Mac, Richard, then TwoDot, FiveDot, Dot: the pieces of the game-over game.
const GAME_OVER_DAILY: Daily = { date: '2026-11-28', seed: 2077922 }

async function openDaily(page: Page, daily: Daily) {
  await page.addInitScript((daily) => {
    ;(window as unknown as { __gameHubDaily: Daily }).__gameHubDaily = daily
  }, daily)
  await page.goto('/')
  await expect(page.getByTestId('cell')).toHaveCount(81)
}

const trayNames = (page: Page) =>
  page.getByTestId('piece').evaluateAll((els) => els.map((el) => el.getAttribute('data-piece-name')))

test('the same daily deals the same pieces on every load', async ({ browser }) => {
  const trays = []
  for (let i = 0; i < 2; i++) {
    const page = await browser.newPage()
    await openDaily(page, DAILY)
    await expect(page.getByTestId('piece')).toHaveCount(3)
    trays.push(await trayNames(page))
    await page.close()
  }
  expect(trays[0]).toEqual(trays[1])
  expect(trays[0]).toEqual(['TheHelmet', 'LilRichie', 'TheWork'])
})

test('another day deals other pieces', async ({ page }) => {
  await openDaily(page, OTHER_DAY)
  await expectTray(page, ['FourDot', 'ThreeStair', 'EvilWork'])
})

test('a daily shows a badge with its date; a normal game does not', async ({ page }) => {
  await openDaily(page, DAILY)
  await expect(page.getByTestId('daily-badge')).toHaveText('Daily 2026-11-28')
  const normal = await page.context().newPage()
  await normal.goto('/')
  await expect(normal.getByTestId('cell')).toHaveCount(81)
  await expect(normal.getByTestId('daily-badge')).toHaveCount(0)
})

test('New game in a daily deals the same daily pieces again', async ({ page }) => {
  await openDaily(page, DAILY)
  await dragPiece(page, piece(page, 'TheHelmet'), [0, 0], [0, 0])
  await page.getByRole('button', { name: 'New game' }).click()
  await expectTray(page, ['TheHelmet', 'LilRichie', 'TheWork'])
})

test('a daily score is saved with the daily variant and listed apart from the normal scores', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('game-hub:highscore:woodoku')) return
    const normal = { name: 'Normal', value: 99, date: '2026-11-27T12:00:00.000Z' }
    localStorage.setItem('game-hub:highscore:woodoku', JSON.stringify([normal]))
  })
  await openDaily(page, GAME_OVER_DAILY)
  await expectTray(page, ['Caden', 'Mac', 'Richard'])
  await dragPiece(page, piece(page, 'Caden'), [0, 0], [4, 0])
  await dragPiece(page, piece(page, 'Richard'), [1, 0], [4, 3])
  await dragPiece(page, piece(page, 'Mac'), [0, 0], [4, 6])
  await expectTray(page, ['TwoDot', 'FiveDot', 'Dot'])
  await dragPiece(page, piece(page, 'Dot'), [0, 0], [3, 8])
  await dragPiece(page, piece(page, 'TwoDot'), [0, 1], [6, 8])
  await expectScore(page, 0, 16)

  const dialog = page.getByRole('dialog', { name: 'Game over' })
  await expect(dialog.getByTestId('highscore-entry')).toHaveCount(0) // the normal score is not a daily one
  await dialog.getByLabel('Name').fill('Ada')
  await dialog.getByRole('button', { name: 'Save score' }).click()
  await expect(dialog.getByTestId('highscore-entry')).toHaveText(['Ada 16'])

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('game-hub:highscore:woodoku')!))
  expect(stored).toEqual([
    expect.objectContaining({ name: 'Normal', value: 99 }),
    expect.objectContaining({ name: 'Ada', value: 16, variant: 'daily-2026-11-28' }),
  ])
})

test("a normal game's top list leaves out the daily scores", async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('game-hub:highscore:woodoku')) return
    const daily = { name: 'Daily', value: 99, variant: 'daily-2026-11-28', date: '2026-11-28T12:00:00.000Z' }
    localStorage.setItem('game-hub:highscore:woodoku', JSON.stringify([daily]))
  })
  await playUntilGameOver(page)
  await expect(page.getByRole('dialog', { name: 'Game over' }).getByText('No scores yet')).toBeVisible()
})

test('a malformed ctx.daily is ignored: a normal game, no badge', async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __gameHubDaily: unknown }).__gameHubDaily = { seed: 123 }
  })
  await page.goto('/')
  await expect(page.getByTestId('piece')).toHaveCount(3)
  await expect(page.getByTestId('daily-badge')).toHaveCount(0)
})

test('a ctx.daily with a date that is not YYYY-MM-DD is ignored', async ({ page }) => {
  await openDaily(page, { date: '', seed: 5 })
  await expect(page.getByTestId('daily-badge')).toHaveCount(0)
})
