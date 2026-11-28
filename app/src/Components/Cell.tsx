import { BOX_SIZE } from "../Game/constants"
import { WOOD_TEXTURE } from "../Game/textures"
import { memo } from "react"
import { useCellSizes } from "../CellSizes"
import { useCellsStore } from "../Store/useCellsStore"

type CellProps = {
  x: number
  y: number
}

const isBoxEdge = (i: number) => i > 0 && i % BOX_SIZE === 0

/** A board cell. Dragged pieces find it under the pointer by its data-testid and data-x/data-y. */
const Cell = memo(({ x, y }: CellProps) => {
  // Subscribe only to this cell's own flags, so a board update re-renders only the cells
  // whose flags changed.
  const filled = useCellsStore(state => state.cells[y][x].filled)
  const hover = useCellsStore(state => state.cells[y][x].hover)
  const removable = useCellsStore(state => state.cells[y][x].removable)
  const { board } = useCellSizes()

  return (
    <div
      data-testid="cell"
      data-x={x}
      data-y={y}
      data-filled={filled}
      data-hover={hover}
      style={{
        width: board - 2 + "px",
        height: board - 2 + "px",
        border: "1px solid black",
        borderLeft: isBoxEdge(x) ? "3px solid black" : ",",
        borderTop: isBoxEdge(y) ? "3px solid black" : ",",
        backgroundImage: filled ? WOOD_TEXTURE : "",
        backgroundColor: hover ? "gray" : "",
        filter: removable && filled ? "brightness(65%)" : "",
      }} />
  )
})

export default Cell
