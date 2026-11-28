import { createContext, useContext, useLayoutEffect, useState, type RefObject } from 'react'
import { BOARD_SIZE, CELL_SIZE, MIN_CELL_SIZE } from './Game/constants'
import { allPieces } from './Game/Pieces'

/** Pixel sizes of one board cell and of one cell of a piece waiting in the tray. */
export type CellSizes = { board: number; tray: number }

/** Space kept free beside the board and the tray on narrow screens. */
const GUTTER = 16
/** Width the board's borders add to its cells (3px around, 3px inside). */
const BOARD_BORDERS = 9
/** Margin around each piece in the tray, relative to its cell size (10px at 50px cells). */
export const trayMargin = (tray: number) => Math.round(tray / 5)

// The tray has room for the three biggest pieces side by side.
const sizes = allPieces.map((p) => p.value.length).sort((a, b) => b - a)
const TRAY_CELLS = sizes[0] + sizes[1] + sizes[2]
const TRAY_PIECE_ROWS = sizes[0]

export const trayWidth = (tray: number) => TRAY_CELLS * tray + 3 * 2 * trayMargin(tray)
export const trayHeight = (tray: number) => TRAY_PIECE_ROWS * tray + 2 * trayMargin(tray)

/**
 * Cell sizes that fit the game into `width` pixels: full size on wide screens; on narrow ones
 * the board shrinks (down to MIN_CELL_SIZE) and the tray pieces shrink further so the three
 * biggest still fit in one row. A dragged piece grows to board size.
 */
export function cellSizesFor(width: number): CellSizes {
  const room = width - GUTTER
  const board = Math.max(MIN_CELL_SIZE, Math.min(CELL_SIZE, Math.floor((room - BOARD_BORDERS) / BOARD_SIZE)))
  // Six piece margins of tray / 5 each.
  const tray = Math.min(board, Math.floor(room / (TRAY_CELLS + 6 / 5)))
  return { board, tray }
}

/** Full-size cells, until the game's width is known. */
const FULL_SIZE = cellSizesFor(Infinity)

/** The cell sizes for the current width of `ref`'s element, updated when it resizes. */
export function useFittedCellSizes(ref: RefObject<HTMLElement | null>): CellSizes {
  const [sizes, setSizes] = useState(FULL_SIZE)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const update = () => setSizes((old) => {
      const next = cellSizesFor(element.clientWidth)
      return next.board === old.board && next.tray === old.tray ? old : next
    })
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return sizes
}

export const CellSizesContext = createContext<CellSizes>(FULL_SIZE)
export const useCellSizes = () => useContext(CellSizesContext)
