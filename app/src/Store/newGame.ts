import { Game } from '../Game/Game'
import { mulberry32, type Daily } from '../daily'
import { useCellsStore } from './useCellsStore'
import { useRandomPieceStore } from './useRandomPieceStore'
import { useScoreStore } from './useScoreStore'

let daily: Daily | undefined

/** Starts over: empty board, zero score and combo, three new pieces (the daily's first ones in a daily). */
export function startNewGame() {
  Game.random = daily ? mulberry32(daily.seed) : () => Math.random()
  useCellsStore.getState().reset()
  useScoreStore.getState().reset()
  useRandomPieceStore.getState().reset()
}

/** Plays the given daily challenge, or a normal game without one; starts over when that changes. */
export function playDaily(next: Daily | undefined) {
  if (next?.date === daily?.date && next?.seed === daily?.seed) return
  daily = next
  startNewGame()
}
