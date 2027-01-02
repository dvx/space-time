import { parts, top } from '@logic/formula'

const arm = (Math.PI * 64) / 180,
  dx = Math.cos(arm),
  dy = Math.sin(arm)
const clearance = 0.016

// Dimensions relative to the outer radius. Both lobes fit the larger endpoint.
export const symmetry = { center: 0.555, height: 0.56, depth: 0.12 }

export interface Shape {
  key: string
  op: string
  // Contact includes every shell. Sizing skips the first on each component,
  // including shells inside nested pairs.
  r: number
  sizingRadius: number
  // Reserve the same space for a given pair across all four connectors.
  frame: number
  // Target sizing radius in the parent's coordinates.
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

// Use the same scale for shell clearance and the rendered child.
export function childScale(child: Shape) {
  return child.size / child.sizingRadius
}

function enclose(key: string, inner: Shape): Shape {
  const { levels } = inner
  const wrap = (radius: number) => (levels ? radius * 1.24 + 0.012 : radius + 0.026)
  let { r, frame, size, sizingRadius } = inner
  if (inner.inner) {
    r = wrap(r)
    frame = wrap(frame)
    sizingRadius = wrap(sizingRadius)
    size *= sizingRadius / inner.sizingRadius
  } else if (levels) {
    // Use spare space in the frame first. Even a full Symmetry needs a
    // distinct rim outside its loops.
    r = Math.min(wrap(r), Math.max(frame, r * 1.14))
    frame = Math.max(frame, r)
  } else {
    // Two first shells fit within the 0.058 gap of a bare Resonance.
    r += 0.02
  }
  return { key, op: '~', inner, r, sizingRadius, frame, size, levels }
}

export function layout(key: string, depth = 0): Shape {
  const op = top(key) ?? ''
  if (key.length > 1 && op === '~') return enclose(key, layout(key.slice(0, -1), depth))
  // Fold compounds beyond six rendered levels.
  if (key.length === 1 || depth >= 6) {
    const atom = { key, r: 0.09, sizingRadius: 0.09, frame: 0.09, levels: 0 }
    return key.length === 1 ? { ...atom, op, size: 0.09 } : { ...atom, op: 'fold', size: 0.115 }
  }
  const children = parts(key).map((k) => layout(k, depth + 1))
  const [left, right] = children
  // Pack nested pairs without charging for their first shells again.
  if (left.levels && left.levels === right.levels) {
    const footprint = (child: Shape) => child.sizingRadius / child.frame
    const extent = Math.max(footprint(left), footprint(right))
    for (const child of children) child.size *= footprint(child) / extent
  }
  const [a, b] = children.map((child) => child.r * childScale(child))
  const core = Math.max(left.size, right.size)
  const outer = Math.max(a, b)
  // Spend the orbit's clearance before moving either endpoint. Reserve room
  // for the satellite on either side of a swap and for both Symmetry loops.
  const baseOrbit = left.size + right.size + 0.058
  const orbit = Math.max(baseOrbit, a + b + clearance)
  const levels = 1 + Math.max(left.levels, right.levels)
  const frame = Math.max(
    core / (levels === 1 ? 0.275 : 0.35),
    orbit + Math.max(a - left.size / 2, b - right.size / 2),
    outer / 0.4,
  )
  const size = levels === 1 ? 0.175 : levels === 2 ? 0.226 : 0.25
  const shape = { key, op, left, right, levels, size, frame }
  if (op === '=') {
    const x = symmetry.center * frame
    return { ...shape, r: frame, sizingRadius: frame, ax: -x, bx: x }
  }
  if (op === '&') {
    const r = a + b + 0.036
    const sizingRadius = left.size + right.size + 0.036
    return { ...shape, r, sizingRadius, ax: -b - clearance / 2, bx: a + clearance / 2 }
  }
  if (op === '|') {
    const base = Math.max(0.143, core * 1.35)
    const orbit = Math.max(base, outer + clearance)
    const sizingRadius = base + core
    return { ...shape, r: orbit + outer, sizingRadius, orbit, ax: -orbit, bx: orbit }
  }
  // Keep the nucleus in place when the satellite gets its first shell.
  const offset = right.size / 2
  return {
    ...shape,
    r: orbit + b - offset,
    sizingRadius: baseOrbit + offset,
    orbit,
    ax: -dx * offset,
    ay: -dy * offset,
    bx: dx * (orbit - offset),
    by: dy * (orbit - offset),
  }
}
