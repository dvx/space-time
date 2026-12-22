import type { Particle } from '@game/reactions'
import type { Formula } from '@logic/formula'
import { formula } from '@render/nucleus'
import { campaign, gate, unlocks } from './campaign'
import { laws, reactions } from './chapter'
import { levels, mainCount, type Level } from './levels'
import { illustrations } from './guide'
import type { makePalette } from './palette'
import type { Collection } from './scopes'
import { $, element } from './dom'

export type LawChoice = { id: 't1'; input: null } | { id: 't2' | 't3'; input: Particle }

// QED §2.2(a) keeps both introduced rules and proved laws in Achievements.
const entries = levels.flatMap((level, index) => {
  const item = level.unlock ? laws[level.unlock] : reactions[level.title]
  return item ? [{ level, index, item }] : []
})
const discovered = ({ level, index }: (typeof entries)[number]) =>
  level.unlock ? unlocks.has(level.unlock) : campaign.best[index] != null

export const discoveryCount = () =>
  entries.filter(discovered).length + ' of ' + entries.length + ' discoveries'

export function pendingDiscovery(index: number) {
  const entry = entries.find((item) => item.index === index)
  if (entry && !discovered(entry)) return entry.level.unlock ?? entry.level.title
}

interface Discoveries {
  current(): {
    index: number
    level: Level
    palette: ReturnType<typeof makePalette>
    solved: boolean
    inspecting: boolean
    viewingEvent: boolean
  }
  modal(title: string): HTMLElement
  action(text: string, run: () => void): void
  selectLevel(index: number): void
  inventory: Collection
  apply(choice: LawChoice): void
}

