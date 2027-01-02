import '@ui-sdk/web/radio'
import { setBallast, sound } from '@audio/playback'
import { activeChapters, byId, levels, route, type Entry, type Kind } from '../../campaign/levels'
import {
  campaign,
  completed,
  completeLevel,
  currentMain,
  resumeEntry,
} from '../../campaign/progress'
import { recordings, type Recording } from '../../cinematic'
import { $, element } from '../dom'
import { createInspection } from './inspection'
import { createOrbit } from './orbit'
import { createPlanet } from './planet'
import { bootConsole, createTransition } from './transition'
import { available, drawCircuit, slabSize, trackName } from './circuit'
import { createConsole } from './console'
// import { mountBeacon } from './beacon'
import template from './station.html?raw'
import './station.css'

const pad = (n: number) => String(n).padStart(2, '0')
const done = (e: Entry) => completed(e.id)
const branches = activeChapters.map((chapter, i) => {
  const all = levels.filter((e) => e.chapter === i)
  const get = (kind: Kind) => {
    const rows = all.filter((e) => e.kind === kind)
    if (kind === 'required') return rows
    // Keep side assignments beside their prerequisite so their wires don't cross the hub.
    const anchor = (e: Entry) => rows.find((other) => e.requires.includes(other.id)) ?? e
    return rows.sort((a, b) => anchor(a).index - anchor(b).index)
  }
  return {
    name: chapter.title,
    required: get('required'),
    practice: get('practice'),
    challenge: get('challenge'),
  }
})

interface MapContext {
  active?: Entry
  inQuarters: boolean
  orientation?(beat: 'map_opened' | 'synth_selected', done: () => void): void
  enter(entry: Entry, restart: boolean): void
  visitQuarters(): void
  replay(recording: Recording, done: () => void): void
}

interface MapPosition {
  entry: Entry
  view: 'overview' | 'highlight' | 'experiment' | 'quarters'
}

// Track counts cover the whole campaign, independent of the sector being inspected.
function populateProgress(panel: HTMLElement) {
  const counts = panel.querySelector('.map-counts')!
  for (const kind of ['required', 'practice', 'challenge'] as const) {
    const entries = levels.filter((e) => e.kind === kind)
    const n = entries.filter(done).length
    const row = element('div', trackName[kind])
    const meter = element('span', null, 'map-meter')
    const fill = element('span')
    fill.style.width = (entries.length ? (100 * n) / entries.length : 0) + '%'
    meter.append(fill)
    row.append(meter, element('span', `${pad(n)} / ${pad(entries.length)}`))
    counts.append(row)
  }
}

function populateArchive(archive: HTMLElement, replay: (recording: Recording) => void) {
  for (const recording of Object.values(recordings)) {
    const button = element('button', recording.title)
    button.type = 'button'
    button.ariaLabel = 'Replay ' + recording.title
    button.onclick = () => replay(recording)
    archive.append(button)
  }
  while (archive.childElementCount < 3) {
    const placeholder = element('span', 'Classified')
    placeholder.setAttribute('aria-hidden', 'true')
    archive.append(placeholder)
  }
}

