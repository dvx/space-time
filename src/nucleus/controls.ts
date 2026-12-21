import { identity as tag } from '@game/reactions'
import type { Formula } from '@logic/formula'
import { particleName } from '@game/particle-names'
import { formula } from '@render/nucleus'
import type { Progress } from './campaign'
import type { Actor } from './inspection'
import type { makePalette } from './palette'
import type { Experiment, Collection, Change, Run } from './scopes'
import { levels, mainCount, type Level } from './levels'
import { discoveryCount } from './discoveries'
import { $, element } from './dom'

interface Objective {
  level: Level
  state: Progress
  proof: Experiment
  reading: { row: Run; running: boolean } | null
}

function syncObjective({ level, state, proof, reading }: Objective) {
  const annihilation = proof.current().kind === 'id'
  const collecting = annihilation && reading?.row.annihilated && !reading.running
  const pending = annihilation && !collecting
  $('eventTarget').hidden = !pending
  $('goal').dataset.event = String(pending)
  $('targetLabel').textContent = level.workshop
    ? level.references.length > 1
      ? 'Model ' + ((state.stage || 0) + 1) + ' / ' + level.references.length
      : 'Reference'
    : state.solved
      ? 'Complete'
      : collecting
        ? 'Extract'
        : 'Target'
}
interface InventoryView extends Objective {
  inventory: Collection
  palette: ReturnType<typeof makePalette>
  bindTile: Parameters<typeof makePalette>[1]
}

