import { createContext, useContext } from 'react'
import type { GameContext } from '@jacobsen1/game-hub-sdk'

/** The hub's (or the standalone page's) GameContext, provided by GameRoot. */
export const GameCtx = createContext<GameContext | null>(null)

export function useGameContext(): GameContext {
  const ctx = useContext(GameCtx)
  if (!ctx) throw new Error('useGameContext must be used inside GameRoot')
  return ctx
}
