import { Shape } from 'three'
import { gamingCutout } from './furniture-options'

export function gamingTabletopShape(width: number, depth: number) {
  const shape = new Shape()
  const cut = gamingCutout(width, depth)
  shape.moveTo(-width / 2, -depth / 2)
  shape.lineTo(width / 2, -depth / 2)
  shape.lineTo(width / 2, cut.front)
  shape.lineTo(cut.right, cut.front)
  shape.quadraticCurveTo(0, cut.control, cut.left, cut.front)
  shape.lineTo(-width / 2, cut.front)
  shape.closePath()
  return shape
}
