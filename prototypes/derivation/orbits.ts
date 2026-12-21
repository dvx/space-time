import { Vector3 } from 'three'
import { pos as orbitPosition } from '@render/orbits'
export { assets, shot, tint } from '@render/orbits'

// Track lanes sit below the main game's accelerator rail.
export const beamHeight = 0.027
export function pos(angle: number, offset = 0, out = new Vector3()) {
  return orbitPosition(angle, offset, out, beamHeight)
}
