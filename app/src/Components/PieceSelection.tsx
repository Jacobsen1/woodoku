import Piece from "./Piece"
import Stack from "@mui/material/Stack"
import { useRandomPieceStore } from "../Store/useRandomPieceStore"
import { allPieces } from "../Game/Pieces"
import { CELL_SIZE } from "../Game/constants"

// Room for the three biggest pieces side by side (each piece has a 10px margin).
const PIECE_MARGIN = 20
const sizes = allPieces.map((p) => p.value.length).sort((a, b) => b - a)
const TRAY_WIDTH = (sizes[0] + sizes[1] + sizes[2]) * CELL_SIZE + 3 * PIECE_MARGIN
const TRAY_HEIGHT = sizes[0] * CELL_SIZE + PIECE_MARGIN

const PieceSelection = () => {
  const randomPieces = useRandomPieceStore(state => state.pieces)

  return (
    <div style={{ width: TRAY_WIDTH, height: TRAY_HEIGHT }} data-testid="piece-selection">
      <Stack direction="row" sx={{ justifyContent: "center", alignItems: "center", flexWrap: "wrap" }}>
        {randomPieces.map((piece) => <Piece piece={piece} key={piece.name} />)}
      </Stack>
    </div>
  )
}

export default PieceSelection
