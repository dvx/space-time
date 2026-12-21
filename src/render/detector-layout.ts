import { parts } from '@logic/formula'

const TAU = Math.PI * 2
let previousBearing: number | undefined, previousCount: number | undefined

const rand = Math.random
export const between = (a: number, b: number) => a + (b - a) * rand()
export const pick = <V>(xs: V[]) => xs[Math.floor(rand() * xs.length)]
const sign = () => (rand() < 0.5 ? -1 : 1)
const angular = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

export function positive(k: string) {
  return k.replace(/~+$/, '')
}
export function planEvent(products: { key: string }[], solo: boolean, annihilated: boolean) {
  const bearing =
    previousBearing === undefined
      ? rand() * TAU
      : (previousBearing + between(1.12, TAU - 1.12)) % TAU
  previousBearing = bearing
  // Reserve distinct endpoints for both arms of a product.
  const outgoing = annihilated ? [] : products
  const constituents = outgoing.map(({ key }) => parts(positive(key)))
  const crossed =
    outgoing.length === 2 && constituents.every((pair) => pair.length === 2) && rand() < 0.65
  const direction = sign()
  const gap = TAU / Math.max(outgoing.length, 1)
  const crossing = between(0.32, 0.47)
  const paths = constituents.map((pair, i) => {
    const fork = pair.length === 2,
      dir = i % 2 ? -direction : direction
    const base = bearing + gap * (i + (i ? between(-0.16, 0.16) : 0))
    const angle = crossed ? bearing - crossing * dir : base
    const span = Math.min(0.66, gap * 0.24) * between(0.48, 1)
    const flip = sign()
    const ends = fork
      ? crossed
        ? [bearing + dir * between(0.18, 0.32), bearing - dir * between(0.73, 1.08)]
        : [angle - span, angle + span * between(0.74, 1.22)]
      : [angle]
    if (flip < 0) ends.reverse()
    return { angle, ends, dir, flip }
  })
  // Keep showers varied but away from the branches that need to be traced.
  const jetAxes: [number, number, number, number, number][] = []
  const jetCount = pick((solo ? [3, 4, 5, 6] : [4, 5, 6, 7]).filter((n) => n !== previousCount))
  previousCount = jetCount
  const targets = paths.flatMap((p) => [p.angle, ...p.ends])
  const cold = [0x3dd3e7, 0x49ccde, 0x47cfdf],
    warm = [0xded75e, 0xfce87a]
  for (let i = 0; i < jetCount; i++) {
    const width = i === 0 ? between(0.135, 0.205) : between(0.055, 0.155)
    let angle = 0,
      best = -Infinity
    // In a crowded event use the clearest of a bounded set of directions.
    for (let k = 0; k < 40; k++) {
      const a = rand() * TAU
      let clearance = TAU
      for (const target of targets)
        clearance = Math.min(clearance, angular(a, target) - width * 1.3 - 0.09)
      for (const [axis, size] of jetAxes)
        clearance = Math.min(clearance, angular(a, axis) - (width + size) * 1.36 - 0.08)
      if (clearance > best) {
        best = clearance
        angle = a
      }
      if (best >= 0) break
    }
    const blue = i === 0 || (i > 1 && rand() < 0.53)
    const length = blue ? between(0.35, 0.525) : between(0.235, 0.445)
    const slope = (i % 2 ? -direction : direction) * between(0.16, 0.95)
    jetAxes.push([angle, width, pick(blue ? cold : warm), length, slope])
  }
  function signal(a: number) {
    let result = 0
    for (const [angle, width] of jetAxes)
      result = Math.max(result, Math.exp(-0.5 * (angular(a, angle) / width) ** 2))
    return result
  }

  return { bearing, paths, constituents, crossed, jetAxes, signal }
}
