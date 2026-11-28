import { expect, test, type Page } from '@playwright/test'
import { dragPiece, expectScore, expectTray, filledCells, openGame, piece } from './helpers'

// Pieces dealt in order: two trays. The second tray keeps FiveDot until the end.
const GAME_OVER_PIECES = ['Caden', 'Richard', 'Mac', 'Dot', 'TwoDot', 'FiveDot']

/**
 * Fills column 4 on rows 0-7 and blocks row 8 at (3,8) and (6,8), so no horizontal run of
 * five empty cells is left and the remaining FiveDot fits nowhere. No line is cleared.
 * Final score: 5 + 5 + 3 + 1 + 2 = 16.
 */
async function playUntilGameOver(page: Page) {
  await openGame(page, GAME_OVER_PIECES)
  await dragPiece(page, piece(page, 'Caden'), [0, 0], [4, 0])
  await dragPiece(page, piece(page, 'Richard'), [1, 0], [4, 3])
  await dragPiece(page, piece(page, 'Mac'), [0, 0], [4, 6])
  await expectTray(page, ['Dot', 'TwoDot', 'FiveDot'])
  await dragPiece(page, piece(page, 'Dot'), [0, 0], [3, 8])
  await expect(gameOverDialog(page)).toBeHidden()
  await dragPiece(page, piece(page, 'TwoDot'), [0, 1], [6, 8])
  await expectScore(page, 0, 16)
}

const gameOverDialog = (page: Page) => page.getByRole('dialog', { name: 'Game over' })

test.describe('Game over', () => {
  test('appears when none of the pieces fits on the board', async ({ page }) => {
    await playUntilGameOver(page)

    const dialog = gameOverDialog(page)
    await expect(dialog).toBeVisible()
    await expect(dialog.getByTestId('final-score')).toHaveText('Score: 16')
  })

  test('saves a score to the highscore list, which persists across reload', async ({ page }) => {
    await playUntilGameOver(page)
    const dialog = gameOverDialog(page)
    await expect(dialog.getByTestId('highscore-entry')).toHaveCount(0)

    await dialog.getByLabel('Name').fill('Ada')
    await dialog.getByRole('button', { name: 'Save score' }).click()

    await expect(dialog.getByTestId('highscore-entry')).toHaveText(['Ada 16'])
    await expect(dialog.getByRole('button', { name: 'Save score' })).toBeDisabled()

    await page.reload()
    await playUntilGameOver(page)
    await expect(dialog.getByLabel('Name')).toHaveValue('Ada')
    await expect(dialog.getByTestId('highscore-entry')).toHaveText(['Ada 16'])
  })

  test('lists the top 10 scores, highest first', async ({ page }) => {
    await page.addInitScript(() => {
      if (localStorage.getItem('game-hub:highscore:woodoku')) return
      const scores = Array.from({ length: 12 }, (_, i) => ({
        name: `P${i}`, value: i * 2, date: '2026-01-01T00:00:00.000Z',
      }))
      localStorage.setItem('game-hub:highscore:woodoku', JSON.stringify(scores))
    })
    await playUntilGameOver(page)
    const entries = gameOverDialog(page).getByTestId('highscore-entry')

    await expect(entries).toHaveText(['P11 22', 'P10 20', 'P9 18', 'P8 16', 'P7 14', 'P6 12', 'P5 10', 'P4 8', 'P3 6', 'P2 4'])
  })

  test('"New game" in the dialog starts over', async ({ page }) => {
    await playUntilGameOver(page)
    await gameOverDialog(page).getByRole('button', { name: 'New game' }).click()

    await expect(gameOverDialog(page)).toBeHidden()
    await expect(filledCells(page)).toHaveCount(0)
    await expectScore(page, 0, 0)
    await expect(page.getByTestId('piece')).toHaveCount(3)
  })
})

test('"New game" during play resets the board, score and tray', async ({ page }) => {
  await openGame(page, ['Craig', 'Mac', 'Dot', 'Joe', 'Luigi', 'Stair'])
  await dragPiece(page, piece(page, 'Craig'), [0, 0], [0, 0])
  await expectScore(page, 0, 4)

  await page.getByRole('button', { name: 'New game' }).click()

  await expect(filledCells(page)).toHaveCount(0)
  await expectScore(page, 0, 0)
  await expectTray(page, ['Joe', 'Luigi', 'Stair'])
})

test('a failed save can be retried', async ({ page }) => {
  // The first write of the highscore list fails, like a full localStorage or an offline hub.
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem
    let failed = false
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === 'game-hub:highscore:woodoku' && !failed) {
        failed = true
        throw new Error('QuotaExceededError')
      }
      return setItem.call(this, key, value)
    }
  })
  await playUntilGameOver(page)
  const dialog = gameOverDialog(page)
  await dialog.getByLabel('Name').fill('Ada')
  await dialog.getByRole('button', { name: 'Save score' }).click()

  await expect(dialog.getByRole('alert')).toHaveText('Could not save the score. Try again.')
  await expect(dialog.getByTestId('highscore-entry')).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Save score' }).click()

  await expect(dialog.getByTestId('highscore-entry')).toHaveText(['Ada 16'])
  await expect(dialog.getByRole('alert')).toBeHidden()
})
