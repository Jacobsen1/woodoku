import { expect, test, type Locator, type Page } from '@playwright/test'
import { allPieces } from '../src/Game/Pieces'

const PIECE_NAMES = allPieces.map((p) => p.name)

export type PieceName = string

/** The Math.random() values that make `Game.GetThreeRandomPieces` pick the given pieces. */
const toRandom = (names: PieceName[]) =>
  names.map((name) => {
    const index = PIECE_NAMES.indexOf(name)
    if (index === -1) throw new Error(`Unknown piece "${name}"`)
    return (index + 0.5) / PIECE_NAMES.length
  })

/**
 * Makes the random piece generator deterministic: Math.random first returns values from
 * `window.__pieceQueue` (picking the given pieces), after that a seeded PRNG takes over.
 * Must be called before `page.goto`.
 */
export async function forcePieces(page: Page, pieces: PieceName[]) {
  await page.addInitScript((queue: number[]) => {
    const w = window as unknown as { __pieceQueue: number[] }
    w.__pieceQueue = queue
    let seed = 42
    const seeded = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }
    Math.random = () => {
      // Only the game's own piece draws take queued values. Libraries (e.g. React
      // DOM, which Module Federation may load first) get the seeded sequence.
      const fromGame = new Error().stack?.includes('GetThreeRandomPieces')
      const next = fromGame ? w.__pieceQueue.shift() : undefined
      return next ?? seeded()
    }
  }, toRandom(pieces))
}

/** Queues the pieces the next refill of the tray will deal. */
export async function queueNextPieces(page: Page, pieces: PieceName[]) {
  await page.evaluate((queue: number[]) => {
    (window as unknown as { __pieceQueue: number[] }).__pieceQueue.push(...queue)
  }, toRandom(pieces))
}

export async function openGame(page: Page, pieces?: PieceName[]) {
  if (pieces) await forcePieces(page, pieces)
  await page.goto('/')
  await expect(page.getByTestId('cell')).toHaveCount(81)
  if (pieces) await expectTray(page, pieces.slice(0, 3))
}

export const cell = (page: Page, x: number, y: number) =>
  page.locator(`[data-testid="cell"][data-x="${x}"][data-y="${y}"]`)

export const filledCells = (page: Page) =>
  page.locator('[data-testid="cell"][data-filled="true"]')

export const hoveredCells = (page: Page) =>
  page.locator('[data-testid="cell"][data-hover="true"]')

export const piece = (page: Page, name: PieceName) =>
  page.locator(`[data-testid="piece"][data-piece-name="${name}"]`)

export async function expectTray(page: Page, names: string[]) {
  const tray = page.getByTestId('piece')
  await expect(tray).toHaveCount(names.length)
  for (const [i, name] of names.entries()) {
    await expect(tray.nth(i)).toHaveAttribute('data-piece-name', name)
  }
}

export async function expectScore(page: Page, combo: number, score: number) {
  await expect(page.getByTestId('score')).toHaveText(`combo: ${combo} | score: ${score}`)
}

export async function expectFilled(page: Page, coords: [number, number][]) {
  await expect(filledCells(page)).toHaveCount(coords.length)
  for (const [x, y] of coords) {
    await expect(cell(page, x, y)).toHaveAttribute('data-filled', 'true')
  }
}

type Point = { x: number; y: number }

const centre = async (target: Locator): Promise<Point> => {
  const box = (await target.boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

/** Screen position of the centre of the [column, row] cell of a piece in the tray. */
async function grabPoint(source: Locator, [col, row]: [number, number]) {
  const cells = source.getByTestId('piece-cell')
  const dimension = Math.sqrt(await cells.count())
  return centre(cells.nth(row * dimension + col))
}

type Pointer = { down: (p: Point) => Promise<void>; move: (p: Point) => Promise<void>; up: () => Promise<void> }

const STEPS = 5

/** Presses, moves and releases like the project's device does: by touch on phones, else with the mouse. */
async function pointer(page: Page): Promise<Pointer> {
  if (!test.info().project.use.hasTouch) {
    return {
      down: async ({ x, y }) => {
        await page.mouse.move(x, y)
        await page.mouse.down()
      },
      move: ({ x, y }) => page.mouse.move(x, y, { steps: STEPS }),
      up: () => page.mouse.up(),
    }
  }
  // Playwright has no touch drag, so send real touch input through the Chrome DevTools Protocol.
  const cdp = await page.context().newCDPSession(page)
  const touch = async (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: Point[]) => {
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  }
  let at: Point = { x: 0, y: 0 }
  return {
    down: async (p) => {
      at = p
      await touch('touchStart', [p])
    },
    move: async (p) => {
      const from = at
      for (let i = 1; i <= STEPS; i++) {
        const t = i / STEPS
        await touch('touchMove', [{ x: from.x + (p.x - from.x) * t, y: from.y + (p.y - from.y) * t }])
      }
      at = p
    },
    up: () => touch('touchEnd', []),
  }
}

/**
 * Drags a piece from the tray onto the board, by touch on phones and with the mouse elsewhere.
 * `grab` is the [column, row] of the piece cell the pointer holds, `target` is the board
 * cell [x, y] that cell is dropped on.
 */
export async function dragPiece(
  page: Page,
  source: Locator,
  grab: [number, number],
  target: [number, number],
) {
  const drag = await startDrag(page, source, grab)
  await drag.over(target[0], target[1])
  await drag.release()
}

/**
 * Starts a drag of `source` held at its `grab` cell without dropping it, so the board can be
 * inspected mid-drag. Move it with `over` (board cell x, y) or `moveTo` (any element), and
 * end it with `release`.
 */
export async function startDrag(page: Page, source: Locator, grab: [number, number]) {
  const input = await pointer(page)
  await input.down(await grabPoint(source, grab))
  const moveTo = async (target: Locator) => input.move(await centre(target))
  return {
    moveTo,
    over: (x: number, y: number) => moveTo(cell(page, x, y)),
    release: () => input.up(),
  }
}

// Pieces dealt in order: two trays. The second tray keeps FiveDot until the end.
const GAME_OVER_PIECES = ['Caden', 'Richard', 'Mac', 'Dot', 'TwoDot', 'FiveDot']

/**
 * Fills column 4 on rows 0-7 and blocks row 8 at (3,8) and (6,8), so no horizontal run of
 * five empty cells is left and the remaining FiveDot fits nowhere. No line is cleared.
 * Final score: 5 + 5 + 3 + 1 + 2 = 16.
 */
export async function playUntilGameOver(page: Page) {
  await openGame(page, GAME_OVER_PIECES)
  await dragPiece(page, piece(page, 'Caden'), [0, 0], [4, 0])
  await dragPiece(page, piece(page, 'Richard'), [1, 0], [4, 3])
  await dragPiece(page, piece(page, 'Mac'), [0, 0], [4, 6])
  await expectTray(page, ['Dot', 'TwoDot', 'FiveDot'])
  await dragPiece(page, piece(page, 'Dot'), [0, 0], [3, 8])
  await expect(page.getByRole('dialog', { name: 'Game over' })).toBeHidden()
  await dragPiece(page, piece(page, 'TwoDot'), [0, 1], [6, 8])
  await expectScore(page, 0, 16)
}

