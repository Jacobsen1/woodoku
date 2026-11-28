import { createRoot } from 'react-dom/client'
import { createLocalStorageStore } from '@jacobsen1/game-hub-sdk'
import GameRoot from './GameRoot'

createRoot(document.getElementById('root') as HTMLElement).render(
  <GameRoot ctx={{ highscore: createLocalStorageStore(), basePath: import.meta.env.BASE_URL }} />
)
