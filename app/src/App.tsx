import './App.css';

import Button from '@mui/material/Button';
import GameOverDialog from './Components/GameOverDialog';
import MapGrid from './Components/MapGrid';
import PieceSelection from './Components/PieceSelection';
import Score from './Components/Score';
import Stack from '@mui/material/Stack';
import { startNewGame } from './Store/newGame';

function App() {

  return (
    <div className="App">
      <Stack direction="column" sx={{ justifyContent: "space-around", alignItems: "center" }}>
        <h1>Woodoku</h1>
        <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
          <Score />
          <Button variant="outlined" size="small" onClick={startNewGame}>New game</Button>
        </Stack>
        <MapGrid />
        <PieceSelection />
      </Stack>
      <GameOverDialog />
    </div>
  );
}

export default App;
