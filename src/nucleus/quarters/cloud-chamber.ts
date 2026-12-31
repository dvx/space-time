import * as T from 'three'
import { particleTint } from '@render/nucleus'

// A stylized cloud-chamber exposure on the glass. Only the two incoming
// tracks identify particles; the curling paths are decorative.
export function cloudChamber(ink: CanvasRenderingContext2D) {
  ink.translate(112, 112)
  ink.scale(2, 2)
  ink.lineCap = 'round'
  const tracks: { path: Path2D; curl: boolean; length: number }[] = []
  const beamReach = 51
  const tips: T.Vector2[] = []
  let colors: string[] = []
  let lastAge = -1

  // Shorter radii on successive half-turns give each trail a tight curl.
  function trail(angle: number, reach: number, outer = 0, winding = 1) {
    let radius = outer
    const curl = radius > 0
    const shrink = curl ? T.MathUtils.randFloat(0.6, 0.77) : 0
    // Aim the center of the curl into its sector, whichever way it winds.
    const heading = angle + winding * T.MathUtils.radToDeg(Math.atan2(radius, reach))
    const path = new Path2D()
    path.moveTo(0, 0)
    path.lineTo(reach, 0)
    let length = reach
    let y = 0
    let side = -1
    while (radius > 0.9) {
      const start = (-side * Math.PI) / 2
      path.arc(reach, y + side * radius, radius, start, -start, true)
      length += Math.PI * radius
      y += 2 * side * radius
      radius *= shrink
      side = -side
    }
    const rotated = new Path2D()
    const transform = new DOMMatrix().rotate(heading).scale(1, winding)
    rotated.addPath(path, transform)
    tracks.push({ path: rotated, curl, length })
    // A fragment ends at reach. For a spiral, mark the outside of its first turn.
    const tip = transform.transformPoint({ x: reach + outer, y: -outer })
    tips.push(new T.Vector2(2 * tip.x, -2 * tip.y))
  }

  function expose(samples: readonly string[]) {
    colors = samples.map((key) => particleTint(key).getStyle())
    lastAge = -1
    tracks.length = 0
    tips.length = 0
    for (const side of [-1, 1]) tips.push(new T.Vector2(side * 2 * beamReach, 0))
    const rand = T.MathUtils.randFloat
    const angle = rand(0, 360)
    const curls = T.MathUtils.randInt(3, 6)
    const step = 360 / curls
    // Pair the largest spiral with a random one winding the other way.
    const windings: number[] = Array.from({ length: curls }, () => (Math.random() < 0.5 ? -1 : 1))
    windings[T.MathUtils.randInt(1, curls - 1)] = -windings[0]
    for (let i = 0; i < curls; i++) {
      const bearing = angle + step * (i + rand(-0.15, 0.15))
      const radius = i === 0 ? rand(14, 19) : rand(4, 13)
      trail(bearing, rand(13, 45 - radius), radius, windings[i])
    }
    const fragments = T.MathUtils.randInt(12, 26)
    for (let i = 0; i < fragments; i++) trail(rand(0, 360), rand(9, 51))
    return tips
  }

  // Reuse the finished plate until the clock starts running backwards.
  function draw(age: number) {
    age = T.MathUtils.clamp(age, 0.15, 1.05)
    if (age === lastAge) return false
    lastAge = age
    ink.clearRect(-56, -56, 112, 112)
    if (age === 0.15) return true
    const gap = beamReach * (1 - T.MathUtils.smoothstep(age, 0.15, 0.33))
    ink.save()
    for (const side of [-1, 1]) {
      ink.strokeStyle = colors[side < 0 ? 1 : 0]
      ink.lineWidth = 1.55
      ink.beginPath()
      ink.moveTo(side * beamReach, 0)
      ink.lineTo(side * gap, 0)
      ink.stroke()
    }
    ink.restore()

    const progress = T.MathUtils.smoothstep(age, 0.32, 1.05)
    if (progress > 0) {
      ink.save()
      for (const { path, curl, length } of tracks) {
        ink.lineWidth = curl ? 1.15 : 0.72
        ink.globalAlpha = curl ? 0.97 : 0.42
        ink.setLineDash([progress * length, length])
        ink.stroke(path)
      }
      ink.restore()
    }
    return true
  }
  return { expose, draw }
}
