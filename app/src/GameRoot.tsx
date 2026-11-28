import './index.css'

import { StrictMode, useLayoutEffect } from 'react'
import App from './App'
import type { GameContext } from '@jacobsen1/game-hub-sdk'
import { GameCtx } from './GameContext'
import { readDaily } from './daily'
import { playDaily } from './Store/newGame'

/** Everything the game needs around <App/>, shared by the standalone page and the hub. */
export default function GameRoot({ ctx }: { ctx: GameContext }) {
  const daily = readDaily(ctx)
  // The stores outlive a mount in the hub, so going between the daily and normal play starts over.
  useLayoutEffect(() => playDaily(daily), [daily])
  return (
    <StrictMode>
      <GameCtx.Provider value={ctx}>
        <div className="game-woodoku">
          <App />
        </div>
      </GameCtx.Provider>
    </StrictMode>
  )
}
