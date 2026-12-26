import { parts, type Formula } from '@logic/formula'
import { particleName } from '@game/particle-names'
import { campaign, persist, type Progress } from '../campaign/campaign'
import type { construction, SynthItem, SynthProposal } from './construction'
import { $, element } from '../ui/dom'
import type { Point } from '../chamber/inspection'
import type { Level } from '../campaign/levels'
import { shelfPosition, type ConsoleLayout } from './workbench'
import { reticle } from '../ui/reticle'
import { storyText } from '../story'

import type { Material } from '../boom/boom'
export type EditorPurpose = 'lesson' | 'shape' | 'model' | 'materialize'
export type Builder = ReturnType<typeof construction> & {
  help: string
  purpose: EditorPurpose
  material?: Material
}
const toolNames: Record<string, string> = { '~': 'Invert' }
export const forms: Record<string, string> = { '>': 'Resonance', '&': 'Bond', '|': 'Superposition' }
function formCue(
  build: Builder,
  picking: boolean,
  edit: SynthProposal | null,
  proposed: SynthProposal | null,
) {
  const cue = $('formCue')
  const adding = proposed?.piece
  if (picking || (!adding && !edit)) {
    if (!cue.hidden) cue.hidden = true
    return
  }
  const target = adding ? proposed.target : edit?.target
  if (!target) return
  const label = adding
    ? particleName(target) + ' + ' + particleName(adding)
    : particleName(target) + ' · ' + forms[build.link(target)]
  const action = adding
    ? proposed.join
      ? 'Release to join'
      : 'Release to choose form'
    : edit?.path
      ? 'Click to inspect · Right-click to change'
      : 'Right-click to change form'
  if (cue.firstElementChild!.textContent !== label) cue.firstElementChild!.textContent = label
  if (cue.lastElementChild!.textContent !== action) cue.lastElementChild!.textContent = action
  if (cue.hidden) cue.hidden = false
}
const libraryKey = (f: Formula) => f.replace(/[PQRST]/g, (k) => 'ABEDC'['PQRST'.indexOf(k)])
export const fromLibrary = (f: Formula, atoms: string) =>
  atoms === 'ABCDE' ? f : f.replace(/[ABCDE]/g, (k) => 'PQTSR'['ABCDE'.indexOf(k)])
export const savedModels = () => (campaign.models ??= [])
const modelSaved = (f: Formula) => savedModels().includes(libraryKey(f))
export function rememberModel(f: Formula) {
  if (modelSaved(f)) return true
  savedModels().unshift(libraryKey(f))
  if (persist()) return true
  savedModels().shift()
  return false
}
export function explainModelPart(build: Builder, level: Level, p: SynthItem) {
  const tool = !p.fromModel && p.tool
  const name = tool ? toolNames[p.f] : particleName(p.f)
  let text
  if (!build.key())
    text = tool
      ? 'Start by dragging a particle onto the workbench.'
      : 'Drag ' + name + (build.material ? ' onto the cloud.' : ' onto the workbench.')
  else if (p.f === '~')
    text = 'Drag Invert onto a particle. Pull a ring away to remove one inversion.'
  else if (level.workshop && build.key() === level.goal) text = 'Your particle matches the target.'
  else text = 'Drag ' + name + ' onto a particle and choose how they connect.'
  build.help = text
}
function updateDraftName(build: Builder) {
  const shown = build.proposed?.stationary ? build.active : (build.proposed?.f ?? build.active)
  const heading = $('draftName')
  if (heading.dataset.model !== shown) {
    heading.dataset.model = shown
    heading.textContent = shown ? particleName(shown) : ''
  }
}
interface EditorControls {
  build: Builder
  level: Level
  state: Progress
  materialized: boolean
  dismiss(): void
  workshopTip(f: Formula): void
}
function modelPrompt(build: Builder, materialized: boolean) {
  if (build.error) return build.error
  if (!build.material) return ''
  const f = build.key()
  if (f && !materialized) return 'This particle is too large.'
  if (build.purpose === 'shape') return ''
  const fork = build.material.fork
  if (!fork) return f ? 'New track · ' + particleName(f) : ''
  const base = particleName(fork.base.f),
    other = f ? particleName(f) : '未確定'
  return fork.side ? base + ' + ' + other : other + ' + ' + base
}
export function renderEditorControls({
  build,
  level,
  state,
  materialized,
  dismiss,
  workshopTip,
}: EditorControls) {
  build.help = ''
  const f = build.key(),
    training = level.workshop
  const editing = !!build.material
  const saved = !!f && modelSaved(f)
  const complete = training && state.solved
  updateDraftName(build)
  const titles: Record<EditorPurpose, string> = {
    materialize: 'Cloud in the BOOM',
    shape: 'Singularity',
    lesson: level.chapterTitle,
    model: 'Particle draft',
  }
  $('synthPurpose').textContent = titles[build.purpose]
  $('emptyField').hidden = editing || !!f
  $('emptyField').textContent = build.firstPart
    ? storyText(level.id, 'drop-target')
    : storyText('common', 'drag-start')
  $('builder').classList.toggle('firstDraft', !!build.firstPart)
  $('buildActions').hidden = !!build.firstPart
  $('wholeModel').hidden = !build.address
  $('wholeModel').textContent = build.address ? 'Whole particle · ' + particleName(f) : ''
  $('chooseShape').textContent = modelPrompt(build, materialized)
  $('editUndo').disabled = !!build.firstPart || complete || !build.canUndo
  $('editClear').disabled = !complete && !build.changed
  $('editClear').title = training ? 'Reset this lesson' : 'Clear the workbench'
  const save = $('saveModel')
  const saveFace = save.querySelector<HTMLElement>('.btnFace')!
  const saveLabel = saveFace.querySelector('span')!
  const saveJp = saveFace.querySelector('b')!
  save.hidden = training
  if (editing) {
    const inject = build.purpose === 'shape'
    const ready = !!f && materialized
    save.setAttribute('data-hazard', '')
    save.disabled = !ready
    saveLabel.textContent = inject ? 'Inject' : 'Lock in'
    saveJp.textContent = inject ? '適用' : '確定'
  } else {
    save.removeAttribute('data-hazard')
    save.disabled = !f || saved
    saveLabel.textContent = saved ? 'Saved' : 'Save draft'
    saveJp.textContent = '保存'
  }
  if (save.disabled) saveFace.style.removeProperty('translate')
  $('builder').classList.toggle('pointing', complete)
  if (training && !build.firstPart) {
    if (build.address && !complete) dismiss()
    else workshopTip(f)
  }
}

