import './App.css';

import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import GameOverDialog from './Components/GameOverDialog';
import MapGrid from './Components/MapGrid';
import PieceSelection from './Components/PieceSelection';
import Score from './Components/Score';
import Stack from '@mui/material/Stack';
import { useRef } from 'react';
import { CellSizesContext, useFittedCellSizes } from './CellSizes';
import { startNewGame } from './Store/newGame';
import { useGameContext } from './GameContext';
import { readDaily } from './daily';

function App() {
  const ref = useRef<HTMLDivElement>(null)
  const cellSizes = useFittedCellSizes(ref)
  const daily = readDaily(useGameContext())

  return (
    <CellSizesContext.Provider value={cellSizes}>
      <div className="App" ref={ref}>
        <Stack direction="column" sx={{ justifyContent: "space-around", alignItems: "center" }}>
          <h1>Woodoku</h1>
          <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
            {daily && <Chip data-testid="daily-badge" label={`Daily ${daily.date}`} color="secondary" size="small" />}
            <Score />
            <Button variant="outlined" size="small" onClick={startNewGame}>New game</Button>
          </Stack>
          <MapGrid />
          <PieceSelection />
        </Stack>
        <GameOverDialog />
      </div>
    </CellSizesContext.Provider>
  );
}

export default App;
