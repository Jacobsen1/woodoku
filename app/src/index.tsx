import { createRoot } from 'react-dom/client'
import { createLocalStorageStore } from '@jacobsen1/game-hub-sdk'
import GameRoot from './GameRoot'
import type { Daily } from './daily'

// On its own the game has no daily challenge; tests inject one as window.__gameHubDaily.
const daily = (window as { __gameHubDaily?: Daily }).__gameHubDaily

createRoot(document.getElementById('root') as HTMLElement).render(
  <GameRoot ctx={{ highscore: createLocalStorageStore(), basePath: import.meta.env.BASE_URL, ...(daily && { daily }) }} />
)
