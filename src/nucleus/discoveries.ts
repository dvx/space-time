import type { Particle } from '@game/reactions'
import type { Formula } from '@logic/formula'
import { formula } from '@render/nucleus'
import { campaign, gate, unlocks } from './campaign'
import { laws } from './chapter'
import { levels, mainCount, type Level } from './levels'
import { illustrations } from './guide'
import type { makePalette } from './palette'
import type { Collection } from './scopes'
import { $, element } from './dom'

export type LawChoice = { id: 't1'; input: null } | { id: 't2' | 't3'; input: Particle }

export const discoveryCount = () =>
  unlocks.size + ' of ' + Object.keys(laws).length + ' laws discovered'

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
      if (l.chapter !== levels[i - 1]?.chapter)
        body.append(
          element(
            'h3',
            'Chapter ' +
              l.chapter +
              ' · ' +
              (l.chapter ? 'Experimental methods' : 'Theoretical physics'),
            'chapterHeading',
          ),
        )
      if (l.section !== levels[i - 1]?.section && l.section !== 'Theoretical physics')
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
  const { diagram, shellPairs } = illustrations((f) => current().palette.image(f))
  function showBook() {
    const { inspecting } = current()
    const body = modal('Discoveries')
    body.append(element('div', discoveryCount(), 'count'))
    for (const [id, d] of Object.entries(laws)) {
      const found = unlocks.has(id),
        i = levels.findIndex((l) => l.unlock === id)
      const row = element('button', null, 'level lawRow')
      row.append(
        element('span', d.ref),
        element('span', d.name, 'levelName'),
        element(
          'small',
          found ? 'View law' : 'Ch. ' + levels[i].chapter + ' · ' + levels[i].number,
        ),
      )
      row.disabled = inspecting && !found
      row.onclick = () => (found ? showLaw(id) : selectLevel(i))
      body.append(row)
    }
  }
  function showLaw(id: string, earned = false) {
    const { level, index, solved, inspecting, viewingEvent, palette } = current()
    const d = laws[id],
      body = modal(earned ? 'New law discovered' : 'Discoveries')
    const banner = element('div', null, 'lawBanner')
    const img = new Image()
    img.src = palette.image(levels.find((l) => l.unlock === id)!.goal)
    img.alt = ''
    const name = element('div')
    name.append(element('div', d.subtitle, 'lawSub'), element('h3', d.name, 'lawName'))
    banner.append(img, name)
    const tabs = element('div', null, 'lawTabs')
    const panel = element('div', null, 'lawText')
    body.append(banner, tabs, panel)
    function render(tab: number) {
      panel.replaceChildren()
      $('modalActions').replaceChildren()
      for (const [i, b] of Array.from(tabs.children).entries())
        b.setAttribute('aria-pressed', String(i === tab))
      if (id === 'dn') {
        shellPairs(panel)
        panel.append(element('p', tab ? d.use : d.discovery))
        if (tab) {
          const formulaToggle = element('button', 'Check formula')
          const eq = element('div', null, 'equivalences')
          eq.append('Double negation', element('br'), '¬¬A ≡ A', element('br'), '¬¬¬A ≡ ¬A')
          eq.hidden = true
          formulaToggle.setAttribute('aria-expanded', 'false')
          formulaToggle.onclick = () => {
            eq.hidden = !eq.hidden
            formulaToggle.setAttribute('aria-expanded', String(!eq.hidden))
            formulaToggle.textContent = eq.hidden ? 'Check formula' : 'Hide formula'
          }
          panel.append(formulaToggle, eq)
        }
      } else if (tab) {
        if (d.example) diagram(panel, d.example)
        panel.append(element('p', d.use))
        if (id === 't3') diagram(panel, ['PQ>Q>', '+', 'PQ>', '→', 'Q'])
        if (!earned && !solved && !inspecting && !viewingEvent) {
          if (!level.virtuals)
            panel.append(element('p', 'You can use this law from Relay onward.', 'note'))
          else if (level.unlock === id)
            panel.append(element('p', 'Discover this law from scratch in this experiment.', 'note'))
          else if (id === 't1' || id === 't2' || id === 't3') {
            if (id !== 't1' && !inventory.size)
              panel.append(element('p', 'Add a particle to your collection first.', 'note'))
            else action('Use law', () => useLaw(id))
          }
        }
      } else panel.append(element('p', d.discovery))
      if (earned)
        action(
          index === mainCount - 1
            ? 'Experiments'
            : levels[index + 1]?.chapter !== level.chapter
              ? 'Begin Chapter 1'
              : 'Next experiment',
          nextLevel,
        )
      else {
        const back = element('button', 'All discoveries')
        back.onclick = showBook
        $('modalActions').prepend(back)
      }
    }
    ;['Discovery', 'How to use'].forEach((text, i) => {
      const b = element('button', text)
      b.onclick = () => render(i)
      tabs.append(b)
    })
    render(0)
  }
  function useLaw(id: LawChoice['id'], input: Particle | null = null) {
    const { palette } = current()
    const d = laws[id],
      body = modal(d.name)
    if (id !== 't1' && !input) {
      body.append(element('p', 'Choose a particle from your collection.'))
      const grid = element('div', null, 'vChoices')
      for (const p of inventory.values()) {
        const b = element('button', null, 'vShape')
        const img = palette.tile(p.f, false, false, p.virtual).firstElementChild!
        img.setAttribute('aria-label', formula(p.f))
        if (img instanceof HTMLImageElement) img.alt = formula(p.f)
        b.append(img)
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
