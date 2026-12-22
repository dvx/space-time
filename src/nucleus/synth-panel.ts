import { parts, type Formula } from '@logic/formula'
import { particleName } from '@game/particle-names'
import { campaign, persist, type Progress } from './campaign'
import { laws } from './chapter'
import type { construction, SynthItem, SynthProposal } from './construction'
import { lawResult, type LawChoice } from './discoveries'
import { $, element } from './dom'
import type { Point } from './inspection'
import type { Level } from './levels'
import type { Collection } from './scopes'

import { pairedModel, type Material } from './boom'
export type EditorPurpose = 'lesson' | 'law' | 'model' | 'materialize'
export type Builder = ReturnType<typeof construction> & {
  help: string
  law: LawChoice | null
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
export function rememberModel(f: Formula) {
  const key = libraryKey(f)
  if (savedModels().includes(key)) return
  savedModels().unshift(key)
  persist()
}
export function explainModelPart(build: Builder, level: Level, p: SynthItem) {
  const tool = !p.fromModel && p.tool
  const name = tool ? toolNames[p.f] : particleName(p.f)
  let text
  if (!build.key())
    text = tool
      ? 'Start by dragging a particle into the field.'
      : 'Drag ' + name + (build.material ? ' onto the cloud.' : ' into the field to start a model.')
  else if (p.f === '~')
    text = 'Drag Invert onto a particle. Pull a ring away to remove one inversion.'
  else if (level.workshop && build.key() === level.goal) text = 'The model matches the reference.'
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
  inventory: Collection
  setFormula(f: Formula): void
  dismiss(): void
  workshopTip(f: Formula): void
}
function modelPrompt(build: Builder, ok: boolean) {
  if (build.error) return build.error
  if (build.law) return laws[build.law.id].prompt ?? ''
  if (!build.material) return ''
  const f = build.key()
  if (f && !ok) return 'This model is too large.'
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
  setFormula,
  dismiss,
  workshopTip,
}: EditorControls) {
  build.help = ''
  const f = build.key(),
    training = level.workshop
  const editing = !!build.material
  const ok = training ? f === level.goal : build.ready()
  const saved = !!f && savedModels().includes(libraryKey(f))
  const complete = training && state.solved
  updateDraftName(build)
  const titles: Record<EditorPurpose, string> = {
    materialize: 'Materialize',
    law: build.law ? laws[build.law.id].name : 'Law',
    lesson: level.chapterTitle,
    model: 'Particle model',
  }
  $('synthPurpose').textContent = titles[build.purpose]
  $('emptyField').hidden = editing || !!f
  $('emptyField').textContent =
    level.control === 'build-atom' ? 'Drag Rho here' : 'Drag a particle here'
  $('parentModel').hidden = !build.parent
  $('wholeModel').hidden = !build.address
  $('wholeModel').textContent = build.address ? 'Whole model · ' + particleName(f) : ''
  $('chooseShape').textContent = modelPrompt(build, ok)
  $('buildActions').classList.toggle('practice', training)
  $('editUndo').disabled = complete || !build.canUndo
  $('editUndo').hidden = training && (complete || !build.canUndo)
  $('editClear').hidden = training && !build.changed && !complete
  $('editClear').disabled = !complete && !build.changed
  $('editClear').title = training
    ? 'Restore the starting model for this lesson'
    : 'Clear the workbench'
  $('draftFormula').disabled = !f
  $('draftFormula').textContent = 'Check formula'
  $('draftFormula').hidden = training
  $('cancelTarget').hidden = training
  $('cancelTarget').textContent = editing ? 'Back to BOOM' : 'Close Synth'
  $('saveModel').hidden = training || editing
  $('saveModel').disabled = !f || saved
  $('saveModel').textContent = saved ? 'Saved' : 'Save model'
  const commit = $('commitTarget')
  commit.hidden = !training && !build.law && !editing
  commit.disabled = build.law ? !f : !complete && !ok
  if (training) commit.textContent = $('next').textContent
  else commit.textContent = editing ? 'Materialize' : 'Apply law'
  $('full').hidden = true
  if (f) {
    const fork = build.material?.fork
    setFormula(fork ? pairedModel(fork, f) : build.law ? lawResult(build.law, f) : f)
  }
  $('builder').classList.toggle('pointing', complete)
  if (training) {
    if (build.address && !complete) dismiss()
    else workshopTip(f)
  }
}

interface Preview {
  build: Builder
  w: number
  h: number
  mouse: Point
  picking: boolean
  complete: boolean
  dragging: boolean
  draggablePart(p?: SynthItem | null): boolean
}

// Hover and drag previews illuminate the same regions as the inspection lens.
export function renderPreview({
  build,
  w,
  h,
  mouse,
  picking,
  complete,
  dragging,
  draggablePart,
}: Preview) {
  const hovered = complete || picking ? null : build.hot
  const proposed = build.proposed
  updateDraftName(build)
  const item = hovered?.fromModel ? hovered : null
  const canMove = draggablePart(hovered)
  const edit = !complete && !dragging && !picking ? build.pairAt(mouse.x, mouse.y, hovered) : null
  const part =
    proposed?.stationary && proposed.path !== undefined
      ? build.draft?.model.region(proposed.path)
      : dragging || picking
        ? null
        : edit?.part || (canMove ? item?.part : null)
  const focus = part && (item?.peel && !edit && !dragging ? part.g : part.cluster || part.g)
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
  else if (proposed?.removed?.whole) hint = 'Clear model'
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
  } else if (build.law && build.key())
    hint = 'Produces ' + particleName(lawResult(build.law, build.key()))
  if (!dragging && build.help && !item) hint = build.help
  if (picking) hint = ''
  if (hint !== status.textContent) {
    status.textContent = hint
    status.dataset.preview = String(!!proposed)
  }
  const tray = $('trayLabels'),
    items = build.visible
  const id = items.map((p) => p.f).join(',') + '-' + w + '-' + h
  if (tray.dataset.key !== id || !tray.children.length) {
    tray.dataset.key = id
    tray.replaceChildren(
      ...items.map((p, index) => {
        const label = element('span', p.tool ? toolNames[p.f] : particleName(p.f))
        label.dataset.index = String(index)
        if (p.tool) label.dataset.tool = p.f
        label.style.left = Math.round(p.x) + 'px'
        label.style.top = Math.round(p.y + p.hit) + 'px'
        return label
      }),
    )
  }
  const active = hovered && !hovered.fromModel ? hovered.f : ''
  const stateKey = id + active
  if (tray.dataset.hover !== stateKey) {
    tray.dataset.hover = stateKey
    for (const [i, p] of items.entries()) {
      tray.children[i].classList.toggle('pointed', p.f === active)
    }
  }
  $('trayPages').hidden = build.pages < 2
  const page = build.page + ' / ' + build.pages
  const badge = $('trayPages').querySelector('span')!
  if (badge.textContent !== page) badge.textContent = page
}
