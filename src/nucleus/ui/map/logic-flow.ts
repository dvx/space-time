// SVG adaptation of Soham Waychal's EVA-UI Logic Flow (MIT, public/licenses/eva-ui.txt).
// https://www.ff.bio/r/eva-flow.json
import { MathUtils } from 'three'
import type { Entry } from '../../campaign/levels'
import type { Pt } from './system-map'
import { tubeRight } from './tube'
import './logic-flow.css'

type Column = { x: number; gutter: number; cell: number; role: 'sample' | 'via' | 'goal' }
type Port = Pt & { width: number; role: Column['role']; key: string }

const random = MathUtils.seededRandom
const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1))
const travel = 290
const arrival = (step: number) => 360 + step * travel

// EVA-UI's link hash also keeps the wiring stable if experiments move in the campaign.
function hash(key: string) {
  let h = 2166136261
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return h >>> 0
}

function columns(hasSamples: boolean) {
  const relay = (x: number): Column => ({ x, role: 'via', gutter: int(30, 37), cell: int(36, 43) })
  const stacks: Column[] = [
    hasSamples
      ? { x: int(14, 29), role: 'sample', gutter: 111, cell: int(43, 53) }
      : relay(int(14, 60)),
  ]
  // One or both sides of the central status plate can carry a relay.
  const sides = int(1, 3)
  if (sides !== 2) stacks.push(relay(int(218, 235)))
  if (sides !== 1) stacks.push(relay(int(453, 469)))
  const goal: Column = { x: int(558, 569), role: 'goal', gutter: 119, cell: int(47, 60) }
  // Let the frame crop the outer third of the result cells.
  const shift = tubeRight - (goal.x + goal.gutter + Math.round((goal.cell * 2) / 3))
  return [...stacks, goal].map((column) => ({ ...column, x: column.x + shift }))
}

// Give each signal its own band of rows so wires only merge at the goal.
// Empty rows continue beyond the visible window on both sides of the glass.
function drawColumn(column: Column, keys: string[], step: number) {
  const { x, role, gutter, cell } = column
  const signals = keys.length
  const relay = role === 'via'
  const pitch = relay ? int(12, 16) : 18
  const capacity = Math.floor(159 / pitch)
  const rows = int(Math.min(capacity, Math.max(6, signals * 3 + 1)), capacity)
  const top = int(0, 159 - rows * pitch)
  const taps = Array.from({ length: signals }, (_, i) => {
    const row = Math.floor(((i + 0.28 + 0.44 * random()) * rows) / signals)
    return relay ? row : MathUtils.clamp(row, 1, rows - 2)
  })
  const above = !relay || random() < 0.67 ? Math.ceil((top + 45) / pitch) : 0
  const below = !relay || !above || random() < 0.46 ? Math.ceil((205 - top) / pitch) : rows
  const start = top - above * pitch
  const height = (above + below) * pitch
  const bank = x + gutter
  const end = bank + cell
  const ports: Port[] = []
  const live: Pt[] = []
  const idle: Pt[] = []
  const body = [
    `<g class="${role}">
    <rect class="housing" x="${x}" y="${start}" width="${gutter + cell}" height="${height}"/>
    <path d="M${bank} ${start}v${height}"/>`,
  ]
  for (let row = -above; row < below; row++) {
    const y = top + (row + 0.5) * pitch
    const pin = taps.indexOf(row)
    const distance = taps.length ? Math.min(...taps.map((tap) => Math.abs(row - tap))) : 0
    const fill = random()
    const style = pin >= 0 ? 'lit' : fill < 0.115 ? 'fault' : fill < 0.29 ? 'blank' : 'filled'
    body.push(`<rect class="eu-flow-cell ${style}" x="${bank + 2}" y="${y - (pitch - 2.5) / 2}"
      width="${cell - 4}" height="${pitch - 2.5}" style="--at:${arrival(step) + distance * 39}ms"/>`)
    if (pin >= 0) {
      live.push({ x: end, y })
      body.push(`<rect class="contact-pin" x="${x - 2}" y="${y - 2}" width="4" height="4"/>`)
      if (relay) body.push(`<path class="through" d="M${x} ${y}H${bank}"/>`)
      else ports.push({ x: x + gutter / 2, y, width: gutter - 12, role, key: keys[pin] })
      continue
    }

    if (fill > 0.36 && random() < 0.47) {
      const blade = random() < 0.5 ? 'L15 -4' : 'H16'
      body.push(`<path class="isolator" transform="translate(${bank + 6} ${y})"
        d="M0 0H6M6 -2V2M16 -2V2M16 0H22M6 0${blade}"/>`)
    }
    if ((relay || distance > 1) && random() < (relay ? 0.29 : 0.15)) {
      // One bank per column, two pairs of contacts per slot.
      const contact = int(0, 1) * 2 + int(0, 1)
      const address = (step + 1) * 100 + (row + above) * 4 + contact
      const width = Math.min(30, gutter - 6)
      const plateHeight = pitch - 3
      body.push(`<path class="relay-plate" transform="translate(${x + 3} ${y - plateHeight / 2})"
          d="M0 0H${width - 3}l3 3V${plateHeight}H3l-3 -3Z"/>
        <text x="${x + 3 + width / 2}" y="${y + 3.5}">${address}</text>`)
    }
    if (!signals || random() < 0.55) idle.push({ x: end, y })
  }
  body.push('</g>')
  return { ports, live, idle, svg: body.join('') }
}