interface Preview {
  build: Builder
  mouse: Point
  picking: boolean
  complete: boolean
  dragging: boolean
  draggablePart(p?: SynthItem | null): boolean
}

// Hover and drag previews illuminate the same regions as the inspection lens.
export function renderPreview({
  build,
  mouse,
  picking,
  complete,
  dragging,
  draggablePart,
}: Preview) {
  const hovered = complete || picking ? null : build.hot
  const proposed = build.proposed
  updateDraftName(build)
  const item = hovered
  const canMove = draggablePart(hovered)
  const edit = !complete && !dragging && !picking ? build.pairAt(mouse.x, mouse.y, hovered) : null
  const part =
    proposed?.stationary && proposed.path !== undefined
      ? build.draft?.model.region(proposed.path)
      : dragging || picking
        ? null
        : item?.hit
          ? item.part
          : edit?.part
  // A grab targets the exact constituent. Once a form menu opens it owns
  // the edited pair, even as the preview rearranges the visible model.
  if (complete || proposed?.removed || proposed?.error) reticle.point(null)
  else if (proposed) {
    reticle.point(build.bounds(proposed.path ?? ''), picking ? 'selected' : 'drop')
  } else reticle.point(!dragging && part ? build.bounds(part.path) : null)
  const focus = part && (item?.peel && !dragging ? part.g : part.cluster || part.g)
  build.draft?.model.illuminate(focus ? { g: focus } : null, !!part?.path)
  formCue(build, picking, edit, proposed)
  $('chamber').style.cursor = dragging
    ? 'grabbing'
    : canMove
      ? 'grab'
      : edit
        ? 'context-menu'
        : 'default'
  const status = $('partName')
  let hint = ''
  $('emptyField').hidden = !!build.material || !!build.key() || !!proposed?.f
  if (proposed?.error) hint = proposed.error
  else if (proposed?.removed?.whole) hint = 'Clear draft'
  else if (proposed?.removed && proposed.f !== undefined)
    hint =
      (proposed.removed.peel ? 'Remove inversion' : 'Detach ' + particleName(proposed.removed.f)) +
      ' · ' +
      particleName(proposed.f)
  else if (proposed?.shell && proposed.target) hint = 'Invert ' + particleName(proposed.target)
  else if (!dragging && item) {
    if (item.peel) hint = 'Drag the ring away to remove one inversion'
    else if (!edit && item.path) {
      const role = item.path.endsWith('1') ? 'Satellite' : 'Nucleus'
      const parent = [...item.path.slice(0, -1)].reduce(
        (key, index) => (index === 's' ? key.slice(0, -1) : parts(key)[Number(index)]),
        build.active,
      )
      hint = (parent.endsWith('>') ? role + ' · ' : '') + particleName(item.f)
    }
  }
  if (!dragging && build.help && !item) hint = build.help
  if (picking) hint = ''
  if (hint !== status.textContent) {
    status.textContent = hint
    status.dataset.preview = String(!!proposed)
  }
}

