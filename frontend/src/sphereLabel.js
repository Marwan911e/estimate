// Where the hovered logo's name goes on the landing sphere: a pill under the tile, so the name never
// sits on the tile's border and the constellation lines do not run through it.
const GAP = 8
const HEIGHT = 24
const PAD = 10

export function labelBox({ x, y }, tile, textWidth) {
  const width = textWidth + PAD * 2
  const top = y + tile / 2 + GAP
  return { left: x - width / 2, top, width, height: HEIGHT, textY: top + HEIGHT / 2 }
}
