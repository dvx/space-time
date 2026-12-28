import { parts, top } from '@logic/formula'

const arm = (Math.PI * 64) / 180,
  dx = Math.cos(arm),
  dy = Math.sin(arm)

// Dimensions relative to the outer radius. Both lobes fit the larger endpoint.
export const symmetry = { center: 0.555, height: 0.56, depth: 0.12 }

export interface Shape {
  key: string
  op: string
  // The visible radius is used for contact. The frame reserves the same
  // space for a given pair across all four connectors, including nested ones.
  r: number
  frame: number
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
  if (key.length === 1) return { key, op, r: 0.09, frame: 0.09, size: 0.09, levels: 0 }
  if (op === '~') {
    const inner = layout(key.slice(0, -1), depth)
    const wrap = (radius: number) =>
      inner.levels === 0 ? radius + 0.026 : radius * 1.24 + 0.012
    const frame = wrap(inner.frame)
    const size = inner.size * (frame / inner.frame)
    return { key, op, inner, r: wrap(inner.r), frame, size, levels: inner.levels }
  }
  // Fold compounds beyond six rendered levels.
  if (depth >= 6) return { key, op: 'fold', r: 0.09, frame: 0.09, size: 0.115, levels: 0 }
  const children = parts(key).map((k) => layout(k, depth + 1))
  const [left, right] = children
  // Pack nested pairs to their visible extent. Reserving the widest possible
  // frame again at every depth would compound the padding in a large draft.
  if (left.levels && left.levels === right.levels) {
    const extent = Math.max(left.r / left.frame, right.r / right.frame)
    for (const child of children) child.size *= child.r / child.frame / extent
  }
  const a = left.size,
    b = right.size
  const levels = 1 + Math.max(left.levels, right.levels)
  const frame = Math.max(a, b) / (levels === 1 ? 0.275 : 0.35)
  const size = levels === 1 ? 0.175 : levels === 2 ? 0.226 : 0.25
  const shape = { key, op, left, right, levels, size, frame }
  if (op === '=') {
    const x = symmetry.center * frame
    return { ...shape, r: frame, ax: -x, bx: x }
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
