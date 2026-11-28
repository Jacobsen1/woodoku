import Piece from "./Piece"
import Stack from "@mui/material/Stack"
import { useRandomPieceStore } from "../Store/useRandomPieceStore"
import { trayHeight, trayWidth, useCellSizes } from "../CellSizes"

const PieceSelection = () => {
  const randomPieces = useRandomPieceStore(state => state.pieces)
  const { tray } = useCellSizes()

  return (
    <div style={{ width: trayWidth(tray), height: trayHeight(tray) }} data-testid="piece-selection">
      <Stack direction="row" sx={{ justifyContent: "center", alignItems: "center", flexWrap: "wrap" }}>
        {randomPieces.map((piece) => <Piece piece={piece} key={piece.name} />)}
      </Stack>
    </div>
  )
}

export default PieceSelection