export function discoveries({
  current,
  modal,
  action,
  selectLevel,
  inventory,
  apply,
}: Discoveries) {
  const dialog = $('dialog')
  function showLevels() {
    const { index } = current()
    const body = modal('Experiments')
    const done = levels.slice(0, mainCount).filter((_, i) => campaign.best[i] != null).length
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
      const score = campaign.best[i]
      const detail =
        locked != null && l.requires
          ? 'Requires ' + laws[l.requires].ref
          : score != null
            ? 'Complete'
            : i === index
              ? 'Current'
              : campaign.states[i]?.steps.length
                ? 'In progress'
                : reactions[l.title] || l.unlock === 'dn'
                  ? 'New rule'
                  : l.unlock
                    ? 'New law'
                    : ''
      row.append(
        element('span', i < mainCount ? String(l.number) : '·'),
        element('span', l.title, 'levelName'),
        element('span', l.ref, 'ref'),
        element('small', detail),
      )
      row.disabled = locked != null
      if (i === index) row.setAttribute('aria-current', 'step')
      row.onclick = () => {
        if (i === index) dialog.close()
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
  const { diagram, shellPairs } = illustrations((f) => current().palette.icon(f))
  function showBook() {
    const { inspecting } = current()
    const body = modal('Discoveries')
    body.append(element('div', discoveryCount(), 'count'))
    let heading = ''
    for (const entry of entries) {
      const { level, index, item } = entry
      const id = level.unlock
      const found = discovered(entry)
      const law = id && id !== 'dn' ? laws[id] : null
      const group = law ? 'Laws' : 'Reactions'
      if (group !== heading) {
        body.append(element('h3', group, 'act'))
        heading = group
      }
      const row = element('button', null, 'level lawRow')
      row.append(
        element('span', law?.ref ?? level.chapter + '.' + level.number),
        element('span', item.name, 'levelName'),
        element(
          'small',
          found
            ? law
              ? 'View law'
              : 'View rule'
            : law
              ? 'Ch. ' + level.chapter + ' · ' + level.number
              : 'Open experiment',
        ),
      )
      row.disabled = !found && (inspecting || gate(index) !== null)
      row.onclick = () => (found ? showLaw(id || level.title) : selectLevel(index))
      body.append(row)
    }
  }
  function showLaw(id: string, earned = false) {
    const { level, index, solved, inspecting, viewingEvent, palette } = current()
    const d = laws[id] || reactions[id]
    const theorem = id !== 'dn' && !!laws[id]
    const body = modal(
      earned ? (theorem ? 'New law discovered' : 'New rule discovered') : 'Discoveries',
    )
    // Show the full theorem separately from the shortcut it licenses.
    const shape = theorem
      ? levels.find((l) => l.unlock === id)!.goal.replace(/[ABC]/g, (c) => 'XYZ'['ABC'.indexOf(c)])
      : id === 'dn'
        ? 'X~~'
        : d.pattern.find((key) => key.length > 1 && key !== 'or')!
    const banner = element('div', null, 'lawBanner')
    const name = element('div')
    name.append(
      element('div', theorem ? 'Law ' + laws[id].ref : 'Reaction', 'lawSub'),
      element('h3', d.name, 'lawName'),
    )
    banner.append(palette.icon(shape), name)
    const panel = element('div', null, 'lawText')
    body.append(banner, panel)
    panel.append(element('p', d.discovery))
    if (d.pattern.length > 1) diagram(panel, d.pattern)
    panel.append(
      element(
        'p',
        'Any particle can replace a metaparticle. Use the same particle wherever the same color appears.',
        'note',
      ),
    )
    panel.append(element('p', d.use))
    const check = element('details')
    check.append(element('summary', 'Check formula'))
    if (theorem) check.append(element('div', '⊢ ' + formula(shape), 'equivalences'))
    else if (id === 'dn') check.append(element('div', '¬¬X ≡ X', 'equivalences'))
    else {
      // Each alternative is a separate inference.
      const divider = d.pattern.indexOf('→')
      const inputs = d.pattern
        .slice(0, divider)
        .filter((k) => k !== '+')
        .map(formula)
        .join(', ')
      for (const result of d.pattern.slice(divider + 1))
        if (result !== 'or')
          check.append(element('div', inputs + ' ⊢ ' + formula(result), 'equivalences'))
    }
    panel.append(check)
    if (earned) {
      const next = levels[index + 1]
      action(
        index >= mainCount - 1
          ? 'Experiments'
          : next.chapter !== level.chapter
            ? 'Begin Chapter ' + next.chapter
            : 'Next experiment',
        nextLevel,
      )
      return
    }
    const back = element('button', 'All discoveries')
    back.onclick = showBook
    $('modalActions').prepend(back)
    if (!theorem || solved || inspecting || viewingEvent) return
    if (!level.virtuals)
      panel.append(
        element('p', 'You can use this law from the Virtual experiments chapter onward.', 'note'),
      )
    else if (level.unlock === id)
      panel.append(
        element('p', 'Establish this law without using it in its own experiment.', 'note'),
      )
    else if (id === 't1' || id === 't2' || id === 't3') {
      if (id !== 't1' && !inventory.size)
        panel.append(element('p', 'Add a particle to your collection first.', 'note'))
      else action('Use law', () => useLaw(id))
    }
  }
  function useLaw(id: LawChoice['id'], input: Particle | null = null) {
    if (id !== 't1' && !input) {
      const { palette } = current()
      const body = modal(laws[id].name)
      body.append(
        element(
          'p',
          id === 't2'
            ? 'Choose the satellite from your collection.'
            : 'Choose the nucleus from your collection.',
        ),
      )
      const grid = element('div', null, 'vChoices')
      for (const p of inventory.values()) {
        const b = element('button', null, 'vShape')
        b.append(palette.icon(p.f, p.rule === 'ass'))
        b.onclick = () => useLaw(id, p)
        grid.append(b)
      }
      body.append(grid)
      return
    }
    dialog.close()
    if (id === 't1') apply({ id, input: null })
    else if (input) apply({ id, input })
  }
  return { showLevels, showBook, showLaw, nextLevel, diagram, shellPairs }
}

export function lawResult({ id, input }: LawChoice, f: Formula) {
  return id === 't1' ? f + f + '>' : id === 't2' ? f + input.f + '>' : input.f + f + '>' + f + '>'
}
