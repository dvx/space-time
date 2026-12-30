import { sound } from '@audio/playback'
import { activeChapters, byId, levels, route, type Entry, type Kind } from '../../campaign/levels'
import { campaign, completed, currentMain, resumeEntry } from '../../campaign/progress'
import { createInspection } from './inspection'
import { $, element } from '../dom'
import { mountFirmware } from './telemetry'
import { createOrbit } from './orbit'
import { createPlanet } from './planet'
import { createTransition } from './transition'
import { available, drawCircuit, pageSize, slabSize } from './circuit'
import template from './station.html?raw'
import './station.css'

const modes = [
  { kind: 'required', name: 'Main' },
  { kind: 'practice', name: 'Research' },
  { kind: 'challenge', name: 'Challenge' },
] as const
const pad = (n: number) => String(n).padStart(2, '0')
const done = (e: Entry) => completed(e.id)
const branches = activeChapters.map((chapter, i) => {
  const all = levels.filter((e) => e.chapter === i)
  const get = (kind: Kind) => all.filter((e) => e.kind === kind)
  return {
    name: chapter.title,
    required: get('required'),
    practice: get('practice'),
    challenge: get('challenge'),
  }
})

export function showMap(active: Entry | undefined, enter: (e: Entry, restart: boolean) => void) {
  const dialog = $('dialog')
  const main = currentMain()
  const initial = active ?? resumeEntry() ?? byId.get(campaign.selected ?? '') ?? route[0]
  $('modalTitle').textContent = 'Experiments'
  $('modalBody').innerHTML = template
  const map = dialog.querySelector<HTMLElement>('.base-map')!
  map.style.setProperty('--slab-w', slabSize.w + 'px')
  map.style.setProperty('--slab-h', slabSize.h + 'px')
  map.style.setProperty('--slab-cut', slabSize.cut + 'px')
  const get = <E extends HTMLElement = HTMLElement>(key: string) =>
    map.querySelector<E>('.map-' + key)!
  const btn = (key: string) => get<HTMLButtonElement>(key)
  const field = get('field')
  const events = new AbortController()
  const { signal } = events
  const scale = () =>
    get('frame').style.setProperty(
      '--map-scale',
      String(Math.min(innerWidth / 1920, innerHeight / 1080)),
    )
  scale()
  window.addEventListener('resize', scale, { signal })
  const planet = createPlanet(field)
  const orbit = createOrbit(
    field,
    branches.map((b, index) => ({
      name: b.name,
      here: active?.chapter === index,
      complete: b.required.every(done),
      current: main !== undefined && b.required.includes(main),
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
  let highlight: (e: Entry) => void
  let page = 0
  let group: Entry[] = []
  let closing = false
  const inspection = createInspection(
    map,
    step,
    (entry) => {
      go(entry)
      inspection.dismiss()
    },
    open,
  )
  const pager = get('pages')
  const [back, forward] = pager.querySelectorAll('button')
  const trackButtons = modes.map(({ kind, name }) => {
    const b = element('button', name, 'eu-seg-item')
    b.setAttribute('role', 'radio')
    b.onclick = () => go(preferred(branches[selection.chapter][kind]))
    get('modes').append(b)
    return b
  })
  function preferred(rows: Entry[]) {
    return rows.includes(initial)
      ? initial
      : (rows.find((e) => !done(e) && available(e)) ?? rows.find(available) ?? rows[0])
  }
  function select(entry: Entry) {
    selection = entry
    highlight(entry)
  }
  function inspect(entry: Entry, direction?: -1 | 1) {
    select(entry)
    inspection.show(entry, group, direction)
  }
  function seek() {
    if (!closing) sound('drive-seek', undefined, 0.86 + Math.random() * 0.22)
  }
  function seekOnReveal(selector: string) {
    for (const item of map.querySelectorAll(selector))
      item.addEventListener('animationstart', seek, { once: true })
  }
  function go(entry: Entry) {
    if (selection === entry || closing) return
    const { kind, chapter } = entry
    const branch = branches[chapter]
    group = branch[kind]
    page = Math.floor(group.indexOf(entry) / pageSize)
    const end = Math.ceil(group.length / pageSize)
    orbit.select(chapter)
    for (const [i, mode] of modes.entries()) {
      const b = trackButtons[i],
        rows = branch[mode.kind]
      b.disabled = !rows.length
      b.setAttribute('aria-checked', String(kind === mode.kind))
      b.title = mode.name + ' · ' + pad(rows.filter(done).length) + ' / ' + pad(rows.length)
    }
    pager.hidden = end === 1
    back.disabled = page === 0
    forward.disabled = page === end - 1
    pager.querySelector('span')!.textContent = pad(page + 1) + ' / ' + pad(end)
    highlight = drawCircuit(
      get('circuit'),
      group.slice(page * pageSize, (page + 1) * pageSize),
      inspect,
      active,
    )
    if (selection && !inspection.visible) {
      transition ??= createTransition(get('effects'), get<HTMLCanvasElement>('planet'))
      transition.play()
      seekOnReveal('.eu-sm-slab')
    }
    select(entry)
  }
  function step(direction: number) {
    if (inspection.confirming || group.length < 2 || direction === 0) return
    let index = group.indexOf(selection) + direction
    if (inspection.visible) index = (index + group.length) % group.length
    const next = group[index]
    if (!next) return
    if (Math.floor(index / pageSize) !== page) go(next)
    if (inspection.visible) inspect(next, direction > 0 ? 1 : -1)
    else if (selection !== next) select(next)
    map.focus({ preventScroll: true })
  }
  back.onclick = () => go(group[(page - 1) * pageSize])
  forward.onclick = () => go(group[(page + 1) * pageSize])
  function open(e: Entry, restart: boolean) {
    if (closing || !available(e)) return
    if (e === active && !restart) return close()
    close(() => enter(e, restart))
  }
  function close(launch?: () => void) {
    if (closing) return
    closing = true
    sound('station-off')
    const duration = 231 // First 42% of the Synth drawer's 550 ms close.
    shutdownFirmware(duration)
    // Keep the previous screen covered until the next experiment takes over.
    const fade = launch
      ? { filter: ['brightness(1)', 'brightness(0)'] }
      : { opacity: [getComputedStyle(map).opacity, '0'] }
    map.animate(fade, { duration, easing: 'ease-in', fill: 'forwards' }).onfinish =
      launch ?? (() => dialog.close())
  }
  function backOut() {
    if (!inspection.dismiss()) close()
  }
  btn('return').onclick = backOut
  dialog.addEventListener(
    'cancel',
    (e) => {
      e.preventDefault()
      backOut()
    },
    { signal },
  )
  dialog.addEventListener(
    'keydown',
    (e) => {
      e.stopPropagation()
      if (e.altKey || e.ctrlKey || e.metaKey || closing) return
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        if (!e.repeat) step(e.key === 'ArrowRight' ? 1 : -1)
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault()
        if (inspection.visible) return
        const tracks = trackButtons.filter((b) => !b.disabled)
        const i = tracks.findIndex((b) => b.getAttribute('aria-checked') === 'true')
        tracks[(i + (e.key === 'ArrowUp' ? -1 : 1) + tracks.length) % tracks.length].click()
        map.focus({ preventScroll: true })
      } else if (e.key === 'Enter' && e.target === map && !e.repeat) {
        e.preventDefault()
        if (inspection.visible) inspection.activate()
        else inspect(selection)
      }
    },
    { signal },
  )
  dialog.addEventListener(
    'close',
    () => {
      // A previous modal can queue its close before this one takes its place.
      if (dialog.open && map.isConnected) return
      events.abort()
      inspection.dispose()
      transition?.dispose()
      orbit.dispose()
      planet()
      map.remove()
    },
    { signal },
  )
  go(initial)
  if (!dialog.open) dialog.showModal()
  const shutdownFirmware = mountFirmware(get('firmware'))
  sound('station-on')
  seekOnReveal('.orbit-badge')
  map.focus({ preventScroll: true })
}
