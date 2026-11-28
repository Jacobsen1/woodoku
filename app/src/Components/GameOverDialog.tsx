import { useEffect, useState, type FormEvent } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import type { Score } from '@jacobsen1/game-hub-sdk'
import { Game } from '../Game/Game'
import { useGameContext } from '../GameContext'
import { dailyVariant, readDaily } from '../daily'
import { startNewGame } from '../Store/newGame'
import { useCellsStore } from '../Store/useCellsStore'
import { useRandomPieceStore } from '../Store/useRandomPieceStore'
import { useScoreStore } from '../Store/useScoreStore'

const GAME = 'woodoku'
const NAME_KEY = 'woodoku:player-name'
const TOP = 10

const loadName = () => {
  try { return localStorage.getItem(NAME_KEY) ?? '' } catch { return '' }
}
const storeName = (name: string) => {
  try { localStorage.setItem(NAME_KEY, name) } catch { /* not remembered */ }
}

const topScores = (scores: Score[]) => [...scores].sort((a, b) => b.value - a.value).slice(0, TOP)

/** Shown when none of the pieces in the tray fits on the board. */
const GameOverDialog = () => {
  const pieces = useRandomPieceStore(state => state.pieces)
  const gameOver = useCellsStore(state => Game.IsGameOver(state.cells, pieces))

  return (
    <Dialog open={gameOver} disablePortal>
      <DialogTitle>Game over</DialogTitle>
      {gameOver && <GameOverContent />}
    </Dialog>
  )
}

const GameOverContent = () => {
  const ctx = useGameContext()
  const { highscore } = ctx
  // A daily score has the daily variant; each list shows only its own kind.
  const daily = readDaily(ctx)
  const variant = daily && dailyVariant(daily)
  const score = useScoreStore(state => state.score)
  const [name, setName] = useState(loadName)
  const [scores, setScores] = useState<Score[]>([])
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const locked = status === 'saving' || status === 'saved'

  useEffect(() => {
    let active = true
    highscore.list(GAME).then(list => {
      if (active) setScores(topScores(list.filter(s => s.variant === variant)))
    })
    return () => { active = false }
  }, [highscore, variant])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed || locked) return
    const entry: Score = { name: trimmed, value: score, date: new Date().toISOString(), ...(variant && { variant }) }
    setStatus('saving')
    storeName(trimmed)
    try {
      await highscore.add(GAME, entry)
    } catch {
      setStatus('error')
      return
    }
    setStatus('saved')
    setScores(top => topScores([...top, entry]))
  }

  return (
    <>
      <DialogContent>
        <p data-testid="final-score">Score: {score}</p>
        <Stack component="form" onSubmit={save} direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <TextField
            label="Name"
            size="small"
            value={name}
            onChange={e => setName(e.target.value)}
            disabled={locked}
            slotProps={{ htmlInput: { maxLength: 30 } }}
          />
          <Button type="submit" variant="contained" disabled={locked || !name.trim()}>Save score</Button>
        </Stack>
        {status === 'error' && <Alert severity="error">Could not save the score. Try again.</Alert>}
        <h3>Top {TOP}</h3>
        {scores.length === 0
          ? <p>No scores yet</p>
          : <ol className="woodoku-highscores">
            {scores.map((s, i) => (
              <li key={i} data-testid="highscore-entry">{s.name} {s.value}</li>
            ))}
          </ol>}
      </DialogContent>
      <DialogActions>
        <Button onClick={startNewGame}>New game</Button>
      </DialogActions>
    </>
  )
}

export default GameOverDialog