const table = $('tray')
const ruler = table.querySelector('svg')!
let rulerLayout: ConsoleLayout | undefined

// Keep the original ruler scale, including its fixed side marks. Only the
// shoulders need sampling. The SVG and pointer clip use the same points.
function shapeRuler(layout: ConsoleLayout) {
  const { width, drawer, unit, rim, notch } = layout
  const { width: w, height: h } = ruler.viewBox.baseVal
  const edge = ['0 0']
  let axis = 'M0 0'
  for (let offset = -notch.outer; offset <= notch.outer; offset += 2) {
    if (Math.abs(offset) < notch.inner) continue
    const x = width / 2 + offset * unit
    const y = rim(x)
    edge.push(`${x}px ${y}px`)
    axis += `L${(x * w) / width} ${(y * h) / drawer}`
  }
  table.style.setProperty('--origin', layout.center - layout.top + 'px')
  table.style.clipPath = `polygon(${edge.join(',')},100% 0,100% 100%,0 100%)`
  ruler.querySelector('#trayRim')!.setAttribute('d', axis + `H${w}`)

  const tick = layout.division / 10
  const count = Math.floor(width / (2 * tick))
  let ticks = ''
  for (let i = -count; i <= count; i++) {
    const x = width / 2 + i * tick
    ticks += `M${(x * w) / width} ${(rim(x) * h) / drawer}v${i % 10 ? 6 : 12}`
  }
  ruler.querySelector('.eu-sync-tick')!.setAttribute('d', ticks)
  const zero = (rim(width / 2) * h) / drawer
  ruler.querySelector('[data-zero]')!.setAttribute('d', `M${w / 2} ${zero}v18`)
}

// Use the same signed scale as the EVA-UI phase plot. One ordinary tick is
// a unit. Hold the source coordinate while a component is off the shelf.
const offsetLabel = $('trayCursor').querySelector('span')!
let visibleItems: Builder['drawer']['visible'] | undefined
function readRuler(layout: ConsoleLayout, cursor: Point, mouse: Point, slot?: Point) {
  const { width, top, drawer, center } = layout
  const x = slot ? width / 2 + slot.x : mouse.x
  const y = slot ? center + slot.y : mouse.y
  const dip = layout.rim(x)
  const active = x >= 0 && x <= width && y >= top + dip && y <= top + drawer
  table.toggleAttribute('data-tracking', active)
  if (!active) return
  cursor.x = x
  cursor.y = y - top
  // The readout spans several ticks on a slope. Clear the lower end.
  const labelEdge = x + Math.sign(width / 2 - x) * 26 * layout.unit
  table.style.setProperty('--label-dip', layout.rim(labelEdge) + 'px')
  table.style.setProperty('--dip', dip + 'px')
  table.style.setProperty('--x', x + 'px')
  const tick = layout.division / 10
  const offset = Math.round(((x - width / 2) / tick) * 10) / 10
  const sign = offset < 0 ? '−' : offset > 0 ? '+' : '±'
  const value = sign + Math.abs(offset).toFixed(1).padStart(5, '0')
  if (offsetLabel.textContent !== value) offsetLabel.textContent = value
}

