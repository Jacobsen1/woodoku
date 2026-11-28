import { DraggedPiece, type Piece as PieceType } from "../Game/Pieces"
import CellImage from "./CellImage"
import { useRef, useState, type PointerEvent } from "react"
import { useCellSizes, trayMargin } from "../CellSizes"
import { useCellsStore } from "../Store/useCellsStore"
import { dropPiece, previewPiece } from "../Store/drag"

type Drag = {
  pointerId: number
  piece: DraggedPiece
  start: { x: number; y: number }
  /** Where the piece was grabbed, relative to its top-left corner, as a CSS transform-origin. */
  grab: string
  /** The board cell under the pointer, as "x,y", or null when it is off the board. */
  over: string | null
}

/** The board cell at screen position (x, y), if any. */
const cellAt = (x: number, y: number) => {
  const el = document.elementsFromPoint(x, y).find((e) => e instanceof HTMLElement && e.dataset.testid === "cell")
  return el instanceof HTMLElement ? { x: Number(el.dataset.x), y: Number(el.dataset.y), key: `${el.dataset.x},${el.dataset.y}` } : null
}

/**
 * A piece in the tray. Dragged with pointer events so mouse, touch and pen all work: while
 * held it follows the pointer, grown to board size around the grabbed point, and previews
 * where it would land; released on a cell where it fits it is placed, anywhere else it
 * goes back to the tray.
 */
const Piece = ({ piece }: { piece: PieceType }) => {
  const { board, tray } = useCellSizes()
  const pieceDimension = piece.value.length
  const drag = useRef<Drag | null>(null)
  /** How far the held piece has moved and where it was grabbed; null when not held. */
  const [held, setHeld] = useState<{ x: number; y: number; grab: string } | null>(null)

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0 || drag.current) return
    const rect = e.currentTarget.getBoundingClientRect()
    const gx = e.clientX - rect.left
    const gy = e.clientY - rect.top
    e.currentTarget.setPointerCapture(e.pointerId)
    const grab = `${gx}px ${gy}px`
    drag.current = {
      pointerId: e.pointerId,
      piece: new DraggedPiece(piece.value, piece.name, Math.floor(gx / tray), Math.floor(gy / tray)),
      start: { x: e.clientX, y: e.clientY },
      grab,
      over: null,
    }
    setHeld({ x: 0, y: 0, grab })
  }

  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current
    if (!d || e.pointerId !== d.pointerId) return
    setHeld({ x: e.clientX - d.start.x, y: e.clientY - d.start.y, grab: d.grab })
    const cell = cellAt(e.clientX, e.clientY)
    if ((cell?.key ?? null) === d.over) return
    d.over = cell?.key ?? null
    if (cell) previewPiece(d.piece, cell.x, cell.y)
    else useCellsStore.getState().clearPreview()
  }

  // Ends the drag, also when the piece did not fit or the browser cancelled the gesture.
  const endDrag = () => {
    if (!drag.current) return
    drag.current = null
    setHeld(null)
    useCellsStore.getState().clearPreview()
  }

  const onPointerUp = (e: PointerEvent) => {
    const d = drag.current
    if (!d || e.pointerId !== d.pointerId) return
    const cell = cellAt(e.clientX, e.clientY)
    if (cell) dropPiece(d.piece, cell.x, cell.y)
    endDrag()
  }

  return (
    <div
      data-testid="piece"
      data-piece-name={piece.name}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      style={{
        display: "grid",
        margin: trayMargin(tray),
        gridTemplateColumns: "repeat(" + pieceDimension + ", 1fr)",
        width: tray * pieceDimension,
        height: tray * pieceDimension,
        touchAction: "none",
        userSelect: "none",
        WebkitUserSelect: "none",
        cursor: held ? "grabbing" : "grab",
        ...(held && {
          transform: `translate(${held.x}px, ${held.y}px) scale(${board / tray})`,
          transformOrigin: held.grab,
          // Let the placement preview show through.
          opacity: 0.8,
        }),
      }}>
      {piece.value.flatMap((row, i) =>
        row.map((col, j) => <CellImage key={i * pieceDimension + j} visible={col === 1} size={tray} />))}
    </div>
  )
}

export default Piece