function wire(from: Pt, x: number, y: number, step?: number) {
  const dx = x - from.x
  const dy = y - from.y
  const bevel = Math.min(Math.abs(dy), Math.floor(dx * 0.52))
  const d = `M${from.x} ${from.y}h${(dx - bevel) / 2}l${bevel} ${dy}H${x}`
  if (step === undefined) return `<path class="eu-flow-edge idle" d="${d}"/>`

  // The trail follows the same bends as the leading packet.
  const packet = `<path class="eu-flow-packet" d="${d}" pathLength="1"/>`
  const trail = [1, 2, 3, 4, 5]
    .map((n) => `<g opacity="${0.67 ** n}" style="--lag:${n * 19}ms">${packet}</g>`)
    .join('')
  return `<path class="eu-flow-edge live" d="${d}"/>
    <g style="--travel:${travel}ms;--at:${arrival(step)}ms"><g class="decay">${trail}</g>${packet}</g>`
}

function backgroundWires(from: Pt[], x: number, to: Pt[]) {
  const count = Math.min(from.length, to.length, 6)
  return Array.from({ length: count }, (_, i) => {
    const at = (points: Pt[]) => points[Math.floor(((i + 0.5) * points.length) / count)]
    return wire(at(from), x, at(to).y)
  }).join('')
}

export function logicFlow({ id, givens, goal }: Entry) {
  random(hash(id))
  const edge = (x: number) =>
    Array.from({ length: 6 }, (_, i) => ({ x, y: i * 43 + int(-44, -12) }))
  const ports: Port[] = []
  const links: string[] = []
  const stacks: string[] = []
  let live: Pt[] = []
  let idle = edge(-140)
  for (const [i, column] of columns(givens.length > 0).entries()) {
    const target = column.role === 'goal'
    const next = drawColumn(column, target && goal ? [goal] : givens, i)
    live.forEach((point, pin) =>
      links.push(wire(point, column.x, next.live[target ? 0 : pin].y, i - 1)),
    )
    links.push(backgroundWires(idle, column.x, next.idle))
    stacks.push(next.svg)
    ports.push(...next.ports)
    live = next.live
    idle = next.idle
  }
  links.push(backgroundWires(idle, 890, edge(890)))
  return { svg: links.join('') + stacks.join(''), ports }
}
