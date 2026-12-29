import { MathUtils } from 'three'
import type { Point } from './model-view'
import type { ConsoleLayout } from './workbench'

export interface TraySection {
  kind: 'experiment' | 'parts' | 'saved' | 'target'
  label: string
  color?: string
  parts: string[]
  virtual?: Set<string>
}

export interface TrayItem {
  f: string
  fromModel?: false
  tool: boolean
  section: TraySection
  // Pixel offsets from the center of the drawer, shared by the button and ruler.
  slot: Point
}

interface Column {
  section: TraySection
  pair: string[]
  offset: number
}

const modulo = MathUtils.euclideanModulo

export function carousel(training: boolean) {
  let columns: Column[] = []
  let capacity = 0
  let cycle = 0
  let extent = 0
  let position = 0
  let destination = 0
  let velocity = 0
  let width = 1
  let held = false
  let lastMove = 0
  let lastFrame = 0
  let first = NaN
  let last = NaN
  let items: TrayItem[] = []
  const bands: { section: TraySection; x: number; width: number }[] = []

  // A wide target occupies the last two steps. Never stop with its center
  // on either edge of the screen, even when only part of the loop fits.
  function snap(value: number, direction: number) {
    let step = Math.round(value)
    while (
      cycle > columns.length &&
      (modulo(step + 1, cycle) === 0 || modulo(step + extent + 1, cycle) === 0)
    )
      step += Math.sign(direction) || 1
    return step
  }

  function reset() {
    position = destination = velocity = 0
    held = false
  }

  function set(sections: TraySection[], reveal?: string) {
    const anchor = cycle ? modulo(Math.round(position), cycle) : 0
    columns = []
    for (const section of sections) {
      for (let i = 0; i < section.parts.length; i += 2)
        columns.push({ section, pair: section.parts.slice(i, i + 2), offset: i / 2 })
    }
    const saved = reveal
      ? columns.findIndex((c) => c.section.kind === 'saved' && c.pair.includes(reveal))
      : -1
    reset()
    const revealSaved = columns.length > capacity && saved >= 0
    position = destination = modulo(revealSaved ? saved : anchor, columns.length)
    first = NaN
    cycle = 0
  }

  function turn(delta: number) {
    if (!training && !held) destination = snap(destination + Math.sign(delta), delta)
  }

  function grab(now: number) {
    held = true
    lastMove = now
    velocity = 0
  }

  function pull(dx: number, now: number) {
    if (!held) return
    const dt = Math.max(1, now - lastMove)
    const movement = -dx / width
    velocity = MathUtils.lerp(velocity, (movement * 1000) / dt, 1 - Math.exp(-dt / 38))
    position += movement
    lastMove = now
  }

  function release(now?: number) {
    if (!held) return
    held = false
    velocity = now === undefined || now - lastMove > 90 ? 0 : MathUtils.clamp(velocity, -28, 28)
    destination = snap(position + velocity * 0.15, velocity)
  }

  function draw(now: number, layout: ConsoleLayout) {
    // A single pitch keeps the grid and all columns locked together. The
    // target gets a second slot only when it would crowd its neighbours.
    const wide =
      columns.at(-1)?.section.kind === 'target' &&
      layout.width / columns.length < layout.targetSize + 24 * layout.unit
    capacity = layout.columns - Number(wide)
    if (cycle !== columns.length + Number(wide) || extent !== Math.min(layout.columns, cycle)) {
      cycle = columns.length + Number(wide)
      extent = Math.min(layout.columns, cycle)
      if (!held) position = destination = snap(destination, 1)
      first = NaN
    }
    width = layout.width / extent
    let dt = MathUtils.clamp((now - lastFrame) / 1000, 0, 0.12)
    lastFrame = now
    if (!held) {
      // A lightly damped spring settles a fling, wheel turn or key press on
      // the same column. Short substeps keep the bounce stable on slow frames.
      while (dt > 0 && (position !== destination || velocity)) {
        const step = Math.min(dt, 1 / 120)
        velocity += ((destination - position) * 410 - velocity * 26) * step
        position += velocity * step
        dt -= step
      }
      if (Math.abs(position - destination) < 0.002 && Math.abs(velocity) < 0.05) {
        position = destination
        velocity = 0
      }
    } else if (now - lastMove > 32) velocity *= Math.exp(-dt * 26)

    // Wrap the lookup only. Keeping the physical distance continuous avoids
    // a jump in the grid phase each time the first particle comes around.
    const pad = held || velocity || position !== destination ? layout.bleed / width : 0
    let start = Math.floor(position - pad)
    if (modulo(start, cycle) === columns.length) start--
    const end = Math.ceil(position + extent + pad)
    const rebuild = first !== start || last !== end
    if (rebuild) {
      first = start
      last = end
      items = []
      bands.length = 0
    }
    let item = 0,
      band = 0
    for (let i = start; i < end; i++) {
      const { section, pair, offset } = columns[modulo(i, cycle)]
      const double = wide && section.kind === 'target'
      const left = (i - position) * width - layout.width / 2
      if (i === start || offset === 0) {
        if (rebuild) bands.push({ section, x: 0, width: 0 })
        const b = bands[band++]
        const span = (double ? 2 : Math.ceil(section.parts.length / 2)) * width
        b.x = left - offset * width + span / 2
        b.width = span - 12 * layout.unit
      }
      // The top row follows the ruler, the bottom row stays on the base.
      // The palette texture, buttons and drag origins all use these slots.
      const x = left + width * (double ? 1 : 0.5)
      const rise = layout.notch.depth * layout.unit - layout.rim(layout.width / 2 + x)
      const bottom = layout.pitch / 2
      const top = -bottom - rise
      for (const [row, f] of pair.entries()) {
        if (rebuild) items.push({ section, f, tool: f === '~', slot: { x: 0, y: 0 } })
        const { slot } = items[item++]
        slot.x = x
        slot.y = MathUtils.lerp(top, bottom, pair.length === 1 ? 0.5 : row)
      }
      if (double) i++
    }
  }

  return {
    fixed: training,
    cursor: { x: -1000, y: -1000 },
    drag: { x: -1000, y: -1000 },
    set,
    turn,
    grab,
    pull,
    release,
    draw,
    bands,
    reset,
    has(f: string) {
      return columns.some((column) => column.pair.includes(f))
    },
    get visible() {
      return items
    },
    get turning() {
      return held || position !== destination || velocity !== 0
    },
    get speed() {
      return -velocity * width
    },
    get shift() {
      return -position * width
    },
  }
}
