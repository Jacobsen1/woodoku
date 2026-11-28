import { WOOD_TEXTURE } from "../Game/textures"

const CellImage = ({ visible, size }: { visible: boolean; size: number }) => (
  <div data-testid="piece-cell" data-filled={visible} style={{
    width: size + "px",
    height: size + "px",
    backgroundImage: visible ? WOOD_TEXTURE : "",
    backgroundRepeat: "repeat",
  }} />
)

export default CellImage