// Each palette particle and its label are a single drag target on the drafting grid.
export function renderDrawer(
  build: Builder,
  layout: ConsoleLayout,
  progress: number,
  complete: boolean,
  picker: (f: string, virtual?: boolean, drawer?: boolean) => HTMLButtonElement,
  mouse: Point,
  dragging: boolean,
  source?: Point,
) {
  const tray = $('trayLabels')
  const guides = $('trayGuides')
  const { drawer } = build
  const items = drawer.visible
  const hideArrows = complete || build.purpose === 'lesson' || !!build.firstPart
  const inactive = complete || drawer.turning || !!(build.firstPart && build.key())
  if (guides.hidden !== hideArrows) guides.hidden = hideArrows
  if (tray.inert !== inactive) tray.inert = inactive
  if (layout !== rulerLayout) {
    shapeRuler(layout)
    rulerLayout = layout
  }
  table.style.transform = 'translateY(' + shelfPosition(layout.top, layout.height, progress) + 'px)'
  // The ruler tracks the source slot. Clear the glass at the moving particle.
  const crossing = dragging && progress === 1
  drawer.drag.x = crossing ? mouse.x : -10000
  drawer.drag.y = crossing ? mouse.y - layout.top : -10000
  table.toggleAttribute('data-dragging', crossing)
  if (crossing) {
    table.style.setProperty('--drag-x', drawer.drag.x + 'px')
    table.style.setProperty('--drag-y', drawer.drag.y + 'px')
  }
  drawer.cursor.x = drawer.cursor.y = -10000
  if (progress === 1 && !complete) readRuler(layout, drawer.cursor, mouse, source)
  else table.removeAttribute('data-tracking')
  if (items !== visibleItems) {
    visibleItems = items
    // One formula may appear in several sections. Each occurrence owns its
    // button while the palette shares the rendered particle between them.
    const existing = new Map(
      Array.from(tray.querySelectorAll<HTMLElement>('.traySlot'), (slot) => [
        slot.dataset.id,
        slot,
      ]),
    )
    const focused = tray.contains(document.activeElement)
      ? (document.activeElement as HTMLElement)
      : null
    tray.replaceChildren(
      ...drawer.bands.map(({ section }) => {
        const bracket = element('div', null, 'trayBracket')
        bracket.dataset.section = section.kind
        if (section.color) bracket.style.color = section.color
        // Clip a copy of the fixed ruler to each moving section.
        const rail = ruler.cloneNode(false) as SVGSVGElement
        rail.removeAttribute('class')
        const line = document.createElementNS(ruler.namespaceURI, 'use')
        line.setAttribute('href', '#trayRim')
        rail.append(line)
        bracket.append(rail)
        if (section.label) bracket.append(element('span', section.label))
        bracket.setAttribute('aria-hidden', 'true')
        return bracket
      }),
      ...items.map((p, index) => {
        const { kind, label: heading, virtual } = p.section
        const locked = !!build.onlyPart && p.f !== build.onlyPart
        const id = kind + '/' + heading + '/' + p.f
        const old = existing.get(id)
        if (old) {
          existing.delete(id)
          const button = old.querySelector('button')!
          button.dataset.index = String(index)
          button.disabled = locked || (kind === 'target' && build.purpose === 'lesson')
          old.toggleAttribute('data-locked', locked)
          return old
        }
        const slot = element('div', null, 'traySlot')
        slot.dataset.id = id
        slot.dataset.section = kind
        slot.toggleAttribute('data-locked', locked)
        const label = picker(p.f, virtual?.has(p.f), true)
        label.dataset.index = String(index)
        if (heading) label.setAttribute('aria-label', heading + ' · ' + label.textContent)
        if (locked || (kind === 'target' && build.purpose === 'lesson')) label.disabled = true
        slot.append(label)
        if (kind === 'saved') {
          const name = particleName(p.f)
          label.title = 'Saved draft · ' + name
          const remove = element('button', '×', 'forget')
          remove.dataset.forget = p.f
          remove.dataset.intent = 'danger'
          remove.title = 'Remove from saved drafts'
          remove.setAttribute('aria-label', 'Remove saved draft ' + name)
          slot.append(remove)
        }
        return slot
      }),
    )
    if (focused) {
      if (!inactive) (focused.isConnected ? focused : tray).focus({ preventScroll: true })
    }
  }
  for (const [i, band] of drawer.bands.entries()) {
    const bracket = tray.children[i] as HTMLElement
    bracket.style.width = band.width + 'px'
    bracket.style.transform = 'translateX(' + band.x + 'px)'
    const left = layout.width / 2 + band.x - band.width / 2
    const right = left + band.width
    bracket.style.setProperty('--left-dip', layout.rim(left) + 'px')
    bracket.style.setProperty('--right-dip', layout.rim(right) + 'px')
    bracket.style.setProperty('--rail-x', -left + 'px')
    if (band.section.label) {
      const limit = layout.width / 2 - layout.pitch / 2
      const heading = Math.max(-limit, Math.min(limit, band.x))
      bracket.style.setProperty('--lead', heading - band.x + 'px')
      bracket.style.setProperty('--heading-dip', layout.rim(layout.width / 2 + heading) + 'px')
    }
  }
  for (const [i, p] of items.entries()) {
    const slot = tray.children[drawer.bands.length + i] as HTMLElement
    slot.style.transform = 'translate(' + p.slot.x + 'px,' + p.slot.y + 'px)'
  }
}
