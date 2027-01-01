// Geometry from Soham Waychal's EVA-UI System Map (MIT, public/licenses/eva-ui.txt).
// https://www.ff.bio/r/eva-system-map.json
import { MathUtils, Vector2 } from 'three'

export type Pt = { x: number; y: number }
type Corner = 'tl' | 'tr' | 'br' | 'bl'
const f1 = (n: number) => Math.round(n * 10) / 10

export function slabPoints(p: Pt & { w: number; h: number; cuts: Corner[]; cut: number }): string {
  const { x, y, w, h, cuts, cut: c } = p
  const l = x - w / 2
  const r = x + w / 2
  const t = y - h / 2
  const b = y + h / 2
  const pts: [number, number][] = []
  if (cuts.includes('tl')) pts.push([l, t + c], [l + c, t])
  else pts.push([l, t])
  if (cuts.includes('tr')) pts.push([r - c, t], [r, t + c])
  else pts.push([r, t])
  if (cuts.includes('br')) pts.push([r, b - c], [r - c, b])
  else pts.push([r, b])
  if (cuts.includes('bl')) pts.push([l + c, b], [l, b - c])
  else pts.push([l, b])
  return pts.map(([a, d]) => `${f1(a)},${f1(d)}`).join(' ')
}

/** the corners a slab cuts so it faces (dx, dy) */
export function facing(dx: number, dy: number): Corner[] {
  const ax = Math.abs(dx)
  const ay = Math.abs(dy)
  if (ax < 1e-6 && ay < 1e-6) return ['br']
  if (ay > ax * 2.2) return dy > 0 ? ['bl', 'br'] : ['tl', 'tr']
  if (ax > ay * 2.2) return dx > 0 ? ['tr', 'br'] : ['tl', 'bl']
  if (dx > 0) return dy > 0 ? ['br'] : ['tr']
  return dy > 0 ? ['bl'] : ['tl']
}

function barPoints(a: Pt, b: Pt, hw: number, slantA = 0, slantB = 0): string {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len
  const uy = dy / len
  const nx = -uy * hw
  const ny = ux * hw
  const pts: [number, number][] = [
    [a.x + nx + ux * slantA, a.y + ny + uy * slantA],
    [b.x + nx - ux * slantB, b.y + ny - uy * slantB],
    [b.x - nx, b.y - ny],
    [a.x - nx, a.y - ny],
  ]
  return pts.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ')
}

type Placed = Pt & { w: number; h: number }
function exitPoint(p: Placed, to: Pt): Pt {
  const dx = to.x - p.x
  const dy = to.y - p.y
  const tx = Math.abs(dx) > 1e-6 ? p.w / 2 / Math.abs(dx) : Infinity
  const ty = Math.abs(dy) > 1e-6 ? p.h / 2 / Math.abs(dy) : Infinity
  const t = Math.min(tx, ty, 1)
  return { x: p.x + dx * t, y: p.y + dy * t }
}
type Seg = { a: Pt; b: Pt }
const lerp = (s: Seg, t: number): Pt => ({
  x: s.a.x + (s.b.x - s.a.x) * t,
  y: s.a.y + (s.b.y - s.a.y) * t,
})

