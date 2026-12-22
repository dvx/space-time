import { experimentId } from './tracks'
import type { EventRow, Outcome } from './boom'
import type { Formula } from '@logic/formula'
import { particleName } from '@game/particle-names'
import { formula } from '@render/nucleus'
import type { Progress } from './campaign'
import type { Actor } from './inspection'
import type { makePalette } from './palette'
import type { Experiment, Collection, Change } from './scopes'
import { isExperiment, levels, mainCount, type Level } from './levels'
import { discoveryCount } from './discoveries'
import { $, element } from './dom'
import { children } from './experiments'

interface Objective {
  level: Level
  state: Progress
  proof: Experiment
  reading: { row: EventRow; outcomes: Outcome[]; running: boolean } | null
}

function syncObjective({ level, state, proof, reading }: Objective) {
  const frame = proof.current()
  const annihilation = frame.kind === 'id'
  const collecting = annihilation && reading?.row.annihilated && !reading.running
  const pending = annihilation && !collecting
  $('eventTarget').hidden = !pending
  $('goal').dataset.event = String(pending)
  $('targetLabel').textContent = level.workshop
    ? 'Model'
    : state.solved
      ? 'Complete'
      : collecting
        ? 'Extract'
        : frame.kind === 'cd'
          ? frame.openEnded
            ? 'Nucleus'
            : 'Satellite'
          : 'Target'
}
interface InventoryView extends Objective {
  inventory: Collection
  palette: ReturnType<typeof makePalette>
  bindTile: Parameters<typeof makePalette>[1]
  visit(track: number): void
}

export function renderInventory(view: InventoryView, change?: Change) {
  const { proof, palette, bindTile } = view
  const strip = $('palette')
  palette.populate(strip, proof, view.level.virtuals, change, view.visit)
  const fr = proof.current()
  const active = fr.goal || fr.target
  const target = element('button', null, 'tile')
  target.dataset.key = active
  const kind = fr.kind === 'cd' ? (fr.openEnded ? 'Nucleus' : 'Satellite') : 'Target'
  target.setAttribute('aria-label', kind + ' ' + particleName(active) + ' · ' + formula(active))
  bindTile(target, active, true)
  $('target').replaceChildren(target)
  const references: { f: Formula; slot: HTMLElement }[] = [{ f: active, slot: target }]
  $('targetName').textContent = particleName(active)
  $('goal').dataset.kind = fr.kind
  syncObjective(view)
  const stack = $('targetStack')
  stack.replaceChildren()
  function reference(key: Formula, relation: string, id?: number) {
    const row =
      id == null ? element('div', null, 'parentGoal') : element('button', null, 'parentGoal')
    if (id != null) row.onclick = () => view.visit(id)
    const icon = palette.icon(key)
    icon.setAttribute('aria-hidden', 'true')
    icon.className = 'reference'
    const label = element('span', particleName(key))
    label.prepend(element('small', relation))
    row.append(icon, label)
    stack.append(row)
  }
  const parent = proof.frames.at(-2)
  if (fr.kind === 'cd' && !fr.openEnded && parent?.goal !== fr.target)
    reference(fr.target, 'Resonance')
  for (const ancestor of proof.frames.slice(0, -1).reverse()) {
    const key = ancestor.goal ?? ancestor.target
    if (ancestor === parent && fr.kind === 'id' && fr.target === key) {
      const up = element('button', '↑ Parent track', 'parentGoal up')
      up.onclick = () => view.visit(ancestor.id)
      stack.append(up)
      continue
    }
    const label =
      ancestor === parent
        ? fr.kind === 'cd' && !fr.openEnded && key === fr.target
          ? '↑ Target'
          : '↑ Parent'
        : ancestor.id === 0
          ? '↑ Original'
          : '↑ Earlier'
    reference(key, label, ancestor.id)
  }
  for (const child of children(proof)) {
    const label = '↓ ' + experimentId(child.id)
    reference(
      (child.end !== null && child.result?.f) || child.goal || child.target,
      label,
      child.id,
    )
  }
  stack.hidden = !stack.childElementCount
  return references
}

