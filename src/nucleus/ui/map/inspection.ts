import { sound } from '@audio/playback'
import { Wheel } from '@ui/wheel'
import { byId, type Entry } from '../../campaign/levels'
import { isExperiment } from '../../campaign/tour'
import { campaign, missing } from '../../campaign/progress'
import { element } from '../dom'
import { addPickArrows } from '../pick-arrows'
import { stateOf } from './circuit'
import { createMatrix } from './matrix'
import './inspection.css'

function runStat(label: string, runs: number | undefined) {
  const stat = element('span', label[0])
  stat.append(element('span', runs == null ? '··' : String(runs).padStart(2, '0')))
  stat.ariaLabel = label + ' ' + (runs == null ? 'unrecorded' : runs + ' runs')
  return stat
}

const statusJP = { Complete: '完了', Locked: '閉鎖', 'In progress': '進行中', Ready: '待機' }

export function createInspection(
  map: HTMLElement,
  active: Entry | undefined,
  step: (distance: number) => void,
  locate: (entry: Entry) => void,
  launch: (entry: Entry, restart: boolean) => void,
  visitQuarters: () => void,
  onZoomOut: () => void,
) {
  const get = (key: string) => map.querySelector<HTMLElement>('.map-' + key)!
  const panel = get('inspection')
  const matrix = createMatrix(map)
  const mapKey = get('key')
  const zoomOut = get('zoom-out')
  const field = get('field')
  const quarters = get('quarters')
  const readout = get('readout')
  const actions = get('actions')
  const confirm = get('confirm')
  const play = get('play')
  const restart = get('restart')
  const gates = get('conditions')
  const stats = get('stats')
  const lamps = get('lamps')
  const wheel = new Wheel()
  const updateArrows = addPickArrows(get('nav'), step, 'experiment')

  function cancel() {
    if (confirm.hidden) return false
    confirm.hidden = true
    actions.hidden = false
    restart.focus({ preventScroll: true })
    return true
  }
  get('cancel').onclick = cancel

  function zoom(target: 'experiment' | 'quarters' | null) {
    const inside = !!target
    if (target !== 'experiment') matrix.clear()
    panel.hidden = !inside
    if (!inside) onZoomOut()
    field.inert = inside
    field.toggleAttribute('data-zoomed', inside)
    map.toggleAttribute('data-quarters', target === 'quarters')
    zoomOut.hidden = !inside
    mapKey.ariaKeyShortcuts = inside ? null : 'Escape'
    mapKey.title = inside ? 'Close map' : 'Close map (Esc)'
    sound(inside ? 'ui-step' : 'ui-close')
    map.focus({ preventScroll: true })
    wheel.hold()
  }

  function center(x: number, y: number) {
    field.style.setProperty('--focus-x', field.offsetWidth / 2 - x + 'px')
    field.style.setProperty('--focus-y', field.offsetHeight / 2 - y + 'px')
  }

  // A room is always available and leaves the selected experiment undisturbed.
  function showQuarters() {
    center(quarters.offsetLeft, quarters.offsetTop)
    delete readout.dataset.cuts
    delete panel.dataset.status
    panel.ariaCurrent = null
    panel.setAttribute('aria-label', 'Quarters')
    confirm.hidden = true
    actions.hidden = false
    restart.hidden = true
    play.textContent = 'Enter'
    play.removeAttribute('data-hazard')
    play.onclick = visitQuarters
    zoom('quarters')
  }
  quarters.onclick = showQuarters
  get('quarters-shortcut').onclick = showQuarters

  // Keep the entire circuit in the same coordinate system. The selected slab
  // stays on its lead while the field moves under the fixed inspection controls.
  function focus(direction?: -1 | 1) {
    const slab = field.querySelector<HTMLElement>('.eu-sm-slab[aria-pressed=true]')!
    readout.dataset.cuts = slab.dataset.cuts!
    center(parseFloat(slab.style.left), parseFloat(slab.style.top))
    if (!direction) return
    sound('ui-step')
    readout.getAnimations().forEach((a) => a.cancel())
    const edge = direction > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)'
    readout.animate([{ clipPath: edge }, { clipPath: 'inset(0)' }], {
      duration: 145,
      delay: 207,
      fill: 'backwards',
      easing: 'steps(8)',
    })
  }

  function show(entry: Entry, group: Entry[], direction?: -1 | 1) {
    const index = group.indexOf(entry)
    const state = stateOf(entry)
    const attempt = campaign.states[entry.id]
    const unfinished = attempt?.solved === false
    const best = campaign.best[entry.id]
    const required = missing(entry)
    focus(direction)
    panel.dataset.status = state
    panel.ariaCurrent = entry === active ? 'location' : null
    panel.setAttribute('aria-label', entry.id + ' · ' + entry.title)
    updateArrows(group.length)
    get('id').textContent = entry.id
    get('title').textContent = entry.title
    get('status').textContent = state
    get('status-jp').textContent = statusJP[state]
    matrix.show(entry)
    lamps.replaceChildren(
      ...group.map((e, i) => {
        const lamp = element('button', e.id, 'eu-cd-lamp')
        lamp.setAttribute('aria-label', e.id + ' ' + e.title)
        lamp.setAttribute('aria-pressed', String(entry === e))
        if (e === active) lamp.ariaCurrent = 'location'
        lamp.onclick = () => step(i - index)
        lamp.dataset.status = stateOf(e)
        lamp.append(element('i', null, 'eu-cd-lamp-bar'))
        return lamp
      }),
    )
    stats.replaceChildren()
    if (isExperiment(entry))
      stats.append(
        runStat('Attempt', unfinished ? attempt.runs : undefined),
        ' - ',
        runStat('Best', best),
      )
    get('detail').textContent = entry.restriction ?? ''
    gates.replaceChildren(
      ...required.map((id) => {
        const target = byId.get(id)!
        const gate = element('button', id)
        gate.onclick = () => {
          // Following a prerequisite replaces the focused button.
          locate(target)
          map.focus({ preventScroll: true })
        }
        return gate
      }),
    )
    confirm.hidden = true
    actions.hidden = required.length > 0
    const restartOnly = !unfinished && best != null
    play.textContent = unfinished ? 'Continue' : restartOnly ? 'Restart' : 'Enter'
    play.toggleAttribute('data-hazard', restartOnly)
    play.onclick = () => launch(entry, !unfinished)
    restart.hidden = !unfinished
    restart.onclick = () => {
      const work =
        unfinished &&
        (attempt.runs ||
          attempt.steps.length ||
          attempt.draft ||
          attempt.model ||
          Object.values(attempt.staged ?? {}).some((items) => items.length))
      if (!work) return launch(entry, true)
      actions.hidden = true
      confirm.hidden = false
      get('cancel').focus({ preventScroll: true })
    }
    get('discard').onclick = () => launch(entry, true)
    if (panel.hidden || map.hasAttribute('data-quarters')) zoom('experiment')
  }

  map.onwheel = (e) => {
    if (e.ctrlKey || e.metaKey || !confirm.hidden) return
    e.preventDefault()
    const direction = wheel.step(e)
    if (direction) step(direction)
  }
  zoomOut.onclick = () => dismiss()
  map.onclick = (e) => {
    if (e.target === map || e.target === panel) dismiss()
  }
  function dismiss(target: 'back' | 'overview' = 'back') {
    if (panel.hidden) return false
    if (!cancel() || target === 'overview') zoom(null)
    return true
  }
  return {
    show,
    dismiss,
    dispose: matrix.clear,
    activate() {
      if (!actions.hidden) play.click()
    },
    get visible() {
      return !panel.hidden
    },
    get canStep() {
      return confirm.hidden && !map.hasAttribute('data-quarters')
    },
  }
}
