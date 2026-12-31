import {
  discovered,
  discoveryEntries,
  missing,
  nextAction,
} from '../campaign/progress'
import type { Entry, Level } from '../campaign/levels'
import { showMap } from './map'
import { discoveryDetails, illustrations } from './guide'
import type { makePalette } from './palette'
import { $, element } from './dom'
import type { Panels } from './panels'
import { lawName, storyMarkup } from '../story'

const discoveryCount = () =>
  discoveryEntries.filter(discovered).length + ' of ' + discoveryEntries.length + ' discoveries'

interface Discoveries {
  current(): {
    level?: Level
    assignment?: Entry
    inQuarters: boolean
    palette: ReturnType<typeof makePalette>
    inspecting: boolean
  }
  modal(title: string): HTMLElement
  action: Panels['action']
  selectLevel(index: number, restart?: boolean): void
  visitQuarters(): void
}

export function discoveries({ current, modal, action, selectLevel, visitQuarters }: Discoveries) {
  function showLevels() {
    const { assignment, inQuarters } = current()
    showMap(assignment, (entry, restart) => selectLevel(entry.index, restart), visitQuarters, inQuarters)
  }
  function nextLevel() {
    const next = nextAction(current().level).target
    if (next) selectLevel(next.index)
    else showLevels()
  }
  const { diagram } = illustrations((f) => current().palette.icon(f))
  function showBook() {
    const { inspecting } = current()
    const body = modal('Discoveries')
    body.append(element('div', discoveryCount(), 'count'))
    let heading = ''
    for (const entry of discoveryEntries) {
      const { level, reward } = entry
      const found = discovered(entry)
      const group = level.unlock ? 'Laws' : 'Reactions'
      if (group !== heading) {
        body.append(element('h3', group, 'act'))
        heading = group
      }
      const row = element('button', null, 'level')
      const required = missing(level)
      if (found) row.dataset.complete = 'true'
      row.append(
        element('span', level.id),
        element('span', lawName(reward), 'levelName'),
        element(
          'small',
          found ? 'View' : required.length ? 'Requires ' + required.join(', ') : 'Open experiment',
        ),
      )
      row.disabled = !found && (inspecting || required.length > 0)
      row.onclick = () => (found ? showLaw(level.id) : selectLevel(level.index))
      body.append(row)
    }
  }
  function showLaw(id: string, earned = false) {
    const { level, palette } = current()
    const entry = discoveryEntries.find(({ level }) => level.id === id)!
    const d = discoveryDetails(entry)
    const theorem = !!entry.level.unlock
    const body = modal(earned ? (theorem ? 'New law discovered' : 'New discovery') : 'Discoveries')
    const shape = d.pattern.find((key) => key.length > 1 && key !== 'or') ?? d.pattern[0]
    const banner = element('div', null, theorem ? 'lawBanner theorem' : 'lawBanner')
    const name = element('div')
    name.append(
      element('div', theorem ? 'Law' : 'Reaction', 'lawSub'),
      element('h3', d.name, 'lawName'),
    )
    banner.append(palette.icon(shape), name)
    const panel = element('div')
    body.append(banner, panel)
    panel.append(storyMarkup(d.discovery))
    if (d.pattern.length > 1) diagram(panel, d.pattern, true)
    panel.append(storyMarkup(d.use))
    if (earned) {
      const next = nextAction(level)
      action(next.label, nextLevel, next.target ? 'nominal' : 'primary')
      return
    }
    const back = element('button', 'All discoveries', 'eu-btn')
    back.dataset.variant = 'primary'
    back.onclick = showBook
    $('modalActions').prepend(back)
  }
  return { showLevels, showBook, showLaw, nextLevel, diagram }
}
