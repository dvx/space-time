// EVA-UI Phase Plot + Stat Tile, adapted from Soham Waychal's shared model
// example (MIT, see licenses/eva-ui.txt). The 3D lens is the shared clock.
import obfuscator from '../vendor/baffle/obfuscator.js'
// Instrument identifiers are flavor text. Only the proof engine knows
// which particles a run can yield.
const channels = [
  ['ψ', 'VAC'],
  ['Δφ', 'AX'],
  ['κ', 'FLUX'],
  ['Ω', 'RF'],
  ['τ', 'TDC'],
  ['λ', 'UV'],
  ['χ', 'QED'],
  ['Δt', 'TOF'],
  ['ν', 'EPR'],
  ['Σ', 'RMS'],
]
const subscript = '₀₁₂₃₄₅₆₇₈₉'
const ns = 'http://www.w3.org/2000/svg'
const start = 16,
  end = 470,
  axis = 226
const position = (angle: number) => (start + end) / 2 + (angle * (end - start)) / 180
const svg = <K extends keyof SVGElementTagNameMap>(
  parent: SVGElement,
  tag: K,
  cls: string,
  attrs: Record<string, string | number | undefined> = {},
  label = '',
) => {
  const node = document.createElementNS(ns, tag)
  node.setAttribute('class', cls)
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value))
  if (label) node.textContent = label
  parent.append(node)
  return node
}
// Drive Baffle's character mask from lens travel instead of a countdown.
// The original glyphs keep the heading centered throughout the reveal.
function nameDecoder(title: HTMLElement) {
  const mask = obfuscator(title)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let lastStep = -1,
    lastCount = -1
  return (name: string, zoom: number) => {
    const count = Math.round(name.length * zoom)
    const step = count === name.length ? 32 : Math.floor(zoom * 32)
    if (name !== mask.value) {
      mask.text(name)
      title.replaceChildren(
        ...Array.from(name, (letter) => {
          const cell = document.createElement('span')
          cell.textContent = letter
          return cell
        }),
      )
    } else if (lastStep === step && lastCount === count) return
    lastStep = step
    lastCount = count
    mask.bitmap.fill(1).fill(0, 0, count)
    const text = mask.render(reduced.matches ? '·' : '#:+?/X=*&')
    title.setAttribute('aria-hidden', String(count < name.length))
    for (const [i, cell] of Array.from(title.children).entries()) {
      if (i < count) delete (cell as HTMLElement).dataset.mask
      else (cell as HTMLElement).dataset.mask = text[i]
    }
  }
}
export function zoomPlot(panel: HTMLElement) {
  const tile = panel.querySelector<HTMLElement>('.eu-sync-ro')!
  const decode = nameDecoder(tile.querySelector<HTMLElement>('#particleName')!)
  const plot = panel.querySelector('svg')!
  const caption = svg(plot, 'text', 'eu-sync-cap', { x: 0, y: 14 }, 'PHASE CONVERGENCE ')
  svg(caption, 'tspan', 'eu-sync-cap-jp', { lang: 'ja' }, '位相収束')
  svg(plot, 'text', 'eu-sync-unit', { x: end, y: 14, 'text-anchor': 'end' }, 'OFFSET Δφ °')
  svg(plot, 'rect', 'eu-sync-band', {
    x: position(-30),
    y: axis - 10,
    width: position(30) - position(-30),
    height: 10,
  })
  for (const x of [position(-30), position(30)]) {
    svg(plot, 'line', 'eu-sync-limit', { x1: x, x2: x, y1: axis - 10, y2: axis + 6 })
  }
  const traces = svg(plot, 'g', 'eu-sync-leads')
  const leads: {
    angle: number
    row: SVGGElement
    line: SVGPathElement
    tip: SVGRectElement
    path: string
  }[] = []
  svg(plot, 'line', 'eu-sync-axis', { x1: start, x2: end, y1: axis, y2: axis })
  for (let angle = -90; angle <= 90; angle += 15) {
    const x = position(angle),
      major = angle % 30 === 0
    const zero = angle === 0 ? { 'data-zero': '' } : {}
    svg(plot, 'line', 'eu-sync-tick', {
      x1: x,
      x2: x,
      y1: axis,
      y2: axis + (angle === 0 ? 10 : major ? 7 : 4),
      ...zero,
    })
    if (major)
      svg(
        plot,
        'text',
        'eu-sync-num',
        { x, y: axis + 26, 'text-anchor': 'middle', ...zero },
        angle === 0 ? '±0' : (angle > 0 ? '+' : '−') + Math.abs(angle),
      )
  }
  // Choose once per inspection. Moving the camera never rerolls a trace.
  function pickChannels() {
    const pool = channels.slice()
    const count = 2 + Math.floor(Math.random() * 4)
    const spread = 58 + Math.random() * 24
    leads.length = 0
    traces.replaceChildren()
    for (let i = 0; i < count; i++) {
      const index = Math.floor(Math.random() * pool.length)
      const [symbol, code] = pool.splice(index, 1)[0]
      const id = 1 + Math.floor(Math.random() * 9)
      const delta = symbol.startsWith('Δ')
      const row = svg(traces, 'g', 'eu-sync-fan-row')
      const y = 48 + i * 28
      const label = svg(row, 'text', 'eu-sync-lbl', { x: 0, y: y + 6 })
      svg(label, 'tspan', 'symbol', {}, delta ? symbol : symbol + subscript[id])
      svg(label, 'tspan', 'separator', { x: 40 }, '/')
      svg(label, 'tspan', 'code', { x: 59 }, delta ? code + '-' + id : code)
      const line = svg(row, 'path', 'eu-sync-fan')
      const tip = svg(row, 'rect', 'eu-sync-end', { width: 8, height: 8, y: axis - 4 })
      // Give each trace a different slope even when all tips meet at zero.
      const fraction = i / (count - 1)
      const bend = 228 - 14 * i
      const angle = spread * (1 - 2 * fraction) + (Math.random() - 0.5) * 14
      leads.push({ angle, row, line, tip, path: 'M124 ' + y + 'H' + bend + 'L' })
    }
    last = -1
  }
  let last = -1
  function draw(z: number, goal: number, name: string) {
    // Keep the leads visibly apart through the last part of the approach.
    // Only the true end of travel merges all tips into a single mark.
    const settled = z === 1 && goal === 1
    const zoom = settled ? 1 : Math.min(z, 0.999)
    decode(name, zoom)
    if (last === zoom) return
    last = zoom
    const spread = Math.sqrt(1 - zoom)
    for (const { angle, row, line, tip, path } of leads) {
      const offset = angle * spread
      const x = position(offset)
      row.dataset.state = Math.abs(offset) > 45 ? 'out' : Math.abs(offset) > 15 ? 'drift' : 'lock'
      line.setAttribute('d', path + x.toFixed(2) + ' ' + axis)
      tip.setAttribute('x', (x - 4).toFixed(2))
    }
  }
  return { pickChannels, draw }
}
