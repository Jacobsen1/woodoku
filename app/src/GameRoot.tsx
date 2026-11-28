import './index.css'

import { StrictMode } from 'react'
import App from './App'
import type { GameContext } from '@jacobsen1/game-hub-sdk'
import { GameCtx } from './GameContext'

/** Everything the game needs around <App/>, shared by the standalone page and the hub. */
export default function GameRoot({ ctx }: { ctx: GameContext }) {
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
