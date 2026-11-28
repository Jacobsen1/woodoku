import { BOARD_SIZE } from '../Game/constants'
import { Game } from '../Game/Game'
import { useCellsStore } from './useCellsStore'
import { useDraggedPieceStore } from './useDraggedPieceStore'
import { useRandomPieceStore } from './useRandomPieceStore'
import { useScoreStore } from './useScoreStore'

/** Starts over: empty board, zero score and combo, three new pieces. */
export function startNewGame() {
  useDraggedPieceStore.setState({ draggedPiece: null })
  useCellsStore.setState({ cells: Game.Init(BOARD_SIZE) })
  useScoreStore.setState({ score: 0, combo: 0 })
  useRandomPieceStore.setState({ pieces: Game.GetThreeRandomPieces() })
}
