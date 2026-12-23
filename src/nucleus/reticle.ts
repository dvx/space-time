import { $ } from './dom'
import './reticle.css'

/** Center and radius in CSS pixels, relative to the chamber canvas. */
export interface Target {
  x: number
  y: number
  r: number
  outlineOnly?: boolean
}

type State = 'hover' | 'selected' | 'drop' | 'inspect'

// The camera owns position and scale. Only animate the corners, never ease
// the projected coordinates behind a moving particle.
function frame() {
  const node = document.createElement('div')
  node.className = 'targetFrame'
  node.setAttribute('aria-hidden', 'true')
  node.hidden = true
  $('chamber').after(node)
  return (target: Target | null, state: State, padding = 7) => {
    if (!target || target.r <= 0) {
      if (!node.hidden) node.hidden = true
      return
    }
    const { x, y, r } = target
    const radius = Math.max(16, Math.round(r + padding))
    const style = node.style
    style.transform = `translate3d(${Math.round(x) - radius}px,${Math.round(y) - radius}px,0)`
    style.width = style.height = 2 * radius + 'px'
    style.setProperty('--arm', Math.min(19, Math.round(6 + radius * 0.13)) + 'px')
    const wash = target.outlineOnly ? 0 : Math.max(0, Math.round(7 - radius / 32))
    style.setProperty('--wash', wash + '%')
    if (node.dataset.state !== state) node.dataset.state = state
    if (node.hidden) node.hidden = false
  }
}

const hover = frame()
const selected = frame()

// DOM pickers use data-reticle and share the same paint in reticle.css.
// Scenes submit fresh bounds after updating their camera and hit targets.
export const reticle = {
  point(target: Target | null, state: State = 'hover', padding?: number) {
    hover(target, state, padding)
  },
  select(target: Target | null) {
    selected(target, 'selected', 10)
  },
  clear() {
    hover(null, 'hover')
    selected(null, 'selected')
  },
}
