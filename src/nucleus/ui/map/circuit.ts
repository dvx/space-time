import { byId, type Entry, type Kind } from '../../campaign/levels'
import { completed, hasUnfinishedWork, missing } from '../../campaign/progress'
import { element } from '../dom'
import { cable, facing, ring, slabPoints } from './system-map'

export const available = (e: Entry) => !missing(e).length
export function stateOf(e: Entry) {
  if (completed(e.id)) return 'Complete'
  if (!available(e)) return 'Locked'
  return hasUnfinishedWork(e.id) ? 'In progress' : 'Ready'
}
export function iconOf(e: Entry) {
  return e.unlock ? 'star' : e.shortcut ? 'bolt' : undefined
}
type Pick = (entry: Entry) => void

export interface Assignments {
  here?: Entry
  objective?: Entry
}

// Location and campaign progress can point to the same card or different ones.
export function markAssignment(node: HTMLElement, entry: Entry, { here, objective }: Assignments) {
  node.ariaCurrent = entry === here ? 'location' : null
  node.toggleAttribute('data-objective', entry === objective)
}

const hub = { x: 500, y: 500, w: 182, h: 52 }
export const slabSize = { w: 158, h: 64, cut: 11 }
const objectiveScale = 1.08
export const trackName: Record<Kind, string> = {
  required: 'MAIN',
  practice: 'RESEARCH',
  challenge: 'CHALLENGE',
}

function addPins(button: HTMLButtonElement, entry: Entry, group: Entry[], edge: 'left' | 'right') {
  const external = missing(entry)
    .map((id) => byId.get(id)!)
    .filter((e) => !group.includes(e))
  if (!external.length) return
  // Put the Main gate first, keeping the same pin order as progress changes.
  external.sort((a, b) => Number(b.kind === 'required') - Number(a.kind === 'required'))
  const pins = element('span', null, 'map-pins')
  pins.style[edge] = '100%'
  pins.setAttribute('aria-hidden', 'true')
  for (const source of external) {
    const pin = element('span', null, 'map-pin')
    pin.title = `${trackName[source.kind]} ${source.id} · ${source.title} · Disconnected`
    button.ariaLabel += ' · ' + pin.title
    pins.append(pin)
  }
  button.append(pins)
}

export function drawCircuit(
  host: HTMLElement,
  entries: Entry[],
  inspect: Pick,
  assignments: Assignments,
  reveal?: () => void,
) {
  const layer = element('div', null, 'eu-sysmap')
  layer.toggleAttribute('data-boot', !host.firstElementChild)
  layer.style.setProperty('--objective-scale', String(objectiveScale))
  const leads = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  leads.setAttribute('viewBox', '0 0 1000 1000')
  leads.setAttribute('aria-hidden', 'true')
  const plate = element('div', null, 'eu-sm-core')
  plate.append(element('span', entries[0].chapterTitle))
  plate.style.cssText = `width:${hub.w}px;height:${hub.h}px`
  layer.append(leads, plate)
  const { points, height } = ring(hub, slabSize, entries.length, entries[0].index)
  const compact = height < slabSize.h
  layer.style.setProperty('--terminal-height', height + 'px')
  layer.toggleAttribute('data-compact', compact)
  // Aim at the inner bevel when a wire to the center would cross the next label.
  const inset = compact ? slabSize.w / 2 - slabSize.cut : 0
  const sockets = points.map(({ x, y }, i) => {
    // The larger campaign card needs a little more room at the ends of its wires.
    const scale = entries[i] === assignments.objective ? objectiveScale : 1
    return {
      x: x + Math.sign(hub.x - x) * inset * scale,
      y,
      w: (slabSize.w - 2 * inset) * scale,
      h: height * scale,
    }
  })
  leads.innerHTML = entries
    .map((e, i) => {
      const { x, y } = points[i]
      const state = stateOf(e)
      const parent = entries.findIndex((other) => e.requires.includes(other.id))
      const from = sockets[parent] ?? hub
      const wire = state === 'Locked' ? 'severed' : state === 'Complete' ? 'live' : 'idle'
      const cuts = facing(hub.x - x, hub.y - y)
      const shape = slabPoints({
        x: slabSize.w / 2,
        y: slabSize.h / 2,
        w: slabSize.w - 4,
        h: slabSize.h - 4,
        cut: slabSize.cut,
        cuts,
      })
      const button = element('button', null, 'eu-sm-slab')
      markAssignment(button, e, assignments)
      button.dataset.id = e.id
      button.dataset.cuts = cuts.join(' ')
      button.dataset.status = state
      button.setAttribute('aria-label', `${e.id} · ${e.title} · ${state}`)
      button.setAttribute('aria-controls', 'experiment-inspection')
      button.style.cssText = `left:${x}px;top:${y}px;--order:${i}`
      const pulse = e === assignments.here ? `<path class="map-pulse" d="M${shape}Z"/>` : ''
      button.innerHTML = `<svg viewBox="0 0 ${slabSize.w} ${slabSize.h}" preserveAspectRatio="none" aria-hidden="true">${pulse}<polygon class="eu-sm-slab-shape" points="${shape}"/></svg>`
      const id = element('span', e.id, 'eu-sm-slab-id')
      const face = element('span', null, 'eu-sm-face')
      face.append(element('span', e.title, 'eu-sm-slab-label'), id)
      button.append(face)
      const edge = x < hub.x ? 'right' : 'left'
      const icon = iconOf(e)
      if (icon) {
        const mark = element('span', null, 'map-mark')
        mark.dataset.icon = icon
        mark.style[edge] = '100%'
        button.append(mark)
        button.ariaLabel += e.unlock ? ' · Singularity star' : ' · BOOM shortcut'
      }
      if (state === 'Locked' && e.kind !== 'required') addPins(button, e, entries, edge)
      if (reveal) button.addEventListener('animationstart', reveal, { once: true })
      button.onclick = () => inspect(e)
      layer.append(button)
      const link = parent >= 0 ? 'ordered' : 'spoke'
      return `<g class="eu-sm-bar ${link}" data-id="${e.id}" data-state="${wire}" style="--order:${i}">
      ${cable(from, sockets[i], wire, i)}
    </g>`
    })
    .join('')
  host.replaceChildren(layer)
  return (entry?: Entry) => {
    for (const el of layer.querySelectorAll<HTMLElement>('.eu-sm-slab'))
      el.setAttribute('aria-pressed', String(el.dataset.id === entry?.id))
    for (const wire of leads.querySelectorAll<SVGGElement>('.eu-sm-bar'))
      wire.classList.toggle('linked', wire.dataset.id === entry?.id)
  }
}
