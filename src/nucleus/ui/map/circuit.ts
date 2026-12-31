import type { Entry } from '../../campaign/levels'
import { campaign, completed, missing } from '../../campaign/progress'
import { element } from '../dom'
import { cable, facing, ring, slabPoints } from './system-map'

export const available = (e: Entry) => !missing(e).length
export function stateOf(e: Entry) {
  if (completed(e.id)) return 'Complete'
  if (!available(e)) return 'Locked'
  return campaign.states[e.id]?.solved === false ? 'In progress' : 'Ready'
}
export function iconOf(e: Entry) {
  return e.unlock ? 'star' : e.shortcut ? 'bolt' : undefined
}
type Pick = (entry: Entry) => void

const hub = { x: 500, y: 500, w: 182, h: 52 }
export const slabSize = { w: 158, h: 64, cut: 11 }

export function drawCircuit(
  host: HTMLElement,
  entries: Entry[],
  inspect: Pick,
  active?: Entry,
  reveal?: () => void,
) {
  const layer = element('div', null, 'eu-sysmap')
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
  leads.innerHTML = entries
    .map((e, i) => {
      const { x, y } = points[i]
      const state = stateOf(e)
      const locked = state === 'Locked'
      const wire = locked ? 'severed' : state === 'Complete' ? 'live' : 'idle'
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
      if (e === active) button.setAttribute('aria-current', 'location')
      button.dataset.id = e.id
      button.dataset.cuts = cuts.join(' ')
      button.dataset.status = state
      button.setAttribute('aria-label', `${e.id} · ${e.title} · ${state}`)
      button.setAttribute('aria-controls', 'experiment-inspection')
      button.style.cssText = `left:${x}px;top:${y}px;--order:${i}`
      button.innerHTML = `<svg viewBox="0 0 ${slabSize.w} ${slabSize.h}" preserveAspectRatio="none" aria-hidden="true"><polygon class="eu-sm-slab-shape" points="${shape}"/></svg>`
      const id = element('span', e.id, 'eu-sm-slab-id')
      const face = element('span', null, 'eu-sm-face')
      face.append(element('span', e.title, 'eu-sm-slab-label'), id)
      button.append(face)
      const icon = iconOf(e)
      if (icon) {
        const mark = element('span', null, 'map-mark')
        mark.dataset.icon = icon
        // Keep the reward on the outer edge, clear of the wire to the hub.
        mark.style[x < hub.x ? 'right' : 'left'] = '100%'
        button.append(mark)
        button.ariaLabel += e.unlock ? ' · Singularity star' : ' · BOOM shortcut'
      }
      if (reveal) button.addEventListener('animationstart', reveal, { once: true })
      button.onclick = () => inspect(e)
      layer.append(button)
      const socket = {
        x: x + Math.sign(hub.x - x) * inset,
        y,
        w: slabSize.w - 2 * inset,
        h: height,
      }
      return `<g class="eu-sm-bar" data-id="${e.id}" data-state="${wire}" style="--order:${i}">
      ${cable(hub, socket, wire, i)}
    </g>`
    })
    .join('')
  host.replaceChildren(layer)
  return (entry: Entry) => {
    for (const el of layer.querySelectorAll<HTMLElement>('.eu-sm-slab'))
      el.setAttribute('aria-pressed', String(el.dataset.id === entry.id))
    for (const wire of leads.querySelectorAll<SVGGElement>('.eu-sm-bar'))
      wire.classList.toggle('linked', wire.dataset.id === entry.id)
  }
}