// Seed each track independently of progress. Vary each spoke within its clockwise
// slot, easing back toward the original ellipse if two terminals crowd each other.
export function ring(hub: Pt, size: { w: number; h: number }, count: number, seed: number) {
  const random = MathUtils.seededRandom
  const step = (2 * Math.PI) / count
  const start = -Math.PI / 2 - (count % 2 === 0 ? step / 2 : 0)
  const rotation = (random(seed) - 0.5) * 0.48
  const spread = Math.min(0.56, step * 0.28)
  function layout(variation: number) {
    return Array.from({ length: count }, (_, i) => {
      const angle = start + i * step + (rotation + (random() * 2 - 1) * spread) * variation
      const length = 1 + (random() - 0.5) * 0.32 * variation
      const x = Math.cos(angle) * 270 * length
      const y = Math.sin(angle) * 181 * length
      return { x: hub.x + x, y: hub.y + y }
    })
  }
  const crowded = (p: Pt, q: Pt) =>
    Math.abs(p.x - q.x) < size.w + 16 && Math.abs(p.y - q.y) < size.h + 16
  for (let attempt = 0; attempt < 32; attempt++) {
    const points = layout(1 - attempt / 32)
    if (!points.some((p, i) => points.slice(0, i).some((q) => crowded(p, q))))
      return { points, height: size.h }
  }

  // Wide labels bunch up at the poles. Space the two sides by height instead,
  // leaving room under the track switch and a central top slot on odd tracks.
  const rows = Math.floor(count / 2)
  const odd = count % 2 === 1
  const radius = 276
  const topSlot = -220
  const pitch = size.w + 32
  const extent = (offset: number) => Math.sqrt(radius ** 2 - offset ** 2)
  const top = odd ? -extent(pitch) : topSlot
  const bottom = extent(pitch / 2)
  const spacing = (bottom - top) / (rows - 1)
  const side = Array.from({ length: rows }, (_, i) => {
    const y = top + spacing * i
    return new Vector2(extent(y), y)
  })
  const left = side.map(({ x, y }) => new Vector2(-x, y)).reverse()
  const slots = side.concat(left)
  if (odd) slots.unshift(new Vector2(0, topSlot))

  // Vary one spoke at a time so moving it never crowds a neighboring label.
  // Keep the outer marks clear of the station and the top slot below the tabs.
  const height = Math.min(size.h, spacing - 5)
  if (height === size.h) {
    for (const slot of slots) {
      for (let attempt = 0; attempt < 32; attempt++) {
        const next = new Vector2(
          slot.x + (random() - 0.5) * 96,
          Math.max(topSlot, slot.y + (random() - 0.5) * 72),
        ).clampLength(0, 290)
        if (slots.some((q) => q !== slot && crowded(next, q))) continue
        slot.copy(next)
        break
      }
    }
  }
  return { points: slots.map((p) => p.add(hub)), height }
}

// EVA-UI System Map advances one packet every two 70 ms ticks. Park it
// under the hub for four ticks of the packet cycle between transmissions.
function packet(hub: Pt, vis: Seg, order: number) {
  const tick = 140
  const steps = 9
  const cycle = steps + 4
  const positions = Array.from({ length: cycle }, (_, i) => {
    const p = i < steps ? lerp(vis, (i + 1) / (steps + 1)) : hub
    return `${f1(p.x)} ${f1(p.y)}`
  })
  return `<rect class="eu-sm-packet" x="-2.5" y="-2.5" width="5" height="5">
    <animateTransform attributeName="transform" type="translate" calcMode="discrete"
      values="${positions.join(';')}" dur="${cycle * tick}ms"
      begin="-${((order * 5) % cycle) * tick}ms" repeatCount="indefinite"/>
  </rect>`
}

// One reveal travels from the source to the destination, including across a break.
function wireSegment(start: Pt, end: Pt, svg: string) {
  const length = Math.hypot(end.x - start.x, end.y - start.y)
  return `<g style="--wire-start:${f1(start.x)}px ${f1(start.y)}px;--wire-length:${f1(length)}px">${svg}</g>`
}

// Cut the visible portion between the plates, even on short, steep links.
export function cable(a: Placed, b: Placed, state: 'severed' | 'idle' | 'live', order: number) {
  const hw = Math.min(4, b.h / 16)
  const vis = { a: exitPoint(a, b), b: exitPoint(b, a) }
  if (state !== 'severed') {
    const motion = state === 'live' ? packet(a, vis, order) : ''
    const svg = `<polygon points="${barPoints(a, b, hw)}"/>${motion}`
    return wireSegment(vis.a, vis.b, svg)
  }
  const dx = vis.b.x - vis.a.x
  const dy = vis.b.y - vis.a.y
  const len = Math.hypot(dx, dy)
  const gap = Math.min(Math.max(18, len * 0.3), Math.max(6, len - 10)) / Math.max(len, 1)
  const g0 = lerp(vis, 0.5 - gap / 2)
  const g1 = lerp(vis, 0.5 + gap / 2)
  const off = Math.min(3, hw * 0.5) / Math.max(len, 1)
  const shifted = (p: Pt) => ({ x: p.x - dy * off, y: p.y + dx * off })
  const slant = hw * 1.4
  const first = `<polygon points="${barPoints(a, g0, hw, 0, slant)}"/>`
  const second = `<polygon points="${barPoints(shifted(g1), shifted(b), hw, slant, 0)}"/>`
  return wireSegment(vis.a, vis.b, first + second)
}
