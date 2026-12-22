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
export interface DetectorProduct {
  key: string
  parts?: string[]
  virtual?: boolean
  destinationColor?: string
}
export function endpoints({ key, parts: explicit }: DetectorProduct) {
  if (explicit) return explicit.length ? explicit : [key]
  const children = key ? parts(positive(key)) : []
  return children.length === 2 ? children : [key]
}
export function planEvent(products: DetectorProduct[], solo: boolean, annihilated: boolean) {
  const bearing =
    previousBearing === undefined
      ? rand() * TAU
      : (previousBearing + between(1.12, TAU - 1.12)) % TAU
  previousBearing = bearing
  // Reserve distinct endpoints for both arms of a product.
  const outgoing = annihilated ? [] : products
  const constituents = outgoing.map(endpoints)
  const direction = sign()
  const gap = TAU / Math.max(outgoing.length, 1)
  // Superposition can add two forks per result. Give each end an equal arc.
  const count = constituents.reduce((n, pair) => n + pair.length, 0)
  const crowded = count >= 7
  const slot = TAU / Math.max(1, count)
  let next = bearing
  const paths = constituents.map((pair, i) => {
    const dir = i % 2 ? -direction : direction
    const angle = crowded
      ? next + slot * (pair.length - 1) * 0.5
      : bearing + gap * (i + (i ? between(-0.08, 0.08) : 0))
    const span = crowded ? slot * 0.47 : Math.min(0.66, gap * 0.24) * between(0.68, 1)
    next += slot * pair.length
    // Read each pair left to right in the initial view, or top to bottom near vertical.
    const side = Math.abs(Math.sin(angle)) < 0.25 ? Math.cos(angle) : Math.sin(angle)
    const flip = side > 0 ? -1 : 1
    const ends = pair.length === 2 ? [angle - flip * span, angle + flip * span] : [angle]
    return { angle, ends, dir, flip }
  })
  // Keep showers varied but away from the branches that need to be traced.
  const jetAxes: [number, number, number, number, number][] = []
  const jetCounts = crowded ? [3, 4] : solo ? [3, 4, 5, 6] : [4, 5, 6, 7]
  const jetCount = pick(jetCounts.filter((n) => n !== previousCount))
  previousCount = jetCount
  const targets = paths.flatMap((p) => [p.angle, ...p.ends])
  const cold = [0x3dd3e7, 0x49ccde, 0x47cfdf],
    warm = [0xded75e, 0xfce87a]
  for (let i = 0; i < jetCount; i++) {
    const width = crowded
      ? between(0.055, 0.095)
      : i === 0
        ? between(0.135, 0.205)
        : between(0.055, 0.155)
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

  return { bearing, paths, constituents, jetAxes, signal }
}
