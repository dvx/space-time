import {
  campaign,
  completed,
  currentMain,
  missing,
  nextLabel,
  persist,
  resumeEntry,
} from './campaign'
import { chapters } from './chapters'
import type { Outcome } from '../boom/boom'
import { laws, reactions } from './chapter'
import { byId, levels, route, type Entry } from './levels'
import { illustrations } from './guide'
import type { makePalette } from '../ui/palette'
import { $, element, type DialogAction } from '../ui/dom'
import { storyMarkup } from '../story'

// The combined development picker includes both Echo lessons. Discoveries
// keeps one entry per star, regardless of which lesson earned it.
const entries = levels.flatMap((level, index) => {
  const item = level.unlock ? laws[level.unlock] : reactions[level.id]
  if (!item) return []
  const sources = level.unlock ? levels.filter((l) => l.unlock === level.unlock) : [level]
  return sources[0] === level ? [{ level, index, item, sources }] : []
})
const discovered = ({ sources, item }: (typeof entries)[number]) =>
  sources.some((l) => completed(l.id)) || !!(item.rule && campaign.reactions?.[item.rule])

// Record only an extracted reaction, even when the player found it in another
// assignment. Stars remain tied to completing the experiment that earns them.
export function rememberReaction({ node, theorem }: Outcome) {
  if (!node || theorem) return
  const entry = entries.find(({ item }) => item.rule === node.rule)
  if (!entry || discovered(entry)) return
  ;(campaign.reactions ??= {})[node.rule] = true
  persist()
}

export const discoveryCount = () =>
  entries.filter(discovered).length + ' of ' + entries.length + ' discoveries'

export function pendingDiscovery(index: number) {
  const entry = entries.find(({ sources }) => sources.includes(levels[index]))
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
  selectLevel(index: number, restart?: boolean): void
}

export function discoveries({ current, modal, action, selectLevel }: Discoveries) {
  const dialog = $('dialog')
  function showLevels() {
    const { index, browsing } = current()
    const body = modal('Experiments')
    const main = currentMain()
    const active = browsing ? (resumeEntry() ?? byId.get(campaign.selected ?? '')) : levels[index]
    const picker = element('div', null, 'routePicker')
    const nav = element('nav', null, 'routeChapters')
    nav.setAttribute('aria-label', 'Chapters')
    const list = element('section', null, 'routeExperiments')
    const summary = element('div', null, 'routeSummary')
    const done = route.filter((l) => completed(l.id)).length
    summary.append(
      element('span', done + ' / ' + route.length + ' required'),
      element('span', discoveryCount()),
    )
    body.append(summary, picker)
    picker.append(nav, list)

    const canReplay = (id: string) => campaign.states[id]?.solved ?? completed(id)

    function open(entry: Entry) {
      const replay = canReplay(entry.id)
      if (!browsing && entry.index === index && !replay) dialog.close()
      else selectLevel(entry.index, replay)
    }

    function row(entry: Entry) {
      const { id } = entry
      const button = element('button', null, 'level experimentRow')
      const required = missing(entry)
      const state = campaign.states[id]
      const best = campaign.best[id]
      const score =
        best != null && !entry.workshop ? ' · ' + best + (best === 1 ? ' run' : ' runs') : ''
      let detail = 'Start'
      if (required.length) detail = 'Requires ' + required.join(', ')
      else if (canReplay(id)) detail = 'Replay' + score
      else if (entry === active && !browsing) detail = 'Current' + score
      else if (state) detail = best != null ? 'Resume replay' + score : 'Resume'
      else if (entry === main) detail = 'Up next'
      button.disabled = !!required.length
      if (completed(id)) button.dataset.complete = 'true'
      if (entry === main || (entry === active && !canReplay(id))) {
        button.classList.add('active')
        if (entry === active) button.setAttribute('aria-current', 'step')
      }
      button.append(
        element('span', id),
        element('span', entry.title, 'levelName'),
        element('small', detail),
      )
      if (entry.restriction) button.append(element('span', entry.restriction, 'restriction'))
      button.onclick = () => open(entry)
      return button
    }

    function showChapter(chapter: number) {
      Array.from(nav.children).forEach((item, i) =>
        item.setAttribute('aria-pressed', String(i === chapter)),
      )
      list.replaceChildren()
      const entries = levels.filter((l) => l.chapter === chapter)
      for (const kind of ['required', 'practice', 'challenge'] as const) {
        const group = entries.filter((l) => l.kind === kind)
        if (!group.length) continue
        const heading = { required: 'Required', practice: 'Practice', challenge: 'Challenges' }[
          kind
        ]
        list.append(element('h3', heading, 'act'), ...group.map(row))
      }
      list.scrollTop = 0
    }

    chapters.forEach((chapter, i) => {
      const button = element('button')
      const solved = chapter.required.filter((l) => completed(l.id)).length
      button.append(
        element('span', chapter.title),
        element('small', solved + ' / ' + chapter.required.length),
      )
      if (solved === chapter.required.length) button.dataset.complete = 'true'
      button.onclick = () => showChapter(i)
      nav.append(button)
    })
    showChapter(active?.chapter ?? main?.chapter ?? 0)
    if (main) {
      const back = element(
        'button',
        (campaign.states[main.id] ? 'Resume ' : 'Start ') + main.id,
        'eu-btn',
      )
      back.dataset.intent = 'commit'
      back.onclick = () => open(main)
      $('modalActions').append(back)
    }
  }
  function nextLevel() {
    const next = currentMain()
    if (next) selectLevel(next.index)
    else showLevels()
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
      const required = missing(level)
      if (found) row.dataset.complete = 'true'
      row.append(
        element('span', level.id),
        element('span', item.name, 'levelName'),
        element(
          'small',
          found ? 'View' : required.length ? 'Requires ' + required.join(', ') : 'Open experiment',
        ),
      )
      row.disabled = !found && (inspecting || required.length > 0)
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
    panel.append(storyMarkup(d.discovery))
    if (d.pattern.length > 1) diagram(panel, d.pattern, true)
    panel.append(storyMarkup(d.use))
    if (earned) {
      action(nextLabel(index), nextLevel, !currentMain() ? 'neutral' : 'commit')
      return
    }
    const back = element('button', 'All discoveries')
    back.onclick = showBook
    $('modalActions').prepend(back)
  }
  return { showLevels, showBook, showLaw, nextLevel, diagram }
}
