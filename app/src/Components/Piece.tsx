import { DraggedPiece, type Piece as PieceType } from "../Game/Pieces"
import CellImage from "./CellImage"
import { useEffect, useRef, useState, type PointerEvent } from "react"
import { useCellSizes, trayMargin } from "../CellSizes"
import { useCellsStore } from "../Store/useCellsStore"
import { dropPiece, previewPiece } from "../Store/drag"

type Drag = {
  pointerId: number
  piece: DraggedPiece
  start: { x: number; y: number }
  /** The board cell under the pointer, or null when it is off the board. */
  over: HTMLElement | null
}

/** The board cell element at screen position (x, y), or null. */
const cellAt = (x: number, y: number) =>
  document.elementsFromPoint(x, y).find((e): e is HTMLElement => e instanceof HTMLElement && e.dataset.testid === "cell") ?? null

/** The board coordinates of a cell element. */
const coordinates = (cell: HTMLElement) => [Number(cell.dataset.x), Number(cell.dataset.y)] as const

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
    if (e.button !== 0 || drag.current) return
    const rect = e.currentTarget.getBoundingClientRect()
    const gx = e.clientX - rect.left
    const gy = e.clientY - rect.top
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = {
      pointerId: e.pointerId,
      piece: new DraggedPiece(piece.value, piece.name, Math.floor(gx / tray), Math.floor(gy / tray)),
      start: { x: e.clientX, y: e.clientY },
      over: null,
    }
    setHeld({ x: 0, y: 0, grab: `${gx}px ${gy}px` })
  }

  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current
    if (!d || e.pointerId !== d.pointerId) return
    setHeld((h) => h && { ...h, x: e.clientX - d.start.x, y: e.clientY - d.start.y })
    const cell = cellAt(e.clientX, e.clientY)
    if (cell === d.over) return
    d.over = cell
    if (cell) previewPiece(d.piece, ...coordinates(cell))
    else useCellsStore.getState().clearPreview()
  }

  // Ends the drag, also when the piece did not fit or the browser cancelled the gesture.
  const endDrag = () => {
    if (!drag.current) return
    drag.current = null
    setHeld(null)
    useCellsStore.getState().clearPreview()
  }

  // Escape puts the held piece back, like it cancels a native drag.
  const holding = held !== null
  useEffect(() => {
    if (!holding) return
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") endDrag() }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
    // endDrag only touches the ref and state setters, so the first one stays valid.
  }, [holding])

  const onPointerUp = (e: PointerEvent) => {
    const d = drag.current
    if (!d || e.pointerId !== d.pointerId) return
    const cell = cellAt(e.clientX, e.clientY)
    if (cell) dropPiece(d.piece, ...coordinates(cell))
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
