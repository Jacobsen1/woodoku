import { create } from 'zustand'
import { Game } from '../Game/Game'
import { Piece } from '../Game/Pieces'

type RandomPieceStore = {
  pieces: Piece[]
  setPieces: (pieces: Piece[]) => void
  /** Deals three new pieces. */
  reset: () => void
}

export const useRandomPieceStore = create<RandomPieceStore>((set) => ({
  pieces: Game.GetThreeRandomPieces(),
  setPieces: (pieces) => set({ pieces }),
  reset: () => set({ pieces: Game.GetThreeRandomPieces() }),
}))
