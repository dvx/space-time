import { outcomeLaw } from '../boom/boom'
import type { Reading } from '../session'
import { $, element } from './dom'
import { statTile } from './stat-tile'

export function createResultNav(step: (direction: -1 | 1) => void) {
  const nav = $('resultNav')
  const name = $('particleName')
  const phaseLabel = name.parentElement!
  const identity = statTile('', 'SPECTRAL SIGNATURE')
  const position = statTile('EVENT INDEX', 'DETECTOR BUFFER', '番号')
  const total = element('small')
  position.row.append(total)
  function arrow(direction: -1 | 1) {
    const button = element('button', null, 'pickArrow')
    button.type = 'button'
    button.dataset.intent = 'neutral'
    button.setAttribute('aria-label', direction === -1 ? 'Previous result' : 'Next result')
    button.setAttribute('aria-keyshortcuts', direction === -1 ? 'ArrowLeft' : 'ArrowRight')
    button.onclick = () => step(direction)
    return button
  }

  const previous = arrow(-1)
  const next = arrow(1)
  nav.append(previous, identity.tile, position.tile, next)

  return (selection: Reading['selection'], count: number) => {
    const active = selection !== undefined && count > 0
    // Keep the existing name decoder attached to one heading in both views.
    const slot = active ? identity.value : phaseLabel
    if (name.parentElement !== slot) {
      nav.hidden = !active
      phaseLabel.hidden = active
      slot.append(name)
    }
    if (!active) return
    previous.disabled = next.disabled = count < 2
    identity.key.textContent = outcomeLaw(selection.outcome).toUpperCase()
    position.value.textContent = String(selection.index + 1).padStart(2, '0')
    total.textContent = '/ ' + String(count).padStart(2, '0')
  }
}
