import { parts, top } from '@logic/formula'

const arm = (Math.PI * 64) / 180,
  dx = Math.cos(arm),
  dy = Math.sin(arm)

// Dimensions relative to the outer radius. Both lobes fit the larger endpoint.
export const symmetry = { center: 0.575, core: 0.304, height: 0.45, depth: 0.16 }

export interface Shape {
  key: string
  op: string
  r: number
  size: number
  levels: number
  inner?: Shape
  left?: Shape
  right?: Shape
  ax?: number
  bx?: number
  ay?: number
  by?: number
  orbit?: number
}

export function layout(key: string, depth = 0): Shape {
  const op = top(key) ?? ''
  if (key.length === 1) return { key, op, r: 0.09, size: 0.09, levels: 0 }
  if (op === '~') {
    const inner = layout(key.slice(0, -1), depth)
    const r = inner.levels === 0 ? inner.r + 0.026 : inner.r * 1.24 + 0.012
    return { key, op, inner, r, size: inner.size * (r / inner.r), levels: inner.levels }
  }
  // Fold compounds beyond six rendered levels.
  if (depth >= 6) return { key, op: 'fold', r: 0.09, size: 0.115, levels: 0 }
  const children = parts(key)
  const [left, right] = children.map((k) => layout(k, depth + 1))
  const a = left.size,
    b = right.size
  const levels = 1 + Math.max(left.levels, right.levels)
  const size = levels === 1 ? 0.175 : levels === 2 ? 0.226 : 0.25
  const shape = { key, op, left, right, levels, size }
  if (op === '=') {
    const r = Math.max(a, b) / symmetry.core
    const x = symmetry.center * r
    return { ...shape, r, ax: -x, bx: x }
  }
  if (op === '&') {
    const r = a + b + 0.036
    return { ...shape, r, ax: -b - 0.008, bx: a + 0.008 }
  }
  if (op === '|') {
    const orbit = Math.max(0.143, Math.max(a, b) * 1.35)
    return { ...shape, r: orbit + Math.max(a, b), orbit, ax: -orbit, bx: orbit }
  }
  // Center the bounding sphere halfway along the satellite radius.
  const orbit = a + b + 0.058
  const r = orbit + b / 2
  return {
    ...shape,
    r,
    orbit,
    ax: (-dx * b) / 2,
    ay: (-dy * b) / 2,
    bx: dx * (orbit - b / 2),
    by: dy * (orbit - b / 2),
  }
}
