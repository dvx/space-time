import { campaign, gate, persist, unlocks } from './campaign'
import type { Outcome } from '../boom/boom'
import { laws, reactions } from './chapter'
import { levels, mainCount, nextLabel } from './levels'
import { illustrations } from './guide'
import type { makePalette } from '../ui/palette'
import { $, element, type DialogAction } from '../ui/dom'
import { tutorialMarkup } from '../tutorial'

const entries = levels.flatMap((level, index) => {
  const item = level.unlock ? laws[level.unlock] : reactions[level.id]
  return item ? [{ level, index, item }] : []
})
const discovered = ({ level, item }: (typeof entries)[number]) =>
  level.unlock
    ? unlocks.has(level.unlock)
    : campaign.best[level.id] != null || !!(item.rule && campaign.reactions?.[item.rule])

// Record only an extracted reaction, even when the player found it in another
// assignment. Stars remain tied to completing the experiment that earns them.
export function rememberReaction({ node }: Outcome) {
  if (!node) return
  const entry = entries.find(({ item }) => item.rule === node.rule)
  if (!entry || discovered(entry)) return
  ;(campaign.reactions ??= {})[node.rule] = true
  persist()
}

export const discoveryCount = () =>
  entries.filter(discovered).length + ' of ' + entries.length + ' discoveries'

export function pendingDiscovery(index: number) {
  const entry = entries.find((item) => item.index === index)
  if (entry && !discovered(entry)) return entry.level.unlock || entry.level.id
}

interface Discoveries {
  current(): {
    index: number
    browsing: boolean
    palette: ReturnType<typeof makePalette>
    inspecting: boolean
  }
  modal(title: string): HTMLElement
  action: DialogAction
  selectLevel(index: number): void
}

export function discoveries({ current, modal, action, selectLevel }: Discoveries) {
  const dialog = $('dialog')
  function showLevels() {
    const { index, browsing } = current()
    const body = modal('Experiments')
    const done = levels.slice(0, mainCount).filter((l) => campaign.best[l.id] != null).length
    body.append(
      element('div', done + ' of ' + mainCount + ' complete   ·   ' + discoveryCount(), 'count'),
    )
    levels.forEach((l, i) => {
      const newChapter = l.chapter !== levels[i - 1]?.chapter
      if (newChapter)
        body.append(
          element('h3', 'Chapter ' + l.chapter + ' · ' + l.chapterTitle, 'chapterHeading'),
        )
      if (
        l.section &&
        l.section !== l.chapterTitle &&
        (newChapter || l.section !== levels[i - 1]?.section)
      )
        body.append(element('h3', l.section, 'act'))
      const row = element('button', null, 'level' + (i === index ? ' active' : ''))
      const locked = gate(i)
      const score = campaign.best[l.id]
      const progress = campaign.states[l.id]
      if (score != null) row.dataset.complete = 'true'
      let detail = ''
      if (locked != null)
        detail =
          i >= mainCount
            ? 'Complete ' + levels[0].id + '–' + levels[mainCount - 1].id
            : 'Complete ' + levels[locked].title
      else if (score != null) detail = 'Complete'
      else if (i === index) detail = 'Current'
      else if (progress && (progress.steps.length || progress.dialogue?.length || progress.model))
        detail = 'In progress'
      else if (pendingDiscovery(i)) detail = l.unlock ? 'New law' : 'New discovery'
      row.append(
        element('span', l.id.split('.')[1]),
        element('span', l.title, 'levelName'),
        element('small', detail),
      )
      row.disabled = locked != null
      if (i === index) row.setAttribute('aria-current', 'step')
      row.onclick = () => {
        if (i === index && !browsing) dialog.close()
        else selectLevel(i)
      }
      body.append(row)
    })
  }
  function nextLevel() {
    const { index } = current()
    if (index >= mainCount - 1) return showLevels()
    selectLevel(index + 1)
  }
  const { diagram } = illustrations((f) => current().palette.icon(f))
  function showBook() {
    const { inspecting } = current()
    const body = modal('Discoveries')
    body.append(element('div', discoveryCount(), 'count'))
    let heading = ''
    for (const entry of entries) {
      const { level, index, item } = entry
      const id = level.unlock
      const found = discovered(entry)
      const law = id && laws[id]
      const group = law ? 'Laws' : 'Reactions'
      if (group !== heading) {
        body.append(element('h3', group, 'act'))
        heading = group
      }
      const row = element('button', null, 'level lawRow')
      if (found) row.dataset.complete = 'true'
      row.append(
        element('span', level.id),
        element('span', item.name, 'levelName'),
        element('small', found ? 'View' : 'Open experiment'),
      )
      row.disabled = !found && (inspecting || gate(index) !== null)
      row.onclick = () => (found ? showLaw(id || level.id) : selectLevel(index))
      body.append(row)
    }
  }
  function showLaw(id: string, earned = false) {
    const { index, palette } = current()
    const d = laws[id] || reactions[id]
    const theorem = !!laws[id]
    const body = modal(earned ? (theorem ? 'New law discovered' : 'New discovery') : 'Discoveries')
    const shape = d.pattern.find((key) => key.length > 1 && key !== 'or') ?? d.pattern[0]
    const banner = element('div', null, theorem ? 'lawBanner theorem' : 'lawBanner')
    const name = element('div')
    name.append(
      element('div', theorem ? 'Law' : 'Reaction', 'lawSub'),
      element('h3', d.name, 'lawName'),
    )
    banner.append(palette.icon(shape), name)
    const panel = element('div', null, 'lawText')
    body.append(banner, panel)
    panel.append(tutorialMarkup(d.discovery))
    if (d.pattern.length > 1) diagram(panel, d.pattern, true)
    panel.append(tutorialMarkup(d.use))
    if (earned) {
      action(nextLabel(index), nextLevel, index >= mainCount - 1 ? 'neutral' : 'commit')
      return
    }
    const back = element('button', 'All discoveries')
    back.onclick = showBook
    $('modalActions').prepend(back)
  }
  return { showLevels, showBook, showLaw, nextLevel, diagram }
}