export function showMap(context: MapContext, restore?: MapPosition) {
  const { active, enter, visitQuarters, inQuarters } = context
  const dialog = $('mapDialog')
  const panel = $('mapPanel')
  if (!panel.hidden) return
  // Opening the Transponder finishes this attempt, even on a replay with a prior best.
  const assignment = active ?? resumeEntry()
  if (assignment?.lesson === 'map' && campaign.states[assignment.id]?.solved === false)
    completeLevel(assignment.index)
  const here = inQuarters ? undefined : active
  const objective = currentMain()
  const assignments = { here, objective }
  // On a replay Fuller still directs the player to The Synth, even if Main has moved on.
  const synth = context.orientation && route.find((entry) => entry.lesson === 'place')
  const initial = here ?? synth ?? objective ?? byId.get(campaign.selected ?? '') ?? route[0]
  panel.innerHTML = template
  const map = panel.querySelector<HTMLElement>('.base-map')!
  map.style.setProperty('--slab-w', slabSize.w + 'px')
  map.style.setProperty('--slab-h', slabSize.h + 'px')
  map.style.setProperty('--slab-cut', slabSize.cut + 'px')
  const get = <E extends HTMLElement = HTMLElement>(key: string) =>
    map.querySelector<E>('.map-' + key)!
  const btn = (key: string) => get<HTMLButtonElement>(key)
  const field = get('field')
  const frame = get('frame')
  function focusMap() {
    if (dialog.open) map.focus({ preventScroll: true })
  }
  populateProgress(get('progress'))
  if (objective) {
    get('route').textContent = `第${pad(objective.chapter)}区画`
    get('destination').textContent = `${objective.id}  ${objective.title}`
    get('next-assignment').hidden = false
    btn('dispatch').onclick = () => {
      inspect(objective)
      focusMap()
    }
  } else get('route-complete').hidden = false
  if (inQuarters) btn('quarters').setAttribute('aria-current', 'location')
  const consolePanel = get('console')
  const events = new AbortController()
  const { signal } = events
  const terminal = createConsole(consolePanel, signal, seek)

  const insignia = btn('insignia')
  insignia.onclick = (event) => {
    insignia.animate([{ color: 'var(--pressed)' }, {}], {
      duration: 160,
      easing: 'ease-out',
    })
    terminal.fact()
    if (event.detail) map.focus({ preventScroll: true })
  }
  btn('close').onclick = () => dialog.api.close()
  // Keep the deck on the loaded puzzle, including replays and side trips.
  if (here || inQuarters) {
    get('assignment').hidden = false
    get('number').textContent = here?.id ?? '-.--'
    get('name').textContent = here?.title ?? 'Quarters'
  }
  // if (objective) mountBeacon(map, objective, inspect)

  // A panel opened from the rail returns keyboard navigation to this map.
  for (const popup of [$('mixer'), document.querySelector('ui-alert-dialog')]) {
    popup?.addEventListener(
      'openchangecomplete',
      () => {
        if (!popup.open && dialog.open) map.focus({ preventScroll: true })
      },
      { signal },
    )
  }

  const scale = () =>
    frame.style.setProperty('--map-scale', String(Math.min(innerWidth / 1920, innerHeight / 1080)))
  scale()
  window.addEventListener('resize', scale, { signal })
  const planet = createPlanet(field)
  const orbit = createOrbit(
    field,
    branches.map((b, index) => ({
      name: b.name,
      here: here?.chapter === index,
      complete: b.required.every(done),
      current: objective?.chapter === index,
      locked: !available(b.required[0]),
    })),
    (index) => {
      const branch = branches[index]
      const group = branch[selection.kind]
      go(preferred(group.length ? group : branch.required))
    },
  )
  let transition: ReturnType<typeof createTransition> | undefined
  let selection: Entry
  let highlight: (e?: Entry) => void
  let group: Entry[] = []
  const inspection = createInspection(
    map,
    assignments,
    step,
    inspect,
    open,
    () => leave(inQuarters ? undefined : visitQuarters),
    () => {
      selection = preferred(group)
      highlight()
    },
  )
  const tracks = map.querySelector('ui-radio-group')!
  const options = [...tracks.querySelectorAll('ui-radio')]
  tracks.addEventListener('valuechange', ({ detail }) => {
    go(preferred(branches[selection.chapter][detail.value as Kind]))
  })
  function preferred(rows: Entry[]) {
    if (rows.includes(initial)) return initial
    return rows.find((e) => !done(e) && available(e)) ?? rows.find(available) ?? rows[0]
  }
  function select(entry: Entry) {
    selection = entry
    highlight(entry)
  }
  function inspect(entry: Entry, direction?: -1 | 1) {
    // Shortcuts and prerequisite links can point outside the visible track.
    if (!group.includes(entry)) go(entry)
    select(entry)
    inspection.show(entry, group, direction)
    if (entry === synth) context.orientation?.('synth_selected', focusMap)
  }
  function seek() {
    if (dialog.open && !document.hidden) sound('drive-seek', undefined, 0.86 + Math.random() * 0.22)
  }
  function go(entry: Entry) {
    if (group.includes(entry)) {
      selection = entry
      highlight()
      return
    }
    const { kind, chapter } = entry
    const branch = branches[chapter]
    group = branch[kind]
    orbit.select(chapter)
    for (const option of options) {
      const rows = branch[option.value as Kind]
      option.disabled = !rows.length
      option.title = `${option.textContent} · ${pad(rows.filter(done).length)} / ${pad(rows.length)}`
    }
    tracks.value = kind
    const reveal = terminal.load(group)
    highlight = drawCircuit(get('circuit'), group, inspect, assignments, reveal)
    if (selection && !inspection.visible) {
      transition ??= createTransition(get('effects'), get<HTMLCanvasElement>('planet'))
      transition.play()
    }
    selection = entry
    highlight()
  }
  function step(direction: number) {
    if (!inspection.canStep || group.length < 2 || direction === 0) return
    let index = group.indexOf(selection) + direction
    index = (index + group.length) % group.length
    const next = group[index]
    if (!next) return
    if (inspection.visible) inspect(next, direction > 0 ? 1 : -1)
    else select(next)
    map.focus({ preventScroll: true })
  }
  let launch: (() => void) | undefined
  function leave(next?: () => void) {
    if (!dialog.open) return
    if (next) map.dataset.launching = ''
    launch = next
    dialog.api.close()
  }
  function open(e: Entry, restart: boolean) {
    if (!dialog.open || !available(e)) return
    leave(e !== active || restart ? () => enter(e, restart) : undefined)
  }
  populateArchive(get('recordings'), (recording) => {
    const position: MapPosition = {
      entry: selection,
      view:
        inspection.target ??
        (field.querySelector('.eu-sm-slab[aria-pressed="true"]') ? 'highlight' : 'overview'),
    }
    leave(() => context.replay(recording, () => showMap(context, position)))
  })
  consolePanel.addEventListener(
    'animationstart',
    (event) => {
      if (event.target !== consolePanel || event.animationName !== 'map-write' || !dialog.open)
        return
      if (!document.hidden) sound('station-neon')
      setBallast(true)
    },
    { signal },
  )
  dialog.addEventListener(
    'openchange',
    (e) => {
      const { value, reason } = e.detail
      if (value) return
      if ((reason === 'escape-key' || reason === 'back') && inspection.dismiss())
        return e.preventDefault()
      terminal.shutdown()
      setBallast(false)
      // Erase only what was revealed. A quick Escape can interrupt even the
      // assembly of the ring, before the console starts writing.
      const written = getComputedStyle(consolePanel).getPropertyValue('--map-sweep')
      frame.style.setProperty('--written-fraction', written)
      if (written === '0') {
        for (const animation of map.getAnimations({ subtree: true })) {
          const effect = animation.effect
          if (!(effect instanceof KeyframeEffect) || effect.pseudoElement) continue
          const { localTime, delay = 0, progress } = effect.getComputedTiming()
          if (progress === 0 && Number(localTime) < delay) {
            animation.commitStyles()
            animation.cancel()
          }
        }
      }
      sound('station-off')
    },
    { signal },
  )
  dialog.addEventListener(
    'keydown',
    (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || !dialog.open) return
      // Map arrows take precedence over radio navigation even after clicking a track.
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        if (!e.repeat) step(e.key === 'ArrowRight' ? 1 : -1)
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault()
        if (inspection.visible) return
        const enabled = options.filter((option) => !option.disabled)
        const i = enabled.findIndex((option) => option.value === tracks.value)
        const next = (i + (e.key === 'ArrowUp' ? -1 : 1) + enabled.length) % enabled.length
        tracks.api.setValue(enabled[next].value!)
        map.focus({ preventScroll: true })
      } else if (e.key === 'Enter' && !e.repeat) {
        if (e.target !== map && !tracks.contains(e.target as Node)) return
        e.preventDefault()
        if (inspection.visible) inspection.activate()
        else inspect(selection)
      }
    },
    { capture: true, signal },
  )
  dialog.addEventListener(
    'openchangecomplete',
    (event) => {
      if (event.detail.value) return
      events.abort()
      setBallast(false)
      inspection.dispose()
      transition?.dispose()
      orbit.dispose()
      planet()
      panel.replaceChildren()
      // Enter before the shell handles a return to the title. It may reload the page.
      if (launch) launch()
      // Closing the completed lesson returns to the room without its old assignment hint.
      else if (inQuarters && active?.lesson === 'map') visitQuarters()
    },
    { signal, capture: true },
  )
  go(restore?.entry ?? preferred(branches[initial.chapter][initial.kind]))
  dialog.open = true
  if (restore?.view === 'quarters') inspection.showQuarters()
  if (restore?.view === 'experiment') inspect(restore.entry)
  if (restore?.view === 'highlight') select(restore.entry)
  void bootConsole(consolePanel, get('screen'), signal)
  sound('station-on')
  for (const badge of map.querySelectorAll('.orbit-badge'))
    badge.addEventListener('animationstart', seek, { once: true })
  focusMap()
  if (!restore) context.orientation?.('map_opened', focusMap)
}
