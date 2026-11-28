import { useCellsStore } from './useCellsStore'
import { useDraggedPieceStore } from './useDraggedPieceStore'
import { useRandomPieceStore } from './useRandomPieceStore'
import { useScoreStore } from './useScoreStore'

/** Starts over: empty board, zero score and combo, three new pieces. */
export function startNewGame() {
  useDraggedPieceStore.getState().setDraggedPiece(null)
  useCellsStore.getState().reset()
  useScoreStore.getState().reset()
  useRandomPieceStore.getState().reset()
}
