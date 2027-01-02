import type { Entry } from '../../campaign/levels'
import { currentMain } from '../../campaign/progress'
import { storyText } from '../../story'
import { element } from '../dom'
import './beacon.css'

// To restore the shortcut, enable the calls in map/index.ts and ui/hud.ts together.
const icon = '<svg aria-hidden="true"><use href="#beacon"/></svg>'

export function mountBeacon(map: HTMLElement, objective: Entry, inspect: (entry: Entry) => void) {
  const jump = element('button', null, 'map-key map-objective')
  jump.type = 'button'
  jump.title = `${objective.id} · ${objective.title}`
  jump.ariaLabel = `Show ${jump.title} on the map`
  jump.setAttribute('aria-controls', 'experiment-inspection')
  jump.innerHTML = icon
  jump.onclick = () => {
    inspect(objective)
    map.focus({ preventScroll: true })
  }
  map.querySelector('.map-keys')!.append(jump)
}

export function addBeaconTip(body: HTMLElement) {
  if (!currentMain()) return
  const tip = element('p', storyText('guide', 'beacon'), 'beacon-tip')
  tip.insertAdjacentHTML('afterbegin', icon)
  body.append(tip)
}