interface Controls extends Objective {
  index: number
  staged: Actor[]
  build: boolean
  drag: boolean
  look: boolean
  play: boolean
  busy: boolean
}
export function renderControls(view: Controls) {
  const { level, state, reading, index, staged, build, drag, look, play, busy } = view
  const freeze = busy || build,
    inChamber = !build && !look && !reading && !play
  $('actions').hidden = look || build
  $('buildActions').hidden = !build
  $('inspect').hidden = !look
  $('goal').hidden = level.analysis
  $('clock').hidden = !isExperiment(level) || state.solved
  syncObjective(view)
  document.body.classList.toggle('derivation', level.virtuals && !build && !reading && !look)
  $('creator').hidden = !inChamber || state.solved || !level.virtuals
  $('targetStack').inert = !inChamber || drag
  $('targetStack').classList.toggle('inactive', !inChamber)
  $('goal').classList.toggle('done', state.solved)
  $('book').title = discoveryCount()
  $('levels').title =
    'Chapter ' + level.chapter + ' · ' + (level.ref ? 'Deriv ' + level.ref : level.title)
  $('menu').disabled = $('guide').disabled = busy || drag
  $('book').disabled = freeze || drag
  $('levels').disabled = $('restart').disabled = busy || drag || look
  $('run').hidden = play || !!reading || state.solved
  const virtual = !staged.length && level.virtuals && !level.workshop
  $('run').disabled = !inChamber || (!staged.length && !virtual)
  $('run').title = virtual ? 'Run empty to open an experiment in BOOM.' : ''
  $('next').hidden = !state.solved || freeze
  $('next').textContent =
    index === mainCount - 1 || index >= mainCount
      ? 'Experiments'
      : levels[index + 1]?.chapter !== level.chapter
        ? 'Begin Chapter ' + levels[index + 1].chapter
        : level.workshop
          ? 'Next model'
          : level.analysis
            ? 'Next'
            : 'Next experiment'
  $('undo').hidden = freeze || state.solved || !!reading || !!staged.length || !state.steps.length
  $('clear').hidden = !inChamber || state.solved || !staged.length
  $('exit').hidden = !reading || freeze
  const empty = reading && !freeze && !reading.outcomes.length
  $('warning').hidden = !empty
  $('exit').classList.toggle('primary', !!empty)
  if (empty && reading) {
    const { reason, limit } = reading.row
    $('warningTitle').textContent = limit ? 'Particle limit' : 'No reaction'
    $('warningJP').textContent = limit ? '上限' : '反応なし'
    $('warningText').textContent = reason ?? ''
  }
  for (const heading of document.querySelectorAll<HTMLButtonElement>('#palette .experimentHeading'))
    heading.disabled = !inChamber || drag
  for (const b of document.querySelectorAll<HTMLButtonElement>('#palette .tile,#target .tile')) {
    const id = b.dataset.key!
    b.disabled =
      b.hasAttribute('data-locked') ||
      busy ||
      look ||
      !!reading ||
      (build && !!b.closest('#target'))
    const selected = reading ? reading.row.inputs.includes(id) : staged.some((o) => o.id === id)
    b.classList.toggle('chosen', selected && !b.closest('#target'))
  }
  $('chamber').setAttribute(
    'aria-label',
    build
      ? 'Synth. Drag to connect particles. Right-click a pair to change its form.'
      : look
        ? 'Inspect particle. Click outside the particle or zoom all the way out to return.'
        : reading?.row.annihilated
          ? 'Annihilation. Select the particle in the middle to inspect it.'
          : reading
            ? empty
              ? 'Collision event with no new particles. Drag to rotate.'
              : 'Collision event. Drag to rotate. Click a track or scroll in to inspect its particle.'
            : 'Tokamak. Drag horizontally to rotate. Scroll over a particle to zoom.',
  )
}
