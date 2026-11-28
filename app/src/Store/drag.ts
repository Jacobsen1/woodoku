import { Game } from '../Game/Game'
import type { DraggedPiece } from '../Game/Pieces'
import { useCellsStore } from './useCellsStore'
import { useRandomPieceStore } from './useRandomPieceStore'
import { useScoreStore } from './useScoreStore'

/** Where the piece's top-left corner lands when its grabbed cell is over board cell (x, y). */
const origin = (piece: DraggedPiece, x: number, y: number) => ({ px: x - piece.mouseX, py: y - piece.mouseY })

/**
 * Previews `piece` with its grabbed cell over board cell (x, y): the cells it would fill and
 * the filled cells that would be cleared. No preview where it does not fit.
 */
export function previewPiece(piece: DraggedPiece, x: number, y: number) {
  const { px, py } = origin(piece, x, y)
  const { cells, updateCells } = useCellsStore.getState()
  const newCells = Game.ClearPreview(cells)
  if (Game.CanPlacePiece(newCells, piece, px, py)) {
    Game.SetHover(newCells, piece, px, py)
    Game.SetCellRemoval(newCells, Game.GetPiecesForRemovalIfPlaced(newCells, piece, px, py))
  }
  updateCells(newCells)
}

/**
 * Places `piece` with its grabbed cell on board cell (x, y): fills the board, clears full
 * lines and boxes, scores and takes the piece out of the tray. Does nothing and returns false
 * when it does not fit.
 */
export function dropPiece(piece: DraggedPiece, x: number, y: number): boolean {
  const { px, py } = origin(piece, x, y)
  const { cells, updateCells } = useCellsStore.getState()
  if (!Game.CanPlacePiece(cells, piece, px, py)) return false

  const tray = useRandomPieceStore.getState()
  const score = useScoreStore.getState()
  const newCells = Game.PlacePiece(cells, piece, px, py)
  const piecesForRemoval = Game.GetPiecesForRemoval(newCells)
  Game.RemovePieces(newCells, piecesForRemoval)
  Game.ClearPreview(newCells)

  const clearedGroups = Game.GetClearedGroups(piecesForRemoval)
  if (clearedGroups > 0) score.incrementCombo(clearedGroups)
  else score.resetCombo()
  score.updateScore(Game.GetScore(piecesForRemoval, piece))
  tray.setPieces(Game.RemovePieceFromRandomPieces(piece.name, tray.pieces))
  updateCells(newCells)
  return true
}