export function renderInventory(view: InventoryView, change?: Change) {
  const { level, state, proof, inventory, palette, bindTile } = view
  const strip = $('palette')
  const old = new Map(
    [...strip.querySelectorAll<HTMLButtonElement>(':scope > button')].map((b) => [
      b.dataset.key!,
      b,
    ]),
  )
  const inserted = change?.node && tag(change.node)
  const tiles = []
  for (const [id, n] of inventory) {
    const b = old.get(id) || palette.tile(n.key, false, !['pr', 'ass'].includes(n.rule), n.virtual)
    b.dataset.key = id
    b.classList.toggle('new', inserted === id)
    tiles.push(b)
  }
  strip.replaceChildren(...tiles)
  if (change?.duplicate && inserted) old.get(inserted)?.scrollIntoView({ block: 'nearest' })
  else if (!change || inserted) strip.scrollTop = strip.scrollHeight
  const fr = proof.current()
  const active = (level.control === 'inversion' && state.model) || fr.goal || fr.target
  $('method').hidden = !fr.assumption
  $('method').textContent = fr.kind === 'id' ? 'Annihilation' : fr.kind === 'cd' ? 'Virtual' : ''
  const target = element('button', null, 'tile')
  target.dataset.key = active
  target.setAttribute(
    'aria-label',
    (fr.kind === 'id' ? 'Product ' : 'Target ') + particleName(active) + ' · ' + formula(active),
  )
  bindTile(target, active, true)
  $('target').replaceChildren(target)
  const references: { f: Formula; slot: HTMLElement }[] = [{ f: active, slot: target }]
  $('targetName').textContent = particleName(active)
  $('goal').dataset.kind = fr.kind
  syncObjective(view)
  const stack = $('targetStack')
  stack.replaceChildren()
  const parents = proof.frames.slice(0, -1).reverse()
  for (const scope of parents) {
    const next = proof.frames[proof.frames.indexOf(scope) + 1]
    // The particle under investigation is already listed as the product.
    if (next.kind === 'id') continue
    const item = element('div', null, 'parentGoal')
    if (scope.kind === 'id') {
      const label = element('span', 'Annihilation')
      label.prepend(element('small', 'Return to'))
      item.append(element('i', null, 'eclipse'), label)
      item.title = 'Resume Annihilation to produce ' + particleName(scope.target)
      stack.append(item)
      continue
    }
    const f = scope.goal || scope.target
    const image = element('span', null, 'reference')
    references.push({ f, slot: image })
    const label = element('span', particleName(f))
    label.prepend(element('small', next.kind === 'cd' ? 'Completes' : 'Return to'))
    item.append(image, label)
    item.title =
      next.kind === 'cd'
        ? 'Extract ' + particleName(next.goal) + ' to complete ' + particleName(f)
        : 'Return to ' + particleName(f) + ' after finishing the current target'
    stack.append(item)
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
  $('goal').hidden = level.control === 'inversion' || level.control === 'hypothesis'
  $('clock').hidden = level.workshop
  syncObjective(view)
  modeControls(view, inChamber && !drag)
  $('goal').classList.toggle('done', state.solved)
  $('book').title = discoveryCount()
  $('levels').title =
    'Chapter ' + level.chapter + ' · ' + (level.ref ? 'Deriv ' + level.ref : level.title)
  $('menu').disabled = $('guide').disabled = busy || drag
  $('book').disabled = freeze || drag
  $('levels').disabled = $('restart').disabled = busy || drag || look
  $('run').hidden = play || !!reading || state.solved
  $('run').disabled = !inChamber || !staged.length
  $('next').hidden = !state.solved || freeze
  $('next').textContent =
    index === mainCount - 1 || index >= mainCount
      ? 'Experiments'
      : levels[index + 1]?.chapter !== level.chapter
        ? 'Begin Chapter 1'
        : 'Next experiment'
  $('undo').hidden = freeze || state.solved || !!reading || !!staged.length || !state.steps.length
  $('clear').hidden = !inChamber || state.solved || !staged.length
  $('exit').hidden = !reading || freeze
  const empty = reading && !freeze && !reading.row.products.length
  $('warning').hidden = !empty
  $('exit').classList.toggle('primary', !!empty)
  if (empty && reading) {
    const { reason, limit } = reading.row
    $('warningTitle').textContent = limit ? 'Particle limit' : 'No reaction'
    $('warningJP').textContent = limit ? '上限' : '反応なし'
    $('warningText').textContent = reason ?? ''
  }
  for (const b of document.querySelectorAll<HTMLButtonElement>('#palette .tile,#target .tile')) {
    const id = b.dataset.key!
    b.disabled = busy || look || !!reading || (build && !!b.closest('#target'))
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
              : 'Collision event. Drag to rotate and select the bright endpoints.'
            : 'Tokamak. Drag horizontally to rotate. Scroll over a particle to zoom.',
  )
}

// The method shown in the status strip is the running experiment. A new
// method opens a scope inside it. The existing one stays on the strip.
const modeNames = { normal: 'Direct', cd: 'Virtual', id: 'Annihilation', show: 'Target' }
function modeControls(
  { proof, build, state, reading, play, look, level }: Controls,
  interactive: boolean,
) {
  const fr = proof.current(),
    nested = proof.frames.length > 1
  const hide = build || state.solved || !!reading || play || look
  $('modes').hidden = hide || level.intro
  const trace = $('activeMethod')
  const scopes = proof.frames.map((p) => p.kind)
  const key = scopes.join('.')
  if (trace.dataset.stack !== key) {
    trace.dataset.stack = key
    trace.replaceChildren()
    for (const kind of scopes) {
      const tag = element('span', modeNames[kind])
      tag.dataset.method = kind
      if (kind === 'id') tag.prepend(element('i', null, 'eclipse'))
      trace.append(tag)
    }
    trace.scrollLeft = trace.scrollWidth
  }
  const cd = $('cd'),
    id = $('id')
  cd.hidden = !level.virtuals || !fr.goal
  cd.textContent = fr.kind === 'cd' ? '+ Virtual' : 'Virtual'
  id.hidden = !level.annihilation || !fr.goal
  cd.disabled = !interactive || !fr.goal
  cd.setAttribute('aria-disabled', String(cd.disabled || !fr.goal?.endsWith('>')))
  id.disabled = !interactive || !fr.goal
  const intermediate = 'Use + Target to work on another particle during annihilation.'
  cd.title = !fr.goal
    ? intermediate
    : fr.goal.endsWith('>')
      ? 'Introduce a virtual copy of the nucleus. Extract the satellite to complete this target.'
      : fr.goal.replace(/~+$/, '').endsWith('>')
        ? 'An inversion surrounds the whole Resonance. Virtual needs the nucleus and satellite exposed.'
        : 'Virtual needs an exposed nucleus and satellite. Each may have inversions of its own.'
  id.title = !fr.goal
    ? intermediate
    : 'Start with the opposite of your target. Produce two opposites and collide them.'
  $('targetActions').hidden = hide || (!level.show && !nested)
  $('addTarget').hidden = !level.show
  $('back').hidden = !nested
  $('addTarget').disabled = $('back').disabled = !interactive
  $('creator').hidden = hide || level.workshop
}
