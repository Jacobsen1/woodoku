import { expect, test, type Locator } from '@playwright/test'
import { cell, dragPiece, expectFilled, expectScore, expectTray, openGame, piece } from './helpers'

test.describe('Phone', () => {
  test.skip(({ hasTouch }) => !hasTouch, 'touch screens only')

  test('places a piece on the board by touch drag', async ({ page }) => {
    await openGame(page, ['Joe', 'Mac', 'Dot'])

    // dragPiece drags by touch on touch screens.
    await dragPiece(page, piece(page, 'Joe'), [1, 1], [4, 4])

    await expectFilled(page, [[4, 3], [3, 4], [4, 4], [5, 4], [4, 5]])
    await expectScore(page, 0, 5)
    await expectTray(page, ['Mac', 'Dot'])
  })

  test('the board and the biggest pieces fit the screen without scrolling', async ({ page }) => {
    await openGame(page, ['FiveDot', 'FourStair', 'FourDot'])
    const { width, height } = page.viewportSize()!

    // A phone widens the page to fit content that overflows, so compare with the screen width.
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(scrollWidth).toBeLessThanOrEqual(width)

    const inView = async (element: Locator) => {
      const box = (await element.boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(width)
      expect(box.y + box.height).toBeLessThanOrEqual(height)
    }
    await inView(cell(page, 8, 8))
    for (const p of await page.getByTestId('piece').all()) await inView(p)
    // Board cells stay big enough to aim at with a finger.
    expect((await cell(page, 0, 0).boundingBox())!.width).toBeGreaterThanOrEqual(32)
  })
})
