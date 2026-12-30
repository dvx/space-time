// SVG adaptation of Soham Waychal's EVA-UI Logic Flow (MIT, public/licenses/eva-ui.txt).
// https://www.ff.bio/r/eva-flow.json
import { MathUtils } from 'three'
import { beamCycle } from '../firmware'
import './logic-flow.css'

const pitch = 16
// Outer links run past the window. The longest wires pass behind the status.
const columns = { A: 0, B: 166, C: 336, D: 690, E: 858, F: 1034 }
const ports = 5
const center = Math.floor(ports / 2)

// EVA-UI's link hash also keeps the wiring stable if experiments move in the campaign.
function hash(key: string) {
  let h = 2166136261
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return h >>> 0
}

export function logicFlow(id: string) {
  const random = MathUtils.seededRandom
  random(hash(id))
  const stacks = Object.entries(columns).map(([name, x]) => {
    const rows = 8 + Math.floor(random() * 8)
    const taps = Array.from({ length: ports }, (_, band) =>
      Math.floor(((band + random()) * rows) / ports),
    )
    const y = Math.round(125 - (rows * pitch) / 2 + (random() - 0.5) * 88)
    return { name, rows, taps, x, y, arrival: 340 }
  })

  const svg: string[] = []
  for (const [i, { name, rows, taps, x, y, arrival }] of stacks.entries()) {
    const next = stacks[i + 1]
    const height = rows * pitch + 1
    svg.push(`<g transform="translate(${x} ${y})">
      <rect y="-2" width="83" height="${height}"/>
      <path d="M34 -2v${height}"/>`)

    // Each step lights two more registers on either side of the incoming signal.
    const at = (row: number) => arrival + Math.ceil(Math.abs(row - taps[center]) / 2) * 66
    for (let row = 0; row < rows; row++) {
      svg.push(`<rect class="eu-flow-cell" x="36" y="${row * pitch}"
        width="45" height="13" style="--at:${at(row)}ms"/>`)
    }

    for (const [port, row] of taps.entries()) {
      const top = row * pitch
      const op = beamCycle[Math.floor(random() * beamCycle.length)][1]
      svg.push(`<text x="87" y="${top + 10}">${op}</text>`)
      if (port % 2 === 0) {
        svg.push(`<rect x="3" y="${top}" width="27" height="14"/>
          <text x="5" y="${top + 10}">${name}-${row}</text>`)
      }
      if (!next) continue

      // The center packet triggers the next stack's cascade as it arrives.
      const target = next.taps[port]
      const travel = 150 + (hash(`${name}${row}>${next.name}${target}`) % 101)
      if (port === center) next.arrival = at(row) + travel
      const d = `M${92 + op.length * 6} ${top + 6.5} L${next.x - x} ${next.y - y + target * pitch + 6.5}`
      svg.push(`<path class="eu-flow-edge" d="${d}"/>
        <path class="eu-flow-packet" d="${d}" pathLength="1"
          style="--at:${at(row)}ms;--travel:${travel}ms"/>`)
    }
    svg.push('</g>')
  }
  return svg.join('')
}
